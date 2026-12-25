import * as E from './engine.js';

const $ = s => document.querySelector(s);
const left = $('#left'), slot = $('#env-slot'), panel = $('#beliefs'), rowsEl = $('#belief-rows'), live = $('#live');
const MAX_QUESTIONS = 7, MAX_TOTAL = 10;

let S; // everything about this run

// The only way an answer gets into the engine: a question and what was typed. The secret card is never passed.
function diagnose(q, ans) { S.engine = E.observe(S.engine, q, ans); return E.verdict(S.engine); }

function fresh(card = null) {
  S = { engine: E.start(), card, q: null, sealedAnswer: null, rule: null, hit: null, retest: null, misses: 0 };
}

// ---- small pieces of markup ----
const frac = ([n, d], cls = '') => `<span class="frac ${cls}" role="img" aria-label="${n} over ${d}"><span class="n">${n}</span><span class="d">${d}</span></span>`;
const plain = ([n, d]) => `${n}/${d}`;
const sumText = q => `${q.a}/${q.b} + ${q.c}/${q.d}`;
const sum = (q, cls = '') => `${frac([q.a, q.b], cls)}<span class="op">+</span>${frac([q.c, q.d], cls)}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const labelOf = id => id === 'correct' ? 'Correct method' : id === 'unknown' ? 'No rule I know' : E.ruleById[id].name;
const pct = p => p < 0.005 ? '<1%' : p > 0.995 ? '>99%' : Math.round(p * 100) + '%';
// Some rules only show up when the bottoms differ. Say so only if this pupil's answers showed it.
const LIKE = { a: 2, b: 5, c: 1, d: 5 };
const onlyUnlike = () => !E.sameValue(E.predict(S.engine, LIKE), S.rule.f(LIKE)) && E.sameValue(E.predict(S.engine, LIKE), E.correctAnswer(LIKE));
const esc = s => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');

function stage(name, html, say = '') {
  document.body.dataset.stage = name;
  left.innerHTML = html;
  live.textContent = say;
  const f = $('#num') || $('#next');
  if (f && name !== 'start') f.focus({ preventScroll: true });
  if (name !== 'start') window.scrollTo({ top: 0 });
}

function drawBeliefs() {
  const list = E.beliefs(S.engine);
  panel.hidden = false;
  if (!rowsEl.children.length) rowsEl.innerHTML = list.map(b =>
    `<li data-rule="${b.rule}"><span class="who">${labelOf(b.rule)}</span><span class="track"><i class="bar"></i></span><span class="pc"></span></li>`).join('');
  list.forEach((b, i) => {
    const li = rowsEl.querySelector(`[data-rule="${b.rule}"]`);
    li.style.setProperty('--i', i);
    li.querySelector('.bar').style.width = Math.max(0.6, b.p * 100) + '%';
    li.querySelector('.pc').textContent = pct(b.p);
    li.classList.toggle('named', !!S.rule && b.rule === S.rule.id);
  });
}

function envelope(id) {
  return `<div class="envelope" ${id ? `id="${id}"` : 'aria-hidden="true"'}>
    <div class="env-back"></div>
    <div class="env-slip"></div>
    <svg class="env-front" viewBox="0 0 280 168" aria-hidden="true"><path class="m1" d="M0 0 L140 96 L280 0 V168 H0Z"/><path class="m2" d="M0 168 L118 81 L140 96 L162 81 L280 168Z"/><path class="ln" d="M0 168 L118 81 M280 168 L162 81"/></svg>
    <svg class="env-flap" viewBox="0 0 280 112" aria-hidden="true"><path class="m3" d="M0 0 H280 L148 106 Q140 112 132 106Z"/><circle class="btn" cx="140" cy="84" r="9"/><circle class="hole" cx="140" cy="84" r="2.5"/></svg>
    <span class="env-write">${id ? 'your next answer' : 'your next answer'}</span>
  </div>`;
}

function cardBox() {
  if (!S.card) return '';
  const r = S.card;
  return `<section id="card" aria-label="Your secret card"><p class="small">Your secret card</p><h2>${r.name}</h2><p>${r.says}</p>
    <button type="button" id="card-work" class="second">Work it out for me</button>
    <p class="small">The engine gets the question and your answer. It never gets this card.</p></section>`;
}

function soFar() {
  const h = S.engine.history;
  if (!h.length) return '';
  return `<div id="sofar"><p class="small">So far</p><ul>${h.map(x => `<li>${sumText(x.q)} = <span class="hand">${plain(x.ans)}</span></li>`).join('')}</ul></div>`;
}

function questionHtml(heading, sub) {
  const q = S.q;
  return `<h1>${heading}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}
  <form id="answer" novalidate autocomplete="off">
    <div id="question" data-q="${E.qKey(q)}" role="group" aria-label="${q.a} over ${q.b} plus ${q.c} over ${q.d}">${sum(q)}</div>
    <span class="op">=</span>
    <div class="typed"><label class="sr" for="num">Top number of your answer</label><input id="num" inputmode="numeric" maxlength="3" aria-describedby="msg">
      <label class="sr" for="den">Bottom number of your answer</label><input id="den" inputmode="numeric" maxlength="3" aria-describedby="msg"></div>
    <button id="check" type="submit" class="main">Check</button>
  </form>
  <p id="msg" role="alert"></p>`;
}

function readAnswer() {
  const n = $('#num'), d = $('#den'), msg = $('#msg');
  const bad = (el, t) => { msg.textContent = t; el.setAttribute('aria-invalid', 'true'); el.focus(); return null; };
  n.removeAttribute('aria-invalid'); d.removeAttribute('aria-invalid'); msg.textContent = '';
  if (!/^\d+$/.test(n.value.trim())) return bad(n, 'Type a whole number on top.');
  if (!/^\d+$/.test(d.value.trim())) return bad(d, 'Type a whole number on the bottom.');
  if (+d.value < 1) return bad(d, 'The bottom number has to be at least 1.');
  return [+n.value, +d.value];
}

// ---- stages ----
function showStart() {
  fresh(); slot.innerHTML = envelope(''); panel.hidden = true; rowsEl.innerHTML = '';
  stage('start', `<h1 class="promise">It works out the rule behind a wrong answer, then predicts your next one.</h1>
    <div class="example">${sum({ a: 1, b: 2, c: 1, d: 3 })}<span class="op">=</span>${frac([2, 5], 'hand')}</div>
    <p class="sub">This answer is wrong, but it isn't random. Someone added the tops and added the bottoms.</p>
    <div class="choices">
      <div><button type="button" id="start-self" class="main">Answer as yourself</button><p class="small">Add some fractions your usual way.</p></div>
      <div><button type="button" id="start-card" class="second">Play a wrong rule</button><p class="small">Already good at fractions? Draw a secret card and follow its rule.</p></div>
    </div>`);
}

function begin(card) { fresh(card); slot.innerHTML = ''; rowsEl.innerHTML = ''; drawBeliefs(); ask(); }

function ask() {
  S.q = E.nextQuestion(S.engine); S.sealedAnswer = null; slot.innerHTML = '';
  if (!S.q) return unsure();
  const n = S.engine.history.length + 1;
  stage('ask', questionHtml(`Question ${n}`, S.card ? 'Follow the rule on your card, even though it is wrong.' : 'Work it out the way you normally would.') + cardBox() + soFar(), `Question ${n}. ${sumText(S.q)}`);
}

function seal() {
  const q = E.testQuestion(S.engine);
  if (!q) return unsure();
  S.sealedAnswer = E.predict(S.engine, q); // fixed before the question goes on screen
  S.q = q;
  slot.innerHTML = `<p class="env-say">I've written down what you'll answer next.</p>` + envelope('envelope');
  stage('sealed', questionHtml('One more, with the envelope sealed', S.card ? 'Keep following your card.' : 'Work it out the same way as before.') + cardBox() + soFar(), `I've written down what you'll answer next. ${sumText(q)}`);
}

function afterAnswer(v) { // where to go once the engine has seen an answer
  const n = S.engine.history.length;
  if (v.status === 'correct') return correct();
  if (v.status === 'unknown') return unknown();
  if (v.status === 'misrule') return n < MAX_TOTAL ? seal() : unsure();
  return n < MAX_QUESTIONS ? ask() : unsure();
}

function open(ans) {
  const guess = S.sealedAnswer, suspect = E.verdict(S.engine).rule;
  S.hit = E.sameValue(guess, ans);
  diagnose(S.q, ans);
  if (S.hit) S.rule = E.ruleById[suspect]; else S.misses++;
  drawBeliefs();
  const env = $('#envelope');
  $('.env-say').remove();
  env.querySelector('.env-slip').innerHTML = `<span class="small">I wrote</span><span id="envelope-answer">${frac(guess, 'hand')}</span>`;
  env.insertAdjacentHTML('beforeend', `<strong id="verdict-stamp" class="${S.hit ? 'hit' : 'miss'}">${S.hit ? 'Called it' : 'Missed'}</strong>`);
  const line = `<div class="line">${sum(S.q)}<span class="op">=</span>${frac(ans, 'hand')}</div>`;
  if (S.hit) {
    const r = S.rule;
    stage('opened', `<h1>${plain(guess) === plain(ans) ? `You wrote ${plain(ans)}. So did I.` : `You wrote ${plain(ans)}. I wrote ${plain(guess)}, the same amount.`}</h1>${line}
      <h2 class="rule">${r.name}</h2><p>${r.says}${S.rule.gate && onlyUnlike() ? ' You only do this when the bottoms are different.' : ''}</p><p><b>Why it makes sense:</b> ${r.feels}</p>
      ${S.card ? `<p class="small">Your card said: ${S.card.name}. ${S.card.id === r.id ? 'It worked that out from your answers alone.' : 'So it named a different rule from your card.'}</p>` : ''}
      <button type="button" id="next" class="main">Test this rule</button>`, `Called it. I wrote ${plain(guess)} and you wrote ${plain(ans)}. ${r.name}. ${r.says}`);
    $('#next').onclick = breakRule;
  } else {
    stage('opened', `<h1>I got that one wrong.</h1>${line}
      <p>I expected ${plain(guess)} and you wrote ${plain(ans)}. That counts against the rule I had in mind. The list on the right shows what I think now.</p>
      <button type="button" id="next" class="main">Carry on</button>`, `Missed. I wrote ${plain(guess)} and you wrote ${plain(ans)}.`);
    $('#next').onclick = () => afterAnswer(E.verdict(S.engine));
  }
  requestAnimationFrame(() => requestAnimationFrame(() => env.classList.add('open')));
}

const wholeMark = M => `<span class="whole" style="left:${100 / M}%"><b>1 whole</b></span>`;
function breakRule() {
  slot.innerHTML = '';
  const b = E.breakCase(S.engine, S.rule.id);
  if (!b) { S.small = { a: 1, b: 2, c: 1, d: 3 }; return repair(); }
  S.small = b.q;
  const q = b.q, v = E.value(b.out), ps = [[q.a, q.b], [q.c, q.d]].sort((x, y) => E.value(y) - E.value(x));
  const M = Math.max(1, v) * 1.12, w = x => (100 * x / M).toFixed(3) + '%', big = E.value(ps[0]);
  stage('break', `<div id="breakcase"><h1>Now try your rule on something small.</h1>
    <div class="line mid">${sum(q)}<span class="op">=</span>${frac(b.out, 'hand')}<span class="small">is what your rule gives</span></div>
    <div class="ruler">
      ${wholeMark(M)}${b.kind === 'smaller' ? `<span class="had" style="left:${w(big)}"></span>` : ''}
      <p class="small">The two pieces you start with</p>
      <div class="strip"><span class="p1" style="width:${w(big)}">${frac(ps[0])}</span><span class="p2" style="width:${w(E.value(ps[1]))}">${frac(ps[1])}</span></div>
      <p class="small">What your rule says they make</p>
      <div class="strip"><span class="out" style="width:${w(v)}">${frac(b.out, 'hand')}</span><svg class="cross" viewBox="0 0 30 30" aria-label="This can't be right" role="img"><path d="M4 5 L26 26 M25 3 L5 27"/></svg></div>
    </div>
    <p class="why">${b.why}</p></div>
    <button type="button" id="next" class="main">Show me what works</button>`, `Now try your rule on something small. ${sumText(q)} gives ${plain(b.out)}. ${b.why}`);
  $('#next').onclick = repair;
}

function repair() {
  const q = S.small, L = E.lcm(q.b, q.d), n1 = q.a * (L / q.b), n2 = q.c * (L / q.d), n = n1 + n2;
  const cells = Array.from({ length: L }, (_, i) => `<span class="${i < n1 ? 'p1' : i < n ? 'p2' : 'none'}">${i < n ? i + 1 : ''}</span>`).join('');
  const same = q.b === q.d;
  stage('repair', `<div id="repair"><h1>${same ? 'These pieces are already the same size, so count them.' : 'Cut both into pieces of the same size. Then you can count them.'}</h1>
    <div class="ruler flat">
      <p class="small">The same two pieces, inside 1 whole</p>
      <div class="strip box"><span class="p1" style="width:${100 * q.a / q.b}%">${frac([q.a, q.b])}</span><span class="p2" style="width:${100 * q.c / q.d}%">${frac([q.c, q.d])}</span></div>
      <p class="small">${same ? 'Count' : 'Recut'}: every piece is ${same ? '' : 'now '}${frac([1, L], 'tiny')} of the whole</p>
      <div class="strip cells box">${cells}</div>
    </div>
    <p>${n1} piece${n1 > 1 ? 's' : ''} and ${n2} piece${n2 > 1 ? 's' : ''} make ${n}. The size of each piece stays ${frac([1, L], 'tiny')}, so the bottom number stays ${L}.</p>
    <div class="line mid">${sum(q)}<span class="op">=</span>${same ? '' : `${sum({ a: n1, b: L, c: n2, d: L })}<span class="op">=</span>`}${frac([n, L])}</div></div>
    <button type="button" id="next" class="main">Try a new one</button>`, `${sumText(q)} is ${n1}/${L} plus ${n2}/${L}, which is ${n}/${L}.`);
  $('#next').onclick = retest;
}

function retest() {
  const seen = new Set(S.engine.history.map(h => E.qKey(h.q)));
  S.q = E.POOL.filter(q => !seen.has(E.qKey(q)) && q.b !== q.d && !E.sameValue(S.rule.f(q), E.correctAnswer(q)))
    .sort((x, y) => E.lcm(x.b, x.d) - E.lcm(y.b, y.d))[0];
  stage('retest', questionHtml('A new one', S.card ? 'Put the card down and add these properly, or keep following it to see what happens.' : 'Cut both into pieces of the same size first.') + cardBox(), `A new one. ${sumText(S.q)}`);
}

const MOVES = {
  add_across: 'Ask them to shade 1/2 and 1/3 of two equal strips, then say whether 2/5 could be the total.',
  keep_larger: 'Ask what the bottom number tells you about the size of a piece, then why halves and thirds cannot share one.',
  keep_smaller: 'Ask what the bottom number tells you about the size of a piece, then why halves and thirds cannot share one.',
  tops_over_common: 'Ask them to show that 1/2 and 1/6 are different amounts, then what 1/2 becomes in sixths.',
  tops_over_product: 'Ask them to show that 1/2 and 1/6 are different amounts, then what 1/2 becomes in sixths.',
  cross_add_bottoms: 'Their top number is right. Ask what size of piece that top number is counting.',
  multiply_across: 'Put 1/2 + 1/3 beside 1/2 x 1/3 and ask which answer should be bigger than 1/2.',
  convert_first_only: 'Ask them to write both new fractions out in full before adding anything.',
  convert_second_only: 'Ask them to write both new fractions out in full before adding anything.',
  additive_scaling: 'Fold a strip to show 1/2 = 2/4, then ask whether 1/2 = 3/4 could also be true, since both have 2 added.',
};

// What the suspected rule predicts for this pupil, in the form they showed (always, or only when the bottoms differ).
const rulePredicts = q => S.engine.hs.filter(h => h.rule === S.rule.id).sort((x, y) => y.p - x.p)[0].predict(q);

function done(ans) {
  const q = S.q, r = S.rule, right = E.sameValue(ans, E.correctAnswer(q)), old = E.sameValue(ans, r.f(q));
  const says = r.says.replace(/\bYou\b/g, 'They').replace(/\byou\b/g, 'they') + (r.gate && onlyUnlike() ? ' They only do this when the bottoms are different.' : '');
  const said = right ? "That answer doesn't follow the old rule." : old ? 'That is the old rule again.' : "Not right yet, but it isn't the old rule either.";
  const more = right ? `${plain(ans)} is right.` : `${old ? 'Old habits take a few goes to change.' : ''} ${sumText(q)} is ${plain(E.correctAnswer(q))}.`;
  const hs = S.engine.history, last = hs.length - 1, count = hs.length + 1;
  const env = `Envelope: predicted ${plain(S.sealedAnswer)}, pupil wrote ${plain(hs[last].ans)}. Called it.${S.misses ? ` (${S.misses} earlier envelope${S.misses > 1 ? 's' : ''} missed.)` : ''}`;
  const after = `After seeing the rule break: ${sumText(q)}, wrote ${plain(ans)}. ${right ? 'Right.' : old ? 'The old rule again.' : 'Wrong, but not the old rule.'}`;
  const caveat = `Based on ${count} answers. Pupils do switch methods, so treat this as a lead to check.`;
  const demo = S.card ? 'Demo: someone was playing a wrong-rule card, so this is not a real pupil.' : '';
  const text = ['Note for the teacher', demo, `Rule: ${r.name}. ${says}`, 'Questions asked:', ...hs.map(h => `  ${sumText(h.q)}: wrote ${plain(h.ans)}, rule predicts ${plain(rulePredicts(h.q))}`), env, after, `Next: ${MOVES[r.id]}`, caveat].filter(Boolean).join('\n');
  stage('done', `<h1>${said}</h1><p class="sub">${more}</p>
    <article id="note"><h2>Note for the teacher</h2>${demo ? `<p class="small">${demo}</p>` : ''}
      <p><b>${r.name}.</b> ${says}</p>
      <table><thead><tr><th scope="col">Question</th><th scope="col">Wrote</th><th scope="col">Rule predicts</th></tr></thead><tbody>
      ${hs.map(h => `<tr><td>${sumText(h.q)}</td><td class="hand">${plain(h.ans)}</td><td>${plain(rulePredicts(h.q))}</td></tr>`).join('')}</tbody></table>
      <p>${env} ${after}</p><p><b>Next:</b> ${MOVES[r.id]}</p><p class="small">${caveat}</p></article>
    <div class="row"><button type="button" id="note-copy" class="second">Copy note</button><button type="button" id="next" class="main">Start again</button></div>`, `${said} ${more}`);
  $('#next').onclick = showStart;
  $('#note-copy').onclick = async e => {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove();
    }
    e.target.textContent = ok ? 'Copied' : 'Copy failed'; live.textContent = e.target.textContent;
    e.target.focus();
  };
}

function ending(name, title, body, btn, go) {
  slot.innerHTML = '';
  stage(name, `<h1>${title}</h1>${body}${soFar()}<button type="button" id="next" class="main">${btn}</button>`, title);
  $('#next').onclick = go;
}
function unknown() {
  ending('unknown', "I can't name this one.", '<p>These answers are not right, but they do not match any rule I know. Ask the pupil to talk through one of them out loud. That will tell you more than I can.</p>', 'Start again', showStart);
}
function unsure() {
  const top = E.beliefs(S.engine).slice(0, 3);
  ending('unsure', "I'm not sure enough to say.", `<p>${top[0].p < E.SURE ? `After ${S.engine.history.length} answers, no rule has passed ${E.SURE * 100}%.` : `After ${S.engine.history.length} answers, my predictions keep missing.`} The closest are:</p><ul class="suspects">${top.map(b => `<li>${labelOf(b.rule)}, ${esc(pct(b.p))}</li>`).join('')}</ul><p>Ask the pupil to talk through one answer.</p>`, 'Start again', showStart);
}
function correct() {
  ending('correct', 'You are using the correct method.', '<p>There is no wrong rule to find here. If you want to see what the app does with one, draw a secret card and follow its rule.</p>', 'Play a wrong rule', () => begin(draw()));
}
const draw = () => E.RULES[Math.floor(Math.random() * E.RULES.length)];

// ---- events ----
document.addEventListener('click', e => {
  const id = e.target.closest('button')?.id;
  if (id === 'start-self') begin(null);
  if (id === 'start-card') begin(draw());
  if (id === 'restart') showStart();
  if (id === 'card-work') { const [n, d] = S.card.f(S.q); $('#num').value = n; $('#den').value = d; $('#msg').textContent = ''; $('#check').focus(); }
});
left.addEventListener('submit', e => {
  e.preventDefault();
  const ans = readAnswer(); if (!ans) return;
  const st = document.body.dataset.stage;
  if (st === 'sealed') return open(ans);
  if (st === 'retest') return done(ans);
  const v = diagnose(S.q, ans);
  drawBeliefs();
  afterAnswer(v);
});

// ---- evaluation numbers, straight from the file ----
async function evidence() {
  const el = $('#evidence');
  try {
    const res = await fetch('eval/results.json'); if (!res.ok) return;
    const r = await res.json(), p = x => (x * 100).toFixed(1) + '%';
    const names = { adaptive: 'This app, choosing each question', worksheet: 'A fixed worksheet', random: 'Random questions' };
    const rows = r.simulated.rows.filter(x => Math.abs(x.slip - 0.1) < 1e-9);
    const spread = Math.max(...rows.map(x => x.named)) - Math.min(...rows.map(x => x.named));
    const b = r.blind, pub = r.published;
    el.innerHTML = `<h2>How well does it work?</h2>
      <p>No real pupil has used it yet. These are the checks so far.</p>
      <table><caption>Simulated pupils who make a careless slip on 1 answer in 10 (${r.simulated.sessionsPerCell} sessions per row)</caption>
      <thead><tr><th scope="col">How questions are chosen</th><th scope="col">Right rule named</th><th scope="col">Questions needed (mean)</th></tr></thead>
      <tbody>${['adaptive', 'worksheet', 'random'].map(m => rows.find(x => x.method === m)).filter(Boolean).map(x => `<tr><th scope="row">${names[x.method]}</th><td>${p(x.named)}</td><td>${x.meanQuestions.toFixed(1)}</td></tr>`).join('')}</tbody></table>
      <p class="small">Simulated pupils follow our own rules, so that number flatters it.${spread < 0.02 ? ' The three rows are close: choosing each question makes little difference here.' : ''}</p>
      <ul><li><b>${b.pupils} invented pupils.</b> An AI agent that hadn't seen the rules made them up. ${b.inLibrary} used a rule this app knows, and it named ${b.named} of those correctly and ${b.wrongRuleNamed} wrongly. ${b.outsideLibrary} did something else: it held back on ${b.correctlyNotNamed} and wrongly named a rule for ${b.falselyNamed}.${b.stopAtFirstVerdict ? ` That uses six answers from each. Stopping at the first verdict, as this app does before the envelope, it wrongly names ${b.stopAtFirstVerdict.falselyNamed} of the ${b.outsideLibrary}.` : ''}</li>
      <li><b>${pub.items} published wrong answers.</b> At least one of its rules explains ${pub.explained}. Of the 11 read from real pupils' handwriting, its rules explain 4. The other ${pub.items - 11} are examples the authors give.</li></ul>`;
    el.hidden = false;
  } catch { /* no results file: the section stays hidden */ }
}

const want = new URLSearchParams(location.search).get('card');
if (want === 'random') begin(draw()); else if (want && E.ruleById[want]) begin(E.ruleById[want]); else showStart();
evidence();
