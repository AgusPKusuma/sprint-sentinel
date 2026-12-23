# Sprint Sentinel

Deterministic sprint-risk radar for Jira, exposed to AI agents as an
Atlassian MCP server (Forge `rovo:mcp`). Built for Atlassian Codegeist 2026 —
Software Teams category, Best app with Atlassian MCP bonus.

Sprints fail quietly: stale issues, blocker chains, unassigned high-priority
work, overdue due dates. Jira shows lists; Sentinel computes which issue
blows up first, and explains every score.

## MCP tools (all read-only)

| Tool | What it returns |
|---|---|
| `audit_sprint(projectKey)` | Risk score 0–100 per active issue + sprint health + top 5 risks with reasons |
| `find_blocker_chains(projectKey)` | Longest blocker chain + root issue unlocking the most work |
| `standup_brief(projectKey)` | Completed / moving / stuck >3d / decisions needed |
| `handoff_pack(issueKey)` | One-issue handoff: risk, links, last comment, next step |

Plus a Jira issue panel showing the open issue's risk score and reasons.

## Design choices

- **Pure deterministic engine** (`src/core/`, zero dependencies): same input,
  same score, every reason itemized. No LLM calls, no paid services.
- **Read-only**: `actionVerb: GET`, scope `read:jira-work` only.
- **Tested locally**: `npm test` (node:test, 24-issue fixture), `npm run demo`.

## Run locally

```bash
npm test
npm run demo
```

## Deploy (Forge)

```bash
npm i -g @forge/cli
forge login
forge site provision        # free 90-day demo site with Rovo
forge deploy
forge install --demo-site
```

Then enable sharing to get the installation link for judges.
