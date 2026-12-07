# linear-github-poc

Every open Linear issue labeled `Feature` gets two sub-issues, `QA: <title>` (`type:qa`) and `Doc: <title>` (`type:doc`). Sub-features nest to any depth, and each one gets its own QA and Doc.

QA and Doc issues are leaves. They never get children, so the automation cannot loop. It only creates leaves, never features.

## How it runs

A GitHub Actions cron (`.github/workflows/reconcile.yml`) runs `npm run reconcile` every 5 minutes. The run is idempotent: it creates only the children that are missing, so a second run changes nothing. A sub-issue that someone canceled still counts as present and is not recreated.

## Setup

```bash
gh secret set LINEAR_API_KEY          # Linear → Settings → Security & access → Personal API keys
gh variable set LINEAR_TEAM_KEY --body TES
gh workflow run reconcile.yml
```

Locally:

```bash
LINEAR_API_KEY=... LINEAR_TEAM_KEY=TES npm run reconcile:dry
npm test
```

## Issue to PR

Turn on Linear's GitHub integration for this repo (Linear → Settings → Integrations → GitHub). A branch or PR that names the issue key, such as `tes-12-add-login` or `Fixes TES-12`, links the PR. Linear then moves the issue to In Progress, In Review, and Done when the PR merges.
