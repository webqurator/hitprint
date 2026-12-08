(function () {
const W = 1080, H = 1920, FPS = 30;
const INK = '#1C1B22';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t, a, d) => cl((t - a) / d);
function bez(x1, y1, x2, y2) { return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 40; i++) { t = (lo + hi) / 2; const cx = 3 * x1 * t * (1 - t) * (1 - t) + 3 * x2 * t * t * (1 - t) + t * t * t; if (cx < x) lo = t; else hi = t; } return 3 * y1 * t * (1 - t) * (1 - t) + 3 * y2 * t * t * (1 - t) + t * t * t; }; }
const EIN = bez(0, 0, 0, 1), EMOVE = bez(0.65, 0, 0.35, 1), EOUT = bez(0.55, 0, 0.9, 0.45), KEYB = bez(0.3333, 0, 0.8333, 0.8333);
// 에펙 스케일 바운스(아누아 값): 0→100% N프레임(24fps 기준) + Inertial Bounce amp .025 freq 2 decay 3
function aeScale(d, frames = 9) { const T = frames / 24; if (d <= 0) return 0; if (d < T) return KEYB(d / T); const u = d - T, x0 = 1 - (1 / 240) / T, v = (KEYB(x0 + 1e-4) - KEYB(x0 - 1e-4)) / 2e-4 / T; return 1 + v * 0.025 * Math.sin(2 * u * 2 * Math.PI) / Math.exp(3 * u); }
const el = (tag, css, parent, html) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const prand = (seed, k) => { let h = (seed * 374761393 + k * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };

// ── 카드 모양(폰트 페어링 포스터 v5와 같은 코드) ──
function stampPath(x, y, w, h, r = 15, gap = 13) { const step = 2 * r + gap; const bites = (a, b) => { const n = Math.floor((b - a) / step), off = ((b - a) - n * step) / 2 + step / 2; return Array.from({ length: n }, (_, i) => a + off + i * step); };
  const d = [`M${x},${y}`]; for (const cx of bites(x, x + w)) d.push(`L${cx - r},${y}`, `A${r},${r} 0 0 0 ${cx + r},${y}`); d.push(`L${x + w},${y}`);
  for (const cy of bites(y, y + h)) d.push(`L${x + w},${cy - r}`, `A${r},${r} 0 0 0 ${x + w},${cy + r}`); d.push(`L${x + w},${y + h}`);
  for (const cx of bites(x, x + w).reverse()) d.push(`L${cx + r},${y + h}`, `A${r},${r} 0 0 0 ${cx - r},${y + h}`); d.push(`L${x},${y + h}`);
  for (const cy of bites(y, y + h).reverse()) d.push(`L${x},${cy + r}`, `A${r},${r} 0 0 0 ${x},${cy - r}`); return d.join(' ') + ' Z'; }
function ticketPath(x, y, w, h, ny, rc = 38, nr = 34) { return `M${x + rc},${y} L${x + w - rc},${y} A${rc},${rc} 0 0 1 ${x + w},${y + rc} L${x + w},${ny - nr} A${nr},${nr} 0 0 0 ${x + w},${ny + nr} L${x + w},${y + h - rc} A${rc},${rc} 0 0 1 ${x + w - rc},${y + h} L${x + rc},${y + h} A${rc},${rc} 0 0 1 ${x},${y + h - rc} L${x},${ny + nr} A${nr},${nr} 0 0 0 ${x},${ny - nr} L${x},${y + rc} A${rc},${rc} 0 0 1 ${x + rc},${y} Z`; }
function tornPath(x, y, w, h, seed) { const r = mulberry(seed); const pts = []; const n = 34; for (let i = 0; i <= n; i++) pts.push(`${(x + w * i / n).toFixed(1)},${(y + (r() - .5) * 18).toFixed(1)}`); for (let i = n; i >= 0; i--) pts.push(`${(x + w * i / n).toFixed(1)},${(y + h + (r() - .5) * 18).toFixed(1)}`); return 'M' + pts.join(' L') + ' Z'; }

const CARD = { x: 96, y: 300, w: 888, h: 1180 };
function svg(parent, inner) { return el('div', 'position:absolute;left:0;top:0;width:1080px;height:1920px', parent, `<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;left:0;top:0">${inner}</svg>`); }

function buildBg(S, root) {
  const b = S.bg, c = Object.assign({}, CARD, b.card || {});
  if (b.type === 'none') return el('div', 'position:absolute;inset:0', root);   // 영상 위 자막: 바탕·그레인 없음
  const L = el('div', `position:absolute;inset:0;background:${b.color}`, root);
  const paper = b.paper || '#FFFDF7';
  if (b.type === 'stamp') svg(L, `<path d="${stampPath(c.x + 20, c.y + 24, c.w, c.h)}" fill="${b.shadow}"/><path d="${stampPath(c.x, c.y, c.w, c.h)}" fill="${paper}"/>`);
  else if (b.type === 'ticket') { const ny = c.y + c.h * (b.cut || 0.76); svg(L, `<defs><clipPath id="tk"><path d="${ticketPath(c.x, c.y, c.w, c.h, ny)}"/></clipPath></defs><g clip-path="url(#tk)"><rect x="${c.x}" y="${c.y}" width="${c.w}" height="${ny - c.y}" fill="${paper}"/><rect x="${c.x}" y="${ny}" width="${c.w}" height="${c.y + c.h - ny}" fill="${b.stub}"/></g><line x1="${c.x + 50}" y1="${ny}" x2="${c.x + c.w - 50}" y2="${ny}" stroke="${INK}44" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round"/>`); }
  else if (b.type === 'note') { el('div', `position:absolute;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;background:${paper};border-radius:30px;box-shadow:0 26px 50px rgba(40,30,60,.10)`, L);
    if (b.lines) svg(L, Array.from({ length: 14 }, (_, i) => `<line x1="${c.x + 60}" x2="${c.x + c.w - 60}" y1="${c.y + 160 + i * 74}" y2="${c.y + 160 + i * 74}" stroke="${b.lines}" stroke-width="2"/>`).join('')); }
  else if (b.type === 'grid') svg(L, `<defs><pattern id="gp" width="72" height="72" patternUnits="userSpaceOnUse"><path d="M72 0 L0 0 0 72" fill="none" stroke="${INK}" stroke-opacity=".075" stroke-width="2"/></pattern></defs><rect width="1080" height="1920" fill="url(#gp)"/>`);
  else if (b.type === 'glow') L.style.background = `radial-gradient(ellipse 72% 46% at 50% ${b.cy || 46}%, ${b.center} 0%, ${b.color} 78%)`;
  else if (b.type === 'block') { if (b.blob) el('div', `position:absolute;left:${b.blob[0]}px;top:${b.blob[1]}px;width:${b.blob[2]}px;height:${b.blob[2]}px;border-radius:50%;background:${b.blob[3]}`, L); }
  else if (b.type === 'torn') svg(L, `<path d="${tornPath(-20, b.ty || 560, 1120, b.th || 720, 7)}" fill="${paper}"/>`);
  else if (b.type === 'spiral') { el('div', `position:absolute;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;background:${paper};border-radius:0 0 28px 28px;box-shadow:0 26px 50px rgba(40,30,60,.10)`, L);
    svg(L, Array.from({ length: 12 }, (_, i) => { const cx = c.x + 84 + i * ((c.w - 168) / 11); return `<circle cx="${cx}" cy="${c.y + 46}" r="13" fill="${b.color}"/><rect x="${cx - 7}" y="${c.y - 40}" width="14" height="90" rx="7" fill="#B9BCC6"/><rect x="${cx - 7}" y="${c.y - 40}" width="5" height="90" rx="2.5" fill="#E9EBF0"/>`; }).join('')); }
  else if (b.type === 'frame') { el('div', `position:absolute;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;background:${paper};border-radius:20px;box-shadow:0 26px 50px rgba(40,30,60,.10)`, L);
    el('div', `position:absolute;left:${c.x + 46}px;top:${c.y + 46}px;width:${c.w - 92}px;height:${c.h - 300}px;background:${b.inner};border-radius:8px`, L); }
  else if (b.type === 'dark') L.style.background = `radial-gradient(ellipse 80% 50% at 50% 46%, ${b.center || '#2A3246'} 0%, ${b.color} 75%)`;
  else if (b.type === 'paperTex') { L.style.background = `${b.color} url('assets/tex_paper.jpg') center/cover`; L.style.backgroundBlendMode = 'multiply'; }
  else if (b.type === 'leather') { L.style.background = `${b.color} url('assets/tex_leather.jpg') center/cover`; L.style.backgroundBlendMode = 'overlay'; }
  else if (b.type === 'concrete') { L.style.background = `url('assets/tex_concrete.jpg') center/cover`; }
  else if (b.type === 'dots') { L.style.background = `radial-gradient(circle, ${b.dot || 'rgba(20,20,20,.26)'} 2.4px, transparent 2.9px) 18px 18px/40px 40px, ${b.color}`; }
  else if (b.type === 'gridTorn') { L.style.background = `linear-gradient(${b.line || 'rgba(255,255,255,.24)'} 3px, transparent 3px) 0 0/90px 90px, linear-gradient(90deg, ${b.line || 'rgba(255,255,255,.24)'} 3px, transparent 3px) 0 0/90px 90px, ${b.color}`;
    const ty = b.ty || 560, th = b.th || 760; const wrap = el('div', 'position:absolute;inset:0;filter:drop-shadow(0 22px 26px rgba(0,0,0,.28))', L);
    el('div', `position:absolute;inset:0;background:${b.paper || '#F2F0EC'} url('assets/tex_paper.jpg') center/cover;background-blend-mode:multiply;clip-path:path('${tornPath(-20, ty, 1120, th, b.seed || 7)}')`, wrap); }
  el('div', `position:absolute;inset:0;pointer-events:none;mix-blend-mode:soft-light;opacity:${b.grain ?? .42};background-image:url('assets/grain_2px.png');background-size:512px 512px`, root);
  return L;
}

// ── 라벨: 위 = 번호·이름·핸들 / 아래 = 폰트 짝(각자 그 폰트로) / 설명 한 줄 ──
function buildLabels(S, root) {
  const dark = S.bg.type === 'dark' || !!S.bg.light, col = dark ? 'rgba(255,248,236,.78)' : 'rgba(28,27,34,.72)';
  const CH = Object.assign({ header: true, title: `${S.ko}<span style="font-weight:400;opacity:.62">&nbsp;&nbsp;${S.key}</span>`, handle: '', pair: true }, S.chrome || {});   // 머리글·핸들·폰트 짝 표시(장면 파일의 chrome으로 끄고 켬)
  if (CH.header && CH.title) el('div', `position:absolute;left:96px;top:214px;font:600 31px/1 'Paper';letter-spacing:-.02em;color:${col};white-space:nowrap`, root, CH.title);
  if (CH.header && CH.handle) el('div', `position:absolute;right:96px;top:214px;font:500 29px/1 'Paper';letter-spacing:-.01em;color:${col}`, root, CH.handle);
  const [a, b] = S.pair; const fa = S.pairCss[0], fb = S.pairCss[1];
  if (CH.pair) el('div', `position:absolute;left:96px;top:${S.pairY || 1500}px;z-index:40;white-space:nowrap;color:${S.labelKnock ? '#3a3a3e' : col};font-size:31px;line-height:1${S.labelKnock ? `;-webkit-text-stroke:9px ${S.labelKnock};paint-order:stroke fill` : ''}`, root,
    `<span style="${fa}">${a}</span><span style="font:400 26px 'Paper';opacity:.55">&nbsp;&nbsp;×&nbsp;&nbsp;</span><span style="${fb}">${b}</span>`);
  if (S.note) { const n = el('div', `position:absolute;left:0;width:1080px;text-align:center;top:${S.noteY || 1330}px;font:500 34px/1.4 'Paper';letter-spacing:-.02em;color:${S.noteColor || (dark ? 'rgba(255,248,236,.86)' : 'rgba(28,27,34,.78)')};white-space:nowrap`, root, S.note); n.dataset.at = S.noteAt ?? 1.0; return n; }
}

// ── 스티커: 정중앙 스케일 바운스(에펙 값)로 등장, 똑바로 세움 ──
function buildStickers(S, root) {
  return (S.stk || []).map(k => { const im = el('img', `position:absolute;left:${k.x}px;top:${k.y}px;width:${k.w}px;transform-origin:50% 50%;filter:drop-shadow(0 14px 18px rgba(30,20,40,.16));opacity:0`, root); im.src = 'assets/' + k.src; return { im, at: k.at ?? 0.05, fr: k.frames || 9, rot: k.rot || 0 }; });
}

const MODS = {};

MODS.flickerTitle = (m, root) => {
  const P = Object.assign({ total: 240, speed: 1.4, dark: [.37, .47], mid: [.55, .70], bright: [.82, .96], pDark: .18, pMid: .16, holdDark: [1, 3], holdOn: [2, 8], glow: [.75, 1], seeds: [7, 23] }, m);
  const R = (r, [a, b]) => a + r() * (b - a), RI = (r, [a, b]) => a + Math.floor(r() * (b - a + 1));
  const G = m.lines.map((txt, li) => { const L = el('div', `position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap;line-height:1;font-family:'Anton';font-size:${m.fs[li]}px;top:${m.top[li]}px;letter-spacing:${m.track[li]}px`, root);
    const rnd = mulberry(P.seeds[li]); return [...txt].map(ch => { const s = el('span', 'display:inline-block', L, ch === ' ' ? '&nbsp;' : ch); const tr = []; let v = R(rnd, P.bright), hold = 0;
      for (let f = 0; f < P.total; f++) { if (hold <= 0) { const r = rnd(), isD = r < P.pDark, isM = !isD && r < P.pDark + P.pMid; v = isD ? R(rnd, P.dark) : isM ? R(rnd, P.mid) : R(rnd, P.bright); hold = Math.max(1, Math.round(RI(rnd, isD ? P.holdDark : P.holdOn) / P.speed)); } hold--; tr.push(v); }
      return { s, tr, gs: P.glow[li] }; }); });
  return t => { const f = Math.floor(t * FPS); G.flat().forEach(o => { const on = f >= Math.round((m.at || 0) * FPS); const v = on ? o.tr[f % P.total] : 0.06; o.s.style.color = mix(m.bg, m.fg, v); const a = Math.max(0, (v - .45) / .55);
    o.s.style.textShadow = `0 0 ${(18 * a * o.gs).toFixed(1)}px rgba(255,236,200,${(.55 * a).toFixed(2)}),0 0 ${(48 * a * o.gs).toFixed(1)}px rgba(255,226,180,${(.35 * a).toFixed(2)}),0 0 ${(96 * a * o.gs).toFixed(1)}px rgba(255,214,170,${(.22 * a).toFixed(2)})`; }); };
};

// 스택 타이틀 — 줄을 꽉 채워 붙여 쌓기(행피치 = 캡 × 1.036) + 줄마다 마스크 상승(등장 곡선 0.53초, 흐림 14→0)
MODS.stack = (m, root) => {
  const fs = m.size, cap = fs * 0.859, pitch = cap * 1.036, top0 = m.cy - (cap + (m.lines.length - 1) * pitch) / 2;
  let rows = null;
  const init = () => { const c = document.createElement('canvas').getContext('2d'); c.font = `${fs}px Anton`;
    const ink = (t, ls) => { c.letterSpacing = ls + 'px'; const r = c.measureText(t); return { l: r.actualBoundingBoxLeft, w: r.actualBoundingBoxLeft + r.actualBoundingBoxRight }; };
    const TW = m.tw || Math.max(...m.lines.map(t => ink(t, m.ls0 || 0).w));
    rows = m.lines.map((t, i) => { const n = Math.max(1, t.length - 1); let ls = (TW - ink(t, 0).w) / n; for (let k = 0; k < 4; k++) ls += (TW - ink(t, ls).w) / n;
      const q = ink(t, ls), x0 = 540 - TW / 2 + q.l;
      const mk = el('div', `position:absolute;left:0;width:1080px;overflow:hidden;top:${(top0 + i * pitch - 2).toFixed(1)}px;height:${(cap + 6).toFixed(1)}px`, root);
      const inn = el('div', `position:absolute;left:${x0.toFixed(2)}px;text-align:left;white-space:nowrap;font:${fs}px/1 Anton;letter-spacing:${ls.toFixed(2)}px;color:${m.color[i] || m.color[0]};top:${(-fs * 0.0587 - 2).toFixed(1)}px;will-change:transform`, mk, t);
      return { inn, at: (m.at || 0.15) + i * (m.stagger || 0.1) }; }); };
  return Object.assign(t => { if (!rows) init(); rows.forEach(r => { const a = EIN(seg(t, r.at, 0.53)); r.inn.style.transform = `translateY(${((1 - a) * (cap + 10)).toFixed(2)}px)`; const b = 14 * (1 - a); r.inn.style.filter = b > .05 ? `blur(${b.toFixed(2)}px)` : ''; r.inn.style.opacity = String(seg(t, r.at, 4 / FPS)); }); }, { init });
};

// 텍스트 스왑 — 글자별 하드 스왑(가는 소문자 ↔ 굵은 대문자), 좌→우 2프레임 간격, 34프레임 유지
MODS.textSwap = (m, root) => {
  const P = Object.assign({ lead: 8, stagger: 2, hold: 34, wA: 300, wB: 900 }, m);
  const line = el('div', `position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap;line-height:1;top:${m.y}px;font-family:'${m.font}';font-size:${m.size}px;color:${m.color};letter-spacing:-.01em;font-variation-settings:'wght' ${P.wA}`, root);
  const spans = [...m.text].map(ch => { const s = el('span', 'display:inline-block', line); if (ch === ' ') { s.style.width = '.28em'; s.dataset.sp = 1; } else { s.textContent = ch; s.dataset.lo = ch; s.dataset.hi = ch.toUpperCase(); } return s; });
  const idx = spans.map((s, i) => i).filter(i => !spans[i].dataset.sp);
  return t => { const f = Math.floor(t * FPS) - Math.round((m.at || 0) * FPS); idx.forEach((si, k) => { const s = spans[si], on = f >= P.lead + k * P.stagger && f < P.lead + k * P.stagger + P.hold; s.textContent = on ? s.dataset.hi : s.dataset.lo; s.style.fontVariationSettings = on ? `'wght' ${P.wB}` : ''; if (m.hiColor) s.style.color = on ? m.hiColor : ''; }); };
};

// 물결 압출(faux3d v3) — 대각선으로 미끄러지고 압출은 고정 앵커에 매임, 글자당 위상차 1.3프레임, 큰 봉우리 + 43% 작은 봉우리
MODS.faux3d = (m, root) => {
  const P = Object.assign({ amp: .47, lag: 1.3, peak2: .43, backOut: 1.9, backIn: 1.3, stroke: .022, lead: 4 }, m);
  const line = el('div', `position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap;line-height:1;letter-spacing:-.02em;top:${m.y}px;font:${m.size}px '${m.font}';font-variation-settings:'wght' ${m.wght || 900},'opsz' 32;color:${m.fg}`, root);
  const spans = [...m.text].map(ch => { const s = el('span', 'display:inline-block;will-change:transform;paint-order:stroke fill', line, ch === ' ' ? '&nbsp;' : ch); if (ch === ' ') s.dataset.sp = 1; return s; });
  const idx = spans.map((s, i) => i).filter(i => !spans[i].dataset.sp);
  const OUT = t => { const c = P.backOut; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, IN = t => { const c = P.backIn; return (c + 1) * t * t * t - c * t * t; };
  const SEG = [[9, 0, 1, OUT], [6, 1, 1, null], [6, 1, 0, IN], [3, 0, 0, null], [7, 0, P.peak2, OUT], [8, P.peak2, P.peak2, null], [5, P.peak2, 0, IN]];
  const CYC = SEG.reduce((a, s) => a + s[0], 0);
  const wave = f => { let t = ((f % CYC) + CYC) % CYC; for (const [len, v0, v1, ez] of SEG) { if (t < len) return ez ? v0 + (v1 - v0) * ez(t / len) : v0; t -= len; } return 0; };
  let CAP = 0;
  window.__F3D = (t, k) => { const f = t * FPS - (m.at || 0) * FPS; return f < P.lead ? 0 : wave(f - P.lead - k * P.lag); }; // 빗금이 글자 물결 값을 읽음
  const init = () => { const c = document.createElement('canvas').getContext('2d'); c.font = `900 ${m.size}px '${m.font}'`; CAP = c.measureText('H').actualBoundingBoxAscent; const sw = CAP * P.stroke * 2; spans.forEach(s => s.style.webkitTextStroke = `${sw.toFixed(1)}px ${m.ext}`); };
  const sh = d => { if (d < .6) return 'none'; const o = []; for (let i = 1; i <= Math.round(d); i++) o.push(`${i}px ${i}px 0 ${m.ext}`); return o.join(','); };
  return Object.assign(t => { if (!CAP) init(); const f = t * FPS - (m.at || 0) * FPS; idx.forEach((si, k) => { const v = f < P.lead ? 0 : wave(f - P.lead - k * P.lag); const d = CAP * P.amp * v; spans[si].style.transform = `translate(${(-d).toFixed(1)}px,${(-d).toFixed(1)}px)`; spans[si].style.textShadow = sh(d); }); }, { init });
};

// 모프 웨이브 — 가변 폭·굵기가 가운데에서 양끝으로 퍼짐(한 칸당 3프레임), 주기 30프레임
MODS.morph = (m, root) => {
  const P = Object.assign({ period: 30, lag: 3, flat: .75 }, m);
  const line = el('div', `position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap;line-height:1;top:${m.y}px;font:${m.size}px '${m.font}';color:${m.color}`, root);
  const spans = [...m.text].map(ch => el('span', 'display:inline-block', line, ch)); const mid = (spans.length - 1) / 2;
  const wave = t => Math.pow((1 - Math.cos(2 * Math.PI * t)) / 2, P.flat);
  return t => { const f = t * FPS - (m.at || 0) * FPS; spans.forEach((s, k) => { const v = f < 0 ? 0 : wave((f - Math.abs(k - mid) * P.lag) / P.period) * (f - Math.abs(k - mid) * P.lag < 0 ? 0 : 1); s.style.fontVariationSettings = `'wdth' ${(m.wd[0] + (m.wd[1] - m.wd[0]) * v).toFixed(1)},'wght' ${(m.wg[0] + (m.wg[1] - m.wg[0]) * v).toFixed(0)}`; }); };
};

MODS.ring = (m, root) => {
  const RG = Object.assign({ period: 60, spin: 28, copies: 29, gap: 81, twist: 18, radius: 70, turns: 0.4, falloff: 0.08 }, m);
  const clip = el('div', 'position:absolute;left:0;top:280px;width:1080px;height:1180px;overflow:hidden;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 14%,#000 86%,transparent 100%)', root); const host = el('div', `position:absolute;left:50%;top:${m.cy - 280}px;width:0;height:0;perspective:1150px;perspective-origin:50% 50%;transform-style:preserve-3d`, clip);
  const N = RG.copies, C = (N - 1) / 2; const els = Array.from({ length: N }, () => el('div', `position:absolute;left:0;white-space:nowrap;font:${m.weight || 700} ${m.size}px '${m.font}';letter-spacing:-.02em;color:${m.color};transform-origin:50% 50%;backface-visibility:hidden`, host));
  const sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
  return t => { const f = Math.max(0, Math.floor(t * FPS) + (m.offset || 0)); const per = RG.period, cyc = Math.floor(f / per), into = f % per; const cur = m.words[cyc % m.words.length], nxt = m.words[(cyc + 1) % m.words.length];
    const holdF = per - RG.spin, st = into - holdF, sp = st >= 0, e = sm(sp ? st / RG.spin : 0), open = sp ? Math.sin(Math.PI * e) : 0, spin = sp ? e * RG.turns * 360 : 0;
    els.forEach((d, i) => { const k = i - C, phi = spin + k * RG.twist, c = Math.cos(phi * Math.PI / 180); const want = (sp && e > .5) ? nxt : cur; if (c < .1 || !d.textContent) { if (d.textContent !== want) d.textContent = want; }
      if (c <= .015) { d.style.display = 'none'; return; } d.style.display = 'block'; d.style.top = (k * RG.gap).toFixed(1) + 'px';
      d.style.transform = `translate(-50%,-50%) rotateY(${phi.toFixed(2)}deg) translateZ(${RG.radius}px)`; const env = (i === Math.round(C) ? 1 : open * Math.max(0, 1 - Math.abs(k) / (C + 1) * RG.falloff)) * Math.pow(c, .9); d.style.opacity = env.toFixed(3); }); };
};

MODS.unfold = (m, root) => {
  const stage = el('div', 'position:absolute;inset:0;overflow:hidden', root), deep = el('div', 'position:absolute;inset:0;perspective:1500px;perspective-origin:50% 46%', stage), blk = el('div', 'position:absolute;inset:0;transform-style:preserve-3d', deep), base = el('div', 'position:absolute;inset:0', stage);
  const mk = (par) => m.words.map(w => { const lw = el('div', 'position:absolute;left:-660px;width:2400px;transform-style:preserve-3d', par); const ln = el('div', `width:2400px;text-align:center;white-space:nowrap;color:${m.color};font-family:Anton`, lw, w); return [lw, ln]; });
  const A = mk(blk), B = mk(base); let G = null;
  const init = () => { const c = document.createElement('canvas').getContext('2d'); c.font = '1000px Anton';
    const met = m.words.map(w => { const r = c.measureText(w); return { wr: (r.actualBoundingBoxRight + r.actualBoundingBoxLeft) / 1000, top: (c.measureText('H').fontBoundingBoxAscent - r.actualBoundingBoxAscent) / 1000, bot: (c.measureText('H').fontBoundingBoxAscent + r.actualBoundingBoxDescent) / 1000 }; });
    const asc = c.measureText('H').fontBoundingBoxAscent / 1000, desc = c.measureText('H').fontBoundingBoxDescent / 1000, half = (1 - asc - desc) / 2;   // line-height 1의 반 행간
    met.forEach(x => { x.top += half; x.bot += half; x.cr = x.bot - x.top; });
    const dy = m.cy - 722.5, HINGE = [645 + dy, 722.5 + dy, 801 + dy];
    const K = m.fit || 1, C_A = [128, 129, 129], C_B = [531 * K, 93 * K, 536 * K], W_B = [1047 * K, 1115 * K, 1080 * K], W_A = C_A.map((ca, i) => ca * met[i].wr / met[i].cr);
    const FS = met.map((x, i) => Math.ceil(Math.max(W_B[i] / x.wr, Math.max(C_A[i], C_B[i]) / x.cr))), NW = FS.map((f, i) => f * met[i].wr), NC = FS.map((f, i) => f * met[i].cr);
    const SXa = W_A.map((w, i) => w / NW[i]), SXb = W_B.map((w, i) => w / NW[i]), SYa = C_A.map((cc, i) => cc / NC[i]), SYb = C_B.map((cc, i) => cc / NC[i]);
    const ORG = [met[0].bot * FS[0], (met[1].top + met[1].bot) / 2 * FS[1], met[2].top * FS[2]], TOPS = ORG.map((o, i) => HINGE[i] - o);
    [A, B].forEach(g => g.forEach(([lw, ln], i) => { lw.style.top = TOPS[i] + 'px'; lw.style.height = FS[i] + 'px'; lw.style.transformOrigin = '50% ' + ORG[i] + 'px'; ln.style.fontSize = FS[i] + 'px'; ln.style.lineHeight = FS[i] + 'px'; ln.style.height = FS[i] + 'px'; ln.style.transformOrigin = '50% ' + ORG[i] + 'px'; }));
    B.forEach(([lw, ln], i) => ln.style.transform = `scale(${SXa[i].toFixed(5)},${SYa[i].toFixed(5)})`);
    G = { HINGE, SXa, SXb, SYa, SYb, NC, NW, TOPS }; };
  const K = ['TIME', 'TO', 'SHINE'];
  return Object.assign(t => { if (!G) init(); let n = Math.floor(t * 12); n = n <= 24 ? n : 78 + (n - 25); n = cl(n, 0, MOTION.length - 1); const M = MOTION[n], p = K.map(k => M['p_' + k]);
    const sx = i => G.SXa[i] + (G.SXb[i] - G.SXa[i]) * Math.pow(p[i], .55), sy = i => G.SYa[i] + (G.SYb[i] - G.SYa[i]) * p[i];
    for (let i = 0; i < 3; i++) { const SY = sy(i), h = G.NC[i] * SY; A[i][1].style.transform = `scale(${sx(i).toFixed(5)},${SY.toFixed(5)})`; const mid = i === 0 ? G.HINGE[0] - h / 2 : i === 1 ? G.HINGE[1] : G.HINGE[2] + h / 2; A[i][0].style.transformOrigin = '50% ' + (mid - G.TOPS[i]).toFixed(1) + 'px'; A[i][0].style.transform = `rotateX(${M['pitch_' + K[i]]}deg)`; }
    const k = (1 - M.r) / (1 + M.r), Wd = G.NW[0] * sx(0), yaw = cl(Math.asin(cl(k * 1500 / (Wd / 2), -.999, .999)) * 180 / Math.PI, -55, 55); blk.style.transform = `rotateY(${yaw.toFixed(2)}deg)`;
    const pm = Math.max(...p); blk.style.opacity = pm < .03 ? 0 : 1; base.style.opacity = cl(1 - pm * 5); }, { init });
};

// 밴드 와이프 전환(덱 모드) — 새 카드가 가로 띠로 드러남(14띠·9프레임, 이즈아웃 k2.2) + 전환 중에만 RGB 프린지·가로 슬램
MODS.band = (m, root) => {
  const cards = m.cards.map((cd, i) => { const d = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;height:${m.h}px;border-radius:30px;background:${cd.bg};overflow:hidden`, root);
    el('div', `position:absolute;left:0;width:100%;text-align:center;top:${cd.ty}px;font:${cd.font};color:${cd.color};white-space:nowrap;letter-spacing:-.02em`, d, cd.word);
    el('div', `position:absolute;left:0;width:100%;text-align:center;top:${cd.sy}px;font:${cd.sfont};color:${cd.color};opacity:.8;white-space:nowrap`, d, cd.sub); return d; });
  const outK = (t, k) => 1 - Math.pow(1 - cl(t), k);
  const mask = (prog, n, seed) => { const st = []; for (let k = 0; k < n; k++) { const j = prand(seed, k) * .35, rev = prog > (k / n) * (1 + j) - j * .5; st.push(`${rev ? '#000' : 'transparent'} ${(k / n * 100).toFixed(2)}% ${((k + 1) / n * 100).toFixed(2)}%`); } return `linear-gradient(to bottom, ${st.join(',')})`; };
  return t => { const f = Math.floor(t * FPS); const hold = Math.round(m.hold * FPS); const cur = cl(Math.floor(f / hold), 0, cards.length - 1), into = f - cur * hold; const wf = cur === 0 ? 1 : outK(into / 9, 2.2);
    cards.forEach((d, i) => { d.style.display = (i === cur || (i === cur - 1 && wf < 1)) ? 'block' : 'none'; d.style.zIndex = i === cur ? 3 : 2; if (i === cur && wf < 1) { d.style.webkitMaskImage = mask(wf, 14, cur * 17 + 3); d.style.filter = 'drop-shadow(7px 0 0 rgba(240,40,20,.55)) drop-shadow(-7px 0 0 rgba(12,68,220,.55))'; d.style.transform = `translateX(${((1 - wf) * (prand(cur, Math.floor(into / 2)) - .5) * 38).toFixed(1)}px)`; } else { d.style.webkitMaskImage = 'none'; d.style.filter = ''; d.style.transform = ''; } }); };
};

// 카드 뒤집기(폰트 페어링 릴) — 나가는 쪽 0.17초 퇴장 곡선, 들어오는 쪽 0.30초 등장 곡선, Y축 90°
MODS.flip = (m, root) => {
  const mk = (face) => { const d = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;height:${m.h}px;border-radius:30px;background:${face.bg};box-shadow:0 26px 50px rgba(40,30,60,.12)`, root); d.innerHTML = face.html; return d; };
  const F = mk(m.front), B = mk(m.back);
  return t => { const a = seg(t, m.at, .17), b = seg(t, m.at + .17, .30); F.style.transform = `perspective(1400px) rotateY(${(90 * EOUT(a)).toFixed(2)}deg)`; F.style.visibility = a >= 1 ? 'hidden' : ''; B.style.transform = `perspective(1400px) rotateY(${(-90 * (1 - EIN(b))).toFixed(2)}deg)`; B.style.visibility = t < m.at + .17 ? 'hidden' : ''; };
};

// 형광펜 칠하기 — 영어는 소문자 몸통(기준선~x높이)만, 왼쪽부터 8프레임 등장 곡선
MODS.highlight = (m, root) => {
  const host = el('div', `position:absolute;left:0;width:1080px;text-align:center;top:${m.y}px;white-space:nowrap`, root);
  m.lines.forEach(L => { const row = el('div', `font:${L.font};color:${m.color};line-height:${L.lh || 1.04};letter-spacing:-.02em`, host); L.parts.forEach(pt => { const s = el('span', 'position:relative;display:inline-block', row); if (pt.hl) { s.dataset.hl = 1; const band = el('span', `position:absolute;left:-.08em;right:-.08em;background:${m.band};transform-origin:left center;transform:scaleX(0);z-index:0`, s); band.dataset.band = 1; el('span', 'position:relative;z-index:1', s, pt.t); } else s.textContent = pt.t; }); });
  let bands = null; const init = () => { bands = [...host.querySelectorAll('[data-hl]')].map(s => { const cs = getComputedStyle(s), c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const xh = c.measureText('x').actualBoundingBoxAscent, S = parseFloat(cs.fontSize);
    const mk = el('span', 'display:inline-block;width:0;height:0;vertical-align:baseline', s); const base = mk.offsetTop; mk.remove(); const b = s.querySelector('[data-band]'); b.style.top = (base - xh - .05 * S) + 'px'; b.style.height = (xh + .12 * S) + 'px'; return b; }); };
  return Object.assign(t => { if (!bands) init(); bands.forEach((b, i) => b.style.transform = `scaleX(${EIN(seg(t, m.at + i * .2, 8 / FPS)).toFixed(4)})`); }, { init });
};

// 이징 3곡선 — 등장 (0,0,0,1) · 이동 (.65,0,.35,1) · 퇴장 (.55,0,.9,.45), 0.05초 간격 잔상으로 간격 차이를 보여 줌
MODS.ease3 = (m, root) => {
  const N = 7, ghosts = Array.from({ length: N }, (_, i) => { const im = el('img', `position:absolute;left:0;top:0;width:${m.w}px;transform-origin:50% 50%;opacity:0`, root); im.src = 'assets/' + m.src; return im; });
  const P = m.path; // [[t0,dur,ease,x0,y0,x1,y1],...]
  const pos = t => { let x = P[0][3], y = P[0][4], vis = t >= P[0][0]; for (const [t0, d, e, x0, y0, x1, y1] of P) { if (t >= t0) { const k = { in: EIN, move: EMOVE, out: EOUT }[e](seg(t, t0, d)); x = x0 + (x1 - x0) * k; y = y0 + (y1 - y0) * k; } } return { x, y, vis }; };
  const labs = m.labels.map(L => { const d = el('div', `position:absolute;left:${L.x}px;top:${L.y}px;white-space:nowrap;opacity:0`, root, `<div style="font:800 54px/1 '${m.lf || 'Paper'}';letter-spacing:-.03em;color:${m.color}">${L.t}</div><div style="font:500 32px/1 'DM Mono';margin-top:14px;color:${m.color};opacity:.7">${L.v}</div>`); return { d, at: L.at }; });
  return t => { ghosts.forEach((g, i) => { const tt = t - i * 0.05, p = pos(tt), moving = P.some(([t0, d]) => tt > t0 && tt < t0 + d); g.style.opacity = !p.vis ? 0 : i === 0 ? 1 : (moving ? (0.34 * (1 - i / N)).toFixed(3) : 0); g.style.transform = `translate(${(p.x - m.w / 2).toFixed(1)}px,${(p.y - m.w / 2).toFixed(1)}px)`; });
    labs.forEach(l => { const a = EIN(seg(t, l.at, .45)); l.d.style.opacity = a; l.d.style.transform = `translateY(${((1 - a) * 24).toFixed(1)}px)`; }); };
};

MODS.squash = (m, root) => {
  const SQX = [1, 1.042, 1.067, 1.075, 1.063, 1.017, .987, .971, .962, .958, .967, .983, 1], SQY = [1, .951, .92, .914, .926, .963, .988, 1.006, 1.025, 1.025, 1.025, 1.012, 1], SQD = [0, 6, 9.5, 11, 8, 3, -1, -3.5, -5, -5, -4, -2, 0];
  const im = el('img', `position:absolute;left:0;top:0;width:${m.w}px;transform-origin:50% 100%;filter:drop-shadow(0 16px 20px rgba(30,20,40,.18))`, root); im.src = 'assets/' + m.src;
  const lerpT = (A, q) => { const i = Math.floor(q), f = q - i; return i >= A.length - 1 ? A[A.length - 1] : A[i] + (A[i + 1] - A[i]) * f; };
  return t => { const a = EMOVE(seg(t, m.at, m.dur)); const x = m.from[0] + (m.to[0] - m.from[0]) * a, y = m.from[1] + (m.to[1] - m.from[1]) * a; const q = (t - m.at - m.dur) * FPS * (m.sqRate || 1); const S = m.w / 240;
    let tr = `translate(${(x - m.w / 2).toFixed(1)}px,${(y - m.h).toFixed(1)}px)`; if (q > 0 && q < SQX.length - 1) tr += ` translateY(${(lerpT(SQD, q) * S).toFixed(2)}px) scale(${lerpT(SQX, q).toFixed(4)},${lerpT(SQY, q).toFixed(4)})`; im.style.transform = tr; im.style.opacity = t < m.at ? 0 : 1; };
};

// 젤리 글자(jelly.py로 그린 글자 PNG) — 글자마다 정중앙 스케일 바운스, 0.12초 간격
MODS.jelly = (m, root) => {
  const ims = m.letters.map(L => { const im = el('img', `position:absolute;left:${L.x}px;top:${L.y}px;width:${L.w}px;transform-origin:50% 60%;opacity:0`, root); im.src = 'assets/' + L.src; return im; });
  return t => ims.forEach((im, i) => { const s = aeScale(t - (m.at + i * (m.stagger || .12)), m.frames || 9); im.style.opacity = s > 0 ? 1 : 0; im.style.transform = s > 0 && Math.abs(s - 1) > 1e-5 ? `scale(${s.toFixed(5)})` : ''; });
};

// 숫자 롤 카운터(기계식 자리올림) — 일의 자리는 값 그대로 돌고, 윗자리는 아랫자리가 9→0을 넘는 마지막 한 칸 동안만 넘어감
//   빨리 돌 때만 세로 흐림(돌아가는 칸 수에 비례) · 원통처럼 위아래 그림자 · 아직 안 닿은 앞자리는 흐리게
MODS.odometer = (m, root) => {
  const n = m.digits, cw = m.cellW, H = m.H, step = m.step, comW = m.comma ? Math.round(cw * .42) : 0, padX = 22, W = n * cw + comW + padX * 2;
  const band = el('div', `position:absolute;left:${m.cx - W / 2}px;top:${m.y}px;width:${W}px;height:${H}px;border-radius:${m.r}px;background:${m.bg};overflow:hidden;box-shadow:0 34px 60px rgba(20,25,60,.26);opacity:0`, root);
  const svgNS = 'http://www.w3.org/2000/svg', defs = document.createElementNS(svgNS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.position = 'absolute'; root.appendChild(defs);
  const cols = []; let x = padX;
  for (let i = 0; i < n; i++) { const p = n - 1 - i;
    if (m.comma && p === 2 && i > 0) { el('div', `position:absolute;left:${x}px;top:0;width:${comW}px;height:${H}px;display:flex;align-items:center;justify-content:center;font:${m.weight} ${m.size * .8}px/1 '${m.font}';color:${m.fg};padding-top:${m.size * .28}px;box-sizing:border-box`, band, ','); x += comW; }
    const col = el('div', `position:absolute;left:${x}px;top:0;width:${cw}px;height:${H}px;overflow:hidden`, band);
    if (i > 0 && !(m.comma && p === 2)) el('div', `position:absolute;left:${x - 1}px;top:0;width:2px;height:${H}px;background:rgba(255,255,255,.07)`, band);
    const strip = el('div', `position:absolute;left:0;top:0;width:100%;will-change:transform`, col);
    for (let j = -1; j <= 11; j++) el('div', `position:absolute;left:0;width:100%;top:${j * step}px;height:${step}px;display:flex;align-items:center;justify-content:center;font:${m.weight} ${m.size}px/1 '${m.font}';color:${m.fg};font-variant-numeric:tabular-nums`, strip, String((j + 10) % 10));
    const f = document.createElementNS(svgNS, 'filter'); f.setAttribute('id', 'odo' + i); f.setAttribute('x', '-10%'); f.setAttribute('y', '-30%'); f.setAttribute('width', '120%'); f.setAttribute('height', '160%');
    const gb = document.createElementNS(svgNS, 'feGaussianBlur'); gb.setAttribute('stdDeviation', '0 0'); f.appendChild(gb); defs.appendChild(f);
    cols.push({ p, strip, gb, id: 'odo' + i }); x += cw; }
  el('div', `position:absolute;inset:0;pointer-events:none;background:linear-gradient(to bottom, ${m.shade} 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 70%, ${m.shade} 100%)`, band);   // 원통 그림자
  el('div', `position:absolute;left:0;right:0;top:${H / 2 - 1}px;height:2px;pointer-events:none;background:rgba(255,255,255,.04)`, band);
  const E = bez(.5, 0, .15, 1);   // 천천히 돌기 시작 → 빨라졌다 → 길게 감속(이동 곡선 계열)
  const V = t => m.value * E(seg(t, m.at, m.dur));
  const posOf = v => { const P = [v]; for (let p = 1; p < n; p++) { const low = P[p - 1], nf = Math.floor(low / 10), fr = low - nf * 10; P.push(nf + cl(fr - 9)); } return P; };
  return t => { const a = EIN(seg(t, m.inAt || 0, .45)); band.style.opacity = a; band.style.transform = `translateY(${((1 - a) * 24).toFixed(1)}px)`;
    const v = V(t), P = posOf(v), P0 = posOf(V(t - 1 / FPS));
    cols.forEach(c => { const pos = P[c.p], md = ((pos % 10) + 10) % 10; c.strip.style.transform = `translateY(${(H / 2 - (md * step + step / 2)).toFixed(2)}px)`;
      const sp = Math.abs(pos - P0[c.p]), b = Math.min(26, sp * step * .3); c.gb.setAttribute('stdDeviation', `0 ${b.toFixed(2)}`); c.strip.style.filter = b > .3 ? `url(#${c.id})` : '';
      c.strip.style.opacity = (c.p > 0 && v < Math.pow(10, c.p) - .5) ? .26 : 1; }); };
};

const inkMetrics = (txt, css) => { const c = document.createElement('canvas').getContext('2d'); c.font = css; const r = c.measureText(txt), h = c.measureText('H'); return { w: r.width, asc: r.actualBoundingBoxAscent, desc: r.actualBoundingBoxDescent, fa: h.fontBoundingBoxAscent, fd: h.fontBoundingBoxDescent }; };
// 큰 글자 줄을 잉크로 재서 꽉 붙여 쌓고(빈틈 gap), 줄마다 아래에서 밀려 올라옴 + 태그는 정중앙 스케일 바운스로 붙음
MODS.tagstack = (m, root) => {
  let rows = null, tags = [];
  const init = () => { let y = 0; const cv = document.createElement('canvas').getContext('2d'), lsE = parseFloat(m.ls || '-0.04');
    const ink = (t, css, sz) => { cv.font = css; cv.letterSpacing = (lsE * sz) + 'px'; const r = cv.measureText(t); return { l: r.actualBoundingBoxLeft, w: r.actualBoundingBoxLeft + r.actualBoundingBoxRight }; };
    rows = m.lines.map(L => { let sz = L.size; if (m.fitW) for (let j = 0; j < 3; j++) sz *= m.fitW / ink(L.t, `${L.w || 400} ${sz}px '${m.font}'`, sz).w;
      const css = `${L.w || 400} ${sz.toFixed(2)}px '${m.font}'`, k = inkMetrics(L.t, css), q = ink(L.t, css, sz), h = k.asc + (/[ㄱ-힣]/.test(L.t) ? k.desc : 0); const r = { L, css, k, q, sz, h, y }; y += h + (m.gap ?? .12) * h; return r; });
    const tot = rows[rows.length - 1].y + rows[rows.length - 1].h, top0 = m.cy - tot / 2;
    rows.forEach((r, i) => { r.y += top0; const base = (r.sz - (r.k.fa + r.k.fd)) / 2 + r.k.fa; const mk = el('div', `position:absolute;left:0;width:1080px;overflow:hidden;top:${(r.y - 8).toFixed(1)}px;height:${(r.h + 16).toFixed(1)}px`, root);
      r.inn = el('div', `position:absolute;left:${(540 - r.q.w / 2 + r.q.l).toFixed(2)}px;text-align:left;white-space:nowrap;font:${r.css};line-height:1;letter-spacing:${m.ls || '-0.04em'};color:${r.L.color};top:${(8 - (base - r.k.asc)).toFixed(1)}px;will-change:transform`, mk, r.L.t); r.at = (m.at || .1) + i * (m.stagger || .09); });
    tags = m.tags.map(T => { const r = rows[T.line]; const d = el('div', `position:absolute;white-space:nowrap;font:${T.font || "600 46px 'Paper'"};letter-spacing:-.02em;color:${T.color};background:${T.bg};padding:.14em .42em .16em;border-radius:6px;transform-origin:50% 50%;opacity:0`, root, T.t);
      const w = d.getBoundingClientRect().width, hh = d.getBoundingClientRect().height; d.style.left = (540 - r.q.w / 2 + T.ax * r.q.w - w / 2).toFixed(1) + 'px'; d.style.top = (r.y + T.ay * r.h - hh / 2).toFixed(1) + 'px'; return { d, at: T.at, rot: T.rot || 0 }; }); };
  return Object.assign(t => { if (!rows) init(); rows.forEach(r => { const a = EIN(seg(t, r.at, .5)); r.inn.style.transform = a < 1 ? `translateY(${((1 - a) * (r.h + 24)).toFixed(2)}px)` : ''; });
    tags.forEach(g => { const sc = aeScale(t - g.at, 9); g.d.style.opacity = sc > 0 ? 1 : 0; g.d.style.transform = `rotate(${g.rot}deg)` + (sc > 0 && Math.abs(sc - 1) > 1e-5 ? ` scale(${sc.toFixed(5)})` : ''); }); }, { init });
};
// 픽셀 화살표 커서(코드로 그림) — 12×19 칸
const PIXCUR = ['X', 'XX', 'X.X', 'X..X', 'X...X', 'X....X', 'X.....X', 'X......X', 'X.......X', 'X........X', 'X.....XXXXX', 'X..X..X', 'X.X X..X', 'XX  X..X', 'X    X..X', '     X..X', '      X..X', '      X..X', '       XX'];
function pixelCursor(parent, px) { const svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + 12 * px + '" height="' + 19 * px + '">']; PIXCUR.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') svg.push(`<rect x="${x * px}" y="${y * px}" width="${px}" height="${px}" fill="#111"/>`); else if (ch === '.') svg.push(`<rect x="${x * px}" y="${y * px}" width="${px}" height="${px}" fill="#fff"/>`); })); svg.push('</svg>'); return el('div', 'position:absolute;left:0;top:0;transform-origin:0 0;filter:drop-shadow(0 6px 6px rgba(0,0,0,.25))', parent, svg.join('')); }
// 선택 상자 — 낱말에 점선 상자·손잡이가 잡히고, 커서가 누를 때마다 그 낱말 폰트가 바뀜(폰트 이름 표시도 같이)
MODS.selectBox = (m, root) => {
  const L1 = el('div', `position:absolute;left:0;width:1080px;text-align:center;top:${m.y1}px;white-space:nowrap;font:${m.f1};color:${m.color};letter-spacing:-.03em;line-height:1;opacity:0`, root, m.t1);
  const W = el('div', `position:absolute;left:0;width:1080px;text-align:center;top:${m.y2}px;white-space:nowrap;line-height:1;color:${m.color}`, root); const word = el('span', `display:inline-block;font:${m.fonts[0].css};letter-spacing:-.02em`, W, m.word);
  const box = el('div', `position:absolute;border:4px dashed ${m.acc};opacity:0;box-sizing:border-box`, root); const hs = [0, 1, 2, 3].map(() => el('div', `position:absolute;width:22px;height:22px;background:${m.acc};border:3px solid ${m.color};box-sizing:border-box;opacity:0`, root));
  const tagEl = el('div', `position:absolute;white-space:nowrap;font:500 34px 'DM Mono';color:${m.bg};background:${m.acc};padding:.18em .5em;border-radius:6px;opacity:0`, root, m.fonts[0].name);
  const cur = pixelCursor(root, 6); let G = null; m.fonts.forEach(f => document.fonts.load(f.css, m.word)); // 이 장면에만 쓰는 폰트(Syne)는 안 불러와진 채로 재면 상자가 좁아짐 → 미리 불러오고, 다 불러와질 때까지 다시 잼
  const init = () => { const cv = document.createElement('canvas').getContext('2d');
    G = m.fonts.map(f => { word.style.font = f.css; const r = word.getBoundingClientRect(), fsz = parseFloat(getComputedStyle(word).fontSize); cv.font = f.css; cv.letterSpacing = (-0.02 * fsz) + 'px'; const q = cv.measureText(m.word);
      const base = r.top + (r.height - (q.fontBoundingBoxAscent + q.fontBoundingBoxDescent)) / 2 + q.fontBoundingBoxAscent;
      return { x: r.left - q.actualBoundingBoxLeft, y: base - q.actualBoundingBoxAscent, w: q.actualBoundingBoxLeft + q.actualBoundingBoxRight, h: q.actualBoundingBoxAscent + q.actualBoundingBoxDescent }; });
    G.ok = m.fonts.every(f => document.fonts.check(f.css, m.word)); word.style.font = m.fonts[0].css; };
  const lerp = (a, b, k) => a + (b - a) * k;
  return Object.assign(t => { if (!G || !G.ok) init(); const a1 = EIN(seg(t, .1, .45)); L1.style.opacity = a1; L1.style.transform = `translateY(${((1 - a1) * 24).toFixed(1)}px)`;
    let idx = 0; m.clicks.forEach((c, i) => { if (t >= c) idx = i + 1; }); idx = Math.min(idx, m.fonts.length - 1);
    word.style.font = m.fonts[idx].css; const lastC = m.clicks[idx - 1] ?? -9, pop = idx > 0 ? .85 + .15 * aeScale(t - lastC, 6) : 1; word.style.transform = pop > 0 && Math.abs(pop - 1) > 1e-5 ? `scale(${pop.toFixed(4)})` : ''; word.style.transformOrigin = '50% 60%'; word.style.opacity = EIN(seg(t, .25, .35));
    const prev = G[Math.max(0, idx - 1)], cur0 = G[idx], k = idx > 0 ? EMOVE(seg(t, lastC, .28)) : 1; const pad = m.pad || 24, bx = lerp(prev.x, cur0.x, k) - pad, by = lerp(prev.y, cur0.y, k) - pad, bw = lerp(prev.w, cur0.w, k) + pad * 2, bh = lerp(prev.h, cur0.h, k) + pad * 2;
    const sa = EIN(seg(t, m.selAt, .3)); box.style.opacity = sa > 0 ? 1 : 0; box.style.left = bx + 'px'; box.style.top = by + 'px'; box.style.width = bw + 'px'; box.style.height = bh + 'px'; box.style.clipPath = `inset(0 ${((1 - sa) * 100).toFixed(2)}% 0 0)`;
    [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]].forEach(([x, y], i) => { const s2 = aeScale(t - m.selAt - .25 - i * .04, 6); hs[i].style.opacity = s2 > 0 ? 1 : 0; hs[i].style.left = (x - 11) + 'px'; hs[i].style.top = (y - 11) + 'px'; hs[i].style.transform = s2 > 0 && Math.abs(s2 - 1) > 1e-5 ? `scale(${s2.toFixed(4)})` : ''; });
    tagEl.textContent = m.fonts[idx].name; const ta = aeScale(t - m.selAt - .4, 6); tagEl.style.opacity = ta > 0 ? 1 : 0; tagEl.style.left = (bx) + 'px'; tagEl.style.top = (by + bh + 18) + 'px';
    // 커서: 경로를 이동 곡선으로, 누를 때 0.08초 눌림
    const P = m.path; let cx = P[0][1], cy = P[0][2]; for (let i = 1; i < P.length; i++) { const [t0, x0, y0] = P[i - 1], [t1, x1, y1] = P[i]; if (t >= t0) { const kk = EMOVE(seg(t, t0 + (P[i][3] || 0), t1 - t0 - (P[i][3] || 0))); cx = x0 + (x1 - x0) * kk; cy = y0 + (y1 - y0) * kk; } }
    if (m.follow) { const g0 = G[0], hx = bx + bw + 6, hy = by + bh + 4, h0x = g0.x + g0.w + pad + 6, h0y = g0.y + g0.h + pad + 4, ka = EMOVE(seg(t, P[0][0], P[1][0] - P[0][0])); if (t < P[1][0]) { cx = P[0][1] + (h0x - P[0][1]) * ka; cy = P[0][2] + (h0y - P[0][2]) * ka; } else { cx = hx; cy = hy; } }
    const press = m.clicks.some(c => t >= c - .08 && t < c) ? .86 : 1; cur.style.opacity = t < P[0][0] ? 0 : 1; cur.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) scale(${press})`; }, { init });
};
// 버스 LED 전광판 — 도트 폰트(Mona12)를 LED 점으로 찍어 흘려보냄, 위 칸은 노선 번호(초록, 고정)
MODS.led = (m, root) => {
  const frame = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;height:${m.h}px;border-radius:26px;background:linear-gradient(#34363c,#17181c);box-shadow:0 30px 60px rgba(0,0,0,.35), inset 0 2px 0 rgba(255,255,255,.12)`, root);
  const mk = (top, h, rows) => { const w = m.w - 56, cv = el('canvas', `position:absolute;left:28px;top:${top}px;width:${w}px;height:${h}px;border-radius:10px;background:#09090a`, frame); cv.width = w * 2; cv.height = h * 2; return { ctx: cv.getContext('2d'), rows, cols: Math.round(w / (h / rows)), w, h }; };
  let A = null, B = null, RH = 12;
  const bake = txt => { const H = 24, c = document.createElement('canvas'), x = c.getContext('2d'); x.font = "12px 'Mona12'"; const w = Math.ceil(x.measureText(txt).width) + 2; c.width = w; c.height = H; const y = c.getContext('2d'); y.font = "12px 'Mona12'"; y.fillStyle = '#fff'; y.textBaseline = 'alphabetic'; y.fillText(txt, 0, 16); const d = y.getImageData(0, 0, w, H).data; return { w, H, d, top: 0, on(cx, cy) { const yy = cy + this.top; return cx >= 0 && cx < w && yy >= 0 && yy < H && d[(yy * w + cx) * 4 + 3] > 110; } }; };
  const inkRows = Ts => { let a = 99, b = -1; for (const T of Ts) for (let yy = 0; yy < T.H; yy++) for (let xx = 0; xx < T.w; xx++) if (T.d[(yy * T.w + xx) * 4 + 3] > 110) { a = Math.min(a, yy); b = Math.max(b, yy); } Ts.forEach(T => T.top = a); return b - a + 1; };
  let T = null;
  const draw = (P, layers, offc) => { const { ctx, cols, rows, w, h } = P, pt = (w * 2) / cols, r = pt * .36; ctx.clearRect(0, 0, w * 2, h * 2);
    for (let yy = 0; yy < rows; yy++) for (let xx = 0; xx < cols; xx++) { let lit = null; for (const L of layers) if (L.show && L.T.on(xx - L.x, yy - L.y)) lit = L.c; ctx.beginPath(); ctx.arc(xx * pt + pt / 2, yy * pt + pt / 2, r, 0, 6.2832); ctx.fillStyle = lit || offc; ctx.shadowColor = lit || 'transparent'; ctx.shadowBlur = lit ? r * 2.2 : 0; ctx.fill(); } };
  return t => { if (!T) { T = { top: bake(m.top), l1: bake(m.l1), l2: bake(m.l2) }; RH = inkRows([T.top, T.l1, T.l2]); A = mk(24, m.topH, RH); B = mk(24 + m.topH + 16, m.h - m.topH - 64, RH * 2 + 3); }
    const a = EIN(seg(t, 0, .4)); frame.style.opacity = a; frame.style.transform = `translateY(${((1 - a) * 30).toFixed(1)}px)`;
    draw(A, [{ T: T.top, x: Math.round((A.cols - T.top.w) / 2), y: 0, c: m.topColor, show: true }], '#121812');
    const stop = Math.round((B.cols - T.l1.w) / 2), x1 = Math.max(stop, B.cols - Math.floor(Math.max(0, t - m.at) * m.speed));   // 한 칸씩(등속) 흘러와 가운데서 멈춤
    const t2 = m.at + (B.cols - stop) / m.speed + .35, bl = t - t2, show2 = bl >= 0 && !((bl > .12 && bl < .24) || (bl > .36 && bl < .48));
    draw(B, [{ T: T.l1, x: x1, y: 0, c: m.color, show: true }, { T: T.l2, x: Math.round((B.cols - T.l2.w) / 2), y: 14, c: m.color2 || m.color, show: show2, y2: 1 }].map(L => L.y2 ? Object.assign(L, { y: RH + 2 }) : L), '#1e1408'); };
};
// Y2K 로딩 — 메탈 제목이 다가오며 빛이 한 번 훑고, 칸 막대가 차오르며 DSEG7 퍼센트가 올라감
MODS.y2k = (m, root) => {
  const chrome = 'linear-gradient(180deg,#ffffff 0%,#d9e0ea 38%,#7c8796 50%,#f1f4f8 66%,#a3aebb 100%)';
  const lines = m.lines.map((L, i) => el('div', `position:absolute;left:${L.dx || 0}px;width:1080px;text-align:center;top:${L.y}px;white-space:nowrap;font:${L.font};line-height:1;letter-spacing:${L.ls || '0'};background:${chrome};-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 6px 18px rgba(61,107,255,.35));opacity:0;transform-origin:50% 50%`, root, L.t));
  const shine = lines.map(L => { const s2 = L.cloneNode(true); s2.style.background = 'linear-gradient(100deg,transparent 40%,rgba(255,255,255,.95) 50%,transparent 60%)'; s2.style.backgroundSize = '300% 100%'; s2.style.webkitBackgroundClip = 'text'; s2.style.filter = ''; root.appendChild(s2); return s2; });
  const sub = el('div', `position:absolute;left:0;width:1080px;text-align:center;top:${m.subY}px;font:${m.subFont};color:${m.blue};letter-spacing:.02em;opacity:0`, root, m.sub);
  const bw = m.barW, bx = 540 - bw / 2, segs = [], N = m.segs; const bar = el('div', `position:absolute;left:${bx - 14}px;top:${m.barY - 14}px;width:${bw + 28}px;height:${m.barH + 28}px;box-sizing:border-box;border-radius:14px;border:3px solid rgba(160,175,195,.55);opacity:0`, root);
  for (let i = 0; i < N; i++) segs.push(el('div', `position:absolute;left:${bx + i * (bw / N) + 3}px;top:${m.barY}px;width:${bw / N - 6}px;height:${m.barH}px;border-radius:5px;background:#222226`, root));
  const pct = el('div', `position:absolute;left:0;width:1080px;text-align:center;top:${m.barY + m.barH + 46}px;font:700 96px 'DSEG7';color:${m.blue};text-shadow:0 0 18px ${m.blue};opacity:0`, root, '000%');
  const status = el('div', `position:absolute;left:0;width:1080px;text-align:center;top:${m.barY - 80}px;font:400 34px 'Orbitron';color:#c9d3df;opacity:0`, root, 'LOADING');
  const E = bez(.5, 0, .15, 1); let fitted = false;
  const fit = () => { [lines, shine].forEach(G => G.forEach((L, i) => { L.style.display = 'inline-block'; L.style.width = 'auto'; const w = L.getBoundingClientRect().width / (L.style.transform ? 1 : 1); const fs = parseFloat(getComputedStyle(L).fontSize); const nf = Math.min(fs, fs * ((m.lines[i] && m.lines[i].maxW) || m.maxW || 940) / w); L.style.fontSize = nf + 'px'; L.style.display = ''; L.style.width = '1080px'; })); fitted = true; };
  return t => { if (!fitted) fit(); lines.forEach((L, i) => { const d = t - (m.at + i * .14), a = EIN(Math.min(1, Math.max(0, d) / .5)); L.style.opacity = d < 0 ? 0 : Math.min(1, d / .15); L.style.transform = a < 1 ? `scale(${(.72 + .28 * a).toFixed(4)})` : ''; const b = 8 * (1 - EIN(Math.min(1, Math.max(0, d) / .3))); L.style.filter = (b > .05 ? `blur(${b.toFixed(2)}px) ` : '') + 'drop-shadow(0 6px 18px rgba(61,107,255,.35))';
      const sp = seg(t, m.shineAt + i * .08, .7); shine[i].style.opacity = sp > 0 && sp < 1 ? 1 : 0; shine[i].style.backgroundPosition = `${(100 - EMOVE(sp) * 100).toFixed(1)}% 0`; shine[i].style.transform = L.style.transform; });
    const sa = EIN(seg(t, m.at + .4, .4)); sub.style.opacity = sa; bar.style.opacity = sa; status.style.opacity = sa; pct.style.opacity = sa;
    const p = E(seg(t, m.loadAt, m.loadDur)), v = Math.round(p * 100); pct.textContent = String(v).padStart(3, '0') + '%';
    segs.forEach((g, i) => { const on = p * N > i + .5; g.style.background = on ? m.blue : '#222226'; g.style.boxShadow = on ? `0 0 14px ${m.blue}` : 'none'; });
    const done = p >= 1; status.textContent = done ? 'READY' : 'LOADING'; status.style.color = done ? '#ffffff' : '#c9d3df'; status.style.opacity = sa * (done ? 1 : (((t % .7) < .45) ? 1 : .35)); };
};
MODS.phone = (m, root) => { const scr = el('div', `position:absolute;left:${m.sx}px;top:${m.sy}px;width:${m.sw}px;height:${m.sh}px;border-radius:${m.r}px;background:${m.screen};overflow:hidden`, root); const im = el('img', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px`, root); im.src = 'assets/' + m.src;
  return t => { const a = EIN(seg(t, 0, .45)); [im, scr].forEach(e => { e.style.opacity = a; e.style.transform = a < 1 ? `translateY(${((1 - a) * 50).toFixed(1)}px)` : ''; }); }; };
// 한글 두벌식 조합 — 자음·모음을 하나씩 칠 때 화면에 보이는 글자 상태(ㅈ→자→잠→자마→자막)
const HCHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', HJUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', HJONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
function hangulStates(str) { const keys = []; for (const ch of str) { const c = ch.charCodeAt(0) - 0xAC00; if (c >= 0 && c < 11172) { keys.push(HCHO[Math.floor(c / 588)], HJUNG[Math.floor(c % 588 / 28)]); if (c % 28) keys.push(HJONG[c % 28]); } else keys.push(ch); }
  const comp = c => !c ? '' : (c.jung == null ? c.cho : c.cho == null ? c.jung : String.fromCharCode(0xAC00 + (HCHO.indexOf(c.cho) * 21 + HJUNG.indexOf(c.jung)) * 28 + (c.jong ? HJONG.indexOf(c.jong) : 0)));
  const out = []; let done = '', cur = null;
  for (const k of keys) { const V = HJUNG.includes(k), C = HCHO.includes(k);
    if (!V && !C) { done += comp(cur) + k; cur = null; }
    else if (V) { if (cur && cur.jung == null) cur.jung = k; else if (cur && cur.jong) { const j = cur.jong; cur.jong = null; done += comp(cur); cur = { cho: j, jung: k }; } else { done += comp(cur); cur = { cho: null, jung: k }; } }
    else { if (!cur) cur = { cho: k, jung: null }; else if (cur.jung == null) { done += comp(cur); cur = { cho: k, jung: null }; } else if (!cur.jong && HJONG.includes(k)) cur.jong = k; else { done += comp(cur); cur = { cho: k, jung: null }; } }
    out.push(done + comp(cur)); }
  return out; }
// 검색창 — 한글이 조합되며 쳐지고(키마다 손이 살짝 눌림), 다 치면 추천어가 차례로 내려옴
MODS.hangulType = (m, root) => {
  const B = m.bar, bar = el('div', `position:absolute;left:${B.x}px;top:${B.y}px;width:${B.w}px;height:${B.h}px;border-radius:${B.h / 2}px;background:#fff;box-shadow:0 18px 40px rgba(20,20,30,.12), 0 0 0 2px rgba(20,20,30,.06)`, root);
  bar.innerHTML = `<svg style="position:absolute;left:38px;top:${B.h / 2 - 22}px" width="44" height="44" viewBox="0 0 44 44"><circle cx="19" cy="19" r="13" fill="none" stroke="#141414" stroke-width="4.5"/><line x1="29" y1="29" x2="40" y2="40" stroke="#141414" stroke-width="5" stroke-linecap="round"/></svg>`;
  const tx = el('div', `position:absolute;left:104px;top:0;height:${B.h}px;display:flex;align-items:center;white-space:pre;font:${m.font};color:#141414;letter-spacing:-.02em`, bar), caret = el('div', `position:absolute;top:${B.h * .25}px;width:4px;height:${B.h * .5}px;background:${m.acc}`, bar);
  const panel = el('div', `position:absolute;left:${B.x + 20}px;top:${B.y + B.h + 12}px;width:${B.w - 40}px;border-radius:26px;background:#fff;box-shadow:0 18px 40px rgba(20,20,30,.10);overflow:hidden;opacity:0`, root);
  const rows = m.sugg.map((sg, i) => { const r = el('div', `position:relative;height:84px;display:flex;align-items:center;padding-left:84px;font:500 40px 'A2Z';color:#55555c;letter-spacing:-.02em;white-space:pre;${i === 0 ? 'background:#F2F1EE' : ''}`, panel, `<b style="font-weight:800;color:#141414">${sg.slice(0, m.text.length)}</b>${sg.slice(m.text.length)}`); r.insertAdjacentHTML('afterbegin', `<svg style="position:absolute;left:32px;top:28px" width="28" height="28" viewBox="0 0 44 44"><circle cx="19" cy="19" r="13" fill="none" stroke="#9a9aa2" stroke-width="4.5"/><line x1="29" y1="29" x2="40" y2="40" stroke="#9a9aa2" stroke-width="5" stroke-linecap="round"/></svg>`); return r; });
  const hands = el('img', `position:absolute;left:${m.hx}px;top:${m.hy}px;width:${m.hw}px`, root); hands.src = 'assets/' + m.hands;
  const ST = hangulStates(m.text), kt = i => m.at + i / m.kps, done = kt(ST.length - 1);
  return t => { let n = -1; ST.forEach((_, i) => { if (t >= kt(i)) n = i; }); tx.textContent = n < 0 ? '' : ST[n];
    const w = tx.getBoundingClientRect().width; caret.style.left = (104 + w + 4) + 'px'; caret.style.opacity = t < done + .05 ? 1 : (((t - done) % .9) < .5 ? 1 : 0);
    
    const pa = EIN(seg(t, done + .25, .3)); panel.style.opacity = pa > 0 ? 1 : 0; panel.style.clipPath = `inset(0 0 ${((1 - pa) * 100).toFixed(1)}% 0 round 26px)`;
    rows.forEach((r, i) => { const a = EIN(seg(t, done + .3 + i * .1, .3)); r.style.opacity = a; r.style.transform = `translateY(${((1 - a) * -16).toFixed(1)}px)`; }); };
};
// 번호표 발권기 — 버튼이 눌리면 위 창에 번호가 켜지고, 종이가 툭툭 끊어서 나옴(끝부분부터 나와 머리글이 마지막에 보임)
MODS.ticket = (m, root) => {
  const k = m.scale, mw = 301 * k, mx = m.cx - mw / 2, my = m.y; const img = el('img', `position:absolute;left:${mx}px;top:${my}px;width:${mw}px;filter:drop-shadow(0 30px 40px rgba(60,0,10,.35))`, root); img.src = 'assets/ticket_machine.png';
  const btn = el('div', `position:absolute;left:${mx + 125 * k}px;top:${my + 238 * k}px;width:${47 * k}px;height:${47 * k}px;overflow:hidden;border-radius:50%;transform-origin:50% 50%`, root); const bi = el('img', `position:absolute;left:${-125 * k}px;top:${-238 * k}px;width:${mw}px`, btn); bi.src = img.src;
  const led = el('div', `position:absolute;left:${mx}px;width:${mw}px;text-align:center;top:${my + 70 * k}px;font:${m.ledFont || (46 * k / 1.55) + "px 'Mona12'"};color:#FF3B2E;text-shadow:0 0 10px rgba(255,60,40,.8);opacity:0`, root, m.num);
  const sw = 184 * k * .9, sx = m.cx - sw / 2, sy = my + 374 * k;
  const zig = `clip-path:polygon(0 0,100% 0,100% calc(100% - 14px),${Array.from({ length: 11 }, (_, i) => `${100 - i * 10}% ${i % 2 ? 'calc(100% - 14px)' : '100%'}`).join(',')},0 calc(100% - 14px))`;
  const C = m.curl;
  const tex = C ? `<div style="position:absolute;inset:0;pointer-events:none;background:url('assets/tex_paper.jpg') center/1080px auto;mix-blend-mode:multiply;opacity:.2"></div><div style="position:absolute;inset:0;pointer-events:none;background:url(&quot;data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .32 0 0 0 0 .29 0 0 0 0 .25 0 0 0 .55 0'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>&quot;);mix-blend-mode:multiply;opacity:.42"></div><div style="position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(60,40,20,.16) 0%,rgba(60,40,20,0) 16%,rgba(255,255,255,.10) 42%,rgba(255,255,255,0) 60%,rgba(60,40,20,0) 82%,rgba(60,40,20,.20) 100%)"></div>` : '';
  const paperCss = `position:absolute;left:0;top:0;width:${sw}px;height:${m.len}px;background:#FBFAF6;${zig};display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:40px;box-sizing:border-box;color:#141414;overflow:hidden`;
  if (!C) { const clip = el('div', `position:absolute;left:${sx - 20}px;top:${sy}px;width:${sw + 40}px;height:${1920 - sy}px;overflow:hidden`, root);
    const paper = el('div', `position:absolute;left:20px;top:0;width:${sw}px;height:${m.len}px;background:#FBFAF6;box-shadow:0 10px 24px rgba(0,0,0,.18);${zig};display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:40px;box-sizing:border-box;color:#141414`, clip);
    paper.innerHTML = m.html; var setFeed = y => { paper.style.transform = `translateY(${y.toFixed(1)}px)`; }; }
  else { const M0 = 160, clip = el('div', `position:absolute;left:${sx - M0}px;top:${sy}px;width:${sw + M0 * 2}px;height:${1920 - sy}px;overflow:hidden;perspective:${C.persp || 1700}px;perspective-origin:${540 - (sx - M0)}px ${960 - sy}px`, root);
    const shadow = el('div', `position:absolute;left:${M0 + 14}px;top:0;width:${sw}px;height:${m.len - (C.len || 220) * .35}px;background:rgba(70,0,8,.42);filter:blur(16px)`, clip);
    const pw = el('div', `position:absolute;left:${M0}px;top:0;width:${sw}px;height:${m.len}px;transform-style:preserve-3d`, clip);
    const face = (parent, top, h, off, back) => { const f = el('div', `position:absolute;left:0;top:${top}px;width:${sw}px;height:${h}px;overflow:hidden;backface-visibility:hidden` + (back ? ';transform:rotateX(180deg)' : ''), parent);
      const p = el('div', paperCss + `;top:${back ? 0 : -off}px` + (back ? `;transform:scaleY(-1);transform-origin:50% ${((h + off) / 2).toFixed(2)}px;background:#F4F2EC` : ''), f); p.innerHTML = (back ? '' : m.html) + tex; return f; };
    const L = C.len || 220, N = C.n || 22, h = L / N, flat = m.len - L, dT = (C.deg || 72) / N, R = L / ((C.deg || 72) * Math.PI / 180);
    shadow.style.height = (flat + R * .92) + 'px';
    face(pw, 0, flat + 1, 0); let par = pw;
    for (let i = 0; i < N; i++) { const s = el('div', `position:absolute;left:0;top:${i ? h : flat}px;width:${sw}px;height:${h}px;transform-origin:50% 0;transform:rotateX(${dT.toFixed(3)}deg);transform-style:preserve-3d`, par);
      const a0 = (i * dT) * Math.PI / 180, a1 = ((i + 1) * dT) * Math.PI / 180, LT = 35 * Math.PI / 180, cl1 = v => Math.max(0, Math.min(1, v)); /* 빛 = 위-앞 35°: 앞면은 말려 내려갈수록 어둡고, 128°까지 넘어온 뒷면은 위를 봐서 밝음 */
      const shF = a => (.34 * cl1(1 - Math.cos(a + LT) / Math.cos(LT))).toFixed(3), shB = a => (.34 * cl1(1 + Math.cos(a + LT) / Math.cos(LT))).toFixed(3);
      const f = face(s, 0, h + 1, flat + i * h); el('div', `position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(40,20,10,${shF(a0)}),rgba(40,20,10,${shF(a1)}))`, f);
      const bk = face(s, 0, h + 1, flat + i * h, true); el('div', `position:absolute;inset:0;pointer-events:none;background:linear-gradient(0deg,rgba(40,20,10,${shB(a0)}),rgba(40,20,10,${shB(a1)}))`, bk); par = s; }
    var setFeed = y => { pw.style.transform = `translateY(${y.toFixed(1)}px)`; shadow.style.transform = `translateY(${(y + 26).toFixed(1)}px)`; }; }
  return t => { const p = seg(t, m.pressAt, .07), r = seg(t, m.pressAt + .1, .3); const sc = t < m.pressAt + .1 ? 1 - .1 * EIN(p) : .9 + .1 * EIN(r); btn.style.transform = `scale(${sc.toFixed(4)})`;
    led.style.opacity = t < m.pressAt + .1 ? 0 : (t < m.pressAt + .22 ? .4 : 1);
    let fed = 0; const n = m.steps, st = m.len / n; for (let i = 0; i < n; i++) { const t0 = m.feedAt + i * m.stepT; fed += st * EMOVE(seg(t, t0, m.stepT * .7)); }
    setFeed(fed - m.len); };
};
// 평면 w×h 상자를 사진 속 네 꼭짓점(TL·TR·BR·BL)에 원근으로 붙이는 행렬(transform-origin 0 0)
function quadM(w, h, Q) { const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = Q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = (x1 - x0 + g * x1) / w, b = (x3 - x0 + hh * x3) / h, d = (y1 - y0 + g * y1) / w, e = (y3 - y0 + hh * y3) / h;
  return `matrix3d(${a},${d},0,${g / w},${b},${e},0,${hh / h},0,0,1,0,${x0},${y0},0,1)`; }
// 한/영 키캡 — 누를 때마다 키가 눌렸다 튀어 오르고(착지 바운스), 위 큰 글자가 한글 ↔ 영어로 바뀜
MODS.keycap = (m, root) => {
  const kw = 388 * m.scale; const wrap = el('div', `position:absolute;left:${m.kx}px;top:${m.ky}px;width:${kw}px;height:${kw}px;filter:drop-shadow(0 34px 34px rgba(60,40,0,.30))`, root); const im = el('img', `position:absolute;left:0;top:0;width:${kw}px`, wrap); im.src = 'assets/keycap.png';
  if (m.face) { const FW = 220, FH = 200, q = m.face.map(([x, y]) => [x * m.scale, y * m.scale]); const fc = el('div', `position:absolute;left:0;top:0;width:${FW}px;height:${FH}px;transform-origin:0 0;transform:${quadM(FW, FH, q)};display:flex;align-items:center;justify-content:center`, wrap);
    el('div', `font:${m.labelFont || "600 50px 'Inter'"};color:rgba(255,255,255,.94);letter-spacing:-.01em;white-space:nowrap;text-shadow:0 1px 0 rgba(0,0,0,.12)`, fc, m.label); }
  else el('div', `position:absolute;left:${m.lx * m.scale}px;top:${m.ly * m.scale}px;transform:translate(-50%,-50%);font:700 ${58 * m.scale / 1.35}px 'Paper';color:rgba(255,255,255,.92);letter-spacing:-.02em;white-space:nowrap`, wrap, m.label);
  const words = m.words.map(w => el('div', `position:absolute;left:0;width:1080px;text-align:center;top:${m.wy}px;white-space:nowrap;font:${w.font};color:${w.color};letter-spacing:-.03em;line-height:1;opacity:0;transform-origin:50% 55%`, root, w.t));
  if (m.keyFront) wrap.style.zIndex = 5;
  const DN = .07;
  return t => { let idx = 0; m.presses.forEach((p, i) => { if (t >= p + DN) idx = i + 1; });
    let y = 0; m.presses.forEach(p => { const d = t - p; if (d >= 0 && d < DN) y = 18 * EIN(d / DN); else if (d >= DN && d < .11) y = 18; else if (d >= .11 && d < .6) { const u = d - .11; y = 18 * (1 - KEYB(Math.min(1, u / .12))) + (u > .12 ? -5 * Math.sin((u - .12) / .36 * Math.PI) * Math.exp(-(u - .12) * 6) : 0); } });
    const press = 1 - .07 * (y / 18);
    words.forEach((w, i) => { if (i !== idx) { w.style.opacity = 0; return; }
      if (i === 0) { const d = t - m.at, a = EIN(Math.min(1, Math.max(0, d) / .45)); w.style.opacity = t < m.at ? 0 : Math.min(1, d / .12); const sc = (1.3 - .3 * a) * press; w.style.transform = Math.abs(sc - 1) > 1e-5 ? `scale(${sc.toFixed(4)})` : ''; const b = 8 * (1 - EIN(Math.min(1, Math.max(0, d) / .3))); w.style.filter = b > .05 ? `blur(${b.toFixed(2)}px)` : ''; }
      else { w.style.opacity = 1; w.style.filter = ''; w.style.transform = Math.abs(press - 1) > 1e-5 ? `scale(${press.toFixed(4)})` : ''; } });
    const sa = EIN(seg(t, 0, .4)); wrap.style.opacity = sa; wrap.style.transform = `translateY(${(y + (1 - sa) * 40).toFixed(2)}px)`; };
};
// 캠코더 — 옆 화면에 녹화 표시(REC 깜빡)·타임코드가 프레임마다 올라가고, 자막이 쳐짐
MODS.camcorder = (m, root) => {
  const k = m.scale, w = 463 * k; const img = el('img', `position:absolute;left:${m.x}px;top:${m.y}px;width:${w}px;filter:drop-shadow(0 30px 34px rgba(0,0,0,.22))`, root); img.src = 'assets/camcorder.png';
  const sx = m.x + 247 * k, sy = m.y + 165 * k, swd = 158 * k, sh = 152 * k;
  const SW = m.lcd ? 320 : swd, SH = m.lcd ? 240 : sh;
  const scr = m.lcd ? el('div', `position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;background:radial-gradient(ellipse 90% 80% at 45% 40%,#2a2a2c 0%,#161617 100%);overflow:hidden;transform-origin:0 0;transform:${quadM(SW, SH, m.lcd.map(([x, y]) => [m.x + x * k, m.y + y * k]))}`, root)
    : el('div', `position:absolute;left:${sx}px;top:${sy}px;width:${swd}px;height:${sh}px;background:#20262B;border-radius:6px;overflow:hidden;transform:skewY(${m.skew || 3}deg);transform-origin:0 0`, root);
  el('div', 'position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 2px,transparent 2px 5px)', scr);
  const rec = el('div', `position:absolute;left:14px;top:12px;font:400 20px 'Orbitron';color:#fff;display:flex;align-items:center;gap:7px`, scr, '<span style="width:14px;height:14px;border-radius:50%;background:#FF3B30;display:inline-block"></span>REC');
  const tc = el('div', `position:absolute;right:12px;top:14px;font:400 17px 'DSEG7';color:#fff;opacity:.9`, scr, '00:00:00:00');
  const cap = el('div', `position:absolute;left:0;right:0;bottom:16px;text-align:center;font:500 ${m.capSize || 26}px 'A2Z';color:#fff;letter-spacing:-.02em;white-space:nowrap;text-shadow:0 2px 6px rgba(0,0,0,.6)`, scr);
  if (m.lcd) { el('div', 'position:absolute;inset:0;background:linear-gradient(112deg,rgba(255,255,255,.13) 0%,rgba(255,255,255,.04) 34%,rgba(255,255,255,0) 35%,rgba(255,255,255,0) 100%);pointer-events:none', scr); el('div', 'position:absolute;inset:0;box-shadow:inset 0 0 14px rgba(0,0,0,.55);pointer-events:none', scr); }
  const chars = [...m.cap]; const p2 = n => String(n).padStart(2, '0');
  return t => { const a = EIN(seg(t, 0, .45)); img.style.opacity = a; scr.style.opacity = a;
    rec.firstChild.style.opacity = ((t % .8) < .5) ? 1 : .15; const f = Math.max(0, Math.floor((t - .2) * 30)); tc.textContent = `00:00:${p2(Math.floor(f / 30))}:${p2(f % 30)}`;
    const n = Math.max(0, Math.min(chars.length, Math.floor((t - m.capAt) * (m.cps || 12)) + 1)); cap.textContent = t < m.capAt ? '' : chars.slice(0, n).join(''); };
};

MODS.tags = (m, root) => { const T = m.items.map(g => { const d = el('div', `position:absolute;left:${g.x}px;top:${g.y}px;transform-origin:50% 50%;white-space:nowrap;font:${g.font};letter-spacing:${g.ls || '-.01em'};color:${g.color};background:${g.bg};padding:${g.pad || '.12em .42em .16em'};border-radius:${g.r ?? 4}px;opacity:0;${g.z ? `z-index:${g.z};` : ''}${g.shadow ? 'box-shadow:0 10px 18px rgba(0,0,0,.18);' : ''}`, root, g.t); return { d, g }; });
  return Object.assign(t => T.forEach(({ d, g }) => { const sc = aeScale(t - g.at, g.frames || 9); d.style.opacity = sc > 0 ? 1 : 0; d.style.transform = `translate(-50%,-50%) rotate(${g.rot || 0}deg)` + (sc > 0 && Math.abs(sc - 1) > 1e-5 ? ` scale(${sc.toFixed(5)})` : ''); }), {}); };
MODS.labels = (m, root) => { const T = m.items.map(g => ({ d: el('div', `position:absolute;left:${g.x}px;top:${g.y}px;white-space:pre;text-align:${m.align || 'center'};font:${m.font};color:${m.color};line-height:${m.lh || 1.02};opacity:0;transform-origin:50% 50%;${m.shadow ? `text-shadow:${m.shadow};` : ''}`, root, g.t), g }));   // shadow = 밝은 배경 위 옅은 그림자
  return t => T.forEach(({ d, g }) => { const a = EIN(seg(t, g.at, .6)); d.style.opacity = a; d.style.transform = `translate(-50%,-50%) rotate(${g.rot || 0}deg) translateY(${((1 - a) * 18).toFixed(1)}px)`; d.style.filter = a < 1 ? `blur(${(6 * (1 - a)).toFixed(2)}px)` : ''; }); };
// 사진 소품(포스트잇 등) — 정중앙 바운스로 붙고 기울기 유지, 위에 글자를 얹을 수 있음
MODS.prop = (m, root) => { const d = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;transform-origin:50% 50%;opacity:0;filter:drop-shadow(0 18px 22px rgba(0,0,0,.22))`, root); const im = el('img', `width:${m.w}px;display:block`, d); im.src = 'assets/' + m.src;
  return t => { const sc = aeScale(t - (m.at || .05), m.frames || 9); d.style.opacity = sc > 0 ? 1 : 0; d.style.transform = `rotate(${m.rot || 0}deg)` + (sc > 0 && Math.abs(sc - 1) > 1e-5 ? ` scale(${sc.toFixed(5)})` : ''); }; };

// 문질문질(세안 영상): 글자마다 작은 원을 그리며 문지르듯 흔들림, 옆 글자는 반대 방향. 정중앙 스케일로 붙음
MODS.rub = (m, root) => { const box = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;white-space:nowrap;font:${m.font};color:${m.color};letter-spacing:${m.ls || '-.02em'};line-height:1;opacity:0;transform-origin:50% 50%;${m.shadow ? `filter:drop-shadow(${m.shadow});` : ''}`, root);
  const ch = [...m.t].map(c => el('span', 'display:inline-block;transform-origin:50% 80%', box, c === ' ' ? '&nbsp;' : c));
  return t => { const d = t - m.at, sc = aeScale(d, m.frames || 9); box.style.opacity = sc > 0 ? 1 : 0;
    box.style.transform = `translate(-50%,-50%) rotate(${m.rot || 0}deg)` + (sc > 0 && Math.abs(sc - 1) > 1e-5 ? ` scale(${sc.toFixed(5)})` : '');
    const on = d > 0 ? EIN(Math.min(1, d / 0.45)) : 0, w = 2 * Math.PI * (m.hz || 1.6);
    ch.forEach((sp, i) => { const ph = (m.alt ? (i % 2 ? Math.PI : 0) : 0) + i * (m.lag ?? 0.85), a = (m.amp || 5) * on;
      sp.style.transform = `translate(${(a * Math.sin(w * d + ph)).toFixed(2)}px,${(a * 0.5 * Math.cos(w * d + ph)).toFixed(2)}px) rotate(${((m.rotAmp || 2) * on * Math.sin(w * d + ph)).toFixed(2)}deg)`; }); }; };
MODS.stamp = (m, root) => { if (!document.getElementById('cm-stamp-grain2')) { const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('width', 0); sv.setAttribute('height', 0); sv.style.position = 'absolute';
    sv.innerHTML = `<filter id="cm-stamp-grain2" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="big"/><feDisplacementMap in="SourceGraphic" in2="big" scale="${m.rough ?? 6}" xChannelSelector="R" yChannelSelector="G" result="rough"/><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="fine"/><feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.6" result="specks"/><feColorMatrix in="big" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.55" result="blotch"/><feComposite in="specks" in2="blotch" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="ink"/><feComposite in="rough" in2="ink" operator="in"/></filter><filter id="cm-stamp-rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="big"/><feDisplacementMap in="SourceGraphic" in2="big" scale="${m.rough ?? 6}" xChannelSelector="R" yChannelSelector="G"/></filter>`; document.body.appendChild(sv); }
  const SP = m.solid && m.shadow ? (m.shadow.match(/(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+([\d.]+)(?:px)?\s+rgba?\(([^)]+)\)/) || []) : [];
  let fid = 'cm-stamp-grain2'; const sh = null;
  if (SP.length) { const c = SP[4].split(',').map(v => +v), al = c.length > 3 ? c[3] : 1; fid = 'cm-stamp-gs' + (MODS.stamp._n = (MODS.stamp._n || 0) + 1);
    const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('width', 0); sv.setAttribute('height', 0); sv.style.position = 'absolute';
    sv.innerHTML = `<filter id="${fid}" x="-20%" y="-20%" width="140%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="big"/><feDisplacementMap in="SourceGraphic" in2="big" scale="${m.rough ?? 6}" xChannelSelector="R" yChannelSelector="G" result="rough"/><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="fine"/><feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.6" result="specks"/><feColorMatrix in="big" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.55" result="blotch"/><feComposite in="specks" in2="blotch" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="ink"/><feComposite in="rough" in2="ink" operator="in" result="inked"/><feGaussianBlur in="rough" stdDeviation="${(+SP[3]) / 2}" result="bl"/><feOffset in="bl" dx="${SP[1]}" dy="${SP[2]}" result="off"/><feFlood flood-color="rgb(${c[0]},${c[1]},${c[2]})" flood-opacity="${al}"/><feComposite in2="off" operator="in" result="shc"/><feComposite in="shc" in2="rough" operator="out" result="shout"/><feMerge><feMergeNode in="shout"/><feMergeNode in="inked"/></feMerge></filter>`; document.body.appendChild(sv); }
  const d = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;transform-origin:0 0;opacity:0;padding:${m.pad || '.06em .3em .02em'};border:${m.bw ?? 14}px solid ${m.color};border-radius:${m.r ?? 22}px;color:${m.color};${m.fill ? `background:${m.fill};` : ''}font:${m.font};line-height:1;white-space:nowrap;filter:url(#${fid})${m.shadow && !SP.length ? ` drop-shadow(${m.shadow})` : ''}`, root, m.t);
  return t => { const dd = t - m.at, sc = dd < 0 ? 0 : (dd < .1 ? 1.7 - .75 * Math.pow(dd / .1, 2) : 1 - .05 * Math.exp(-(dd - .1) * 18) * Math.cos((dd - .1) * 40));
    const sq = dd < .1 || dd > .5 ? 0 : Math.exp(-(dd - .1) * 12) * Math.cos((dd - .1) * 30);
    d.style.opacity = dd < 0 ? 0 : 1; d.style.transform = `rotate(${m.rot || 0}deg) scale(${(sc * (1 + .075 * sq)).toFixed(4)},${(sc * (1 - .086 * sq)).toFixed(4)}) translate(-50%,-50%)`;
    if (sh) { sh.style.opacity = dd < 0 ? 0 : 1; sh.style.transform = d.style.transform; } }; };
// 손그림 화살표: 몸통이 그려지고 끝에 화살촉. pts = [[시작], [굽는 점], [끝]] (화면 px)
MODS.arrow = (m, root) => { const NS = 'http://www.w3.org/2000/svg', P = n => document.createElementNS(NS, n), svg = P('svg');
  svg.setAttribute('width', 1080); svg.setAttribute('height', window.STAGE_H || 1920); svg.style.cssText = `position:absolute;left:0;top:0;overflow:visible;opacity:0;${m.shadow ? `filter:drop-shadow(${m.shadow});` : ''}`; root.appendChild(svg);
  const [a, c, b] = m.pts, ang = Math.atan2(b[1] - c[1], b[0] - c[0]), L = m.head || 34, sp = 0.52;
  const body = P('path'), head = P('path'); body.setAttribute('d', `M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`);
  head.setAttribute('d', `M${(b[0] - L * Math.cos(ang - sp)).toFixed(1)},${(b[1] - L * Math.sin(ang - sp)).toFixed(1)} L${b[0]},${b[1]} L${(b[0] - L * Math.cos(ang + sp)).toFixed(1)},${(b[1] - L * Math.sin(ang + sp)).toFixed(1)}`);
  let host = svg; if (m.pencil !== false) {
    const id = 'pencil' + (MODS.arrow.n = (MODS.arrow.n || 0) + 1), defs = P('defs'), f = P('filter'); f.setAttribute('id', id); f.setAttribute('x', '-10%'); f.setAttribute('y', '-10%'); f.setAttribute('width', '120%'); f.setAttribute('height', '120%');
    f.innerHTML = `<feTurbulence type="fractalNoise" baseFrequency="${m.rough || 0.55}" numOctaves="2" seed="${m.seed || 4}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${m.edge || 5}" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="${m.grain || 1.4}" numOctaves="1" seed="${(m.seed || 4) + 3}" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.75" result="ga"/><feComposite in="d" in2="ga" operator="in"/>`;
    defs.appendChild(f); svg.appendChild(defs); host = P('g'); host.setAttribute('filter', `url(#${id})`); svg.appendChild(host); }
  [body, head].forEach(q => { q.setAttribute('fill', 'none'); q.setAttribute('stroke', m.color || '#FFFFFF'); q.setAttribute('stroke-width', m.w || 7); q.setAttribute('stroke-linecap', 'round'); q.setAttribute('stroke-linejoin', 'round'); host.appendChild(q); });
  const lb = body.getTotalLength(), lh = head.getTotalLength(), D = m.dur || .42; body.style.strokeDasharray = lb; head.style.strokeDasharray = lh;
  return t => { const u = EMOVE(seg(t, m.at, D)), v = EIN(seg(t, m.at + D * .85, .16)); svg.style.opacity = u > 0 ? 1 : 0; body.style.opacity = u > 0.002 ? 1 : 0; head.style.opacity = v > 0.002 ? 1 : 0; body.style.strokeDashoffset = (lb * (1 - u)).toFixed(2); head.style.strokeDashoffset = (lh * (1 - v)).toFixed(2); }; };

// ═══════════════ 장면 조립 ═══════════════
const KIT = { el, EIN, EMOVE, EOUT, aeScale, seg, mods: MODS };
KIT.mount = S => {
  const SW = window.STAGE_W || 1080, SH = window.STAGE_H || 1920;
  const root = el('div', `position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;overflow:hidden`, document.body); root.id = 'kitroot';
  buildBg(S, root);
  const fxL = el('div', `position:absolute;left:${(SW - 1080) / 2}px;top:0;width:1080px;height:${SH}px`, root);   // 모듈은 1080 폭 기준이라 화면 가운데에 둠
  KIT.stk = buildStickers(S, root); KIT.note = buildLabels(S, root);
  const NOWIN = { calc: 1, countdown: 1, squash: 1 };
  KIT.mods = (S.mods || []).concat(S.mod ? [S.mod] : []).map(md => { if ((md.from === undefined && md.to === undefined) || NOWIN[md.type]) return MODS[md.type](md, fxL);
    const host = el('div', 'position:absolute;inset:0', fxL), f = MODS[md.type](md, host);   // from·to = 이 장식이 보이는 시간(영상 위 자막의 메모·반짝이·딱지)
    const g = t => { const on = t >= (md.from ?? -1e9) && t < (md.to ?? 1e9); host.style.display = on ? '' : 'none'; if (on) f(t); }; if (f.init) g.init = f.init; return g; });
  KIT.extra = (S.extra || []).map(x => { const d = el('div', x.css, root, x.html); return { d, x }; });
};
KIT.seek = t => {
  KIT.stk.forEach(k => { const s = aeScale(t - k.at, k.fr); k.im.style.opacity = s > 0 ? 1 : 0; k.im.style.transform = (k.rot ? `rotate(${k.rot}deg) ` : '') + (s > 0 && Math.abs(s - 1) > 1e-5 ? `scale(${s.toFixed(5)})` : ''); });
  if (KIT.note) { const a = EIN(seg(t, +KIT.note.dataset.at, .45)); KIT.note.style.opacity = a; KIT.note.style.transform = `translateY(${((1 - a) * 18).toFixed(1)}px)`; }
  KIT.extra.forEach(({ d, x }) => { const a = EIN(seg(t, x.at || 0, x.dur || .45)); d.style.opacity = a; const rt = x.rot ? ` rotate(${x.rot}deg)` : ''; if (x.rise !== 0) d.style.transform = `translateY(${((1 - a) * (x.rise || 24)).toFixed(1)}px)` + rt; else if (rt) d.style.transform = rt.trim(); });
  KIT.mods.forEach(f => f(t));
};
KIT.init = () => { KIT.mods.forEach(f => f.init && f.init()); };
Object.assign(KIT, { hangulStates, quadM, bez, cl, KEYB, buildBg }); // kit_mods.js에서 씀
window.SKIT = KIT;
})();
