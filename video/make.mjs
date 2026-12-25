// Demo video builder. Three steps, so the shared render lock is only held briefly:
//   node video/make.mjs voice    narration (edge-tts, no lock). Fills {PLACEHOLDERS} from eval/results.json
//   node video/make.mjs shoot    screenshots in headless Edge (takes the lock)
//   node video/make.mjs encode   ffmpeg to video/out/misrule-demo.mp4 (takes the lock)
// voice also takes overrides: node video/make.mjs voice --set MEANQ=2.4
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const OUT = path.join(HERE, 'out');
const FRAMES = path.join(OUT, 'frames');
const VOICE = path.join(OUT, 'voice');
const LOCK = path.join(path.dirname(ROOT), '.render.lock');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PLAYWRIGHT = 'file:///C:/Users/User/Documents/Claude/IlmuHack/video/node_modules/playwright-core/index.mjs';
const GAP = 0.35, FPS = 30, MAX_MB = 9.4;
const script = JSON.parse(fs.readFileSync(path.join(HERE, 'script.json'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 24 });
  if (r.error || r.status !== 0) throw new Error(`${cmd} failed: ${r.error?.message || r.stderr.slice(-1500)}`);
  return r.stdout.trim();
}

// ---- shared lock: only ever removed by the process that made it --------------
async function withLock(fn) {
  for (let i = 0; ; i++) {
    try { fs.mkdirSync(LOCK); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      if (i === 0) console.log('render lock is held by someone else, waiting');
      await sleep(3000);
    }
  }
  let held = true;
  const release = () => { if (held) { held = false; try { fs.rmdirSync(LOCK); } catch {} } };
  process.on('exit', release);
  process.on('SIGINT', () => process.exit(130));
  const dog = setTimeout(() => { console.error('over 110 s, giving the lock back'); process.exit(1); }, 110000);
  try { return await fn(); } finally { clearTimeout(dog); release(); }
}

// ---- voice -------------------------------------------------------------------
const flatten = (o, p = '', out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    const name = v?.method ? `slip${v.slip}-${v.method}` : k; // rows are found by what they are, not by position
    const key = p ? `${p}.${name}` : name;
    if (v && typeof v === 'object') flatten(v, key, out); else out[key] = v;
  }
  return out;
};
function placeholders() {
  const set = {};
  process.argv.forEach((a, i) => { if (a === '--set') { const [k, v] = process.argv[i + 1].split('='); set[k] = v; } });
  const need = [...new Set(JSON.stringify(script.segments).match(/\{[A-Z_]+\}/g) || [])].map(s => s.slice(1, -1));
  const missing = need.filter(k => !(k in set));
  if (!missing.length) return set;
  const file = path.join(ROOT, 'eval', 'results.json');
  if (!fs.existsSync(file)) throw new Error(`eval/results.json is not there yet. Needed: ${missing.join(', ')}. Run the eval, or pass --set NAME=value.`);
  const flat = flatten(readJson(file)), bad = [];
  for (const k of missing) {
    const spec = script.values[k] || {}, v = flat[spec.path];
    if (typeof v !== 'number') { bad.push(`${k} (path "${spec.path}")`); continue; }
    // A share is stored as 0..1; it is spoken as a percentage, rounded the same way the page rounds it.
    set[k] = spec.as === 'percent' ? String(Math.round(v * 100)) : spec.as === 'one_decimal' ? v.toFixed(1) : String(v);
  }
  if (bad.length) throw new Error(`Fix "values" in video/script.json for: ${bad.join(', ')}\nNumbers in eval/results.json:\n` +
    Object.entries(flat).filter(([, v]) => typeof v === 'number').map(([k, v]) => `  ${k} = ${v}`).join('\n'));
  return set;
}
function voice() {
  const vals = placeholders();
  const fill = s => (s || '').replace(/\{([A-Z_]+)\}/g, (_, k) => vals[k]);
  fs.rmSync(VOICE, { recursive: true, force: true }); fs.mkdirSync(VOICE, { recursive: true });
  let total = 0;
  const segs = script.segments.map((s, i) => {
    const file = path.join(VOICE, `${String(i).padStart(2, '0')}-${s.id}.mp3`), text = fill(s.text);
    run('edge-tts', ['--voice', script.voice, `--rate=${script.rate}`, '--text', text, '--write-media', file]);
    const secs = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));
    const dur = Math.ceil((secs + GAP) * FPS) / FPS; total += dur;
    console.log(`${s.id.padEnd(10)} ${dur.toFixed(2)} s  ${text}`);
    return { id: s.id, text, caption: fill(s.caption), shots: s.shots, file, dur };
  });
  fs.writeFileSync(path.join(OUT, 'voice.json'), JSON.stringify({ values: vals, total, segs }, null, 1));
  console.log(`total ${total.toFixed(1)} s (aim for 70 to 90)`);
}

// ---- shoot -------------------------------------------------------------------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

async function shoot() {
  const { chromium } = await import(PLAYWRIGHT);
  const { correctAnswer, ruleById } = await import('../engine.js');
  const voiced = fs.existsSync(path.join(OUT, 'voice.json')) ? readJson(path.join(OUT, 'voice.json')).segs : script.segments;
  const captionOf = scene => voiced.find(s => s.shots.includes(scene))?.caption || '';
  fs.rmSync(FRAMES, { recursive: true, force: true }); fs.mkdirSync(FRAMES, { recursive: true });
  const shots = [], warnings = [];
  const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}/index.html`;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: EDGE, headless: true });
    // 1280x720 at 1.5x gives a 1920x1080 picture with text large enough to read in a small player.
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
    page.setDefaultTimeout(5000);
    page.on('pageerror', e => warnings.push('page error: ' + e.message));
    const stage = () => page.evaluate(() => document.body.dataset.stage);
    const visible = sel => page.locator(sel).first().isVisible().catch(() => false);
    const press = sel => page.locator(sel).first().click({ timeout: 2500 }).catch(() => page.evaluate(s => document.querySelector(s)?.click(), sel));

    // hold: seconds this shot asks for. fixed: keep exactly that long; the others stretch to fit the voice.
    async function snap(scene, hold = 1, fixed = false) {
      await page.evaluate(text => {
        let c = document.getElementById('video-caption');
        if (!c) {
          c = document.createElement('div'); c.id = 'video-caption';
          const st = getComputedStyle(document.body), clear = 'rgba(0, 0, 0, 0)';
          const bg = [st.backgroundColor, getComputedStyle(document.documentElement).backgroundColor].find(b => b !== clear) || '#fff';
          c.style.cssText = `position:fixed;left:0;right:0;bottom:0;z-index:99999;pointer-events:none;padding:11px 32px;text-align:center;font:500 17px/1.35 ${st.fontFamily};color:${st.color};background:${bg};border-top:1.5px solid ${st.color}`;
          document.body.append(c); document.body.style.paddingBottom = '80px';
        }
        c.textContent = text; c.style.display = text ? '' : 'none';
      }, captionOf(scene));
      const file = `${String(shots.length).padStart(3, '0')}-${scene}.jpg`;
      await page.screenshot({ path: path.join(FRAMES, file), type: 'jpeg', quality: 92 });
      shots.push({ scene, file, hold, fixed });
    }
    const show = sel => page.evaluate(s => document.querySelector(s)?.scrollIntoView({ block: 'center', behavior: 'instant' }), sel);

    async function sum() {
      const n = ((await page.locator('#question').first().innerText()).match(/\d+/g) || []).map(Number);
      if (n.length < 4) throw new Error('cannot read four numbers from #question');
      return { a: n[0], b: n[1], c: n[2], d: n[3] };
    }
    // Types an answer one character at a time. scene = null types it without filming.
    async function answer(scene, right = false) {
      const q = await sum(), [n, d] = right ? correctAnswer(q) : ruleById[script.card].f(q);
      const said = `${q.a}/${q.b}+${q.c}/${q.d}=${n}/${d}`;
      if (scene && script.expect[scene] && script.expect[scene] !== said) warnings.push(`${scene}: narration says ${script.expect[scene]}, the page did ${said}`);
      if (scene) { await show('#question'); await snap(scene, 1); }
      await page.fill('#num', ''); await page.fill('#den', '');
      for (const [sel, val] of [['#num', n], ['#den', d]]) {
        await page.focus(sel);
        for (const ch of String(val)) { await page.keyboard.type(ch); if (scene) await snap(scene, 0.3, true); }
      }
      if (scene) await snap(scene, 0.8);
      await press('#check');
    }

    // One pass through the app. With hookOnly it stops once the envelope is open, for the opening shots.
    async function pass(hookOnly) {
      await page.goto(`${base}?card=${script.card}`, { waitUntil: 'load' });
      await page.waitForFunction(() => document.body.dataset.stage === 'ask'); await page.evaluate(() => document.fonts.ready.then(() => 1)); await sleep(400);
      let asked = 0, retests = 0; const done = new Set();
      for (let step = 0; step < 30; step++) {
        const s = await stage();
        if (s === 'ask') {
          const scene = hookOnly ? null : `ask${Math.min(++asked, 2)}`;
          await answer(scene);
          if (scene) for (let i = 0; i < 5; i++) { await sleep(90); await snap(scene, 0.12, true); }
          await sleep(300); if (scene && await stage() === 'ask') { await show('#beliefs'); await snap(scene, 1.6); }
          if (await stage() === 'ask' && !(await page.locator('#num').isEditable().catch(() => false)) && await visible('#next')) await press('#next');
        } else if (s === 'sealed') {
          const scene = hookOnly ? 'hook' : 'sealed';
          await show('#envelope'); await sleep(300); await snap(scene, 1.2);
          if (!(await visible('#num'))) { await press('#next'); await sleep(350); }
          if (await stage() === 'sealed' && await visible('#num')) await answer(scene);
          for (let i = 0; i < 12; i++) { await snap(scene, 0.09, true); if (i === 0) await show('#envelope'); await sleep(40); }
          if (await stage() === 'sealed') { await sleep(500); if (await stage() === 'sealed' && await visible('#next')) await press('#next'); }
        } else if (s === 'opened') {
          await show('#envelope'); await sleep(700);
          if (hookOnly) return snap('hook', 1.6);
          await snap('sealed', 1.6);
          if (await visible('#verdict-stamp')) await show('#verdict-stamp');
          await snap('opened', 2); await press('#next');
        } else if (s === 'break' || s === 'repair') {
          await show(s === 'break' ? '#breakcase' : '#repair');
          for (let i = 0; i < 6; i++) { await snap(s, 0.25, true); await sleep(180); }
          await sleep(500); await snap(s, 2); await press('#next');
        } else if (s === 'retest') {
          if (await visible('#num') && await page.locator('#num').isEditable()) {
            await answer(retests++ ? null : 'retest', true); await sleep(450);
            if (retests === 1 && await stage() === 'retest') await snap('retest', 1);
          } else await press('#next');
        } else if (s === 'done') {
          await show('#note'); await sleep(400); await snap('done', 2);
          if (await visible('#evidence')) { await show('#evidence'); await sleep(300); await snap('evidence', 2); }
          else warnings.push('#evidence is hidden: the evaluation segment will use the last page view');
          await press('#restart'); await sleep(400); await page.evaluate(() => scrollTo(0, 0)); await snap('close', 2); // back to the start page
          return;
        } else throw new Error(`the page went to stage "${s}", which this story does not expect`);
        await sleep(250); done.add(s);
      }
      throw new Error(`did not reach the end; stages seen: ${[...done].join(', ')}`);
    }
    await pass(true);
    await pass(false);
  } finally {
    fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify(shots, null, 1));
    await browser?.close().catch(() => {}); srv.close(); srv.closeAllConnections?.();
  }
  const have = new Set(shots.map(s => s.scene));
  for (const s of script.segments) for (const x of s.shots) if (!have.has(x)) warnings.push(`no shots for scene "${x}" (segment ${s.id})`);
  console.log(`${shots.length} shots in video/out/frames`);
  warnings.forEach(w => console.log('CHECK: ' + w));
}

// ---- encode ------------------------------------------------------------------
function plan() {
  const { segs } = readJson(path.join(OUT, 'voice.json')), shots = readJson(path.join(OUT, 'shots.json'));
  const lines = []; let last = null;
  for (const seg of segs) {
    let mine = seg.shots.flatMap(x => shots.filter(s => s.scene === x));
    if (!mine.length) { if (!last) throw new Error(`no shots for ${seg.id}`); mine = [{ ...last, hold: 1, fixed: false }]; }
    const total = Math.round(seg.dur * FPS), sum = l => l.reduce((n, s) => n + s.hold, 0);
    const fixed = sum(mine.filter(s => s.fixed)) * FPS, loose = sum(mine.filter(s => !s.fixed));
    const squeeze = !loose || fixed > total * 0.7; // too much typing for the voice: scale everything alike
    const want = mine.map(s => squeeze ? s.hold / sum(mine) * total : s.fixed ? s.hold * FPS : s.hold / loose * (total - fixed));
    let acc = 0, used = 0; // whole frames that add up to the segment exactly
    mine.forEach((s, i) => { acc += want[i]; const n = Math.round(acc) - used; used += n; if (n > 0) lines.push({ file: s.file, secs: n / FPS }); });
    last = mine.at(-1);
  }
  return { segs, lines, total: segs.reduce((n, s) => n + s.dur, 0) };
}
function encode() {
  const { segs, lines, total } = plan();
  const list = path.join(OUT, 'concat.txt'), mp4 = path.join(OUT, 'misrule-demo.mp4');
  const ref = f => `file 'frames/${f}'`;
  fs.writeFileSync(list, 'ffconcat version 1.0\n' + lines.map(l => `${ref(l.file)}\nduration ${l.secs.toFixed(6)}`).join('\n') + `\n${ref(lines.at(-1).file)}\n`);
  const audio = segs.map((s, i) => `[${i + 1}:a]aresample=48000,aformat=channel_layouts=mono,apad=whole_dur=${s.dur.toFixed(4)},atrim=end=${s.dur.toFixed(4)},asetpts=PTS-STARTPTS[a${i}]`).join(';');
  const kbps = Math.min(1800, Math.floor(MAX_MB * 8000 / total - 100));
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...segs.flatMap(s => ['-i', s.file]),
    '-filter_complex', `[0:v]fps=${FPS},scale=1920:1080:out_color_matrix=bt709:out_range=tv,format=yuv420p[v];${audio};${segs.map((_, i) => `[a${i}]`).join('')}concat=n=${segs.length}:v=0:a=1[a]`,
    '-map', '[v]', '-map', '[a]', '-t', total.toFixed(3), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-maxrate', `${kbps}k`, '-bufsize', `${kbps}k`,
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-threads', '2', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', mp4]);
  const mb = fs.statSync(mp4).size / 1e6;
  console.log(`video/out/misrule-demo.mp4  ${total.toFixed(1)} s  ${mb.toFixed(2)} MB${mb >= 10 ? '  TOO BIG, lower MAX_MB' : ''}`);
}

const step = process.argv[2];
try {
  if (step === 'voice') voice();
  else if (step === 'shoot') await withLock(shoot);
  else if (step === 'encode') await withLock(encode);
  else { console.log('usage: node video/make.mjs voice | shoot | encode'); process.exitCode = 2; }
} catch (e) { console.error('FAILED: ' + e.message); process.exitCode = 1; }
