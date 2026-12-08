#!/usr/bin/env node
// hitprint renderer
//   node scripts/render.cjs scenes/extrude.js                   → out/extrude.mp4 (1080×1920, 30fps)
//   node scripts/render.cjs a.js b.js c.js --out out/모음.mp4     → 여러 장면을 이어서 한 영상
//   node scripts/render.cjs scenes/extrude.js --still 1.5      → out/extrude_1.5.png (한 장 미리보기)
//   node scripts/render.cjs my/subs.js --over my/talk.mp4        → 내 영상 위에 자막을 얹은 영상(소리 그대로)
//   --fps 30(기본, --over면 영상 fps) · --crf 18(화질, 낮을수록 좋음)
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync, spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const ROOT = path.resolve(__dirname, '..');
const WARP = require('./lib/warp.cjs'), SFX = require('./lib/sfx.cjs');
let puppeteer, ffmpeg;
try { puppeteer = require('puppeteer'); ffmpeg = require('ffmpeg-static'); }
catch (e) { console.error('⛔ 준비가 안 됐어요. 엔진 폴더에서 먼저 실행: npm ci'); process.exit(1); }
const args = process.argv.slice(2), opt = { fps: 30, crf: 18 }, specs = [];
for (let i = 0; i < args.length; i++) { const a = args[i];
  if (a === '--out') opt.out = args[++i]; else if (a === '--still') opt.still = args[++i]; else if (a === '--fps') opt.fps = +args[++i], opt.fpsSet = true; else if (a === '--crf') opt.crf = +args[++i];
  else if (a === '--over') opt.over = args[++i]; else if (a === '--keep') opt.keep = args[++i]; else if (a === '--brand') opt.brand = (args[i + 1] && !args[i + 1].startsWith('--') && !/\.js$/.test(args[i + 1])) ? args[++i] : true; else if (a === '--brand-cards') opt.brandCards = true; else specs.push(a); }
if (!specs.length) { console.log('쓰는 법: node scripts/render.cjs <장면 파일.js> [더 많은 장면…] [--out 결과.mp4] [--still 초] [--over 내영상.mp4]'); process.exit(0); }
const OUTDIR = path.join(ROOT, 'out'); fs.mkdirSync(OUTDIR, { recursive: true });
const name = f => path.basename(f).replace(/\.js$/, '');
// 영상 정보(크기·fps·길이·소리 유무): ffmpeg -i 출력에서 읽음
function probe(file) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' }), t = r.stderr || '';
  const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(t), v = /Stream[^\n]*Video:[^\n]*?(\d{2,5})x(\d{2,5})[^\n]*?([\d.]+) fps/.exec(t);
  if (!d || !v) { console.error('⛔ 영상을 못 읽었어요:', file); process.exit(1); }
  return { dur: +d[1] * 3600 + +d[2] * 60 + +d[3], w: +v[1], h: +v[2], fps: +v[3], audio: /Stream[^\n]*Audio:/.test(t) };
}
// macOS: when the display is asleep, headless Chrome screenshots stall ('Target closed'). Keep the display awake while rendering (caffeinate -u, exits with this process).
if (process.platform === 'darwin') { try { const cf = require('child_process').spawn('caffeinate', ['-u', '-d', '-w', String(process.pid)], { stdio: 'ignore', detached: true }); cf.unref(); } catch (e) {} }
(async () => {
  if (opt.over && specs.length !== 1) { console.error('⛔ --over는 자막 파일 하나만 받아요'); process.exit(1); }
  const V = opt.over ? probe(path.resolve(opt.over)) : null;
  if (V && !opt.fpsSet) opt.fps = V.fps;
  // HP_CHROME: path to the Chrome to use (manual install / test environments). Otherwise the Chrome puppeteer downloaded.
  const b = await puppeteer.launch({ headless: true, protocolTimeout: 600000, ...(process.env.HP_CHROME ? { executablePath: process.env.HP_CHROME } : {}),
    args: ['--allow-file-access-from-files', '--font-render-hinting=none', ...(process.env.HP_CHROME_ARGS ? process.env.HP_CHROME_ARGS.split(' ') : [])] });   // parallel renders can stall screenshots → long timeout
  const p = await b.newPage(); await p.setViewport({ width: 1080, height: 1920 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const shoot = async (t, fp, omit) => { const ws = await p.evaluate(t => (window.__warpState ? window.__warpState(t) : []), t);
    if (!ws.length) { for (let k = 0; ; k++) { try { await p.screenshot({ path: fp, omitBackground: omit, optimizeForSpeed: true }); return; } catch (e) { if (k >= 2) throw e; await new Promise(r => setTimeout(r, 2000)); } } }
    await p.evaluate(() => window.__warpMode('others')); const A = await p.screenshot({ omitBackground: omit, optimizeForSpeed: true });
    await p.evaluate(() => window.__warpMode('only')); const B = await p.screenshot({ omitBackground: true, optimizeForSpeed: true });
    await p.evaluate(() => window.__warpMode('all')); fs.writeFileSync(fp, WARP.compose(Buffer.from(A), Buffer.from(B), ws)); };
  const tmp = opt.keep ? (fs.rmSync(path.resolve(opt.keep), { recursive: true, force: true }), fs.mkdirSync(path.resolve(opt.keep), { recursive: true }), path.resolve(opt.keep)) : fs.mkdtempSync(path.join(os.tmpdir(), 'cms-')); let n = 0, stage = { w: 1080, h: 1920 };
  for (const sp of specs) {
    const abs = path.resolve(sp); if (!fs.existsSync(abs)) { console.error('⛔ 장면 파일이 없어요:', sp); process.exit(1); }
    const url = pathToFileURL(path.join(ROOT, 'player', 'scene.html')).href + '?s=' + encodeURIComponent(pathToFileURL(abs).href);   // 윈도우 C:\ 경로도 file:/// 주소로
    await p.goto(url, { waitUntil: 'networkidle0', timeout: 120000 });
    await p.waitForFunction(() => window.__ready && window.__kit, { timeout: 120000 });
    for (let k = 0; k < 120 && await p.evaluate(() => [...document.fonts].some(f => f.status === 'loading')); k++) await new Promise(r => setTimeout(r, 500));   // 아직 받는 중인 폰트가 있으면 기다림(최대 60초)
    if (errs.length) { console.error('⛔ 장면 오류:', name(sp), errs.join(' | ')); process.exit(1); }
    const bad = await p.evaluate(() => [...new Set([...document.fonts].filter(f => f.status === 'error').map(f => f.family))]);
    if (bad.length) console.warn('⚠️ 못 불러온 폰트(인터넷 연결 확인):', bad.join(', '));
    stage = await p.evaluate(() => ({ w: window.STAGE_W || 1080, h: window.STAGE_H || 1920 })); if (specs.length === 1) opt.spec = await p.evaluate(() => window.SPEC);   // 효과음 계산용
    if (stage.w !== 1080 || stage.h !== 1920) await p.setViewport({ width: stage.w, height: stage.h });
    const clear = !!opt.over || await p.evaluate(() => !!(window.SPEC.bg && window.SPEC.bg.type === 'none'));
    const dur = V ? V.dur : await p.evaluate(() => window.__dur);
    if (opt.still !== undefined) { const t = Math.min(+opt.still, dur); await p.evaluate(t => window.seek(t), t); const o = opt.out && specs.length === 1 ? path.resolve(opt.out) : path.join(OUTDIR, `${name(sp)}_${t}.png`); fs.mkdirSync(path.dirname(o), { recursive: true }); await shoot(t, o, clear); console.log('✔ 미리보기', o); continue; }
    const N = Math.round(dur * opt.fps);
    if (V) {   // 영상 위 자막: 투명 프레임. 화면이 바로 앞 프레임과 같으면 다시 찍지 않고 그 파일을 이어 씀(긴 영상도 빠름)
      let prev = null, shots = 0;
      for (let f = 0; f < N; f++) { const sig = await p.evaluate(t => { window.seek(t); const s = document.body.innerHTML; let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) + ':' + s.length; }, f / opt.fps);
        const fp = path.join(tmp, `f${String(n++).padStart(5, '0')}.png`);
        if (prev && sig === prev.sig) { try { fs.linkSync(prev.fp, fp); } catch (e) { fs.copyFileSync(prev.fp, fp); } }
        else { await shoot(f / opt.fps, fp, true); prev = { sig, fp }; shots++; } }
      console.log(`✔ 자막 ${name(sp)} ${dur.toFixed(2)}초 (${N}프레임, 새로 찍은 것 ${shots})`); continue; }
    for (let f = 0; f < N; f++) { await p.evaluate(t => window.seek(t), f / opt.fps); await shoot(f / opt.fps, path.join(tmp, `f${String(n++).padStart(5, '0')}.png`), clear); }
    console.log(`✔ ${name(sp)} ${dur}초 (${N}프레임)`);
  }
  await b.close();
  if (opt.still !== undefined) return;
  const base = V ? name(specs[0]) + '_over' : (specs.length === 1 ? name(specs[0]) : 'scenes_' + specs.length);
  const out = path.resolve(opt.out || path.join(OUTDIR, base + '.mp4'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const ENC = ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(opt.crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart'];
  if (V) {   // 영상을 자막 화면 크기로 맞춘 뒤(넘치는 쪽은 가운데 기준으로 자름) 투명 자막을 얹음. 색 변환은 BT.709로
    const fc = `[0:v]scale=${stage.w}:${stage.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${stage.w}:${stage.h},setsar=1,fps=${opt.fps},format=gbrp[bg];[1:v]format=gbrap[ov];[bg][ov]overlay=0:0:format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]`;
    execFileSync(ffmpeg, ['-y', '-v', 'error', '-i', path.resolve(opt.over), '-framerate', String(opt.fps), '-i', path.join(tmp, 'f%05d.png'), '-filter_complex', fc, '-map', '[v]', ...(V.audio ? ['-map', '0:a:0', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'] : []), ...ENC, out], { stdio: 'inherit' });
  } else {
    execFileSync(ffmpeg, ['-y', '-v', 'error', '-framerate', String(opt.fps), '-i', path.join(tmp, 'f%05d.png'), '-vf', 'format=rgb24,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1',
      '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1', '-pix_fmt', 'yuv420p', '-crf', String(opt.crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], { stdio: 'inherit' });
  }
  if (!opt.keep) fs.rmSync(tmp, { recursive: true, force: true });
  const evs = opt.spec ? SFX.events(opt.spec) : [];   // 예능 자막 효과음(장면 파일 sfx: true 또는 줄마다 sfx)일 때만
  if (evs.length) { const tmpOut = out.replace(/\.mp4$/, '') + '_sfxtmp.mp4'; SFX.mix(ffmpeg, out, evs, tmpOut, !!(V && V.audio)); fs.renameSync(tmpOut, out); console.log(`✔ 효과음 ${evs.length}개`); }
  if (opt.brand) { const BRAND = require('./lib/brand.cjs'), br = BRAND.load(opt.brand === true ? undefined : opt.brand);   // --brand: watermark/logo (+ --brand-cards: intro/outro)
    if (br) BRAND.finish(out, br, { nointro: !opt.brandCards, nooutro: !opt.brandCards }); else console.warn('⚠️ --brand: no active brand'); }
  console.log('✔ 영상', out);
})().catch(e => { console.error('⛔', e.message); process.exit(1); });
