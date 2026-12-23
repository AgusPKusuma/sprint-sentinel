// Sprint Sentinel — pure deterministic risk scoring engine. No I/O, no deps.
// Input issue shape (normalized from Jira REST):
// { key, summary, statusCategory: 'new'|'indeterminate'|'done', priority,
//   assignee: string|null, storyPoints: number|null, created, updated,
//   duedate: string|null, blockedBy: string[], blocks: string[] }

const DAY = 86400000;
const daysBetween = (a, b) => Math.floor((b - a) / DAY);

export function scoreIssue(issue, now = Date.now(), openKeys = null) {
  if (issue.statusCategory === 'done') {
    return { key: issue.key, score: 0, level: 'done', reasons: ['completed'] };
  }
  let score = 0;
  const reasons = [];
  const add = (pts, why) => { score += pts; reasons.push(`${why} (+${pts})`); };

  const openBlockers = (issue.blockedBy || []).filter(
    (k) => !openKeys || openKeys.has(k),
  );
  if (openBlockers.length) {
    add(Math.min(35, 25 + 5 * (openBlockers.length - 1)),
      `blocked by ${openBlockers.join(', ')}`);
  }

  const staleDays = daysBetween(Date.parse(issue.updated), now);
  if (staleDays > 7) add(20, `no update for ${staleDays} days`);
  else if (staleDays > 3) add(12, `no update for ${staleDays} days`);
  else if (staleDays > 1) add(5, `no update for ${staleDays} days`);

  if (!issue.assignee) add(15, 'no assignee');

  if (issue.duedate) {
    const dueIn = daysBetween(now, Date.parse(issue.duedate));
    if (dueIn < 0) add(20, `overdue by ${-dueIn} day(s)`);
    else if (dueIn <= 2) add(10, `due in ${dueIn} day(s), not done`);
  }

  const high = ['Highest', 'High'].includes(issue.priority);
  if (high && staleDays > 3) add(10, `${issue.priority} priority but stale`);

  if (issue.storyPoints == null) add(8, 'no story point estimate');

  const ageDays = daysBetween(Date.parse(issue.created), now);
  if (ageDays > 30) add(10, `open for ${ageDays} days`);
  else if (ageDays > 14) add(5, `open for ${ageDays} days`);

  score = Math.min(100, score);
  const level = score >= 60 ? 'critical' : score >= 35 ? 'at-risk'
    : score >= 15 ? 'watch' : 'healthy';
  if (!reasons.length) reasons.push('no risk signals');
  return { key: issue.key, summary: issue.summary, score, level, reasons };
}

export function auditSprint(issues, now = Date.now()) {
  const openKeys = new Set(
    issues.filter((i) => i.statusCategory !== 'done').map((i) => i.key),
  );
  const scored = issues
    .map((i) => scoreIssue(i, now, openKeys))
    .sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));
  const active = scored.filter((s) => s.level !== 'done');
  const counts = { critical: 0, 'at-risk': 0, watch: 0, healthy: 0, done: 0 };
  for (const s of scored) counts[s.level]++;
  const avgRisk = active.length
    ? Math.round(active.reduce((n, s) => n + s.score, 0) / active.length)
    : 0;
  return {
    generatedAt: new Date(now).toISOString(),
    total: issues.length,
    active: active.length,
    healthScore: 100 - avgRisk,
    counts,
    topRisks: active.slice(0, 5),
    scored,
  };
}
