// Check a finished video and print a "검증됨" card: frame size, length, sound, loudness, caption safe area.
//   node scripts/verify.cjs <video.mp4>            (exit 1 if any ✘)
//   require('./verify.cjs').verify(file, { cap: { y, h } })   → { ok, lines }   (cap = caption box in px, optional)
const { spawnSync } = require('child_process'), path = require('path');
// Limits. Shorts allow up to 3 min; platforms level to about -14 LUFS, so anything from -20 to -12 plays fine.
const MAX_SEC = 180, LUFS = [-20, -12], PEAK_MAX = -1, SAFE = [0.08, 0.86];   // SAFE: captions should stay between 8% and 86% of the height (title/buttons sit below)

function verify(file, o = {}) {
  const ff = require('ffmpeg-static'), L = [], add = (ok, t) => L.push({ ok, t });
  const info = spawnSync(ff, ['-hide_banner', '-i', file], { encoding: 'utf8' }).stderr || '';
  const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(info), v = /Video:.*?(\d{3,5})x(\d{3,5}).*?([\d.]+) fps/.exec(info), hasA = /Audio:/.test(info);
  if (!d || !v) return { ok: false, lines: [{ ok: false, t: '영상을 읽을 수 없어요' }] };
  const sec = +d[1] * 3600 + +d[2] * 60 + +d[3], W = +v[1], H = +v[2];
  add((W === 1080 && H === 1920) || (W === 1920 && H === 1080), `화면 ${W}×${H} · ${Math.round(+v[3])}fps${W === 1080 && H === 1920 ? ' (쇼츠)' : W === 1920 && H === 1080 ? ' (가로)' : ' — 1080×1920이 아니에요'}`);
  add(H < W || sec <= MAX_SEC, `길이 ${sec.toFixed(1)}초${H > W ? (sec <= MAX_SEC ? ' (쇼츠 3분 이하)' : ' — 쇼츠는 3분까지예요') : ''}`);
  if (!hasA) add(false, '소리가 없어요');
  else {
    const e = spawnSync(ff, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }).stderr || '';
    const sum = e.slice(e.lastIndexOf('Summary:')), i = /I:\s+(-?[\d.]+) LUFS/.exec(sum), p = /Peak:\s+(-?[\d.]+) dBFS/.exec(sum);
    if (!i) add(false, '음량을 잴 수 없어요');
    else { const I = +i[1], P = p ? +p[1] : null;
      add(I >= LUFS[0] && I <= LUFS[1], `음량 ${I.toFixed(1)} LUFS${I < LUFS[0] ? ' — 너무 작아요' : I > LUFS[1] ? ' — 너무 커요' : ''}`);
      if (P != null) add(P <= PEAK_MAX, `최고 음량 ${P.toFixed(1)} dB${P > PEAK_MAX ? ' — 소리가 찢어질 수 있어요' : ''}`); }
  }
  if (o.cap) { const a = o.cap.y / H, b = (o.cap.y + o.cap.h) / H, ok = a >= SAFE[0] && b <= SAFE[1];
    add(ok, `자막 자리 화면의 ${Math.round(a * 100)}~${Math.round(b * 100)}%${ok ? ' (안전 영역 안)' : b > SAFE[1] ? ' — 아래쪽 제목·버튼과 겹칠 수 있어요' : ' — 위쪽에 너무 붙었어요'}`); }
  return { ok: L.every(x => x.ok), lines: L };
}
function card(file, o) {
  const r = verify(file, o);
  console.log(`┌ ${r.ok ? '✓ 검증됨' : '⚠ 확인 필요'} — ${path.basename(file)}`);
  r.lines.forEach(x => console.log(`│ ${x.ok ? '✓' : '✘'} ${x.t}`));
  console.log('└' + (o && o.cap ? '' : ' (자막 자리는 리메이크 조립 때만 검사해요)'));
  return r;
}
module.exports = { verify, card };
if (require.main === module) {
  const f = process.argv[2]; if (!f) { console.log('쓰는 법: node scripts/verify.cjs <영상.mp4>'); process.exit(0); }
  process.exit(card(f).ok ? 0 : 1);
}
