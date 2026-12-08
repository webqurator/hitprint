// 효과음: 「예능 자막으로 해줘 / 예능 자막처럼」일 때만 켬(장면 파일 맨 위 sfx: true). 기본 SNS 자막엔 소리를 넣지 않음.
// 룩마다 견본판 칸에서 쓰던 소리 그대로(파일·반음·시차). 크기는 말소리 기준(쾅 −16 · 한숨 −18 · 톡 −22 · 나머지 −19dB), 효과음마다 꼭짓점 −2dBFS 부드러운 제한.
// 한 장면(card)에 소리는 하나: 그 장면에서 가장 큰 예능 룩 줄(보통 큰 줄). 줄에 sfx: '파일이름' 또는 [{file,dt,semi,db}]를 직접 주면 그대로, sfx: false면 소리 없음.
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process');
const DIR = path.join(__dirname, '..', '..', '..', 'sfx'), SR = 48000;   // hitprint sfx pack (Earshot·CC0)
const BY_LOOK = { '하얀 빛': [['띵', 0, 0]], '자홍 빛': [['뾰옹', 0, 10]], '주황 네온': [['쾅', 0, 0]], '파란 빛': [['띵', 0, -2]], '메탈': [['딸깍', 0, -7]],
  '석양': [['반짝', 0, 5]], '솜사탕': [['반짝', 0, 5]], '사이다': [['뾰옹', 0, 12]], '주황 딱지': [['팝', 0, 0, -19]], '노랑 딱지': [['쾅', 0, 0]],
  '두 겹 테두리': [['딸깍', 0, -9]], '보라 딱지': [['반짝', 0, 12]], '불맛': [['쾅', 0, 0]], '천사 날개': [['반짝', 0, -12]], '방송 금빛': [['띵', 0, 2]],
  '방송 흰': [['반짝', 0, 12]], '한숨 김': [['잔잔', 0, 0]], '따옴표': [['띵', 0, -2]], '하트 뿅': [['팝', 0, 0]], '공포': [['저음', 0, 0]],
  'ㅋㅋ 폭발': [['팝', 0, 0], ['팝', 0.067, 3], ['팝', 0.133, 0], ['팝', 0.2, 3], ['팝', 0.267, 0]], '@nametag': [['팝', 0, 0, -19]], '@tape': [['팝', 0, 0]] };
const REL = { '쾅': -16, '잔잔': -18, '저음': -18, '팝': -22 };
const keyOf = it => (typeof it.look === 'string' && BY_LOOK[it.look]) ? it.look : it.nametag ? '@nametag' : it.tape ? '@tape' : null;
// 장면 파일 → 효과음 사건 [{t, file, semi, db}]
function events(spec) { const out = [];
  for (const c of spec.cards || []) { const items = (c.items || []).filter(it => it.kind !== 'image');
    const explicit = items.filter(it => it.sfx !== undefined && it.sfx !== false && it.sfx !== true);
    const auto = items.filter(it => it.sfx !== false && keyOf(it)), pick = explicit.length ? explicit : (spec.sfx ? [...new Set([auto.filter(it => keyOf(it) !== 'ㅋㅋ 폭발').sort((a, b) => (b.size || 0) - (a.size || 0))[0], ...auto.filter(it => keyOf(it) === 'ㅋㅋ 폭발')])].filter(Boolean) : []);   // 큰 줄 하나 + ㅋㅋㅋ 같은 반응 스티커는 따로
    for (const it of pick) { const t0 = (c.in || 0) + (it.delay || 0);
      const list = typeof it.sfx === 'string' ? [[it.sfx, 0, 0]] : Array.isArray(it.sfx) ? it.sfx.map(e => typeof e === 'string' ? [e, 0, 0] : [e.file, e.dt || 0, e.semi || 0, e.db]) : BY_LOOK[keyOf(it)];
      for (const [file, dt, semi, db] of list) out.push({ t: +(t0 + dt).toFixed(3), file, semi, db: db ?? REL[file] ?? -19 }); } }
  return out.sort((a, b) => a.t - b.t); }
function dec(ff, file, af, ch) { const r = spawnSync(ff, ['-v', 'error', '-i', file, '-ac', String(ch), '-ar', String(SR), ...(af ? ['-af', af] : []), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length)); }
const rmsOf = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a) + 1e-12); };
// 영상(소리 있으면 말소리 기준, 없으면 −20dBFS 기준)에 효과음을 섞어 out으로
function mix(ff, video, evs, out, hasAudio) {
  const dur = parseFloat((/Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync(ff, ['-hide_banner', '-i', video], { encoding: 'utf8' }).stderr) || []).slice(1).reduce((a, v, i) => a + v * [3600, 60, 1][i], 0)) || 0;
  const N = Math.ceil(dur * SR), voice = hasAudio ? dec(ff, video, null, 2) : new Float32Array(N * 2), L = Math.min(N, voice.length / 2);
  let SPEECH = 0.1; if (hasAudio) { const m = new Float32Array(L); for (let i = 0; i < L; i++) m[i] = (voice[2 * i] + voice[2 * i + 1]) / 2; const w = SR / 10, win = [];
    for (let i = 0; i + w < L; i += w / 2) win.push(rmsOf(m, i, i + w)); const s = [...win].sort((a, b) => a - b), cut = s[Math.floor(s.length * 0.6)] || 0, hi = s.filter(v => v > cut); if (hi.length) SPEECH = hi[Math.floor(hi.length / 2)]; }
  const track = new Float32Array(L);
  for (const e of evs) { const f = path.join(DIR, e.file + '.m4a'); if (!fs.existsSync(f)) { console.warn('⚠️ missing sfx:', e.file); continue; }
    const lp = e.file === '띵' ? 1600 : 7000, x = dec(ff, f, (e.semi ? `asetrate=${SR}*${Math.pow(2, e.semi / 12).toFixed(5)},aresample=${SR},` : '') + `highpass=f=150,lowpass=f=${lp}`, 1);
    const env = []; for (let i = 0; i + 480 <= x.length; i += 480) env.push(rmsOf(x, i, i + 480)); const mx = Math.max(...env, 1e-9);
    const on = env.findIndex(v => v > mx * 0.1), endB = env.length - [...env].reverse().findIndex(v => v > mx * 0.03);
    const y = x.slice(on * 480, Math.min(x.length, endB * 480 + 2400)), fo = Math.min(y.length, Math.round(0.03 * SR)); for (let i = 0; i < fo; i++) y[y.length - fo + i] *= 1 - i / fo;   // 앞 무음 자르고 끝 30ms 페이드
    const w = SR / 10; let pk = 0; if (y.length > w) { for (let i = 0; i + w < y.length; i += 240) pk = Math.max(pk, rmsOf(y, i, i + w)); } else pk = rmsOf(y, 0, y.length);
    const g = SPEECH * Math.pow(10, e.db / 20) / Math.max(pk, 1e-9), a = Math.round(e.t * SR);
    for (let i = 0; i < y.length && a + i < L; i++) if (a + i >= 0) track[a + i] += Math.tanh(y[i] * g / 0.79) * 0.79; }
  const pcm = Buffer.alloc(L * 4);   // 16bit 스테레오
  for (let i = 0; i < L; i++) for (let c = 0; c < 2; c++) { let v = voice[2 * i + c] + track[i]; const av = Math.abs(v); if (av > 0.85) v = Math.sign(v) * (0.85 + 0.1 * Math.tanh((av - 0.85) / 0.1)); pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), (2 * i + c) * 2); }
  const wav = path.join(os.tmpdir(), `cms-sfx-${process.pid}.wav`), hd = Buffer.alloc(44); hd.write('RIFF', 0); hd.writeUInt32LE(36 + pcm.length, 4); hd.write('WAVEfmt ', 8); hd.writeUInt32LE(16, 16); hd.writeUInt16LE(1, 20); hd.writeUInt16LE(2, 22); hd.writeUInt32LE(SR, 24); hd.writeUInt32LE(SR * 4, 28); hd.writeUInt16LE(4, 32); hd.writeUInt16LE(16, 34); hd.write('data', 36); hd.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(wav, Buffer.concat([hd, pcm]));
  const r = spawnSync(ff, ['-v', 'error', '-y', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]); fs.rmSync(wav, { force: true });
  if (r.status) throw new Error('효과음 섞기 실패: ' + r.stderr); }
module.exports = { events, mix, BY_LOOK };
