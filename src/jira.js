// Jira fetch + normalization (night 1 wiring). @forge/api is only present
// inside Forge, so it is imported lazily; the engine stays dependency-free.

export function normalizeIssue(raw) {
  const f = raw.fields || {};
  const links = f.issuelinks || [];
  return {
    key: raw.key,
    summary: f.summary || '',
    statusCategory: f.status?.statusCategory?.key || 'new',
    priority: f.priority?.name || 'Medium',
    assignee: f.assignee?.displayName || null,
    storyPoints: f.customfield_10016 ?? f.customfield_10028 ?? null,
    created: f.created,
    updated: f.updated,
    duedate: f.duedate || null,
    resolved: f.resolutiondate || null,
    blockedBy: links.filter((l) => l.type?.name === 'Blocks' && l.inwardIssue)
      .map((l) => l.inwardIssue.key),
    blocks: links.filter((l) => l.type?.name === 'Blocks' && l.outwardIssue)
      .map((l) => l.outwardIssue.key),
    lastComment: f.comment?.comments?.at(-1)?.body?.content
      ?.flatMap((b) => b.content || []).map((c) => c.text || '').join(' ') || null,
  };
}

export async function fetchProjectIssues(projectKey) {
  const { default: api, route } = await import('@forge/api');
  const jql = `project = ${projectKey} ORDER BY updated DESC`;
  const res = await api.asApp().requestJira(
    route`/rest/api/3/search?jql=${jql}&maxResults=100&fields=summary,status,priority,assignee,created,updated,duedate,resolutiondate,issuelinks,comment,customfield_10016,customfield_10028`,
  );
  const data = await res.json();
  return (data.issues || []).map(normalizeIssue);
}
