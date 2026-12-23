import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreIssue, auditSprint } from '../src/core/score.js';
import { findBlockerChains } from '../src/core/chains.js';
import { standupBrief, handoffPack } from '../src/core/brief.js';

const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/sprint.json', import.meta.url), 'utf8'),
);
const now = Date.parse(fixture.now);
const issues = fixture.issues;
const byKey = new Map(issues.map((i) => [i.key, i]));

test('done issues score zero', () => {
  assert.equal(scoreIssue(byKey.get('SENT-6'), now).score, 0);
});

test('healthy fresh issue scores low with no false alarms', () => {
  const s = scoreIssue(byKey.get('SENT-5'), now);
  assert.ok(s.score < 15, `score ${s.score}`);
  assert.equal(s.level, 'healthy');
});

test('worst issue is critical and explains itself', () => {
  const audit = auditSprint(issues, now);
  const top = audit.topRisks[0];
  assert.ok(top.score >= 60, `top score ${top.score}`);
  assert.ok(top.reasons.length >= 3);
  assert.equal(audit.total, 24);
  assert.equal(audit.counts.done, 4);
  assert.ok(audit.healthScore >= 0 && audit.healthScore <= 100);
});

test('scoring is deterministic', () => {
  assert.deepEqual(auditSprint(issues, now), auditSprint(issues, now));
});

test('blocker chain SENT-4 -> SENT-3 -> SENT-2 -> SENT-1 found', () => {
  const { longestChain, topRoot } = findBlockerChains(issues);
  assert.deepEqual(longestChain, ['SENT-4', 'SENT-3', 'SENT-2', 'SENT-1']);
  // SENT-1 unlocks SENT-2, SENT-3, SENT-4, SENT-15 = 4
  assert.equal(topRoot.key, 'SENT-1');
  assert.equal(topRoot.unlocks, 4);
});

test('cycles do not hang the chain analysis', () => {
  const cyclic = [
    { ...byKey.get('SENT-1'), key: 'A', blockedBy: ['B'], blocks: ['B'] },
    { ...byKey.get('SENT-2'), key: 'B', blockedBy: ['A'], blocks: ['A'] },
  ];
  const result = findBlockerChains(cyclic);
  assert.ok(result.chainLength <= 2);
});

test('standup brief has all four sections with real keys', () => {
  const brief = standupBrief(issues, now);
  for (const h of ['Completed in the last 24h', 'Moving today',
    'Stuck > 3 days', 'Decisions needed from lead']) {
    assert.ok(brief.includes(h), h);
  }
  assert.ok(brief.includes('SENT-6')); // completed yesterday
  assert.ok(brief.includes('SENT-22')); // stuck
});

test('handoff pack names risk, related issues and next step', () => {
  const pack = handoffPack(byKey.get('SENT-3'), issues, now);
  assert.ok(pack.includes('SENT-2'));
  assert.ok(pack.includes('Unblock first'));
  assert.ok(/Risk: \d+\/100/.test(pack));
});
