// Cut the quiet gaps out of a talking video (before captions, so caption times match the trimmed video).
//   node scripts/trim.cjs <video.mp4> [--min 0.5] [--db -35] [--keep 0.12] [--out file.mp4]
//   --min  : gaps shorter than this (sec) are left alone     --db : quieter than this counts as silence
//   --keep : breath left on each side of a cut (sec)
//   node scripts/trim.cjs --selftest
const { spawnSync } = require('child_process'), path = require('path');

// silences [[start,end]…] → the parts to keep [[a,b]…], leaving `keep` sec of each gap on both sides
function keepParts(sil, dur, keep) {
  const out = []; let t = 0;
  for (const [s, e] of sil) { const a = s <= 0.01 ? 0 : s + keep, b = e >= dur - 0.01 ? dur : e - keep;   /* at the very start/end: keep one breath, not two */
    if (b - a <= 0.05) continue; if (a > t) out.push([t, a]); t = b; }
  if (dur - t > 0.05) out.push([t, dur]);
  return out;
}
if (process.argv[2] === '--selftest') {
  const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
  eq(keepParts([], 10, 0.1), [[0, 10]]);
  eq(keepParts([[2, 4]], 10, 0.5), [[0, 2.5], [3.5, 10]]);
  eq(keepParts([[0, 1], [9, 10]], 10, 0.25), [[0.75, 9.25]]);        // silence at both ends
  eq(keepParts([[2, 2.2]], 10, 0.1), [[0, 10]]);                     // gap too small to cut once breaths are kept
  console.log('✔ selftest'); process.exit(0);
}

const a = process.argv.slice(2), opt = { min: 0.5, db: -35, keep: 0.12 }; let src;
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); if (a[i].startsWith('--')) opt[k] = k === 'out' ? a[++i] : +a[++i]; else src = a[i]; }
if (!src) { console.log('쓰는 법: node scripts/trim.cjs <영상.mp4> [--min 0.5] [--db -35] [--keep 0.12] [--out 결과.mp4]'); process.exit(0); }
const ff = require('ffmpeg-static');
const det = spawnSync(ff, ['-hide_banner', '-nostats', '-i', src, '-af', `silencedetect=noise=${opt.db}dB:d=${opt.min}`, '-vn', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }).stderr || '';
const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(det); if (!d) { console.error('⛔ 영상을 읽을 수 없어요: ' + src); process.exit(1); }
const dur = +d[1] * 3600 + +d[2] * 60 + +d[3];
const st = [...det.matchAll(/silence_start: (-?[\d.]+)/g)].map(m => Math.max(0, +m[1])), en = [...det.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
const parts = keepParts(st.map((s, i) => [s, en[i] ?? dur]), dur, opt.keep), kept = parts.reduce((s, [x, y]) => s + y - x, 0);
if (dur - kept < 0.3) { console.log(`쉬는 구간이 거의 없어요(${opt.min}초 이상, ${opt.db}dB 이하 기준). 그대로 써요.`); process.exit(0); }
const out = opt.out || src.replace(/\.[^.]+$/, '') + '_trim.mp4';
const ex = parts.map(([x, y]) => `between(t,${x.toFixed(3)},${y.toFixed(3)})`).join('+');
const r = spawnSync(ff, ['-y', '-v', 'error', '-i', src, '-vf', `select='${ex}',setpts=N/FRAME_RATE/TB`, '-af', `aselect='${ex}',asetpts=N/SR/TB`,
  '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], { encoding: 'utf8' });
if (r.status) { console.error('⛔ 자르기 실패: ' + (r.stderr || '').slice(-400)); process.exit(1); }
console.log(`✔ ${out}\n  쉬는 구간 ${parts.length - 1 + (parts[0][0] > 0.01 ? 1 : 0) + (parts[parts.length - 1][1] < dur - 0.01 ? 1 : 0)}곳을 잘랐어요: ${dur.toFixed(1)}초 → ${kept.toFixed(1)}초 (${(dur - kept).toFixed(1)}초 줄임)`);
