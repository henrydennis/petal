import assert from "node:assert/strict";
import test from "node:test";
import { retryMac } from "./retry-macos.mjs";

// The completed run fails, but its unassigned job is marked cancelled.
function fixture() {
  const sha = "a".repeat(40);
  const run = {
    id: 42, run_attempt: 2, path: ".github/workflows/ci.yml", conclusion: "failure",
    event: "pull_request", head_branch: "fix", head_sha: sha, head_repository: { id: 7 },
    pull_requests: [],
  };
  const job = {
    id: 81, name: "test", conclusion: "cancelled", labels: ["macos-15"],
    runner_id: 0, runner_name: "", steps: [], check_run_url: "https://api.github.com/repos/a/b/check-runs/93",
  };
  const pr = { state: "open", head: { sha, ref: "fix", repo: { id: 7 } } };
  const notes = [{
    annotation_level: "failure",
    message: "The job was not acquired by Runner of type hosted even after multiple attempts",
  }];
  return { run, current: { ...run }, job, pr, notes, main: { sha },
    jobs: [{ name: "checks", conclusion: "success" }, job] };
}

async function replay(f) {
  const writes = [];
  const prs = f.prs ?? [f.pr];
  const responses = new Map([
    [`actions/runs/42/attempts/${f.run.run_attempt}/jobs`, { jobs: f.jobs }],
    ["check-runs/93/annotations?per_page=100&page=1", f.notes.slice(0, 100)],
    ["check-runs/93/annotations?per_page=100&page=2", f.notes.slice(100, 200)],
    ["actions/runs/42", f.current],
    [`commits/${f.run.head_sha}/pulls?per_page=100&page=1`, prs.slice(0, 100)],
    [`commits/${f.run.head_sha}/pulls?per_page=100&page=2`, prs.slice(100, 200)],
    ["commits/main", f.main],
  ]);
  await retryMac(f.run, async (path, method = "GET") => {
    if (method === "POST") return writes.push(path);
    assert.ok(responses.has(path), `Unexpected request to ${path}`);
    return responses.get(path);
  });
  return writes;
}

test("a current fork PR can recover even with no pull requests in the event", async () => {
  const f = fixture();
  f.jobs = [f.job]; // A rerun may have only the Mac job.
  f.run.run_attempt = f.current.run_attempt = 3;
  assert.deepEqual(await replay(f), ["actions/jobs/81/rerun"]);
});

test("main only requeues the unassigned job, and only for the latest push", async () => {
  const f = fixture();
  Object.assign(f.current, { event: "push", head_branch: "main" });
  assert.deepEqual(await replay(f), ["actions/jobs/81/rerun"]);
  f.main.sha = "b".repeat(40);
  assert.deepEqual(await replay(f), []);
});

test("a capacity failure after a full page of notices still requeues the Mac", async () => {
  const f = fixture();
  const capacity = f.notes[0];
  f.notes = Array(100).fill({ annotation_level: "notice", message: "Waiting for a runner" });
  assert.deepEqual(await replay(f), []);
  f.notes.push(capacity);
  assert.deepEqual(await replay(f), ["actions/jobs/81/rerun"]);
});

test("the current PR can appear after a page of closed PRs for the same commit", async () => {
  const f = fixture();
  f.prs = Array(100).fill({ state: "closed" });
  f.prs.push(f.pr);
  assert.deepEqual(await replay(f), ["actions/jobs/81/rerun"]);
});

for (const [reason, change] of Object.entries({
  "attempt limit": f => { f.run.run_attempt = f.current.run_attempt = 4; },
  "manual cancellation": f => { f.run.conclusion = "cancelled"; },
  "different workflow": f => { f.run.path = ".github/workflows/other.yml"; },
  "manual dispatch": f => { f.current.event = "workflow_dispatch"; },
  "real test failure": f => { f.job.conclusion = "failure"; },
  "assigned runner": f => { f.job.runner_id = 123; },
  "steps executed": f => { f.job.steps.push({ name: "Checkout" }); },
  "missing capacity annotation": f => { f.notes = []; },
  "unrelated cancellation": f => { f.notes[0].message = "The operation was canceled."; },
  "wrong platform": f => { f.job.labels = ["ubuntu-24.04-arm"]; },
  "failed Linux job": f => { f.jobs[0].conclusion = "failure"; },
  "rerun already requested": f => { f.current.run_attempt++; },
  "closed PR": f => { f.pr.state = "closed"; },
  "updated PR": f => { f.pr.head.sha = "c".repeat(40); },
  "different fork": f => { f.pr.head.repo.id++; },
  "deleted fork": f => { f.current.head_repository = f.pr.head.repo = null; },
})) {
  test(`no retry for ${reason}`, async () => {
    const f = fixture();
    change(f);
    assert.deepEqual(await replay(f), []);
  });
}
