import { readFileSync } from "node:fs";
import { linearClient } from "./linear.ts";
import { plan } from "./pr-status.ts";

const apiKey = process.env.LINEAR_API_KEY;
const teamKey = process.env.LINEAR_TEAM_KEY;
const eventPath = process.env.GITHUB_EVENT_PATH;

if (!apiKey || !teamKey || !eventPath) {
  console.error("Set LINEAR_API_KEY, LINEAR_TEAM_KEY and GITHUB_EVENT_PATH.");
  process.exit(1);
}

const payload = JSON.parse(readFileSync(eventPath, "utf8"));
const pr = payload.pull_request;
const target = plan(
  {
    action: payload.action,
    draft: Boolean(pr.draft),
    merged: Boolean(pr.merged),
    texts: [pr.head.ref, pr.title, pr.body ?? ""],
  },
  teamKey,
);

if (!target) {
  console.log(`PR #${pr.number} ${payload.action}: nothing to sync.`);
  process.exit(0);
}

const from = await linearClient(apiKey).setStatus(target.identifier, target.status);
console.log(`PR #${pr.number} ${payload.action}: ${target.identifier} ${from} -> ${target.status}`);
