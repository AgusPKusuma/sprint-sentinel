// Standup brief + handoff pack formatting — pure text builders.
import { scoreIssue } from './score.js';

const DAY = 86400000;
const line = (i) => `- ${i.key} ${i.summary}${i.assignee ? ` (@${i.assignee})` : ''}`;

export function standupBrief(issues, now = Date.now()) {
  const openKeys = new Set(
    issues.filter((i) => i.statusCategory !== 'done').map((i) => i.key),
  );
  const doneRecently = issues.filter(
    (i) => i.statusCategory === 'done' && i.resolved
      && now - Date.parse(i.resolved) <= DAY,
  );
  const moving = issues.filter(
    (i) => i.statusCategory === 'indeterminate'
      && now - Date.parse(i.updated) <= DAY,
  );
  const stuck = issues.filter(
    (i) => i.statusCategory !== 'done'
      && now - Date.parse(i.updated) > 3 * DAY,
  );
  const decisions = issues.filter(
    (i) => i.statusCategory !== 'done' && (
      (!i.assignee && ['Highest', 'High'].includes(i.priority))
      || (i.duedate && Date.parse(i.duedate) < now)
    ),
  );
  const section = (title, list) =>
    [`## ${title} (${list.length})`, ...(list.length ? list.map(line) : ['- none']), ''];
  return [
    `# Standup brief — ${new Date(now).toISOString().slice(0, 10)}`, '',
    ...section('Completed in the last 24h', doneRecently),
    ...section('Moving today', moving),
    ...section('Stuck > 3 days', stuck),
    ...section('Decisions needed from lead', decisions),
  ].join('\n');
}

export function handoffPack(issue, issues, now = Date.now()) {
  const byKey = new Map(issues.map((i) => [i.key, i]));
  const openKeys = new Set(
    issues.filter((i) => i.statusCategory !== 'done').map((i) => i.key),
  );
  const risk = scoreIssue(issue, now, openKeys);
  const related = [...(issue.blockedBy || []), ...(issue.blocks || [])]
    .map((k) => byKey.get(k)).filter(Boolean);
  const next = risk.level === 'done' ? 'Nothing — issue is completed.'
    : (issue.blockedBy || []).some((k) => openKeys.has(k))
      ? `Unblock first: chase ${(issue.blockedBy).filter((k) => openKeys.has(k)).join(', ')}.`
      : !issue.assignee ? 'Assign an owner before anything else.'
      : 'Pick up where the last update left off; confirm estimate and due date.';
  return [
    `# Handoff: ${issue.key} ${issue.summary}`, '',
    `- Status: ${issue.statusCategory} | Priority: ${issue.priority}`,
    `- Assignee: ${issue.assignee || 'unassigned'} | Points: ${issue.storyPoints ?? 'unestimated'}`,
    `- Due: ${issue.duedate || 'not set'} | Last update: ${issue.updated}`,
    `- Risk: ${risk.score}/100 (${risk.level}) — ${risk.reasons.join('; ')}`, '',
    '## Related issues',
    ...(related.length ? related.map(line) : ['- none']), '',
    '## Last comment',
    issue.lastComment || '(no comments)', '',
    '## Suggested next step', next, '',
  ].join('\n');
}
