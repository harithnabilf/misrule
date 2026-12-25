// Misrule engine: works out which rule a pupil is using to add two fractions.
// No AI model and no network. Everything here can be traced by hand.

export const gcd = (x, y) => (y ? gcd(y, x % y) : Math.abs(x));
export const lcm = (x, y) => (x * y) / gcd(x, y);
export const reduce = ([n, d]) => { const g = gcd(n, d) || 1; return [n / g, d / g]; };
export const sameValue = (p, q) => p[0] * q[1] === q[0] * p[1];
const sameForm = (p, q) => p[0] === q[0] && p[1] === q[1];
export const value = ([n, d]) => n / d;

export const correctAnswer = ({ a, b, c, d }) => { const L = lcm(b, d); return [a * (L / b) + c * (L / d), L]; };

// `gate: true` marks rules that also go wrong when the bottoms already match.
// Those get two variants: "always" and "only when the bottoms differ".
export const RULES = [
  { id: 'add_across', gate: true, name: 'Add the tops, add the bottoms',
    says: 'You add the two top numbers, then add the two bottom numbers.',
    feels: 'It treats a fraction as two separate whole numbers, and adding whole numbers has always worked.',
    f: ({ a, b, c, d }) => [a + c, b + d] },
  { id: 'keep_larger', name: 'Add the tops, keep the bigger bottom',
    says: 'You add the two top numbers and keep whichever bottom number is bigger.',
    feels: 'You know the bottoms should not be added, so you pick one of them.',
    f: ({ a, b, c, d }) => [a + c, Math.max(b, d)] },
  { id: 'keep_smaller', name: 'Add the tops, keep the smaller bottom',
    says: 'You add the two top numbers and keep whichever bottom number is smaller.',
    feels: 'You know the bottoms should not be added, so you pick one of them.',
    f: ({ a, b, c, d }) => [a + c, Math.min(b, d)] },
  { id: 'tops_over_common', name: 'Change the bottoms, forget the tops',
    says: 'You find a common bottom number, but add the old top numbers without changing them.',
    feels: 'Finding the common bottom is the part everyone talks about, so it feels like the whole job.',
    f: ({ a, b, c, d }) => [a + c, lcm(b, d)] },
  { id: 'tops_over_product', gate: true, name: 'Add the tops, multiply the bottoms',
    says: 'You add the two top numbers and multiply the two bottom numbers.',
    feels: 'Multiplying the bottoms is a real step in the right method. The tops just never got their turn.',
    f: ({ a, b, c, d }) => [a + c, b * d] },
  { id: 'cross_add_bottoms', gate: true, name: 'Cross-multiply, then add the bottoms',
    says: 'You cross-multiply to get the top, which is right, then add the bottom numbers.',
    feels: 'The top is done properly. The bottom borrows the plus sign from the question.',
    f: ({ a, b, c, d }) => [a * d + c * b, b + d] },
  { id: 'multiply_across', gate: true, name: 'Multiply straight across',
    says: 'You multiply the tops and multiply the bottoms, as if the sign were a times.',
    feels: 'That is exactly how you multiply fractions, and the two methods are easy to swap.',
    f: ({ a, b, c, d }) => [a * c, b * d] },
  { id: 'convert_first_only', name: 'Change only the first fraction',
    says: 'You rewrite the first fraction with the new bottom number but leave the second top number as it was.',
    feels: 'Two changes are needed and it is easy to stop after one.',
    f: ({ a, b, c, d }) => { const L = lcm(b, d); return [a * (L / b) + c, L]; } },
  { id: 'convert_second_only', name: 'Change only the second fraction',
    says: 'You rewrite the second fraction with the new bottom number but leave the first top number as it was.',
    feels: 'Two changes are needed and it is easy to do just one of them.',
    f: ({ a, b, c, d }) => { const L = lcm(b, d); return [a + c * (L / d), L]; } },
  { id: 'additive_scaling', name: 'Add the same amount to top and bottom',
    says: 'To change a bottom number you add to it, and you add the same amount to the top.',
    feels: 'Doing the same thing to the top and bottom sounds fair, but it only works for multiplying.',
    f: ({ a, b, c, d }) => { const L = lcm(b, d); return [a + (L - b) + c + (L - d), L]; } },
];
export const ruleById = Object.fromEntries(RULES.map(r => [r.id, r]));

// ---- Hypotheses -----------------------------------------------------------
const SLIP = 0.08;          // chance of a careless slip on any one question
const GUESS = 1 / 30;       // chance of any particular answer when no known rule applies
const PRIOR = { correct: 0.16, unknown: 0.10, add_across: 0.16 }; // the other nine rules share the rest

export function hypotheses() {
  const rest = (1 - PRIOR.correct - PRIOR.unknown - PRIOR.add_across) / (RULES.length - 1);
  const hs = [
    { key: 'correct', rule: 'correct', p: PRIOR.correct, predict: correctAnswer },
    { key: 'unknown', rule: 'unknown', p: PRIOR.unknown, predict: null },
  ];
  for (const r of RULES) {
    const p = PRIOR[r.id] ?? rest;
    if (!r.gate) { hs.push({ key: r.id, rule: r.id, p, predict: r.f }); continue; }
    hs.push({ key: r.id + ':always', rule: r.id, always: true, p: p / 2, predict: r.f });
    hs.push({ key: r.id + ':unlike', rule: r.id, always: false, p: p / 2, predict: q => (q.b === q.d ? correctAnswer(q) : r.f(q)) });
  }
  return hs;
}

// P(answer | hypothesis)
export function likelihood(h, q, ans) {
  if (!h.predict) return GUESS;
  const want = h.predict(q);
  if (sameForm(want, ans)) return h.rule === 'correct' ? 1 - SLIP : (1 - SLIP) * 0.85;
  if (sameValue(want, ans)) return h.rule === 'correct' ? 1 - SLIP : (1 - SLIP) * 0.15; // simplified or rescaled
  if (want[1] === ans[1] && Math.abs(want[0] - ans[0]) <= 2) return SLIP * 0.15;        // near miss on the top
  return SLIP / 30;
}

export function start() { return { hs: hypotheses(), history: [] }; }

export function observe(state, q, ans) {
  const hs = state.hs.map(h => ({ ...h, p: h.p * likelihood(h, q, ans) }));
  const z = hs.reduce((s, h) => s + h.p, 0);
  hs.forEach(h => { h.p /= z; });
  return { hs, history: [...state.history, { q, ans }] };
}

// Belief per rule, variants added together, highest first.
export function beliefs(state) {
  const m = new Map();
  for (const h of state.hs) m.set(h.rule, (m.get(h.rule) || 0) + h.p);
  return [...m].map(([rule, p]) => ({ rule, p })).sort((x, y) => y.p - x.p);
}
const topHypothesis = (state, rule) => state.hs.filter(h => h.rule === rule).sort((x, y) => y.p - x.p)[0];

export const SURE = 0.9;
export function verdict(state) {
  const [top] = beliefs(state);
  if (top.p < SURE || state.history.length < 2) return { status: 'unsure', ...top };
  if (top.rule === 'unknown') return { status: 'unknown', ...top };
  if (top.rule === 'correct') return { status: 'correct', ...top };
  return { status: 'misrule', ...top };
}

export function predict(state, q) {
  const [top] = beliefs(state).filter(x => x.rule !== 'unknown');
  return topHypothesis(state, top.rule).predict(q);
}

// ---- Choosing questions ---------------------------------------------------
export const POOL = [
  [1, 2, 1, 3], [1, 4, 1, 6], [2, 3, 1, 6], [3, 4, 1, 6], [1, 2, 2, 5], [2, 3, 1, 4], [3, 8, 1, 4], [2, 5, 1, 5],
  [1, 6, 4, 9], [5, 6, 1, 4], [3, 4, 2, 3], [1, 3, 3, 5], [2, 9, 1, 6], [3, 10, 1, 4], [5, 8, 1, 6], [3, 7, 2, 7],
  [1, 2, 3, 8], [2, 3, 4, 9], [3, 5, 1, 2], [1, 8, 5, 6], [4, 5, 1, 10], [5, 12, 1, 8], [2, 7, 1, 2], [3, 4, 3, 10],
  [1, 9, 2, 3], [7, 10, 1, 6], [3, 8, 5, 12], [4, 9, 1, 6], [1, 5, 3, 4], [5, 9, 1, 3],
].map(([a, b, c, d]) => ({ a, b, c, d }));
export const qKey = q => `${q.a}/${q.b}+${q.c}/${q.d}`;
const vKey = p => reduce(p).join('/');

// How much this question is expected to tell us: the entropy of the answers our beliefs predict.
export function information(state, q) {
  const mass = new Map(); let known = 0;
  for (const h of state.hs) if (h.predict) { const k = vKey(h.predict(q)); mass.set(k, (mass.get(k) || 0) + h.p); known += h.p; }
  let H = 0;
  for (const m of mass.values()) { const p = m / known; if (p > 0) H -= p * Math.log2(p); }
  return H;
}
export function nextQuestion(state, pool = POOL) {
  const seen = new Set(state.history.map(h => qKey(h.q)));
  let best = null, score = -1;
  for (const q of pool) { if (seen.has(qKey(q))) continue; const s = information(state, q); if (s > score + 1e-9) { best = q; score = s; } }
  return best;
}
// For the envelope: a fresh question where the suspected rule's answer matches no other rule's answer.
export function testQuestion(state, pool = POOL) {
  const [top] = beliefs(state).filter(x => x.rule !== 'unknown');
  const mine = topHypothesis(state, top.rule);
  const seen = new Set(state.history.map(h => qKey(h.q)));
  const fresh = pool.filter(q => !seen.has(qKey(q)) && q.b !== q.d);
  const clash = q => state.hs.filter(h => h.predict && h.rule !== top.rule && sameValue(h.predict(q), mine.predict(q))).length;
  return fresh.sort((x, y) => clash(x) - clash(y))[0];
}

// ---- Breaking the rule ----------------------------------------------------
// Finds a simple sum where the pupil's own rule gives an answer that can't be true.
const SIMPLE = [[1, 2, 1, 2], [1, 2, 1, 3], [1, 2, 1, 4], [1, 4, 1, 2], [1, 3, 1, 4], [1, 4, 1, 5], [1, 3, 1, 6], [1, 6, 1, 3]]
  .map(([a, b, c, d]) => ({ a, b, c, d }));
export function breakCase(state, rule) {
  const h = topHypothesis(state, rule); // use the variant this pupil actually showed
  for (const kind of ['smaller', 'whole']) for (const q of SIMPLE) {
    const out = h.predict(q), v = value(out), x = q.a / q.b, y = q.c / q.d;
    if (sameValue(out, correctAnswer(q))) continue;
    if (kind === 'smaller' && v <= Math.max(x, y) + 1e-9)
      return { q, out, kind, why: `You started with ${x >= y ? `${q.a}/${q.b}` : `${q.c}/${q.d}`} and added more. The answer can't be ${Math.abs(v - Math.max(x, y)) < 1e-9 ? 'the same size' : 'smaller'}.` };
    if (kind === 'whole' && v >= 1 - 1e-9 && x <= 0.5 && y <= 0.5 && x + y < 1)
      return { q, out, kind, why: `Neither piece is more than a half, and they aren't both halves. Together they can't make ${v > 1 + 1e-9 ? 'more than a whole' : 'a whole'}.` };
  }
  return null;
}
