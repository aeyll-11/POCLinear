# linear-github-poc

Every open Linear issue labeled `Feature` gets three sub-issues: `Dev: <title>` (`type:dev`), `Doc: <title>` (`type:doc`) and `QA: <title>` (`type:qa`). Sub-features nest to any depth, and each one gets its own Dev, Doc and QA.

Dev, Doc and QA issues are leaves. They never get children, so the automation cannot loop. It only creates leaves, never features.

Only Dev issues reach GitHub: an agent turns each one into a branch and a PR. Doc and QA stay in Linear and are done by people.

## How it runs

A GitHub Actions cron (`.github/workflows/reconcile.yml`) runs `npm run reconcile` every 5 minutes. The run is idempotent: it creates only the children that are missing, so a second run changes nothing. A sub-issue that someone canceled still counts as present and is not recreated.

## Setup

```bash
gh secret set LINEAR_API_KEY          # Linear → Settings → Security & access → Personal API keys
gh variable set LINEAR_TEAM_KEY --body POC
gh workflow run reconcile.yml
```

Locally:

```bash
LINEAR_API_KEY=... LINEAR_TEAM_KEY=POC npm run reconcile:dry
npm test
```

## Issue to PR

Turn on Linear's GitHub integration for this repo (Linear → Settings → Integrations → GitHub). Only `type:dev` issues get a branch. A branch or PR that names the Dev issue key, such as `poc-14-add-login` or `Fixes POC-14`, links the PR. Linear then moves the issue to In Progress, In Review, and Done when the PR merges.

## Sub-tasks of a Dev issue

A Dev issue can have its own sub-issues, such as POC-34 under POC-31. Each one gets a branch off the parent's branch and a PR into that branch, not into `main`. The sync works the same way for PRs into any base branch: draft → In Progress, ready → In Review, merged into the parent branch → Done.

Name only the sub-issue's key in a sub-task PR's branch, title and body. Linear's own GitHub integration links a PR to every issue key it finds. A sub-task PR titled "POC-34 (part of POC-31)" also moves POC-31 when it changes state.
