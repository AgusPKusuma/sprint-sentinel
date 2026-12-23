// Blocker graph analysis — pure, cycle-safe, deterministic.

export function findBlockerChains(issues) {
  const byKey = new Map(issues.map((i) => [i.key, i]));
  const open = (k) => byKey.has(k) && byKey.get(k).statusCategory !== 'done';

  // dependents[x] = open issues waiting (directly) on x
  const dependents = new Map();
  for (const issue of issues) {
    if (!open(issue.key)) continue;
    for (const blocker of issue.blockedBy || []) {
      if (!open(blocker)) continue;
      if (!dependents.has(blocker)) dependents.set(blocker, []);
      dependents.get(blocker).push(issue.key);
    }
  }

  // Transitive unlock count per root candidate (memoized DFS, cycle-safe).
  const unlockMemo = new Map();
  const unlockCount = (key, seen = new Set()) => {
    if (unlockMemo.has(key) && seen.size === 0) return unlockMemo.get(key);
    if (seen.has(key)) return 0;
    seen.add(key);
    let n = 0;
    for (const dep of dependents.get(key) || []) {
      n += 1 + unlockCount(dep, seen);
    }
    seen.delete(key);
    if (seen.size === 0) unlockMemo.set(key, n);
    return n;
  };

  // Longest chain: DFS over blockedBy edges from each open issue.
  let longest = [];
  const visit = (key, path, seen) => {
    if (path.length > longest.length) longest = [...path];
    for (const blocker of byKey.get(key).blockedBy || []) {
      if (!open(blocker) || seen.has(blocker)) continue;
      seen.add(blocker);
      path.push(blocker);
      visit(blocker, path, seen);
      path.pop();
      seen.delete(blocker);
    }
  };
  for (const issue of issues) {
    if (open(issue.key)) visit(issue.key, [issue.key], new Set([issue.key]));
  }

  const roots = [...dependents.keys()]
    .map((key) => ({
      key,
      summary: byKey.get(key).summary,
      directDependents: (dependents.get(key) || []).length,
      unlocks: unlockCount(key),
    }))
    .sort((a, b) => b.unlocks - a.unlocks || a.key.localeCompare(b.key));

  return {
    longestChain: longest, // leaf -> ... -> root blocker
    chainLength: longest.length,
    roots,
    topRoot: roots[0] || null,
  };
}
