import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine.js';

const Q = (a, b, c, d) => ({ a, b, c, d });
test('correct answer', () => assert.deepEqual(E.correctAnswer(Q(1, 2, 1, 3)), [5, 6]));
test('rules give the expected wrong answers for 3/4 + 1/6', () => {
  const want = { add_across: [4, 10], keep_larger: [4, 6], keep_smaller: [4, 4], tops_over_common: [4, 12], tops_over_product: [4, 24],
    cross_add_bottoms: [22, 10], multiply_across: [3, 24], convert_first_only: [10, 12], convert_second_only: [5, 12], additive_scaling: [18, 12] };
  for (const r of E.RULES) assert.deepEqual(r.f(Q(3, 4, 1, 6)), want[r.id], r.id);
});
for (const h of E.hypotheses().filter(h => h.predict)) test(`a perfect ${h.key} pupil is identified, predicted and has a breaking case`, () => {
  let s = E.start(), n = 0;
  while (E.verdict(s).status === 'unsure' && n < 8) { const q = E.nextQuestion(s); s = E.observe(s, q, h.predict(q)); n++; }
  assert.equal(E.verdict(s).rule, h.rule);
  if (h.rule === 'correct') return;
  const q = E.testQuestion(s);
  assert.deepEqual(E.predict(s, q), h.predict(q));
  const b = E.breakCase(s, h.rule);
  assert.ok(b, 'has a breaking case');
  assert.ok(!E.sameValue(b.out, E.correctAnswer(b.q)));
});
test('answers that fit no rule end as unknown', () => {
  let s = E.start();
  for (const [q, a] of [[Q(1, 2, 1, 3), [9, 7]], [Q(3, 4, 1, 6), [1, 11]], [Q(2, 3, 1, 4), [13, 2]], [Q(5, 6, 1, 4), [2, 17]]]) s = E.observe(s, q, a);
  assert.equal(E.verdict(s).status, 'unknown');
});
