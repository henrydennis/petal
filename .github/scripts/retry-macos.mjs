import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const maxAttempts = 4; // Fork approval can consume the first attempt.
const noRunner = "The job was not acquired by Runner of type hosted even after multiple attempts";

async function hasCapacityFailure(request, check) {
  const size = 100;
  for (let page = 1; ; page++) {
    const items = await request(`check-runs/${check}/annotations?per_page=${size}&page=${page}`);
    if (items.some(n => n.annotation_level === "failure" && n.message.includes(noRunner))) return true;
    if (items.length < size) return false;
  }
}

async function isCurrentPullRequest(source, run, request) {
  const repo = run.head_repository;
  const linked = source.pull_requests;
  if (!repo?.id || !run.head_branch || !Array.isArray(linked) || linked.length > 1) return false;

  let number = linked[0]?.number;
  if (!linked.length) {
    // GitHub omits fork PRs from workflow_run. Include closed PRs and stop at
    // two results: a reused branch cannot identify the original PR uniquely.
    if (!repo.owner?.login) return false;
    const head = encodeURIComponent(`${repo.owner.login}:${run.head_branch}`);
    const matches = await request(`pulls?state=all&head=${head}&per_page=2`);
    if (matches.length !== 1) return false;
    number = matches[0].number;
  }

  if (!Number.isSafeInteger(number) || number < 1) return false;
  if (run.pull_requests?.some(pr => pr.number !== number)) return false;
  const pr = await request(`pulls/${number}`);
  return pr.number === number && pr.state === "open" &&
    Date.parse(pr.created_at) <= Date.parse(run.created_at) &&
    pr.head.sha === run.head_sha && pr.head.ref === run.head_branch && pr.head.repo?.id === repo.id;
}

// The check annotation is essential. A cancelled job with no steps could also
// be a human cancellation or a newer commit replacing this one in the queue.
export async function retryMac(source, request) {
  const { id, run_attempt: attempt } = source;
  if (!Number.isSafeInteger(id) || !Number.isSafeInteger(attempt) || attempt < 1 ||
      attempt >= maxAttempts || source.conclusion !== "failure" ||
      source.path !== ".github/workflows/ci.yml") return "Not an eligible CI failure";

  const { jobs, total_count } = await request(`actions/runs/${id}/attempts/${attempt}/jobs?per_page=100`);
  // The workflow has two jobs. Never infer success from a partial page.
  if (!Array.isArray(jobs) || total_count !== jobs.length) return "Incomplete job list";
  const job = jobs.find(j => j.name === "test");
  if (!job || job.conclusion !== "cancelled" || !job.labels.includes("macos-15") ||
      job.runner_id !== 0 || job.runner_name || job.steps?.length !== 0 ||
      jobs.some(j => j !== job && j.conclusion !== "success")) {
    return "No unassigned Mac job to recover";
  }

  // Only use numeric IDs in API paths. Never follow a URL from the run.
  const check = job.check_run_url?.match(/\/check-runs\/(\d+)$/)?.[1];
  if (!check || !Number.isSafeInteger(job.id)) return "Missing job or check ID";
  if (!await hasCapacityFailure(request, check)) return "GitHub did not report a runner acquisition failure";

  const run = await request(`actions/runs/${id}`);
  if (run.run_attempt !== attempt || run.conclusion !== "failure" || run.path !== source.path ||
      !/^[0-9a-f]{40}$/.test(run.head_sha)) return "Run already changed";

  if (run.event === "pull_request") {
    if (!await isCurrentPullRequest(source, run, request)) return "Pull request ambiguous, closed or superseded";
  } else if (run.event === "push" && run.head_branch === "main") {
    if ((await request("commits/main")).sha !== run.head_sha) return "Main has moved on";
  } else {
    return "Only automatic PR and main runs are eligible";
  }

  await request(`actions/jobs/${job.id}/rerun`, "POST");
  return `Requeued Mac job ${job.id} for attempt ${attempt + 1} of ${maxAttempts}`;
}

async function github(path, method = "GET") {
  const response = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/${path}`, {
    method,
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
    },
  });
  if (!response.ok) throw new Error(`${method} ${path} returned ${response.status}`);
  if (method === "GET") return response.json();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { workflow_run } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  console.log(await retryMac(workflow_run, github));
}
