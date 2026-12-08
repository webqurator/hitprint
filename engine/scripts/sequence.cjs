#!/usr/bin/env node
// Render several scenes into one video, with a transition between each pair.
//   node scripts/sequence.cjs seq.json [--out out/x.mp4]
//   seq.json = { "scenes": [ { "spec": "a.js" }, { "spec": "b.js", "in": { "kind": "slide", "ms": 500 } } ] }
//   "in" is the transition into that scene. If it's missing, the cut is hard.
// ponytail: ffmpeg xfade/acrossfade does the transitions. Use a custom shader only when a kind xfade lacks is needed.
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync, spawn } = require('child_process');
const ffmpeg = require('ffmpeg-static');
const ROOT = path.resolve(__dirname, '..');

const KINDS = { cut: null, fade: 'fade', dissolve: 'dissolve', blur: 'hblur', slide: 'slideleft', slideup: 'slideup', wipe: 'wipeleft', push: 'smoothleft', circle: 'circleopen', zoom: 'zoomin', pixel: 'pixelize', flash: 'fadewhite', dip: 'fadeblack' };

const args = process.argv.slice(2), seqPath = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--out');
if (!seqPath) { console.log('Usage: node scripts/sequence.cjs <seq.json> [--out out/result.mp4]\nTransitions: ' + Object.keys(KINDS).join(' · ')); process.exit(0); }
const SEQ = JSON.parse(fs.readFileSync(seqPath, 'utf8')), DIR = path.dirname(path.resolve(seqPath));
const oi = args.indexOf('--out'), out = path.resolve(oi >= 0 ? args[oi + 1] : SEQ.out ? path.resolve(DIR, SEQ.out) : path.join(ROOT, 'out', path.basename(seqPath, '.json') + '.mp4'));
const run = (cmd, a) => { const r = spawnSync(cmd, a, { encoding: 'utf8' }); if (r.status) { console.error(r.stdout, r.stderr); process.exit(1); } return r; };
const durOf = f => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync(ffmpeg, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr); return +m[1] * 3600 + +m[2] * 60 + +m[3]; };
const hasAudio = f => /Stream[^\n]*Audio:/.test(spawnSync(ffmpeg, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-seq-'));
// Scenes are independent, so render them in parallel. Concurrency = half the cores (each puppeteer instance uses a lot of memory).
// ponytail: one Chrome per scene. Switch to sharing one Chrome with multiple tabs if memory gets tight.
let done = 0;
const JOBS = Math.max(1, +(process.env.HP_JOBS || Math.floor(os.cpus().length / 2)));
const renderOne = (s, i, tries = 0) => new Promise(res => {
  const spec = path.resolve(DIR, s.spec), clip = path.join(tmp, `c${i}.mp4`);
  if (s.in && !(s.in.kind in KINDS)) { console.error(`⛔ Unknown transition: ${s.in.kind} (available: ${Object.keys(KINDS).join(', ')})`); process.exit(1); }
  const ch = spawn(process.execPath, [path.join(__dirname, 'render.cjs'), spec, '--out', clip]); let err = '';
  ch.stdout.on('data', d => err += d); ch.stderr.on('data', d => err += d);
  ch.on('close', code => { if (code && tries < 1) { console.log(`↻ ${path.basename(spec)} retrying`); return res(renderOne(s, i, tries + 1)); }   // transient failures (network fonts, load) get one retry
    if (code) { console.error(`⛔ ${path.basename(spec)}\n${err}`); process.exit(1); }
    done++; const d = durOf(clip); console.log(`✔ ${i + 1}/${SEQ.scenes.length} ${path.basename(spec)} ${d.toFixed(2)}s`);
    res({ clip, d, audio: hasAudio(clip), tin: s.in && KINDS[s.in.kind] ? { name: KINDS[s.in.kind], sec: (s.in.ms || 500) / 1000 } : null }); });
});

(async () => {
const t0 = Date.now(), clips = new Array(SEQ.scenes.length); let next = 0;
console.log(`· rendering ${SEQ.scenes.length} scenes (parallel ${JOBS}) — usually 1~3 min per scene; this is not stuck`);
const beat = setInterval(() => console.log(`  … still rendering: ${done}/${SEQ.scenes.length} scenes done, ${Math.round((Date.now() - t0) / 1000)}s`), 20000);
await Promise.all(Array.from({ length: Math.min(JOBS, SEQ.scenes.length) }, async () => { while (next < SEQ.scenes.length) { const i = next++; clips[i] = await renderOne(SEQ.scenes[i], i); } }));
clearInterval(beat); console.log(`  render ${((Date.now() - t0) / 1000).toFixed(1)}s (parallel ${JOBS})`);

// Every clip gets an audio track so the audio chain lines up with the video (silence where there was no sound).
const inputs = [], fc = [];
clips.forEach((c, i) => {
  inputs.push('-i', c.clip);
  fc.push(`[${i}:v]settb=AVTB,fps=30,format=yuv420p[v${i}]`);
  fc.push(c.audio ? `[${i}:a]aresample=48000,aformat=channel_layouts=stereo[a${i}]` : `anullsrc=r=48000:cl=stereo,atrim=0:${c.d.toFixed(3)}[a${i}]`);
});
let vPrev = 'v0', aPrev = 'a0', t = clips[0].d;
for (let i = 1; i < clips.length; i++) {
  const c = clips[i], vo = `vx${i}`, ao = `ax${i}`;
  if (c.tin) {
    const sec = Math.min(c.tin.sec, clips[i - 1].d / 2, c.d / 2);
    fc.push(`[${vPrev}][v${i}]xfade=transition=${c.tin.name}:duration=${sec.toFixed(3)}:offset=${(t - sec).toFixed(3)}[${vo}]`);
    fc.push(`[${aPrev}][a${i}]acrossfade=d=${sec.toFixed(3)}[${ao}]`);
    t += c.d - sec;
  } else {
    fc.push(`[${vPrev}][v${i}]concat=n=2:v=1:a=0,settb=AVTB,fps=30[${vo}]`, `[${aPrev}][a${i}]concat=n=2:v=0:a=1[${ao}]`);   // concat changes the timebase → normalize so the next xfade matches
    t += c.d;
  }
  vPrev = vo; aPrev = ao;
}
fs.mkdirSync(path.dirname(out), { recursive: true });
run(ffmpeg, ['-y', '-v', 'error', ...inputs, '-filter_complex', fc.join(';'), '-map', `[${vPrev}]`, '-map', `[${aPrev}]`,
  '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '18', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`✔ Video ${out} (${t.toFixed(2)}s, ${clips.length} scenes)`);
})();
