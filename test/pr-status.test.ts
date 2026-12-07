import assert from "node:assert/strict";
import { test } from "node:test";
import { linearKey, plan, targetStatus } from "../src/pr-status.ts";

const ev = (action: string, draft = false, merged = false) => ({ action, draft, merged });

test("a draft PR keeps the issue In Progress", () => {
  assert.equal(targetStatus(ev("opened", true)), "In Progress");
  assert.equal(targetStatus(ev("converted_to_draft", true)), "In Progress");
});

test("a PR that needs review moves the issue to In Review", () => {
  assert.equal(targetStatus(ev("opened")), "In Review");
  assert.equal(targetStatus(ev("ready_for_review")), "In Review");
  assert.equal(targetStatus(ev("review_requested")), "In Review");
  assert.equal(targetStatus(ev("reopened")), "In Review");
});

test("a review request on a draft changes nothing", () => {
  assert.equal(targetStatus(ev("review_requested", true)), null);
});

test("merged means Done, closed unmerged changes nothing", () => {
  assert.equal(targetStatus(ev("closed", false, true)), "Done");
  assert.equal(targetStatus(ev("closed")), null);
});

test("the issue key is found in branch, title or body, case-insensitive", () => {
  assert.equal(linearKey(["poc-27-dev"], "POC"), "POC-27");
  assert.equal(linearKey(["main", "", "Fixes POC-142"], "POC"), "POC-142");
  assert.equal(linearKey(["epoc-3", "no key here"], "POC"), null);
});

test("no key or no status means nothing to sync", () => {
  assert.equal(plan({ ...ev("ready_for_review"), texts: ["feature-x"] }, "POC"), null);
  assert.equal(plan({ ...ev("synchronize"), texts: ["poc-27-dev"] }, "POC"), null);
  assert.deepEqual(plan({ ...ev("ready_for_review"), texts: ["poc-27-dev"] }, "POC"), {
    identifier: "POC-27",
    status: "In Review",
  });
});
