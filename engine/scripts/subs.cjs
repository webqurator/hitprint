#!/usr/bin/env node
// 영상 위 자막: 자막 파일(JSON 또는 SRT) → 자막 장면 파일(.js) → 내 영상 위에 얹은 mp4
//   node scripts/subs.cjs my/talk.json                         → my/talk.js + out/talk.mp4 (json에 video가 있으면)
//   node scripts/subs.cjs my/talk.srt --video my/talk.mp4      → SRT 그대로, 기본 효과로
//   --size 9:16|16:9 · --fx 줄줄이 올라오기(기본 효과 이름) · --no-render(장면 파일만)
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
// 효과 이름표: id(wordPush) 또는 한글 이름(어절 밀기) → id
const NAMES = JSON.parse(fs.readFileSync(path.join(ROOT, 'names.json'), 'utf8')).scenes;   // [id, ko, bundle]
const resolveFx = v => { const s = String(v); const r = NAMES.find(([id, ko]) => id === s || ko === s); return r ? r[0] : s; };
const args = process.argv.slice(2), opt = {}; let input;
for (let i = 0; i < args.length; i++) { const a = args[i];
  if (a === '--video') opt.video = args[++i]; else if (a === '--size') opt.size = args[++i]; else if (a === '--fx') { opt.fx = args[++i]; while (i + 1 < args.length && !args[i + 1].startsWith('--') && !/\.(json|srt)$/i.test(args[i + 1])) opt.fx += ' ' + args[++i]; } else if (a === '--out') opt.out = args[++i];   // --fx는 띄어쓴 한글 이름도(--fx 어절 밀기)
  else if (a === '--no-render') opt.noRender = true; else input = a; }
if (!input) { console.log('쓰는 법: node scripts/subs.cjs <자막.json | 자막.srt> [--video 내영상.mp4] [--size 9:16|16:9] [--fx 효과 이름]'); process.exit(0); }
const IN = path.resolve(input), DIR = path.dirname(IN), BASE = path.basename(IN).replace(/\.(json|srt)$/i, '');

// ── 자막 읽기 ──
function srt(txt) { return txt.replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim().split('\n')).filter(L => L.length >= 2).map(L => {
  const k = L.findIndex(x => x.includes('-->')), m = L[k].match(/(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/), s = (h, mi, se, ms) => +h * 3600 + +mi * 60 + +se + +ms / 1000;
  return { t0: s(m[1], m[2], m[3], m[4]), t1: s(m[5], m[6], m[7], m[8]), text: L.slice(k + 1).join('\n') }; }); }
const J = /\.srt$/i.test(IN) ? { lines: srt(fs.readFileSync(IN, 'utf8')) } : JSON.parse(fs.readFileSync(IN, 'utf8'));
const SIZE = opt.size || J.size || '9:16', LAND = SIZE === '16:9', W = LAND ? 1920 : 1080, H = LAND ? 1080 : 1920;
// 타이포 규칙(시험): typo.ls = 자간(기본 0), typo.lh = 'auto'면 행간을 글자 크기로 — 30px 미만 1.6, 80px 미만 1.45, 그 이상 1.3
const TY = J.typo || null, LS = TY && TY.ls !== undefined ? String(TY.ls) : null, lhOf = px => px < 30 ? 1.6 : px < 80 ? 1.45 : 1.3;
const FAST = J.pace === 'fast';   // 빠른 토킹헤드 리듬: 기본은 바로 바뀜(cut) + 강조 줄만 효과, 효과 속도 1.8배, 자막 자리는 얼굴 가까이
const DEF_FX = opt.fx || J.fx || (FAST ? 'cut' : (LAND ? 'bottomSub' : 'lineRise'));
const SPEED = J.speed || (FAST ? 1.8 : 1);
const BRAND = require('./lib/brand.cjs'), BR = J.brand === false ? null : BRAND.load(J.brand || undefined);
if (BR && BR.caption) { const c = BR.caption; J.style = Object.assign({}, c.font ? { font: BRAND.fam(c.font), subFont: BRAND.fam(c.font) } : {}, c.color ? { color: c.color } : {}, c.accent ? { accent: c.accent } : {}, J.style || {}); }
if (BR && J.sfx === undefined && BR.sfx !== undefined) J.sfx = BR.sfx;
const ST = Object.assign(LAND
  ? { font: 'Pretend', weight: 700, size: 54, color: '#FFFFFF', accent: '#FFD23F', accent2: '#C8FF3D', neg: '#FF4A2F', shadowY: 4, dim: 'rgba(0,0,0,.15)', y: H - 150, shadow: 'soft', maxW: W - 240 }
  : { font: 'Pretend', weight: 800, size: 72, color: '#FFFFFF', accent: '#FFD23F', accent2: '#C8FF3D', neg: '#FF4A2F', shadowY: 5, dim: 'rgba(0,0,0,.15)', y: Math.round(H * (FAST ? 0.55 : 0.6)),   /* 색 채우기 시작색 = 검정 15% */ shadow: 'soft', maxW: W - 160 }, J.style || {});
const ONLY_BOTTOM = J.lines.length && J.lines.every(L => !L.rows && !L.deco && resolveFx(L.fx || DEF_FX) === 'bottomSub');
if ((J.kind === 'vlog' || ONLY_BOTTOM) && !(J.style && J.style.font)) Object.assign(ST, { font: '온글잎 박다현체', weight: 400, boldWeight: 400, numWeight: 400, ls: '0', ws: '-0.14em', size: Math.round(ST.size * 1.12), glow: 'rgba(0,0,0,.42)', glowR: 10 }, J.style || {});
const VIDEO = opt.video ? path.resolve(opt.video) : (J.video ? path.resolve(DIR, J.video) : null);

// ── 글꼴: 폰트 페어링 목록(fonts.json) 이름이면 그 웹폰트 이름으로 ──
let family = ST.font; try { const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'references', 'fonts.json'), 'utf8')); const list = Array.isArray(F) ? F : (F.fonts || []);
  const hit = list.find(f => f.name === ST.font); if (hit && hit.family) family = hit.family; } catch (e) {}
if (LS !== null) ST.ls = LS;
const WS = ST.ws ? `;word-spacing:${ST.ws}` : '';   // 띄어쓰기 폭(폰트마다 다름: 손글씨는 넓어서 줄임)
// 다른 글꼴을 쓰려면 style.subFont(예: 본문과 같게 하려면 style.font와 같은 이름)
const PDH_ALL = ST.font === '온글잎 박다현체', SUBF = ST.subFont || '온글잎 박다현체', SUB_PDH = !PDH_ALL && SUBF === '온글잎 박다현체';
let subFam = SUBF; try { const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'references', 'fonts.json'), 'utf8')); const hit = (Array.isArray(F) ? F : (F.fonts || [])).find(f => f.name === SUBF); if (hit && hit.family) subFam = hit.family; } catch (e) {}
const SUBK = SUB_PDH ? 1.12 : 1;
const CAP = `font-family:'${family}';font-weight:${ST.weight};letter-spacing:${ST.ls || '-0.03em'}${WS}`;
const CAPB = `font-family:'${family}';font-weight:${ST.boldWeight || 900};letter-spacing:${ST.ls || '-0.03em'}${WS}`;   // bold 줄(결론·반전)
const NUMF = `font-family:'${family}';font-weight:${ST.numWeight || 600};letter-spacing:0`;
const SUB = PDH_ALL ? CAP : SUB_PDH ? `font-family:'${subFam}';font-weight:400;letter-spacing:0;word-spacing:-0.14em` : `font-family:'${subFam}';font-weight:${ST.subWeight || ST.weight};letter-spacing:${ST.ls || '-0.03em'}${WS}`;   // 번호 칩 숫자: 본문보다 얇게

// ── 효과(id 또는 한글 이름) → 그 장면의 움직임 값 ──
const MOTION = ['fx', 'anim', 'dur', 'stagger', 'dist', 'win', 'seed', 'frames', 'cps', 'lead', 'rise', 'scaleIn', 'drop', 'focus', 'chipWipe', 'colorKeys', 'rhythm', 'bounce', 'pop', 'str'];
// 영상 위 자막으로 쓰는 효과 = 글자 자체가 움직이는 장면만(사물·모듈 장면은 그 사물이 있어야 해서 제외)
const OVER_OK = ['terminal', 'neonSign', 'messagePop', 'wordPush', 'phoneSticker', 'envelope', 'typeShift', 'hopChars', 'fallIn', 'bulbOn', 'focusIn', 'ballBounce', 'penReveal', 'zoomIn', 'softIn', 'zoomSwap', 'lineRise', 'colorFill', 'bottomSub', 'extrude', 'stretchWave'];
// 모듈 장면이지만 글자 효과로 옮긴 것: 입체 솟음 → pop3d, 늘었다 줄었다 → stretch, 레트로 터미널 → 글자 타자기만(초당 13자), 네온 간판 → 글자마다 깜빡이며 켜짐
const MODFX = { extrude: { fx: 'pop3d' }, stretchWave: { fx: 'stretch' }, terminal: { fx: 'type', cps: 13 }, neonSign: { fx: 'neonFlicker' } };
const S_KO = id => { const r = NAMES.find(([x]) => x === id); return r ? r[1] : id; };
const cache = {};
function motionOf(no) {
  no = resolveFx(no);
  if (String(no) === 'cut') return { cut: true, _no: 'cut', _ko: '바로 바뀜' };
  const EMO = { sway: '잎사귀 흔들림', neonFlicker: '형광등', shiver: '덜덜 떨림', heartbeat: '두근두근', tilt: '갸웃', hop: '깜짝 톡', droop: '시무룩', impact: '쾅', dash: '휙 속도선', manga: '만화 강조', wave: '파도타기', ticktock: '까딱까딱', slam: '쿵 내려찍기', springY: '세로 스프링', popIn: '톡 튀어나옴', shake: '부들부들', riseUp: '아래서 튀어오름', creep: '스르르 커짐', shine: '반짝 금빛', kkk: '글자 하나씩 톡톡', random: '글자 무작위로 떠오름', pageTurn: '페이지 넘김(테이프)', tapeTurn: '테이프 말려 붙기', tapeStick: '테이프 붙이기' };
  if (EMO[String(no)]) return { fx: String(no), _no: String(no), _ko: EMO[String(no)] };
  if (String(no) === 'bounceChars') return { fx: 'bounceChars', _no: 'bounceChars', _ko: '글자마다 바운스' };
  no = String(no); if (cache[no]) return cache[no];
  if (!NAMES.some(([id]) => id === no)) { console.error(`⛔ No such effect: ${no} (names: names.json)`); process.exit(1); }
  if (!OVER_OK.includes(no)) { console.error(`⛔ ${S_KO(no)} is a scene with objects/modules, so it can't be used as an overlay caption. Usable effects: ${OVER_OK.map(S_KO).join(' · ')}`); process.exit(1); }
  const c = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'scenes', no + '.js'), 'utf8'), c); const S = c.window.SPEC;
  if (MODFX[no]) return (cache[no] = Object.assign({}, MODFX[no], { _no: no, _ko: S.ko, _size: S.mod && S.mod.size, _chip: null }));
  const items = []; (S.cards || []).forEach(cd => cd.items.forEach(it => { if (it.kind === 'text' || !it.kind) items.push({ it, cd }); }));
  // 그 장면의 대표 움직임: fx > 색·칩·바운스·낙하 > 하단 자막·와이프 > 기본(올라오기) > 나머지(가장 흔한 것)
  const tier = it => it.fx ? 5 : (it.colorKeys || it.chipWipe || it.scaleIn || it.drop) ? 4 : (it.anim === 'sub' || it.anim === 'wipe') ? 3 : !it.anim ? 2 : 1;
  if (!items.length) { console.error(`⛔ No text motion found in ${S_KO(no)}`); process.exit(1); }
  const best = Math.max(...items.map(x => tier(x.it))), pick = items.filter(x => tier(x.it) === best);
  const sig = x => JSON.stringify(MOTION.map(k => k === 'colorKeys' ? !!x.it[k] : x.it[k])), cnt = {}; pick.forEach(x => cnt[sig(x)] = (cnt[sig(x)] || 0) + 1);
  const { it, cd } = pick.sort((a, b) => cnt[sig(b)] - cnt[sig(a)])[0], m = {};
  MOTION.forEach(k => { if (it[k] !== undefined) m[k] = JSON.parse(JSON.stringify(it[k])); });
  if (m.colorKeys) { const a0 = cd.in + (it.delay || 0); m.colorKeys = m.colorKeys.map(([t, col]) => [t - a0, col]); }   // 장면 안 시각 → 자막 시작 기준
  m._size = it.size; m._ko = S.ko; m._no = no; m._chip = Array.isArray(it.text) ? it.text.find(g => g.chip) : null;
  return (cache[no] = m); }

// ── 문구: *강조* = 강조색, 줄바꿈(\n) = 두 줄 ──
let ENF_KEY = null, KEYLOOK = null;
const enAdj = (sg, R) => (R && (R.enK || R.enDy) && Array.isArray(sg)) ? sg.map(g => (ENF_KEY && g.f === ENF_KEY) ? { ...g, k: (g.k || 1) * (R.enK || 1), ...(R.enK > 1 ? { lh: 0 } : {}), ...(R.enDy ? { dy: R.enDy } : {}) } : g) : sg;
function segs(line, m, grp) { const out = []; line.split(/(\*[^*]+\*|~[^~]+~|\^[^^]+\^|\{[^}]+\})/).filter(Boolean).forEach(p => { if (/^\{.*\}$/.test(p)) { if (ST.enFont && !ENF_KEY) { ENF_KEY = roleOf(ST.enFont, ST.enWeight || 600, ST.enLs || '-0.01em'); if (ST.enItalic) ROLES[ENF_KEY] += ';font-style:italic'; } out.push(ENF_KEY ? { t: p.slice(1, -1), f: ENF_KEY } : { t: p.slice(1, -1) }); return; } if (/^~.*~$/.test(p)) { out.push({ t: p.slice(1, -1), c: ST.neg }); return; } if (/^\^.*\^$/.test(p)) { out.push({ t: p.slice(1, -1), k: ST.emoK || 1.5, ...(ST.emoShadow ? { flt: ST.emoShadow } : {}) }); return; }   const em = /^\*.*\*$/.test(p), t = em ? p.slice(1, -1) : p;
  if (em && m._chip) out.push({ t, chip: ST.accent, c: ST.chipText || '#111111', r: ST.chipR ?? 0, cp: m._chip.cp || '0.12em 0.32em 0.1em', fit: ST.chipFit || [0.23, 0.09], ...(grp && /^\d+[.)]?$/.test(t) ? { grp } : {}), ...(/^\d+[.)]?$/.test(t) ? { f: 'NUMF', k: ST.numK ?? 0.95 } : {}) });   // 번호 숫자 = 본문보다 5% 작게·얇게   // 번호 칩 = 본문보다 얇게(NUMF), 같은 자막 안 칩은 같은 크기(grp)   // 칩 크기 = 글자 잉크 + 여백(잉크 높이 × 좌우 0.26·위아래 0.16, 가 그린 크기)   // 자막 강조 칩은 각진 상자(라운드 X, ). 둥글게: style.chipR
  else if (em) t.split(/(\{[^}]+\})/).filter(Boolean).forEach(q => { const en = /^\{.*\}$/.test(q); if (en && ST.enFont && !ENF_KEY) { ENF_KEY = roleOf(ST.enFont, ST.enWeight || 600, ST.enLs || '-0.01em'); if (ST.enItalic) ROLES[ENF_KEY] += ';font-style:italic'; } out.push({ t: en ? q.slice(1, -1) : q, c: ST.accent, k: ST.emK || 1, ...(en && ENF_KEY ? { f: ENF_KEY } : {}), ...(KEYLOOK ? { look: KEYLOOK } : {}) }); }); else out.push({ t }); });  return out.length === 1 && !out[0].c && !out[0].chip && !out[0].k ? out[0].t : out; }

const cards = [], soft = ST.shadow === 'soft', ROLES = {}, MODS = [];
// 색 역할: 하이라이트 = 형광(accent2) 또는 노랑(accent), 안 좋은 말 = 빨강~주황(neg). tone으로 줄 전체, ~말~로 낱말만
const toneCol = (tone, fb) => tone === 'neg' ? ST.neg : tone === 'hi2' ? ST.accent2 : tone === 'hi' ? ST.accent : fb;
// 디자인 자막 짝꿍(C 조합): rows에 "key": true인 줄이 하나라도 있으면 강조어 줄은 style.keyFont(기본 그리운 코코초이툰),
// 폰트를 안 적은 나머지 줄은 하단 자막과 같은 박다현체가 돼요. 한글 폰트는 박다현체 + 강조어 폰트 2개.
const KEYF = ST.keyFont || '그리운 코코초이툰', PAIR = ST.pair === 'sub' || (J.lines || []).some(L => (L.rows || []).some(R => R.key));
function roleOf(font, weight, ls) { if (!font) return null; let fam = font; try { const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'references', 'fonts.json'), 'utf8')); const hit = (Array.isArray(F) ? F : []).find(f => f.name === font); if (hit && hit.family) fam = hit.family; } catch (e) {}
  const key = 'F' + Object.keys(ROLES).length; ROLES[key] = `font-family:'${fam}';font-weight:${weight || 400};letter-spacing:${LS !== null ? LS : (ls || '-0.03em')}`; return key; }
let FONTLIST = []; try { const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'references', 'fonts.json'), 'utf8')); FONTLIST = Array.isArray(F) ? F : (F.fonts || []); } catch (e) {}
const NOWOBBLE = new Set(['wave', 'ticktock']), SERIF_SHORT = new Set(['MaruBuri', 'Grace', 'Gloock', 'Fraunces', 'Bodoni', 'Cormorant', 'Playfair', 'Abril']), HEAVY_SHORT = new Set(['BHS', 'Aggro', 'SeoulAl', 'OnePop']);
const fontRole = n => { const hit = FONTLIST.find(f => f.name === n || f.family === n); return hit ? hit.role || '' : null; };
function isSerif(n) { if (!n) return false; const r = fontRole(n); if (r !== null) return /명조|세리프/.test(r); return SERIF_SHORT.has(n) || (/명조|부리|바탕|세리프|Serif|Myeongjo|Batang|Garamond|Caslon|Bodoni|Playfair/i.test(n) && !/sans/i.test(n)); }
const isHeavy = n => HEAVY_SHORT.has(n) || fontRole(n) === '굵은 제목';
function guardWobble(m, fontName, text) { if (!NOWOBBLE.has(m.fx) || !isSerif(fontName)) return m;
  const nm = motionOf(NOWOBBLE.has(String(DEF_FX)) ? 'lineRise' : DEF_FX);
  const jo = ((m._ko.charCodeAt(m._ko.length - 1) - 0xAC00) % 28) ? '은' : '는'; console.log(`⛔ 「${m._ko}」${jo} 명조·세리프 글꼴(${fontName})에 쓰지 않아요 → 「${String(text).replace(/[*~{}^]/g, '').slice(0, 14)}」 줄은 ${nm._ko}로 바꿨어요. 이 효과를 쓰려면 고딕·손글씨·굵은 제목 글꼴로 바꿔 주세요.`); return nm; }
//   기본 = 이순신체, 분위기 귀여움(mood: 'cute' — 줄·묶음·자막 파일 어디든) = 학교안심 붓펜(굵게). font를 직접 쓰면 그게 우선
const BRUSH_LOOKS = new Set(['공포']);
function brushFont(R, L) { if (R.font) return null; const lk = R.look ?? L.look ?? ST.look, want = R.brush ?? L.brush ?? ST.brush ?? BRUSH_LOOKS.has(lk); if (!want) return null;
  const mood = R.mood ?? L.mood ?? J.mood ?? ST.mood; return /cute|귀여/.test(String(mood || '')) ? '학교안심 붓펜' : '이순신체'; }
function tickFont(R) { if (String(R.fx || DEF_FX) !== 'ticktock' || R.font || R.key || isHeavy(ST.font)) return null;
  const lat = /^[\x00-\x7F]*$/.test(String(R.text).replace(/[*~{}^]/g, '')); return lat ? { font: 'Unbounded', weight: R.weight || 900 } : { font: '검은고딕', weight: R.weight || 400 }; }
// 장식(견본 장면의 둘레 문법): note = 손글씨 메모(Caveat), spark = 반짝이, tag = 기울인 딱지. 자막이 떠 있는 동안만 보임
function decoOf(d0, L, i) { const at = L.t0 + (d0.at ?? 0.15), win = { from: L.t0, to: d0.until !== undefined ? L.t0 + d0.until : L.t1 } , ox = (W - 1080) / 2;   // 장식 모듈은 1080 폭 기준으로 화면 가운데에 놓이므로 화면 좌표(x)를 그만큼 옮김
  const d = Object.assign({}, d0, d0.x !== undefined ? { x: d0.x - ox } : {}, d0.items ? { items: d0.items.map(p => Object.assign({}, p, { x: p.x - ox })) } : {});
  const SH = `0 ${ST.shadowY ?? 4}px ${ST.glowR || 9}px ${ST.glow || 'rgba(0,0,0,.30)'}`;
  if (d.type === 'note') return { type: 'labels', font: d.font || "500 64px 'Caveat'", color: d.color || ST.noteColor || '#1C1B22', shadow: d.shadow === false ? undefined : (d.shadow || SH), ...(d.align ? { align: d.align } : {}), ...(d.lh ? { lh: d.lh } : {}), items: [{ t: d.text, x: d.x, y: d.y, rot: d.rot ?? -5, at }], ...win };
  if (d.type === 'rub') return { type: 'rub', t: d.text, x: d.x, y: d.y, font: d.font || `400 ${d.size || 150}px '${KEYF}'`, color: d.color || '#FFFFFF', shadow: d.shadow || '0 3px 10px rgba(0,0,0,.28)', rot: d.rot || 0, hz: d.hz, amp: d.amp, rotAmp: d.rotAmp, lag: d.lag, alt: d.alt, at, ...win };   // 문질문질: 글자마다 작은 원을 그리며 흔들림
  if (d.type === 'arrow') return { type: 'arrow', pts: d.pts.map(p => [p[0] - ox, p[1]]), color: d.color || '#FFFFFF', w: d.w || 7, head: d.head, dur: d.dur, shadow: d.shadow || '0 2px 6px rgba(0,0,0,.22)', pencil: d.pencil, rough: d.rough, edge: d.edge, grain: d.grain, seed: d.seed, at, ...win };   // 기본 색연필 질감(pencil:false면 매끈한 선)   // 손그림 화살표
  if (d.type === 'select') return { type: 'rowSelect', ref: `L${i}R${d.row ?? 0}`, ...(d.rows ? { refs: d.rows.map(r => `L${i}R${r}`) } : {}), ...(d.rect ? { rect: d.rect } : {}), color: d.color, w: d.w, hs: d.hs, pad: d.pad, fill: d.fill, top: d.top, bot: d.bot, shadow: d.shadow, at, ...win };
  if (d.type === 'spark') return { type: 'sparks', color: d.color || '#FFFFFF', shadow: d.shadow === false ? undefined : (d.shadow || SH), items: (d.items || [{ x: d.x, y: d.y, s: d.s || 40 }]).map((p, k) => ({ x: p.x ?? 0, y: p.y ?? 0, s: p.s || 40, at: at + k * 0.08, ...(p.row !== undefined ? { ref: `L${i}R${p.row}`, corner: p.corner || 'tr', dx: p.dx, dy: p.dy } : {}) })), ...win };   // row = 그 줄 글자 바로 옆에(corner tr·tl·br·bl·r·l)
  if (d.type === 'stamp') return { type: 'stamp', t: d.text, x: d.x, y: d.y, font: d.font || "900 150px 'Pretend'", color: d.color || '#FF4A2F', bw: d.bw, r: d.r, rot: d.rot ?? -6, pad: d.pad, fill: d.fill, rough: d.rough, shadow: d.shadow === false ? undefined : (d.shadow || SH), solid: d.solidShadow, at, ...win };   // 도장 쾅: 1.7배에서 0.1초에 찍힘 + 잉크 그레인
  if (d.type === 'tag') return { type: 'tags', items: [{ t: d.text, x: d.x, y: d.y, font: d.font || "800 46px 'Pretend'", ls: LS !== null ? LS : '-.02em', color: d.color || '#FFFFFF', bg: d.bg || '#2F5BFF', rot: d.rot ?? 7, at, pad: '.14em .44em .16em', r: 0 }], ...win };
  return null; }
// 줄마다 화면에 머무는 시간(다음 컷이나 자막 끝까지)을 재고, 등장 움직임이 그 앞쪽(남은 시간의 40%, 0.25~0.55초 안)에서 끝나도록 효과 속도를 올려요.
// 컷이 잦은 영상(컷 사이 중간값 2.5초 미만)은 한 번 더 빠르게. 느리게는 하지 않아요. 끄려면 "autoSpeed": false
const AUTO = J.autoSpeed !== false, SPEEDLOG = []; let CUTS = [], FLOW = 1;
if (AUTO && VIDEO && fs.existsSync(VIDEO)) { try { const ff = require('ffmpeg-static'); const r = spawnSync(ff, ['-hide_banner', '-i', VIDEO, '-vf', 'scale=160:-2,scdet=threshold=10', '-an', '-f', 'null', '-'], { encoding: 'utf8' });
  CUTS = [...String(r.stderr || '').matchAll(/lavfi\.scd\.time: ([\d.]+)/g)].map(m => +m[1]);
  const pts = [0, ...CUTS], gaps = pts.slice(1).map((c, k) => c - pts[k]).sort((a, b) => a - b), med = gaps.length ? gaps[gaps.length >> 1] : 99;
  FLOW = med < 2.5 ? 0.85 : med > 5 ? 1.15 : 1; } catch (e) {} }
const PERSIST = new Set(['sway', 'heartbeat', 'shiver', 'neonFlicker', 'wave', 'ticktock', 'shine']);   // 계속 움직이는 감정 모션은 흔들림도 같이 빨라져서 1.4배까지만
function entrance(m, n) {
  const fx = m.fx, F = 30;
  if (fx === 'type') return 0.12 + n / (m.cps || 13); if (fx === 'typeMove') return n / 24; if (fx === 'pop3d') return (31 + 1.3 * n) / F;
  if (fx === 'stretch') return (4 * Math.max(0, n - 1) / 2 + 18) / F; if (fx === 'neonFlicker') return 0.6; if (fx === 'sway') return 0.22 + 0.05 * n;
  if (fx === 'tilt') return 0.55 + 0.05 * n; if (fx === 'hop') return 0.42 + 0.045 * n; if (fx === 'droop') return 0.73 + 0.07 * n; if (fx === 'heartbeat') return 0.1 + 0.025 * n;
  if (fx === 'wave') return 0.32 + 0.022 * n; if (fx === 'ticktock') return 0.15; if (fx === 'shiver') return 0.12 + 0.03 * n; if (fx === 'impact') return 0.34; if (fx === 'dash') return 0.32; if (fx === 'manga') return 0.42; if (fx === 'bounceChars') return 9 / F + 0.14 * n; if (fx === 'slam') return 8 / F; if (fx === 'springY' || fx === 'riseUp' || fx === 'shine') return 9 / F; if (fx === 'popIn') return 5 / F; if (fx === 'shake') return 16 / F; if (fx === 'creep') return 25 / F; if (fx === 'kkk') return (3 + 2 * n) / F; if (fx === 'dropChars') return 0.3 + 0.1 * n;
  if (m.chipWipe) return 0.6; if (m.colorKeys) return Math.max(0.4, (m.colorKeys[1] || [0.6])[0]);
  return m.dur || ({ soft: 0.9, fade_focus: 0.8, wipe: 0.6, rot3d: 0.6, drop: 0.6, flicker: 0.5 }[m.anim] || 0.5); }
function autoSp(m, delay, L, text) {
  if (!AUTO || m.cut) return 1; const n = [...String(text || '').replace(/[*~\s]/g, '')].length, a0 = L.t0 + (delay || 0);
  const nc = CUTS.find(c => c > a0 + 0.05), w = Math.max(0.3, Math.min(L.t1, nc === undefined ? Infinity : nc) - a0);
  const T = Math.min(0.55, Math.max(0.25, 0.4 * w)) * FLOW, E = entrance(m, n), v = Math.min(PERSIST.has(m.fx) ? 1.4 : 2.2, Math.max(1, E / T));
  if (v > 1.01) SPEEDLOG.push(`${String(text).replace(/[*~]/g, '').slice(0, 10)} ×${v.toFixed(2)}`); return v; }
(J.lines || []).forEach((L, i) => {
  (L.deco || []).forEach(d => { const md = decoOf(d, L, i); if (md) MODS.push(md); });
  if (L.rows) { const sp = L.speed || SPEED, tot = L.rows.reduce((a, r) => a + (r.size || ST.size), 0), cy = L.cy || (ST.y + ST.size / 2); let yy = cy - tot / 2; const items = [];
    L.rows.forEach((R, r) => { const TF = tickFont(R), rf = TF ? TF.font : (R.font || brushFont(R, L)), rw = TF ? TF.weight : R.weight, m = guardWobble(motionOf(R.fx || DEF_FX), rf || (R.key ? KEYF : (PAIR && SUB_PDH ? SUBF : ST.font)), R.text), _m = (L._ms || (L._ms = [])).push(m), role = roleOf(rf, rw, R.ls) || (R.key ? roleOf(KEYF, R.weight || 400, R.ls) : (PAIR && SUB_PDH ? 'SUB' : (R.bold ? 'CAPB' : 'CAP'))), size = Math.round((R.size || ST.size) * (role === 'SUB' ? SUBK : 1));   // 짝꿍: key 줄 = 강조어 폰트, 나머지 줄 = 하단 자막과 같은 박다현체
      const it = { kind: 'text', id: `L${i}R${r}`, font: role, text: enAdj((KEYLOOK = R.keyLook ?? L.keyLook ?? ST.keyLook ?? null, segs(R.text, m, 'G' + i)), R), ...(R.x !== undefined ? { x: R.x, inkLeft: R.inkLeft !== false } : (R.rx ?? L.rx) !== undefined ? { align: 'right', rx: R.rx ?? L.rx } : { align: 'center', cx: R.cx || L.cx || W / 2 }), y: Math.round(yy), size, color: R.color || toneCol(R.tone || L.tone, null) || ST.color, maxW: ST.maxW, stack: 'L' + i, gap: R.gap ?? ST.rowGap ?? 0.37, gapMin: (ST.rowGapBase || 'min') === 'min', gapPx: R.gapPx ?? L.gapPx ?? ST.gapPx ?? 0, delay: R.delay || 0, ...(L.safe === false ? { noSafe: true } : {}), ...(R.ext ? { ext: R.ext } : {}), ...(R.pop ? { pop: R.pop } : {}), ...(R.neonGlow === false ? { neonGlow: false } : {}) }   /* ext = 팝 아웃 입체(압출) 색, 기본 #1C1B22 */;   // x를 주면 왼쪽 정렬(목록·이름표), rx를 주면 오른쪽 정렬(글자 오른쪽 끝 = rx, 인물 왼쪽 벽에 붙일 때)
      MOTION.forEach(k => { if (m[k] !== undefined) it[k] = JSON.parse(JSON.stringify(m[k])); }); { const lk = L.look ?? ST.look; if (lk && !it.look) it.look = lk; }
      if (it.drop && m._size) it.drop.dy = Math.round(it.drop.dy * size / m._size);
      if (it.colorKeys) it.colorKeys = [[L.t0 + (R.delay || 0) + it.colorKeys[0][0], ST.dim], [L.t0 + (R.delay || 0) + it.colorKeys[1][0], R.color || ST.accent]];
      if (it.chipWipe) { const cd = L.t1 - L.t0 - (R.delay || 0), w = it.chipWipe; it.chipWipe = { dur: Math.min(w.dur || 0.38, cd * 0.3), lag: Math.min(w.lag ?? 0.08, cd * 0.06), rise: Math.min(w.rise || 0.42, cd * 0.32) }; }
      if (m.cut) it.cut = true; else { const v = sp * autoSp(m, R.delay, L, R.text); if (Math.abs(v - 1) > 0.01) it.speed = +v.toFixed(3); }
      for (const k of ['height', 'period', 'tickAmp', 'tiltAmp', 'tiltBack', 'snap', 'onTwos', 'up', 'hold', 'down', 'stepY', 'gloom', 'gloomColor', 'lines', 'lineH', 'lineColor', 'dist', 'skew', 'warp', 'warpDeg', 'persp', 'spikes', 'spikeColor', 'seed', 'uline', 'star', 'glint', 'shineFor', 'kGap', 'rotMax', 'kVar', 'kkkColors', 'kTimes', 'xstar', 'sparkle', 'fire', 'warp', 'tape', 'wings', 'twinkle', 'steam', 'qOpen', 'qClose', 'hearts', 'kkkDots', 'nametag', 'blood', 'sfx']) if (R[k] !== undefined) it[k] = R[k];   { const lk = R.look ?? L.look ?? ST.look; if (lk) it.look = lk; }
      if (it.fx === 'pop3d') { it.ext = R.ext || L.ext || ST.popExt || '#1C1B22'; if (R.amp) it.pop = { amp: R.amp }; }   // 팝아웃 압출(그림자 층) 색
      if (it.fx === 'stretch') { const vf = R.vf ?? /Roboto/i.test(R.font || ''); it.str = { vf, ...(R.wg ? { wg: R.wg } : vf ? { wg: [300, R.weight || 900] } : {}), ...(R.wave ? { wave: R.wave } : {}) }; }   // wave: 다 펴진 뒤에도 출렁임(true 또는 {period:프레임, amp:0~1})   // 폭 축 있는 폰트면 진짜 폭(wdth), 아니면 가로 배율
      if (R.count) { const c = R.count; Object.assign(it, { fx: 'count', from: c.from ?? 0, to: c.to, dur: c.dur || 0.6, prefix: c.prefix || '', suffix: c.suffix || '', comma: c.comma, land: c.land !== false, instant: c.instant !== false, ...(c.numFont ? { numF: roleOf(c.numFont, c.numWeight || 400, c.numLs || '-0.02em'), numK: c.numK } : {}), ...(c.sufFont ? { sufF: roleOf(c.sufFont, c.sufWeight || 400, c.sufLs), sufK: c.sufK, sufC: c.sufColor } : {}) }); delete it.speed; delete it.cut; MOTION.filter(k => k !== 'fx' && k !== 'dur').forEach(k => delete it[k]); }
      if (TY && TY.lh === 'auto') it.lh = lhOf(size);
      if (soft && R.glow !== false) { it.glow = R.glow || ST.glow || 'rgba(0,0,0,.30)'; it.glowR = ST.glowR || 9; it.shY = R.shadowY ?? ST.shadowY ?? 0; }
      items.push(it); yy += size; if (J.showFx && !m.cut && R.tag !== false) { /* 효과 이름표는 묶음마다 한 번 */ } });
    if (J.showFx && L.showFx !== false) { const fxs = (L._ms || []).filter(m => !m.cut).map(m => J.tagNames === false ? m._no : m._ko); if (fxs.length) items.push({ kind: 'text', font: 'TAG', text: [...new Set(fxs)].join('  ·  '),   /* tagNames:false = id만(옆 그래픽이 좁을 때) */ x: L.tagX ?? J.tagX ?? (LAND ? 72 : 64), y: L.tagY ?? J.tagY ?? (LAND ? 54 : 240), size: LAND ? 30 : 32, color: J.tagColor || 'rgba(255,255,255,.92)', cut: true, glow: J.tagGlow || 'rgba(0,0,0,.35)', glowR: 6, ...((L.tagRx ?? (J.tagRight && L.rx)) ? { align: 'right', rx: L.tagRx ?? L.rx } : J.tagRight ? { align: 'right', rx: W - (LAND ? 72 : 64) } : {}) }); }   // 묶음마다 이름표 자리: tagX·tagY·tagRx(오른쪽 끝). tagRight + 묶음 rx면 자막 오른쪽 끝에 맞춤
    cards.push({ in: L.t0, out: L.t1, items }); return; }
  const TFL = tickFont({ fx: L.fx, text: L.text, font: L.font }), BRL = TFL ? null : brushFont({ font: L.font, look: L.look, brush: L.brush, mood: L.mood }, L), TFR = TFL ? roleOf(TFL.font, TFL.weight) : (BRL ? roleOf(BRL, 400, '0.02em') : null), m = guardWobble(motionOf(L.fx || DEF_FX), TFL ? TFL.font : ST.font, L.text), size = Math.round((L.size || ST.size) * (L.big ? 1.3 : L.small ? 0.78 : 1)), rows = String(L.text).split('\n'), sp = L.speed || SPEED;
  const isSub = resolveFx(L.fx || DEF_FX) === 'bottomSub' && !L.font, sz = isSub ? Math.round(size * SUBK) : size;   // 하단 자막 줄
  const items = rows.map((row, r) => { const it = { kind: 'text', font: TFR || (isSub ? 'SUB' : L.bold ? 'CAPB' : 'CAP'), text: (KEYLOOK = L.keyLook ?? ST.keyLook ?? null, segs(row, m)), align: 'center', cx: W / 2, y: (L.y || ST.y) + (FAST ? (ST.size - size) / 2 : 0) + r * sz * 1.2, size: sz, color: L.color || toneCol(L.tone, null) || ST.color, maxW: ST.maxW };
    if (m.cut) it.cut = true; else { const v = sp * autoSp(m, 0, L, L.text); if (Math.abs(v - 1) > 0.01) it.speed = +v.toFixed(3); }
    MOTION.forEach(k => { if (m[k] !== undefined) it[k] = JSON.parse(JSON.stringify(m[k])); }); { const lk = L.look ?? ST.look; if (lk && !it.look) it.look = lk; }
    if (L.sfx !== undefined && r === rows.length - 1) it.sfx = L.sfx;   // 예능 자막 효과음(줄마다)
    if (it.fx === 'pop3d') it.ext = L.ext || ST.popExt || '#1C1B22';
    if (it.fx === 'stretch') it.str = { vf: L.vf ?? false };
    if (it.drop && m._size) it.drop.dy = Math.round(it.drop.dy * size / m._size);
    if (it.chipWipe) { const cd = L.t1 - L.t0, w = it.chipWipe; it.chipWipe = { dur: Math.min(w.dur || 0.38, cd * 0.3), lag: Math.min(w.lag ?? 0.08, cd * 0.06), rise: Math.min(w.rise || 0.42, cd * 0.32) }; }   // 짧은 자막이면 칩 펼침·글자 상승을 자막 길이 안에서 끝냄(글자가 가운데 오기 전에 사라지지 않게)
    if (it.colorKeys) it.colorKeys = [[L.t0 + it.colorKeys[0][0], ST.dim], [L.t0 + it.colorKeys[1][0], L.accentAll === false ? (L.color || ST.color) : ST.accent]];
    if (rows.length > 1) { it.stack = 'L' + i; it.gap = 0.18; if (r) it.delay = (it.delay || 0) + 0.08 * r; }
    if (soft) { it.glow = (isSub && SUB_PDH && !ST.glow) ? 'rgba(0,0,0,.42)' : (ST.glow || 'rgba(0,0,0,.30)'); it.glowR = ST.glowR || ((isSub && SUB_PDH) ? 10 : 9); it.shY = L.shadowY ?? ST.shadowY ?? 0; }   // 손글씨는 획이 얇아 그림자 조금 진하게
    return it; });
  if (J.showFx && !m.cut && L.showFx !== false) items.push({ kind: 'text', font: 'TAG', text: J.tagNames === false ? m._no : m._ko, x: J.tagX ?? (LAND ? 72 : 64), y: J.tagY ?? (LAND ? 54 : 240), ...(J.tagRight ? { align: 'right', rx: W - (LAND ? 72 : 64) } : {}), size: LAND ? 30 : 32, color: J.tagColor || 'rgba(255,255,255,.92)', cut: true, glow: J.tagGlow || 'rgba(0,0,0,.35)', glowR: 6 });   // 밝은 배경이면 tagColor 진하게 + tagGlow 밝게
  cards.push({ in: L.t0, out: L.t1, items }); });

const SAFE = (J.safe === false || LAND) ? null : Object.assign({ x0: 50, x1: 1030, y0: 117, y1: 1545, yBand: 960, x1b: 886, top: [316, 138, 764, 217], margin: 40 }, typeof J.safe === 'object' ? J.safe : {});
const SPEC = { id: BASE, key: 'subs', ko: '영상 자막', lang: 'KO', ...(J.sfx ? { sfx: true } : {}), /* 예능 자막 효과음(부탁받았을 때만) */ ...(SAFE ? { safe: SAFE } : {}), ...(J.fontCss ? { fontCss: J.fontCss } : {}), /* 눈누 등 웹폰트 @font-face 코드 */ dur: Math.max(0, ...cards.map(c => c.out), ...(J.caps || []).map(c => c.t1 || 0)), stage: { w: W, h: H }, bg: { type: 'none' },
  fonts: Object.assign({ CAP, CAPB, NUMF, SUB, TAG: `font-family:'${J.tagFont || family}';font-weight:${J.tagWeight || 500};letter-spacing:${LS !== null ? LS : '-0.02em'}` }, ROLES),   /* 데모 효과 이름표도 본문 글꼴(한글 폰트 늘리지 않게) */ cards, pair: ['', ''], pairCss: ['', ''], stk: [], mods: MODS, extra: [], note: '', chrome: { header: false, title: '', handle: '', pair: false }, ...(J.caps ? { caps: J.caps } : {}) };   // 시그니처 효과 12개(caps.js)는 그대로 넘김
{ const AL = { Pretend: '프리텐다드', Aggro: '어그로체', OnePop: '원스토어 모바일POP체', SCDream: '에스코어드림', Paper: '페이퍼로지', SUIT: '수트', Wanted: 'Wanted Sans', A2Z: '에이투지체', MaruBuri: '마루 부리', GMK: 'G마켓 산스', NSNeo: '나눔스퀘어 네오', SeoulAl: '서울알림체' },   // 짧은 이름(fonts_web.css)과 목록 이름은 같은 폰트
  fam = f => { const m = /'([^']+)'/.exec(f || ''); return m ? (AL[m[1]] || m[1]) : null; }, txt = t => Array.isArray(t) ? t.map(x => typeof x === 'string' ? x : (x.t || '')).join('') : String(t || ''), HG = /[\uAC00-\uD7A3]/, used = new Set();
  for (const c of cards) for (const it of c.items) { if (it.kind === 'text' && HG.test(txt(it.text))) { const f = fam(SPEC.fonts[it.font]); if (f) used.add(f); } }
  for (const m of MODS) for (const it of (m.items || [])) { if (HG.test(txt(it.t))) { const f = fam(it.font || m.font); if (f) used.add(f); } }
  if (used.size > 2) console.warn(`⚠️ 한글 폰트가 ${used.size}개예요(${[...used].join(', ')}). 한 영상에 2개까지 권해요: 하단 자막 1개 + 디자인 자막 1개, 나머지는 굵기로 나눠요.`); }
const specPath = path.join(DIR, BASE + '.js');
fs.writeFileSync(specPath, `// 영상 자막 장면 파일 — scripts/subs.cjs가 ${path.basename(IN)}에서 만들었어요. 문구는 자막 파일에서 고치고 다시 실행하세요.\nwindow.SPEC = ${JSON.stringify(SPEC, null, 1)};\n`);
// 버튼 열은 엔진이 가운데(540)를 지킨 채 글자 크기로 피하니까, cx는 두 사람 중 한 명 쪽·빈 벽 쪽에 일부러 붙일 때만 써요.
if (SAFE) { const off = []; (J.lines || []).forEach((L, i) => { [L.cx, ...(L.rows || []).map(R => R.cx)].forEach(c => { if (c !== undefined && Math.abs(c - W / 2) > 20) off.push(`${i + 1}번째 줄 cx ${c}`); }); });
  if (off.length) console.warn(`⚠️ 가운데(${W / 2})에서 벗어난 자막이 있어요: ${[...new Set(off)].join(', ')}. 릴스 버튼을 피하려던 거면 cx를 지워요(엔진이 가운데 그대로 두고 글자를 줄여 버튼 열에 안 닿게 해요). 인물 쪽에 일부러 붙인 거면 그대로 둬요.`); }
if (SPEEDLOG.length) console.log(`⚡ 자동 속도: ${SPEEDLOG.length}줄 빠르게 (컷 ${CUTS.length}개, 흐름 ×${(1 / FLOW).toFixed(2)}) — ${SPEEDLOG.join(' · ')}`);
console.log(`✔ 자막 장면 ${specPath} (${cards.length}개, ${W}×${H}, 효과 ${[...new Set((J.lines || []).flatMap(l => l.rows ? l.rows.map(r => r.fx || DEF_FX) : [l.fx || DEF_FX]).map(x => S_KO(resolveFx(x))))].join(' · ')})`);
if (opt.noRender) process.exit(0);
if (!VIDEO) { console.log('영상이 없어서 장면 파일만 만들었어요. 영상까지: --video 내영상.mp4'); process.exit(0); }
const out = opt.out || path.join(ROOT, 'out', BASE + '.mp4');
const r = spawnSync(process.execPath, [path.join(__dirname, 'render.cjs'), specPath, '--over', VIDEO, '--out', out], { stdio: 'inherit' });
if (!r.status && BR && J.brandFinish !== false) BRAND.finish(out, BR, { nointro: J.intro === false, nooutro: J.outro === false });   // brand: logo/watermark + intro/outro
if (!r.status) require('./verify.cjs').card(out);
process.exit(r.status || 0);
