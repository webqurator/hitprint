#!/usr/bin/env node
// 영상 색 재기 → 그 영상에서 뽑은 자막 색 추천
//   node scripts/palette.cjs my/talk.mp4 [--zone 0.62,0.80] [--n 6]
//   --zone 자막이 놓일 세로 범위(화면 높이 비율, 기본 9:16 0.62~0.80 / 16:9 0.78~0.95) · --n 훑을 장면 수(기본 6)
// 영상 여러 장면에서 실제로 보이는 색(소파·옷·벽·입술·소품)을 뽑고, 자막 자리에서 읽히는 밝기로 바꿔 후보를 줘요.
// 고르는 법: 강조어는 영상 속 색에서, 안 좋은 말은 그중 따뜻한 빨강·주황 계열에서, 나머지는 기본 글자색.
const path = require('path'), { spawnSync } = require('child_process');
let ffmpeg; try { ffmpeg = require('ffmpeg-static'); } catch (e) { console.error('⛔ 준비가 안 됐어요. 스킬 폴더에서 먼저 실행: npm install'); process.exit(1); }
const args = process.argv.slice(2), opt = {}; let file;
for (let i = 0; i < args.length; i++) { if (args[i] === '--zone') opt.zone = args[++i].split(',').map(Number); else if (args[i] === '--n') opt.n = +args[++i]; else file = args[i]; }
if (!file) { console.log('쓰는 법: node scripts/palette.cjs <영상.mp4> [--zone 0.62,0.80] [--n 6]'); process.exit(0); }
const SRC = path.resolve(file), info = spawnSync(ffmpeg, ['-hide_banner', '-i', SRC], { encoding: 'utf8' }).stderr || '';
const dur = (m => m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 10)(/Duration: (\d+):(\d+):([\d.]+)/.exec(info));
const v = /Video:[^\n]*?(\d{2,5})x(\d{2,5})/.exec(info), LAND = v ? +v[1] > +v[2] : false;
const W = LAND ? 192 : 108, H = LAND ? 108 : 192, zone = opt.zone || (LAND ? [0.78, 0.95] : [0.62, 0.80]), N = opt.n || 6;
const frames = []; for (let k = 0; k < N; k++) { const at = dur * (k + 0.5) / N;
  const raw = spawnSync(ffmpeg, ['-v', 'error', '-ss', String(at), '-i', SRC, '-frames:v', '1', '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 24 }).stdout;
  if (raw && raw.length >= W * H * 3) frames.push(raw); }
if (!frames.length) { console.error('⛔ 영상을 못 읽었어요:', file); process.exit(1); }
const hex = c => '#' + c.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
const lin = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function hsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, s, l]; }
function rgb([h, s, l]) { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; }
const hueName = h => h < 15 || h >= 345 ? '빨강·로즈' : h < 40 ? '주황·코럴' : h < 55 ? '금색·머스터드' : h < 70 ? '노랑' : h < 100 ? '올리브·연두' : h < 160 ? '초록' : h < 200 ? '청록' : h < 250 ? '파랑·남색' : h < 290 ? '보라' : '분홍·자두';
// 자막 자리 평균(어두운지 밝은지)
let zs = [0, 0, 0], zn = 0; frames.forEach(raw => { for (let y = Math.floor(zone[0] * H); y < Math.ceil(zone[1] * H); y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3; zs[0] += raw[i]; zs[1] += raw[i + 1]; zs[2] += raw[i + 2]; zn++; } });
const zAvg = zs.map(q => q / zn), dark = lum(zAvg) < 0.4;
// 영상 속 색: 채도 있는 픽셀을 색상 15° 칸으로 모음(피부처럼 넓게 깔린 색도 들어가요)
const bins = {}; let tot = 0; frames.forEach(raw => { for (let i = 0; i < raw.length; i += 3) { const c = [raw[i], raw[i + 1], raw[i + 2]], [h, s, l] = hsl(c); tot++; if (s < 0.2 || l < 0.08 || l > 0.92) continue; if (h >= 8 && h <= 40 && s < 0.6 && l > 0.42 && l < 0.86) continue;   /* 피부색은 빼요(자막 색으로 쓰면 칙칙해요) */
  const k = Math.floor(h / 15); (bins[k] = bins[k] || { n: 0, h: 0, s: 0, l: 0 }); bins[k].n++; bins[k].h += h; bins[k].s += s; bins[k].l += l; } });
const found = Object.values(bins).filter(b => b.n / tot > 0.0015).map(b => ({ h: b.h / b.n, s: b.s / b.n, l: b.l / b.n, p: b.n / tot })).sort((a, b) => b.p - a.p);
// 색마다 자막용으로: 어두운 자리면 밝고 선명하게, 밝은 자리면 진하게. 대비 3 이상까지 밝기 조절
const cands = []; found.forEach(f => { if (cands.some(c => Math.min(Math.abs(c.h - f.h), 360 - Math.abs(c.h - f.h)) < 22)) return;
  let s = Math.min(1, Math.max(f.s, 0.78)), l = dark ? Math.max(f.l, 0.58) : Math.min(f.l, 0.34), c = rgb([f.h, s, l]);
  for (let k = 0; k < 14 && contrast(c, zAvg) < 4.5; k++) { l = dark ? Math.min(0.86, l + 0.025) : Math.max(0.1, l - 0.025); c = rgb([f.h, s, l]); }
  const chip = f.l < 0.32 ? hex(rgb([f.h, Math.min(1, f.s + 0.15), Math.max(0.18, f.l)])) : null;   // 어두운 영상 색 = 칩(상자) 바탕 후보, 글자는 흰색
  cands.push({ h: f.h, p: f.p, name: hueName(f.h), src: hex(rgb([f.h, f.s, f.l])), cap: hex(c), k: contrast(c, zAvg), chip }); });
const warm = cands.filter(c => c.h < 40 || c.h >= 340), base = dark ? '#FFFFFF' : '#1C1B22';
console.log(`# ${path.basename(file)} (장면 ${frames.length}개)`);
console.log(`자막 자리(세로 ${zone[0]}~${zone[1]}) 평균 ${hex(zAvg)} → ${dark ? '어두움, 기본 글자 흰색' : '밝음, 기본 글자 진한 색'} ${base}`);
console.log('영상 속 색 → 자막용 후보(많이 보이는 순):');
cands.slice(0, 7).forEach(c => console.log(`  ${c.name.padEnd(7)} 영상 ${c.src} (${(c.p * 100).toFixed(1)}%) → 글자 ${c.cap} 대비 ${c.k.toFixed(1)}${c.chip ? ` · 칩 바탕 ${c.chip}(흰 글자)` : ''}`));
console.log(`안 좋은 말 후보: ${warm.length ? warm.map(c => `${c.name} ${c.cap}`).join(' · ') : '영상에 따뜻한 색이 적어요 → 빨강~주황 #FF5A3C'}`);
console.log('고르는 법: 강조어 2~3색을 위 후보에서(영상과 같은 색 가족이라 어울려요), 안 좋은 말은 따뜻한 후보, 나머지는 기본 글자색. 고른 값을 style의 accent·accent2·neg에 넣고 줄마다 tone으로 써요.');
