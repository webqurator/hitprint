// Channel brand: one style set (fonts, colors, voice, effects, logo, intro/outro) that every skill follows.
//   Saved at ~/.hitprint/brands/<name>.json · the active one is named in ~/.hitprint/brand.txt
//   An episode can pick another with meta.json { "brand": "<name>" } or turn it off with { "brand": false }.
//   node scripts/lib/brand.cjs list | show [name] | use <name> | off | preview [name]
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const HOME = path.join(os.homedir(), '.hitprint'), DIR = path.join(HOME, 'brands'), ACTIVE = path.join(HOME, 'brand.txt');
// Korean font names shown to users → web font family in fonts_web.css
const FONTS = { '프리텐다드': 'Pretend', 'G마켓 산스': 'GMK', '어그로체': 'Aggro', '페이퍼로지': 'Paper', '마루 부리': 'MaruBuri', '주아': 'Jua', '원스토어 POP': 'OnePop', '에스코어 드림': 'SCDream' };
const fam = f => FONTS[f] || f;

function load(name) {
  if (name === false) return null;
  if (!name) { if (process.env.HP_BRAND === 'off') return null; name = process.env.HP_BRAND || (fs.existsSync(ACTIVE) ? fs.readFileSync(ACTIVE, 'utf8').trim() : ''); }
  if (!name) return null;
  const f = path.join(DIR, name + '.json'); if (!fs.existsSync(f)) { console.warn(`⚠️ brand not found: ${name} (${f})`); return null; }
  const b = JSON.parse(fs.readFileSync(f, 'utf8')); b.name = b.name || name; return b;
}
// For an episode folder: meta.json "brand" wins (false = no brand), else the active brand
const forEpisode = ep => { try { const m = JSON.parse(fs.readFileSync(path.join(ep, 'meta.json'), 'utf8')); if ('brand' in m) return load(m.brand); } catch (e) {} return load(); };

// Bundle merged with brand overrides (remake). Brand fields win only where they are set.
function applyToBundle(B, br) {
  if (!br) return B; const o = JSON.parse(JSON.stringify(B)), c = br.caption || {};
  o.caption = { ...o.caption, ...(c.font ? { font: fam(c.font) } : {}), ...(c.color ? { color: c.color } : {}), ...(c.accent ? { accent: c.accent } : {}),
    ...(c.style === 'box' ? { fill: c.fill || 'rgba(0,0,0,.62)', stroke: undefined } : c.style === 'stroke' ? { stroke: c.stroke || '#000', fill: undefined, pop: true } : c.style === 'shadow' ? { fill: undefined, stroke: undefined } : {}),
    ...(c.scale ? { scale: c.scale } : {}) };
  if (br.emph && br.emph.length) o.emph = br.emph;
  if (br.transitions && br.transitions.length) o.transitions = br.transitions;
  if (br.sfx === false) o.sfx = { cut: null, emph: null, start: null };
  if (br.outroLine) o.outro = br.outroLine;
  return o;
}

// Finishing pass on a finished mp4 (in place): logo/watermark overlay, then intro/outro cards. Sound is kept.
function finish(file, br, opts = {}) {
  if (!br || !(br.logo || br.watermark || br.intro || br.outro)) return;
  const ffmpeg = require('ffmpeg-static'), run = a => { const r = spawnSync(ffmpeg, ['-y', '-v', 'error', ...a], { encoding: 'utf8' }); if (r.status) throw new Error('brand finish: ' + r.stderr.slice(-400)); };
  const probe = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' }).stderr, m = /, (\d{3,5})x(\d{3,5})/.exec(probe), W = +m[1], H = +m[2];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-brand-')), cur = path.join(tmp, 'a.mp4'); fs.copyFileSync(file, cur);
  // 1) logo image or text watermark in a corner
  const pos = { '오른쪽 위': [`W-w-${Math.round(W * .04)}`, `${Math.round(H * .04)}`], '왼쪽 위': [`${Math.round(W * .04)}`, `${Math.round(H * .04)}`], '오른쪽 아래': [`W-w-${Math.round(W * .04)}`, `H-h-${Math.round(H * .04)}`], '왼쪽 아래': [`${Math.round(W * .04)}`, `H-h-${Math.round(H * .04)}`] };
  const mark = br.logo && fs.existsSync(br.logo.file) ? br.logo : br.watermark ? { text: br.watermark.text, corner: br.watermark.corner } : null;
  if (mark) { const [x, y] = pos[mark.corner] || pos['오른쪽 위'], op = mark.opacity ?? 0.85, img = path.join(tmp, 'mark.png');
    if (mark.file) run(['-i', mark.file, '-vf', `scale=${Math.round(W * (mark.size || 0.16))}:-1,format=rgba,colorchannelmixer=aa=${op}`, img]);
    else cardPng(img, mark.text, W, op, br);
    run(['-i', cur, '-i', img, '-filter_complex', `[0:v][1:v]overlay=${x}:${y}`, '-c:a', 'copy', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', path.join(tmp, 'b.mp4')]); fs.renameSync(path.join(tmp, 'b.mp4'), cur); }
  // 2) intro / outro cards (rendered with the engine), joined with the video; the cards get silence
  const cards = ['intro', 'outro'].filter(k => br[k] && br[k].text && !opts['no' + k]).map(k => [k, renderCard(br[k], br, W, H, path.join(tmp, k + '.mp4'))]);
  if (cards.length) { const list = [...cards.filter(c => c[0] === 'intro').map(c => c[1]), cur, ...cards.filter(c => c[0] === 'outro').map(c => c[1])], ins = list.flatMap(f => ['-i', f]);
    const fc = list.map((f, i) => `[${i}:v]fps=30,scale=${W}:${H},setsar=1,format=yuv420p[v${i}];[${i}:a]aresample=48000,aformat=channel_layouts=stereo[a${i}]`).join(';') + ';' + list.map((f, i) => `[v${i}][a${i}]`).join('') + `concat=n=${list.length}:v=1:a=1[v][a]`;
    run([...ins, '-filter_complex', fc, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', path.join(tmp, 'c.mp4')]); fs.renameSync(path.join(tmp, 'c.mp4'), cur); }
  fs.copyFileSync(cur, file); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`✔ brand 「${br.name}」: ${[mark && (mark.file ? 'logo' : 'watermark'), ...cards.map(c => c[0])].filter(Boolean).join(' · ')}`);
}
// A card = one signature effect on the brand color, rendered by the engine (silent track added)
function renderCard(card, br, W, H, out) {
  const ROOT = path.join(__dirname, '..', '..'), dur = card.dur || 1.6, c = br.caption || {}, fx = card.fx || '스탬프 쾅', size = Math.round(W * (fx === '블록 쌓기' ? .1 : .12));
  const cap = fx === '블록 쌓기' ? { fx, lines: String(card.text).split('\n'), x: W / 2, y: H / 2, size, box: c.accent || '#FFE14D', color: '#111', font: c.font && fam(c.font) }
    : { fx, text: card.text, x: W / 2, y: H / 2, size, color: c.accent || '#FFFFFF', font: c.font && fam(c.font), t0: 0.15, t1: dur };
  const base = fs.readFileSync(path.join(ROOT, 'scenes', 'wordPush.js'), 'utf8'), b = JSON.parse(base.slice(base.indexOf('{'), base.lastIndexOf('}') + 1));
  Object.assign(b, { dur, stage: { w: W, h: H }, cards: [], stk: [], mods: [], plate: { paper: { color: card.bg || br.color || '#111111', flat: true } }, bg: { type: 'flat', color: card.bg || br.color || '#111111' }, caps: [cap], chrome: { header: false, title: '', handle: '', pair: false } });
  const spec = out.replace(/\.mp4$/, '.js'), silent = out.replace(/\.mp4$/, '_v.mp4'); fs.writeFileSync(spec, 'window.SPEC = ' + JSON.stringify(b) + ';\n');
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'render.cjs'), spec, '--out', silent], { encoding: 'utf8' }); if (r.status) throw new Error('card render: ' + (r.stderr || r.stdout).slice(-300));
  const ffmpeg = require('ffmpeg-static'); spawnSync(ffmpeg, ['-y', '-v', 'error', '-i', silent, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-c:v', 'copy', '-c:a', 'aac', out]); return out;
}
// Text watermark as a PNG (rendered by the engine's Chrome so Korean fonts work)
function cardPng(file, text, W, op, br) {
  const ROOT = path.join(__dirname, '..', '..'), base = fs.readFileSync(path.join(ROOT, 'scenes', 'wordPush.js'), 'utf8'), b = JSON.parse(base.slice(base.indexOf('{'), base.lastIndexOf('}') + 1)), sz = Math.round(W * .035);
  Object.assign(b, { dur: 1, stage: { w: Math.round(sz * (String(text).length * 1.1 + 2)), h: Math.round(sz * 2) }, cards: [], stk: [], mods: [], plate: undefined, bg: { type: 'none' }, chrome: { header: false, title: '', handle: '', pair: false },
    caps: [{ fx: '원본 자리 자막', text, t0: 0, box: { x: 0, y: 0, w: Math.round(sz * (String(text).length * 1.1 + 2)), h: Math.round(sz * 1.6) }, color: `rgba(255,255,255,${op})`, font: br.caption && br.caption.font && fam(br.caption.font) }] });
  const spec = file.replace(/\.png$/, '.js'); fs.writeFileSync(spec, 'window.SPEC = ' + JSON.stringify(b) + ';\n');
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'render.cjs'), spec, '--still', '0.9', '--out', file], { encoding: 'utf8' }); if (r.status) throw new Error('watermark render: ' + (r.stderr || r.stdout).slice(-300));
}

module.exports = { load, forEpisode, applyToBundle, finish, FONTS, fam, DIR, ACTIVE };

if (require.main === module) {
  const [cmd, name] = process.argv.slice(2);
  if (cmd === 'list') { const a = fs.existsSync(ACTIVE) ? fs.readFileSync(ACTIVE, 'utf8').trim() : ''; const L = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)) : [];
    console.log(L.length ? L.map(n => (n === a ? '● ' : '  ') + n).join('\n') : '(no brands yet)'); }
  else if (cmd === 'show') console.log(JSON.stringify(load(name), null, 1));
  else if (cmd === 'use') { if (!fs.existsSync(path.join(DIR, name + '.json'))) { console.error('⛔ no such brand: ' + name); process.exit(1); } fs.writeFileSync(ACTIVE, name); console.log('✔ active brand: ' + name); }
  else if (cmd === 'off') { fs.rmSync(ACTIVE, { force: true }); console.log('✔ no active brand'); }
  else if (cmd === 'preview') { // a 5-second sample: caption line + emphasis on brand colors, then intro/outro/logo applied
    const br = load(name); if (!br) { console.error('⛔ no brand'); process.exit(1); }
    const out = path.join(HOME, 'brands', (br.name) + '_preview.mp4'), W = 1080, H = 1920, c = br.caption || {}, ROOT = path.join(__dirname, '..', '..');
    const base = fs.readFileSync(path.join(ROOT, 'scenes', 'wordPush.js'), 'utf8'), b = JSON.parse(base.slice(base.indexOf('{'), base.lastIndexOf('}') + 1)), B = applyToBundle(JSON.parse(fs.readFileSync(path.join(ROOT, 'bundles.json'), 'utf8'))[br.bundle || '정보'], br);
    Object.assign(b, { dur: 4, cards: [], stk: [], mods: [], plate: { paper: { color: '#3a3f4a', flat: true } }, bg: { type: 'flat', color: '#3a3f4a' }, chrome: { header: false, title: '', handle: '', pair: false }, caps: [
      { fx: '원본 자리 자막', text: '이게 우리 채널 자막이에요', t0: 0.2, box: { x: 65, y: 1420, w: 950, h: Math.round(115 * (B.caption.scale || 1)) }, color: B.caption.color, fill: B.caption.fill, stroke: B.caption.stroke, pop: B.caption.pop, font: B.caption.font },
      { fx: B.emph[0], text: '강조는 이렇게', t0: 1.2, t1: 3.8, x: 540, y: 760, size: 130, color: c.accent || '#FFE14D', font: B.caption.font }] });
    const spec = out.replace(/\.mp4$/, '.js'); fs.writeFileSync(spec, 'window.SPEC = ' + JSON.stringify(b) + ';\n');
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'render.cjs'), spec, '--out', out], { stdio: 'inherit' }); if (r.status) process.exit(1);
    const ff = require('ffmpeg-static'), wa = out.replace(/\.mp4$/, '_a.mp4'); spawnSync(ff, ['-y', '-v', 'error', '-i', out, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-c:v', 'copy', '-c:a', 'aac', wa]); fs.renameSync(wa, out); fs.rmSync(spec, { force: true });
    finish(out, br); console.log('✔ preview ' + out);
  } else console.log('Usage: node scripts/lib/brand.cjs list | show [name] | use <name> | off | preview [name]');
}
