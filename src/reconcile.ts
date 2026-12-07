import { linearClient } from "./linear.ts";
import { plan } from "./plan.ts";

const apiKey = process.env.LINEAR_API_KEY;
const teamKey = process.env.LINEAR_TEAM_KEY;
const dryRun = process.argv.includes("--dry-run");

if (!apiKey || !teamKey) {
  console.error("Set LINEAR_API_KEY and LINEAR_TEAM_KEY.");
  process.exit(1);
}

const linear = linearClient(apiKey);

if (process.argv.includes("--diagnose")) {
  console.log(JSON.stringify(await linear.diagnose(teamKey), null, 2));
  process.exit(0);
}
const features = await linear.openFeatures(teamKey);
const todo = plan(features);
console.log(`${features.length} open features in ${teamKey}, ${todo.length} children missing.`);

if (todo.length === 0 || dryRun) {
  for (const c of todo) console.log(`would create ${c.title} under ${c.parentIdentifier}`);
  process.exit(0);
}

const labelIds = await linear.leafLabelIds(todo[0].teamId);
for (const child of todo) {
  const identifier = await linear.createChild({
    teamId: child.teamId,
    parentId: child.parentId,
    title: child.title,
    labelId: labelIds[child.leaf],
    description: `Created automatically for ${child.parentIdentifier}.`,
  });
  console.log(`created ${identifier} ${child.title} under ${child.parentIdentifier}`);
}
