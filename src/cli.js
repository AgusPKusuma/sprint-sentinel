// Local fixture demo — same engine the Forge actions call. No account needed.
import { readFileSync } from 'node:fs';
import { auditSprint } from './core/score.js';
import { findBlockerChains } from './core/chains.js';
import { standupBrief } from './core/brief.js';

const fixture = JSON.parse(
  readFileSync(new URL('../test/fixtures/sprint.json', import.meta.url), 'utf8'),
);
const now = Date.parse(fixture.now);
const audit = auditSprint(fixture.issues, now);
console.log(`Sprint health: ${audit.healthScore}/100`,
  `(${audit.active} active, ${audit.counts.critical} critical)`);
for (const r of audit.topRisks) {
  console.log(`  ${r.key} [${r.score}] ${r.summary}\n    ${r.reasons.join('; ')}`);
}
const chains = findBlockerChains(fixture.issues);
console.log(`Longest blocker chain: ${chains.longestChain.join(' -> ')}`);
console.log(`Top root: ${chains.topRoot.key} unlocks ${chains.topRoot.unlocks} issues`);
console.log('\n' + standupBrief(fixture.issues, now));
