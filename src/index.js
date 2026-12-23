// Forge entry: 4 MCP action handlers + issue panel resolver.
// All read-only, deterministic, no LLM calls.
import { auditSprint as audit } from './core/score.js';
import { findBlockerChains as chains } from './core/chains.js';
import { standupBrief as brief, handoffPack as pack } from './core/brief.js';
import { fetchProjectIssues } from './jira.js';

export async function auditSprint({ projectKey }) {
  return audit(await fetchProjectIssues(projectKey));
}
export async function findBlockerChains({ projectKey }) {
  return chains(await fetchProjectIssues(projectKey));
}
export async function standupBrief({ projectKey }) {
  return { brief: brief(await fetchProjectIssues(projectKey)) };
}
export async function handoffPack({ issueKey }) {
  const projectKey = issueKey.split('-')[0];
  const issues = await fetchProjectIssues(projectKey);
  const issue = issues.find((i) => i.key === issueKey);
  if (!issue) return { error: `Issue ${issueKey} not found` };
  return { pack: pack(issue, issues) };
}
export async function panel(req) {
  const issueKey = req?.context?.extension?.issue?.key;
  if (!issueKey) return { error: 'No issue in context' };
  return handoffPack({ issueKey });
}
