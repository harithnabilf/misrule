// Evaluation of the frozen engine. Plain node, no dependencies: node eval/run.mjs
// Every random number comes from a seeded generator, so a rerun gives the same file.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import * as E from '../engine.js';

const file = name => new URL(name, import.meta.url);
const readJson = name => (existsSync(file(name)) ? JSON.parse(readFileSync(file(name), 'utf8')) : null);
const round = x => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null);
const Q = ([a, b, c, d]) => ({ a, b, c, d });

// ---- Seeded random numbers (FNV-1a hash of a text key, then mulberry32) ----
const SEED = 'misrule-2026-12-25';
function rng(key) {
  let h = 2166136261;
  for (const ch of `${SEED}|${key}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- A) Simulated pupils ---------------------------------------------------
const PER_VARIANT = 300, MAX_QUESTIONS = 7;
const SHEET = [[1, 2, 1, 3], [3, 4, 1, 6], [2, 5, 1, 5], [2, 3, 4, 9], [5, 6, 3, 8], [3, 10, 1, 4]].map(Q);
const sheetKeys = new Set(SHEET.map(E.qKey));
const WORKSHEET = [...SHEET, ...E.POOL.filter(q => !sheetKeys.has(E.qKey(q)))];

function nearMiss(ans, rand) { // top or bottom off by 1 to 3, never below 1
  for (;;) {
    const out = [...ans], i = rand() < 0.5 ? 0 : 1;
    out[i] += (1 + Math.floor(rand() * 3)) * (rand() < 0.5 ? -1 : 1);
    if (out[i] >= 1) return out;
  }
}
function shuffled(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function session(truth, slip, method, i) {
  const answers = rng(`${truth.key}|${slip}|${i}|answers`); // the same slip stream for all three methods
  const answer = q => { const a = truth.predict(q); return answers() < slip ? nearMiss(a, answers) : a; };
  const order = method === 'random' ? shuffled(E.POOL, rng(`${truth.key}|${slip}|${i}|order`)) : WORKSHEET;
  let state = E.start(), asked = 0;
  while (asked < MAX_QUESTIONS && E.verdict(state).status === 'unsure') {
    const q = method === 'adaptive' ? E.nextQuestion(state) : order[asked];
    state = E.observe(state, q, answer(q));
    asked++;
  }
  const v = E.verdict(state), isNamed = v.status === 'misrule' || v.status === 'correct';
  let hit = null;
  if (v.status === 'misrule') { const t = E.testQuestion(state); hit = E.sameValue(E.predict(state, t), answer(t)); }
  return { asked, named: isNamed && v.rule === truth.rule, wrong: isNamed && v.rule !== truth.rule, hit };
}
function simulate() {
  const truths = E.hypotheses().filter(h => h.rule !== 'unknown'), rows = [];
  for (const slip of [0, 0.1, 0.2]) for (const method of ['adaptive', 'worksheet', 'random']) {
    let n = 0, named = 0, wrong = 0, asked = 0, tests = 0, hits = 0;
    for (const t of truths) for (let i = 0; i < PER_VARIANT; i++) {
      const s = session(t, slip, method, i);
      n++; named += s.named; wrong += s.wrong; asked += s.asked;
      if (s.hit !== null) { tests++; hits += s.hit; }
    }
    rows.push({ slip, method, named: round(named / n), wrongName: round(wrong / n), unsure: round((n - named - wrong) / n),
      meanQuestions: round(asked / n), nextAnswerHit: round(hits / tests) });
  }
  return { sessionsPerCell: truths.length * PER_VARIANT, rows };
}

// ---- B) Blind pupils -------------------------------------------------------
function readLabels() { // accepts {P01: "add_across"} or [{id, label}] (also inside a "labels" key)
  let raw = readJson('blind_labels.json');
  if (!raw) return null;
  raw = raw.labels ?? raw;
  const pairs = Array.isArray(raw) ? raw.map(x => [x.id, x.label ?? x.rule]) : Object.entries(raw).map(([id, x]) => [id, x?.label ?? x]);
  return new Map(pairs.map(([id, label]) => [id, String(label).split(':')[0]]));
}
function blind() {
  const pupils = readJson('blind_set.json'), labels = readLabels();
  if (!pupils || !labels) return null;
  const known = new Set(['correct', 'outside', ...E.RULES.map(r => r.id)]);
  const c = { inLibrary: 0, named: 0, wrongRuleNamed: 0, outsideLibrary: 0, correctlyNotNamed: 0, falselyNamed: 0 }, cases = [];
  // Extra check: the same answers, but stopping at the first verdict that isn't "unsure", as in part A.
  const early = { named: 0, wrongRuleNamed: 0, correctlyNotNamed: 0, falselyNamed: 0, falselyNamedIds: [] };
  for (const p of pupils) {
    const label = labels.get(p.id);
    if (!known.has(label)) throw new Error(`No usable label for ${p.id}: ${label}`);
    let state = E.start(), first = null;
    p.answers.forEach((ans, i) => {
      state = E.observe(state, SHEET[i], ans);
      if (!first && E.verdict(state).status !== 'unsure') first = E.verdict(state);
    });
    const firstNamed = !!first && first.status !== 'unknown';
    if (label === 'outside') { early[firstNamed ? 'falselyNamed' : 'correctlyNotNamed']++; if (firstNamed) early.falselyNamedIds.push(`${p.id}:${first.rule}`); }
    else if (firstNamed) early[first.rule === label ? 'named' : 'wrongRuleNamed']++;
    const v = E.verdict(state), isNamed = v.status === 'misrule' || v.status === 'correct';
    const ok = label === 'outside' ? !isNamed : isNamed && v.rule === label;
    if (label === 'outside') { c.outsideLibrary++; c[isNamed ? 'falselyNamed' : 'correctlyNotNamed']++; }
    else { c.inLibrary++; if (ok) c.named++; else if (isNamed) c.wrongRuleNamed++; }
    cases.push({ id: p.id, label, verdict: isNamed ? v.rule : v.status, belief: round(v.p), ok, leaning: v.rule });
  }
  return { pupils: pupils.length, ...c, stopAtFirstVerdict: early, cases };
}

// ---- C) Published wrong answers --------------------------------------------
function published() {
  const items = readJson('published_errors.json');
  if (!items) return null;
  const rows = items.map(it => ({ sum: E.qKey(it), answer: it.answer.join('/'), source: it.source, url: it.url,
    rules: E.RULES.filter(r => E.sameValue(r.f(it), it.answer)).map(r => r.id) }));
  return { items: rows.length, explained: rows.filter(r => r.rules.length).length,
    explainedByOneRuleOnly: rows.filter(r => r.rules.length === 1).length, rows };
}

const results = { date: '2026-12-25', simulated: simulate(), blind: blind(), published: published() };
writeFileSync(file('results.json'), JSON.stringify(results, null, 2) + '\n');

const pct = x => (x === null ? 'n/a' : (x * 100).toFixed(1) + '%');
console.log(`Simulated pupils, ${results.simulated.sessionsPerCell} sessions per row`);
for (const r of results.simulated.rows) console.log(`  slip ${pct(r.slip).padStart(5)}  ${r.method.padEnd(9)}  right ${pct(r.named)}  wrong ${pct(r.wrongName)}  unsure ${pct(r.unsure)}  questions ${r.meanQuestions.toFixed(2)}  next answer ${pct(r.nextAnswerHit)}`);
const b = results.blind;
if (b) {
  console.log(`Blind pupils: ${b.named}/${b.inLibrary} in-library rules named, ${b.wrongRuleNamed} wrong; outside the library ${b.correctlyNotNamed}/${b.outsideLibrary} not named, ${b.falselyNamed} falsely named`);
  for (const c of b.cases) if (!c.ok) console.log(`  MISS ${c.id}: label ${c.label}, verdict ${c.verdict} (leaning ${c.leaning}, belief ${c.belief})`);
  const s = b.stopAtFirstVerdict;
  console.log(`  Stopping at the first verdict instead: ${s.named}/${b.inLibrary} named, ${s.wrongRuleNamed} wrong; outside ${s.correctlyNotNamed}/${b.outsideLibrary} not named, ${s.falselyNamed} falsely named (${s.falselyNamedIds.join(', ')})`);
} else console.log('Blind pupils: no labels file yet');
const u = results.published;
if (u) {
  console.log(`Published wrong answers: ${u.explained}/${u.items} explained, ${u.explainedByOneRuleOnly} by one rule only`);
  for (const r of u.rows) console.log(`  ${r.sum} = ${r.answer}: ${r.rules.join(', ') || 'no rule'}`);
} else console.log('Published wrong answers: file not found');
