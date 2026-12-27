import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const maxAttempts = 4; // Fork approval can consume the first attempt.
const noRunner = "The job was not acquired by Runner of type hosted even after multiple attempts";

async function anyPage(request, path, matches) {
  const size = 100;
  for (let page = 1; ; page++) {
    const items = await request(`${path}?per_page=${size}&page=${page}`);
    if (items.some(matches)) return true;
    if (items.length < size) return false;
  }
}

// The check annotation is essential. A cancelled job with no steps could also
// be a human cancellation or a newer commit replacing this one in the queue.
export async function retryMac(source, request) {
  const { id, run_attempt: attempt } = source;
  if (!Number.isSafeInteger(id) || !Number.isSafeInteger(attempt) || attempt < 1 ||
      attempt >= maxAttempts || source.conclusion !== "failure" ||
      source.path !== ".github/workflows/ci.yml") return "Not an eligible CI failure";

  const { jobs } = await request(`actions/runs/${id}/attempts/${attempt}/jobs`);
  const job = jobs.find(j => j.name === "test");
  if (!job || job.conclusion !== "cancelled" || !job.labels.includes("macos-15") ||
      job.runner_id !== 0 || job.runner_name || job.steps?.length !== 0 ||
      jobs.some(j => j !== job && j.conclusion !== "success")) {
    return "No unassigned Mac job to recover";
  }

  // Only use numeric IDs with our own repository's API. Never follow a URL
  // or interpolate a branch name supplied by the triggering workflow.
  const check = job.check_run_url?.match(/\/check-runs\/(\d+)$/)?.[1];
  if (!check || !Number.isSafeInteger(job.id)) return "Missing job or check ID";
  const unassigned = await anyPage(request, `check-runs/${check}/annotations`,
    n => n.annotation_level === "failure" && n.message.includes(noRunner));
  if (!unassigned) return "GitHub did not report a runner acquisition failure";

  const run = await request(`actions/runs/${id}`);
  if (run.run_attempt !== attempt || run.conclusion !== "failure" || run.path !== source.path ||
      !/^[0-9a-f]{40}$/.test(run.head_sha)) return "Run already changed";

  if (run.event === "pull_request") {
    // workflow_run.pull_requests can be empty on forks.
    if (!run.head_repository?.id) return "Source repository unavailable";
    const current = await anyPage(request, `commits/${run.head_sha}/pulls`,
      pr => pr.state === "open" && pr.head.sha === run.head_sha &&
        pr.head.ref === run.head_branch && pr.head.repo?.id === run.head_repository.id);
    if (!current) return "Pull request closed or superseded";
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
