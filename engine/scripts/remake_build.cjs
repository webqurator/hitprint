#!/usr/bin/env node
// Remake assembly: episode folder (cuts.json + script.json + words.json + voice.wav + kf/) → final.mp4
//   node scripts/remake_build.cjs <episode folder> [--bundle 정보|예능|다큐|감성] [--no-captions]
// Inputs:
//   cuts.json   { size:[W,H], cuts:[{ i, start, end, transition:{kind,ms}, caption_style:{y,line_px}, sfx:[{at,kind}] }] }
//   script.json { lines:[ "sentence" | { text, emph?:"emphasized word", cut?:n } ] }
//   words.json  (output of voice.cjs) { lines:[{ text, start_ms, end_ms }] }
//   kf/<i>.png|jpg  one picture per cut (pan/zoom). Missing → paper background.
// Steps: ① per-cut picture scenes + transitions (the "differ from the source" rule) → pictures.mp4  ② captions on top  ③ voice + sfx mix → final.mp4
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const ffmpeg = require('ffmpeg-static');
const ROOT = path.resolve(__dirname, '..'), SFX_DIR = path.resolve(ROOT, '..', 'sfx');
const BUNDLES = JSON.parse(fs.readFileSync(path.join(ROOT, 'bundles.json'), 'utf8'));
const BRAND = require('./lib/brand.cjs');
const args = process.argv.slice(2), opt = {}; let EP;
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--bundle') opt.bundle = args[++i]; else if (a === '--no-captions') opt.noCap = true; else if (a === '--plan') opt.plan = true; else EP = a; }
if (!EP) { console.log('Usage: remake_build.cjs <episode folder> [--bundle ' + Object.keys(BUNDLES).join('|') + '] [--no-captions]'); process.exit(0); }
EP = path.resolve(EP); const BR = BRAND.forEpisode(EP); opt.bundle = opt.bundle || (BR && BR.bundle) || '정보'; const B = BRAND.applyToBundle(BUNDLES[opt.bundle], BR); if (!B) { console.error('⛔ Unknown bundle: ' + opt.bundle); process.exit(1); }
const J = f => JSON.parse(fs.readFileSync(path.join(EP, f), 'utf8'));
const KIND = JSON.parse(fs.readFileSync(path.join(EP, 'script.json'), 'utf8')).kind || '지식';
const META = fs.existsSync(path.join(EP, 'meta.json')) ? J('meta.json') : {}, CUTS = J('cuts.json'), SCRIPT = J('script.json').lines.map(l => typeof l === 'string' ? { text: l } : l), WORDS = J('words.json').lines;
// No emphasis written in the script → pick some automatically (a number, else the longest word) on every 3rd line. ponytail: naive pick; writing "emph" in script.json is better.
if (!SCRIPT.some(l => l.emph)) SCRIPT.forEach((l, i) => { if (i % 3) return; const ws = l.text.replace(/[.,!?…"'“”]/g, '').split(/\s+/).filter(Boolean); const n = ws.find(w => /\d/.test(w)); l.emph = n || ws.reduce((x, w) => w.length > x.length ? w : x, ''); });
const [W, H] = CUTS.size || [1080, 1920];
const run = (cmd, a) => { const r = spawnSync(cmd, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); if (r.status) { console.error(r.stdout, r.stderr); process.exit(1); } return r; };
const durOf = f => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync(ffmpeg, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr); return +m[1] * 3600 + +m[2] * 60 + +m[3]; };
const W_DIR = path.join(EP, 'work'); fs.mkdirSync(W_DIR, { recursive: true });

// Blank scene template: the existing engine assumes certain fields exist, so start from the base scene with its contents emptied.
// ponytail: borrowed template. Once the engine accepts a minimal SPEC, make an empty object here instead.
const base = (() => { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'scenes', 'wordPush.js'), 'utf8'), c); const S = c.window.SPEC; S.cards = []; S.mods = []; S.stk = []; S.pair = []; S.chrome = { header: false, pair: false, handle: '' }; S.note = ''; if (W !== 1080) S.stage = { w: W, h: H }; return S; })();
const spec = (o, file) => { fs.writeFileSync(file, 'window.SPEC = ' + JSON.stringify(Object.assign(JSON.parse(JSON.stringify(base)), o)) + ';\n'); return file; };

// The voice length decides the total length. If it's longer than the cuts, repeat the cut pattern.
const voiceSec = durOf(path.join(EP, 'voice.wav')), srcSec = CUTS.cuts[CUTS.cuts.length - 1].end;
// If pictures were made against an earlier voice, build the plan with that voice's length first (warped to the new voice below).
const OLDW = (() => { const f = path.join(W_DIR, 'plan_words.json'); if (opt.plan || !fs.existsSync(f)) return null; const o = JSON.parse(fs.readFileSync(f, 'utf8')); return o.length === WORDS.length && o.some((x, i) => x.start_ms !== WORDS[i].start_ms || x.end_ms !== WORDS[i].end_ms) ? o : null; })();
const planSec = OLDW ? OLDW[OLDW.length - 1].end_ms / 1000 : voiceSec;
const plan = []; for (let k = 0; plan.length === 0 || plan[plan.length - 1].end < planSec; k++) CUTS.cuts.forEach(c => { if (k === 0 || plan[plan.length - 1].end < voiceSec) plan.push({ ...c, start: c.start + k * srcSec, end: Math.min(c.end + k * srcSec, planSec + 0.6), k }); });

// Drop scenes that start after the voice ends, and make the last scene run to the voice end (+0.6s).
{ const END = planSec + 0.6; while (plan.length > 1 && plan[plan.length - 1].start > END - 0.8) plan.pop(); plan[plan.length - 1].end = END; }
// Voice changed after the pictures were made → move scene boundaries into the "same position within the same sentence" (time warp). Pictures stay matched to their sentences.
// ponytail: piecewise-linear warp per sentence. Gaps between sentences are interpolated linearly too.
{ const OLD = OLDW;
  if (OLD) { {
      const K = [[0, 0]]; OLD.forEach((o, i) => { K.push([o.start_ms / 1000, WORDS[i].start_ms / 1000], [o.end_ms / 1000, WORDS[i].end_ms / 1000]); });
      K.push([planSec + 0.6, voiceSec + 0.6]);
      const warp = t => { for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, A] = K[i - 1], [b, B] = K[i]; return b > a ? A + (B - A) * (t - a) / (b - a) : B; } return K[K.length - 1][1]; };
      plan.forEach(c => { c.start = warp(c.start); c.end = warp(c.end); });
      console.log(`↔ The voice changed after the pictures were made, so scene boundaries were moved to the new sentence timings (${plan.length} scenes)`); } } }
// ① picture scenes. Transition = the bundle's transition, but always a different kind from the source (the differentiation rule).
const KIND_OF = { slide: 'slide', push: 'push', wipe: 'wipe', dissolve: 'dissolve', fade: 'fade', blur: 'blur', zoom: 'zoom', flash: 'flash', cut: 'cut' };
let ti = 0; const pickTrans = src => { const L = B.transitions.filter(k => k !== KIND_OF[src]); return L[(ti++) % L.length]; };
// --plan: print each scene's time range and the sentence spoken then (use it to write picture prompts that match the sentence). Writes work/plan.json and exits.
if (opt.plan) {
  const rows = plan.map((c, n) => { const said = SCRIPT.map((s, i) => ({ s, w: WORDS[i] })).filter(({ w }) => w && w.start_ms / 1000 < c.end && w.end_ms / 1000 > c.start).map(({ s }) => s.text);
    return { scene: n + 1, start: +c.start.toFixed(2), end: +c.end.toFixed(2), said, source_what: c.what || '' }; });
  fs.mkdirSync(W_DIR, { recursive: true }); fs.writeFileSync(path.join(W_DIR, 'plan.json'), JSON.stringify(rows, null, 1)); fs.writeFileSync(path.join(W_DIR, 'plan_words.json'), JSON.stringify(WORDS));
  rows.forEach(r => console.log(`#${r.scene} ${r.start}-${r.end}s | ${r.said.join(' / ')}`)); process.exit(0);
}
// One picture per scene: kf/<scene number>.png (1-based, in plan order). Even when the cut pattern repeats, a repeated cut needs a new picture: never reuse one.
const kfAt = n => ['png', 'jpg', 'jpeg', 'webp'].map(e => path.join(EP, 'kf', `${n + 1}.${e}`)).find(fs.existsSync);
const LEDGER = require('./lib/ledger.cjs'), EPNAME = path.basename(EP);
{ const missing = plan.map((c, n) => kfAt(n) ? null : n + 1).filter(Boolean);
  if (missing.length) { console.error(`⛔ Missing pictures: kf/${missing.join(', kf/')}.png — ${plan.length} scenes need ${plan.length} different pictures (when the voice is longer than the source the cut pattern repeats, and the repeated scenes need new pictures too)`); process.exit(3); }
  const bad = LEDGER.check(plan.map((c, n) => kfAt(n)), EPNAME);
  if (bad.length) { console.error('⛔ Pictures that were already used (make new ones):\n  ' + bad.join('\n  ') + `\n  ledger: ${LEDGER.FILE}`); process.exit(3); } }
const scenes = plan.map((c, n) => {
  const next = plan[n + 1], srcT = c.transition && c.transition.kind !== 'cut', tin = n && (srcT || n % 3 === 0) ? { kind: pickTrans(srcT ? c.transition.kind : 'cut'), ms: (srcT && c.transition.ms) || 400 } : null;
  const outSec = next && ((next.transition && next.transition.kind !== 'cut') || (n + 1) % 3 === 0) ? ((next.transition && next.transition.kind !== 'cut' && next.transition.ms) || 400) / 1000 : 0;   // overlap with the next transition = extend this scene by that much
  const dur = Math.max(0.6, c.end - c.start + outSec), kf = kfAt(n), z = n % 2 ? [1.12, 1] : [1, 1.12], pan = n % 3 === 1 ? [[.4, .5], [.6, .5]] : [[.5, .5], [.5, .5]];
  // layout (cuts.json): page background + picture box + title band, e.g. white-page shorts
  const L = CUTS.layout, pic = kf ? { src: pathToFileURL(kf).href, zoom: z, pan, dim: L ? 0 : 0.15, ...(L && L.pic ? { frame: { ...L.pic, border: 0 } } : {}) } : null;
  const over = L && L.title ? L.title.map(t => ({ type: 'title', pop: false, ...t, text: (t.text || '').replace('{title}', META.title || '') })) : undefined;
  const plate = L ? { paper: { color: L.bg || '#FFFFFF', flat: true }, ...(pic ? { pic } : {}), over } : pic ? { pic } : { paper: { color: '#1b2a4a' } };
  const file = spec({ dur, plate }, path.join(W_DIR, `scene_${String(n).padStart(3, '0')}.js`));
  return { spec: path.basename(file), ...(tin ? { in: tin } : {}) };
});
fs.writeFileSync(path.join(W_DIR, 'seq.json'), JSON.stringify({ scenes }, null, 1));
console.log(`① picture scenes ${scenes.length} (voice ${voiceSec.toFixed(1)}s, source ${srcSec.toFixed(1)}s, bundle ${opt.bundle})`);
fs.rmSync(path.join(W_DIR, 'pictures.mp4'), { force: true });   // never assemble on top of a previous result
if (spawnSync(process.execPath, [path.join(__dirname, 'sequence.cjs'), path.join(W_DIR, 'seq.json'), '--out', path.join(W_DIR, 'pictures.mp4')], { stdio: 'inherit' }).status) { console.error('⛔ Picture scene render failed'); process.exit(1); }

// ② captions: narration line = 원본 자리 자막 (the source caption box). If a line has an emphasized word, the bundle's emphasis effect fires at that line's start.
const cs = (CUTS.cuts[0] && CUTS.cuts[0].caption_style) || {}, lh = Math.round(Math.max(cs.line_px ? cs.line_px * (H / 1920) * 1.9 : H * 0.06, H * 0.05) * (B.caption.scale || 1));   // floor: tiny source captions still read on a phone
const capY = cs.y != null ? cs.y - lh / 2 : Math.round(H * 0.78);
const caps = [], emphAt = [], lookCaps = []; let other = 0;
// Split a long sentence into chunks of at most MAXC characters, by word (as even as possible). ponytail: greedy fill, swap in kit.py's search if the balance looks off.
const MAXC = W < H ? 14 : 24, chunk = t => { const ws = t.split(/\s+/), n = Math.ceil(t.length / MAXC), per = t.length / n, out = ['']; ws.forEach(w => { const cur = out[out.length - 1]; if (cur && (cur + ' ' + w).length > per + 2 && out.length < n) out.push(w); else out[out.length - 1] = cur ? cur + ' ' + w : w; }); return out; };
SCRIPT.forEach((s, i) => { const w = WORDS[i]; if (!w) return; const a = w.start_ms / 1000, b = w.end_ms / 1000;
  if (!opt.noCap) { const parts = chunk(s.text), tot = parts.reduce((x, p) => x + p.length, 0); let x = a;
    parts.forEach((p, k) => { const y = x + (b - a) * p.length / tot; caps.push({ fx: '원본 자리 자막', text: p, t0: x, t1: k === parts.length - 1 ? b + 0.15 : y, box: { x: Math.round(W * 0.06), y: capY, w: Math.round(W * 0.88), h: lh }, color: k % 2 && B.caption.accent ? B.caption.accent : B.caption.color, fill: B.caption.fill || undefined, font: B.caption.font, stroke: B.caption.stroke, pop: B.caption.pop }); x = y; }); }
  if (s.emph) { const t0 = a + 0.05, t1 = Math.min(b, t0 + 1.8), k = emphAt.length, role = s.role || '', num = /(\d+)/.exec(s.emph); emphAt.push(t0);
    const base = { text: s.emph, t0, t1, x: W / 2, y: Math.round(H * 0.38), size: Math.round(W * 0.12), ...(BR && B.caption.accent ? { color: B.caption.accent } : {}), ...(BR && B.caption.font ? { font: B.caption.font } : {}) };   // brand: emphasis in brand color/font
    if (num) caps.push({ ...base, fx: '연도 카운터', from: 0, to: +num[1], prefix: s.emph.slice(0, num.index), suffix: s.emph.slice(num.index + num[1].length), dur: 0.7, size: Math.round(W * 0.15), color: '#FFE14D' });   // numbers count up
    else if (/\?$/.test(s.emph) || /질문/.test(role)) caps.push({ ...base, fx: '말풍선 팝', tail: k % 2 ? 'right' : 'left' });       // questions = speech bubble
    else { const o = other++;   // the rest alternate: look caption (예능) ↔ bundle emphasis effect
      if (B.looks && o % 2 === 0) lookCaps.push({ t0, t1, text: s.emph, look: B.looks[(o / 2) % B.looks.length] });
      else caps.push({ ...base, fx: B.emph[Math.floor(o / (B.looks ? 2 : 1)) % B.emph.length] }); } } });
// The 마무리 line: a "숨결" closing phrase at the top of the screen (예능·감성 bundles)
{ const last = SCRIPT.length - 1, w = WORDS[last]; if (w && /마무리/.test(SCRIPT[last].role || '') && B.outro && (typeof B.outro === 'string' ? B.outro : B.outro[KIND])) caps.push({ fx: '숨결', text: typeof B.outro === 'string' ? B.outro : B.outro[KIND], t0: w.start_ms / 1000, t1: w.end_ms / 1000 + 0.6, x: W / 2, y: Math.round(H * 0.3), size: Math.round(W * 0.07), color: '#FFFFFF' }); }
const capSpec = spec({ dur: voiceSec + 0.6, bg: { type: 'none' }, caps }, path.join(W_DIR, 'captions.js'));
console.log(`② captions ${caps.length} (emphasis ${emphAt.length}: ${caps.filter(c => c.fx !== '원본 자리 자막').map(c => c.fx).join(', ')})`);
let under = path.join(W_DIR, 'pictures.mp4');
if (lookCaps.length) {
  // ponytail: look captions use the existing subs pipeline as-is (one extra pass). Merge into one pass if render time gets heavy.
  const LOOKX = { '불맛': { fire: true }, '방송 금빛': { fx: 'shine' }, '천사 날개': { wings: true, twinkle: 14 }, '하트 뿅': { hearts: true, fx: 'bounceChars' }, '한숨 김': { steam: true } };
  const sj = { video: under, size: W > H ? '16:9' : '9:16', sfx: true, brand: false, lines: lookCaps.map(c => ({ t0: c.t0, t1: c.t1, cy: Math.round(H * 0.4), rows: [{ text: c.text, look: c.look, size: Math.round(W * 0.13), ...(LOOKX[c.look] || {}) }] })) };
  fs.writeFileSync(path.join(W_DIR, 'look_caps.json'), JSON.stringify(sj, null, 1));
  run(process.execPath, [path.join(__dirname, 'subs.cjs'), path.join(W_DIR, 'look_caps.json'), '--out', path.join(W_DIR, 'look_caps.mp4')]); under = path.join(W_DIR, 'look_caps.mp4');
  console.log(`  look captions ${lookCaps.length}: ${lookCaps.map(c => c.look).join(', ')}`);
}
run(process.execPath, [path.join(__dirname, 'render.cjs'), capSpec, '--over', under, '--out', path.join(W_DIR, 'captioned.mp4')]);

// ③ mix: voice + cut sfx (where transitions happen) + emphasis sfx + start sfx. sfx are kept quiet relative to the voice (−14 ~ −18 dB).
const ev = [{ f: B.sfx.start, t: 0.05, db: -14 }];   // brand sfx:false → null names are skipped below
let tc = 0; scenes.forEach((s, n) => { if (n && s.in) ev.push({ f: B.sfx.cut, t: Math.max(0, tc - s.in.ms / 2000), db: -16 }); tc = plan[n].end; });
emphAt.filter(t => !lookCaps.some(c => c.t0 === t)).forEach(t => ev.push({ f: B.sfx.emph, t, db: -14 }));   // look captions already carry their own sfx
const inputs = ['-i', path.join(W_DIR, 'captioned.mp4'), '-i', path.join(EP, 'voice.wav')], fc = ['[1:a]aresample=48000,aformat=channel_layouts=stereo[v0]', '[0:a]aresample=48000,aformat=channel_layouts=stereo[u0]'], labs = ['[v0]', '[u0]'];
ev.forEach((e, k) => { if (!e.f) return; const f = path.join(SFX_DIR, e.f + '.m4a'); if (!fs.existsSync(f)) return; inputs.push('-i', f); const ms = Math.round(e.t * 1000), ix = inputs.filter(x => x === '-i').length - 1;   // input number = order actually added (skipping missing files must not shift it)
  fc.push(`[${ix}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${e.db}dB,adelay=${ms}|${ms}[s${k}]`); labs.push(`[s${k}]`); });
fc.push(`${labs.join('')}amix=inputs=${labs.length}:normalize=0:duration=first[a]`);
const out = path.join(EP, 'final.mp4');
run(ffmpeg, ['-y', '-v', 'error', ...inputs, '-filter_complex', fc.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
BRAND.finish(out, BR);   // brand: logo/watermark + intro/outro cards
LEDGER.record(plan.map((c, n) => kfAt(n)), EPNAME);   // record only after it finished: from now on these pictures are used
console.log(`③ mix: voice + sfx ${ev.filter(e => e.f).length}${BR ? ' · brand ' + BR.name : ''}\n✔ ${out} (${durOf(out).toFixed(2)}s)`);
require('./verify.cjs').card(out, { cap: { y: capY, h: lh } });   // 검증 카드: size, length, loudness, caption safe area
