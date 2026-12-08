(function () {
const K = window.SKIT, M = K.mods, el = K.el, seg = K.seg, EIN = K.EIN, EMOVE = K.EMOVE, cl = K.cl;
const prand = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const statesOf = s => /[가-힣]/.test(s) ? K.hangulStates(s) : [...s].map((_, i) => s.slice(0, i + 1));

// ── CRT 모니터: 전원 켜짐(가로선 → 화면) · 형광 글자 타자(한글은 자모 조합) · 주사선 · 깜빡임 · 유리 반사 ──
M.crt = (m, root) => {
  const s = m.w / m.imgW, Q = m.quad.map(([x, y]) => [m.x + x * s, m.y + y * s]);
  const SW = 640, SH = 480;
  const glow = el('div', `position:absolute;left:${m.x - 120}px;top:${m.y - 60}px;width:${m.w + 240}px;height:${m.w * 1.05}px;background:radial-gradient(ellipse 50% 45% at 50% 38%,${m.glow || 'rgba(170,255,60,.22)'} 0%,rgba(0,0,0,0) 70%);opacity:0`, root);
  const img = el('img', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;filter:drop-shadow(0 40px 50px rgba(0,0,0,.45))`, root); img.src = 'assets/' + m.src;
  const scr = el('div', `position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;transform-origin:0 0;transform:${K.quadM(SW, SH, Q)};background:#050605;overflow:hidden`, root);
  const lit = el('div', `position:absolute;inset:0;background:radial-gradient(ellipse 75% 70% at 50% 48%,#0d1a0b 0%,#050805 75%);transform-origin:50% 50%`, scr);
  const host = el('div', 'position:absolute;inset:0', lit);
  const lines = m.lines.map(L => { const d = el('div', `position:absolute;left:${L.x ?? 44}px;top:${L.y}px;white-space:pre;font:${L.font};color:${L.color || m.color};letter-spacing:${L.ls || 0};line-height:1;text-shadow:0 0 6px ${m.color}, 0 0 18px ${m.colorGlow || 'rgba(170,255,60,.55)'}, 2px 0 0 rgba(255,40,40,.35), -2px 0 0 rgba(40,120,255,.35)`, host); return { d, L, ST: statesOf(L.t) }; });
  const cur = el('div', `position:absolute;background:${m.color};box-shadow:0 0 8px ${m.color}`, host);
  el('div', 'position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.38) 0 2px,rgba(0,0,0,0) 2px 4px);pointer-events:none', scr);
  el('div', 'position:absolute;inset:0;background:radial-gradient(ellipse 85% 80% at 50% 50%,rgba(0,0,0,0) 55%,rgba(0,0,0,.65) 100%);pointer-events:none', scr);
  const line = el('div', `position:absolute;left:0;top:${SH / 2 - 2}px;width:${SW}px;height:4px;background:#f4ffe6;box-shadow:0 0 30px 8px rgba(200,255,140,.8);opacity:0`, scr);
  el('div', 'position:absolute;inset:0;background:linear-gradient(128deg,rgba(255,255,255,.16) 0%,rgba(255,255,255,.05) 26%,rgba(255,255,255,0) 27%);pointer-events:none', scr);
  return t => {
    const a = EIN(seg(t, 0, .4)); img.style.opacity = a; scr.style.opacity = a;
    const p = t - m.power; // 전원: 0.06초 가로선 → 0.22초에 위아래로 열림
    if (p < 0) { lit.style.opacity = 0; line.style.opacity = 0; glow.style.opacity = 0; }
    else { const o = EMOVE(cl(p / .22)); lit.style.opacity = 1; lit.style.transform = `scaleY(${(.004 + .996 * o).toFixed(4)})`; line.style.opacity = p < .3 ? (1 - cl((p - .12) / .18)) : 0;
      const fl = .93 + .07 * prand(Math.floor(t * 30), 3); lit.style.filter = `brightness(${(o < 1 ? 1.6 - .6 * o : fl).toFixed(3)})`; glow.style.opacity = (o * fl).toFixed(3); }
    let lastD = null, lastW = 0, typing = false;
    lines.forEach(({ d, L, ST }) => { const n = Math.floor((t - L.at) * (L.cps || 14)); const k = Math.min(ST.length - 1, n);
      d.textContent = t < L.at ? '' : ST[Math.max(0, k)]; if (t >= L.at) { lastD = d; lastW = d.getBoundingClientRect().width; if (k < ST.length - 1) typing = true; } });
    if (lastD) { const r = lastD, px = parseFloat(getComputedStyle(r).fontSize), cw = Math.max(2, Math.round(px * .06)), ch = Math.round(px * .82);
      cur.style.width = cw + 'px'; cur.style.height = ch + 'px';
      cur.style.left = (parseFloat(r.style.left) + r.offsetWidth + Math.round(px * .08)) + 'px'; cur.style.top = (parseFloat(r.style.top) + (r.offsetHeight - ch) / 2) + 'px';
      cur.style.opacity = p > .25 ? (typing ? 1 : (((t * 1000) % 900) < 520 ? 1 : 0)) : 0; } else cur.style.opacity = p > .25 ? ((((t * 1000) % 900) < 520) ? 1 : 0) : 0;
  };
};

// ── 계산기: 아래에서 올라와 자리 잡고(EMOVE), LCD 숫자가 Slider+Math.round처럼 올라감 · LCD 안 쓰는 칸은 옅은 8 ──
M.calc = (m, root) => {
  const s = m.w / m.imgW, Q = m.quad.map(([x, y]) => [x * s, y * s]);
  const wrap = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;transform-origin:50% 100%;filter:drop-shadow(0 40px 46px rgba(0,0,0,.30))`, root);
  const img = el('img', `display:block;width:${m.w}px`, wrap); img.src = 'assets/' + m.src;
  const LW = 560, LH = 112;
  const lcd = el('div', `position:absolute;left:0;top:0;width:${LW}px;height:${LH}px;transform-origin:0 0;transform:${K.quadM(LW, LH, Q)};overflow:hidden`, wrap);
  el('div', `position:absolute;right:26px;top:16px;font:${m.font};color:${m.ink};opacity:.07;white-space:nowrap`, lcd, m.ghost);
  const num = el('div', `position:absolute;right:26px;top:16px;font:${m.font};color:${m.ink};white-space:nowrap`, lcd, '0');
  el('div', 'position:absolute;inset:0;background:linear-gradient(170deg,rgba(255,255,255,.22) 0%,rgba(255,255,255,0) 45%)', lcd);
  const E = K.bez(.5, 0, .15, 1);
  return t => { const a = EMOVE(seg(t, m.inAt, .6)); wrap.style.opacity = t < m.inAt ? 0 : 1; wrap.style.transform = `translateY(${((1 - a) * 520).toFixed(1)}px) rotate(${((1 - a) * 6).toFixed(2)}deg)`;
    const v = Math.round(m.from + (m.to - m.from) * E(seg(t, m.at, m.dur))); num.textContent = (m.prefix || '') + v.toLocaleString('en-US') + (m.suffix || ''); };
};

M.sparks = (m, root) => { const star = (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 40 40"><path d="M20 0 C21.5 13 27 18.5 40 20 C27 21.5 21.5 27 20 40 C18.5 27 13 21.5 0 20 C13 18.5 18.5 13 20 0Z" fill="${c}"/></svg>`;
  const S = m.items.map(g => ({ d: el('div', `position:absolute;left:${g.x}px;top:${g.y}px;width:${g.s || 40}px;height:${g.s || 40}px;line-height:0;transform:translate(-50%,-50%);opacity:0;${m.shadow ? `filter:drop-shadow(${m.shadow});` : ''}`, root, star(g.s || 40, g.c || m.color)), g }));
  // ref = 글자 이름(id): 그 글자의 실제 자리(움직임 전 레이아웃 기준)를 재서 모서리(corner: tr·tl·br·bl·r·l) 바로 옆에 붙임
  const place = (d, g) => { if (!g.ref || g._ok || !window.__ready) return; const n = document.getElementById(g.ref); if (!n || !n.parentElement) return;
    const mk = n.parentElement, x0 = mk.offsetLeft + n.offsetLeft, y0 = mk.offsetTop + n.offsetTop, w = n.offsetWidth, h = n.offsetHeight, R = root.getBoundingClientRect();
    const top = y0 + h * .12, bot = y0 + h * .9, c = g.corner || 'tr', dx = g.dx ?? (g.s || 40) * .45, dy = g.dy ?? (g.s || 40) * .2;
    const x = /l/.test(c) ? x0 - dx : x0 + w + dx, y = /t/.test(c) ? top - dy : /b/.test(c) ? bot + dy : (top + bot) / 2;
    d.style.left = (x - R.left).toFixed(1) + 'px'; d.style.top = (y - R.top).toFixed(1) + 'px'; g._ok = true; };
  return t => S.forEach(({ d, g }) => { place(d, g); const sc = K.aeScale(t - g.at, 7); d.style.opacity = sc > 0 ? 1 : 0; d.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(4)})`; }); };

M.rowSelect = (m, root) => { const acc = m.color || '#2F6BFF', bw = m.w || 4, hsz = m.hs || 22, pad = m.pad ?? 16;
  const box = el('div', `position:absolute;border:${bw}px solid ${acc};box-sizing:border-box;opacity:0;${m.shadow ? `filter:drop-shadow(${m.shadow});` : ''}`, root);
  const hs = [0, 1, 2, 3].map(() => el('div', `position:absolute;width:${hsz}px;height:${hsz}px;background:${m.fill || '#FFFFFF'};border:${bw}px solid ${acc};box-sizing:border-box;opacity:0`, root));
  let G = null; const place = () => { if (G) return; if (m.rect) { const [x, y, w, h] = m.rect; G = { x: x - pad, y: y - pad, w: w + pad * 2, h: h + pad * 2 }; }
    else { if (!window.__ready) return; const R = root.getBoundingClientRect(); let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      for (const id of (m.refs || [m.ref])) { const n = document.getElementById(id); if (!n || !n.parentElement) return; const mk = n.parentElement, x0 = mk.offsetLeft + n.offsetLeft, y0 = mk.offsetTop + n.offsetTop, w = n.offsetWidth, h = n.offsetHeight;
        bx0 = Math.min(bx0, x0); bx1 = Math.max(bx1, x0 + w); by0 = Math.min(by0, y0 + h * (m.top ?? .1)); by1 = Math.max(by1, y0 + h * (m.bot ?? .92)); }   // refs = 여러 줄을 한 상자로
      G = { x: bx0 - R.left - pad, y: by0 - R.top - pad, w: bx1 - bx0 + pad * 2, h: by1 - by0 + pad * 2 }; }
    Object.assign(box.style, { left: G.x + 'px', top: G.y + 'px', width: G.w + 'px', height: G.h + 'px' }); };
  return t => { place(); if (!G) return; const a = EIN(seg(t, m.at, .28)); box.style.opacity = t < m.at ? 0 : 1; box.style.clipPath = `inset(0 ${((1 - a) * 100).toFixed(2)}% 0 0)`;
    [[G.x, G.y], [G.x + G.w, G.y], [G.x, G.y + G.h], [G.x + G.w, G.y + G.h]].forEach(([x, y], i) => { const sc = K.aeScale(t - m.at - .22 - i * .04, 6); hs[i].style.opacity = sc > 0 ? 1 : 0;
      hs[i].style.left = (x - hsz / 2) + 'px'; hs[i].style.top = (y - hsz / 2) + 'px'; hs[i].style.transform = sc > 0 && Math.abs(sc - 1) > 1e-5 ? `scale(${sc.toFixed(4)})` : ''; }); };
};

// ════════ 장면 모듈 ════════
const ent = (d, t, m, def = 'rise') => { const mode = m.mode || def, a = EMOVE(seg(t, m.inAt ?? 0, m.inDur || .6)); d.style.opacity = t < (m.inAt ?? 0) ? 0 : (mode === 'fade' ? a : 1);
  const r = m.rot || 0; if (mode === 'rise') d.style.transform = `translateY(${((1 - a) * (m.rise || 480)).toFixed(1)}px) rotate(${(r + (1 - a) * (m.spin ?? 5)).toFixed(2)}deg)`;
  else if (mode === 'pop') { const sc = K.aeScale(t - (m.inAt ?? 0), 9); d.style.opacity = sc > 0 ? 1 : 0; d.style.transform = `rotate(${r}deg) scale(${sc.toFixed(4)})`; }
  else d.style.transform = `rotate(${r}deg)`; };

M.hero = (m, root) => { const d = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;transform-origin:50% 100%;filter:drop-shadow(${m.shadow || '0 36px 44px rgba(0,0,0,.32)'})`, root);
  el('img', `display:block;width:${m.w}px`, d).src = 'assets/' + m.src;
  if (m.screen) { const s = m.w / m.imgW, Q = m.screen.quad.map(([x, y]) => [x * s, y * s]), SW = m.screen.W || 600, SH = m.screen.H || 400;
    const sc = el('div', `position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;transform-origin:0 0;transform:${K.quadM(SW, SH, Q)};overflow:hidden;background:${m.screen.bg || '#fff'}`, d, m.screen.html || ''); d._scr = sc; }
  if (m.fg) el('img', `position:absolute;left:0;top:0;width:${m.w}px;pointer-events:none`, d).src = 'assets/' + m.fg; /* 화면 자리만 뚫은 같은 사진(손가락·노치·테두리)을 화면 위에 다시 얹어 가림 */
  return t => ent(d, t, m); };

M.envelope = (m, root) => { const s = m.w / m.imgW, py = m.pocketY * s;
  const d = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;filter:drop-shadow(0 36px 44px rgba(0,0,0,.30))`, root);
  el('img', `display:block;width:${m.w}px`, d).src = 'assets/' + m.src;
  const C = m.card, card = el('div', `position:absolute;left:${(m.w - C.w) / 2}px;top:${py - C.rise}px;width:${C.w}px;height:${C.h}px;background:${C.bg};border-radius:10px;box-shadow:0 10px 26px rgba(0,0,0,.18)`, d, C.html || '');
  const front = el('img', `position:absolute;left:0;top:0;width:${m.w}px;clip-path:inset(${py}px 0 0 0)`, d); front.src = 'assets/' + m.src;
  return t => { ent(d, t, m); const a = EMOVE(seg(t, C.at, C.dur || .7)); card.style.transform = `translateY(${((1 - a) * C.rise).toFixed(1)}px)`; }; };

M.basket = (m, root) => { const d = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;filter:drop-shadow(0 30px 36px rgba(0,0,0,.30))`, root);
  el('img', `display:block;width:${m.w}px`, d).src = 'assets/' + m.src;
  const P = m.paper, pp = el('div', `position:absolute;left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px;background:${P.bg};box-shadow:0 16px 22px rgba(0,0,0,.28);transform-origin:50% 50%`, root, P.html || '');
  return t => { ent(d, t, m, 'fade'); const a = EMOVE(seg(t, P.at, .45)); pp.style.opacity = t < P.at ? 0 : 1; pp.style.transform = `translateY(${((1 - a) * -70).toFixed(1)}px) scale(${(1 + (1 - a) * .1).toFixed(4)}) rotate(${(P.rot || 0)}deg)`; }; };

M.bubbles = (m, root) => { const B = m.items.map(g => ({ d: el('div', `position:absolute;left:${g.x}px;top:${g.y}px;max-width:${g.w || 360}px;padding:16px 22px;border-radius:${g.r || 26}px;background:${g.bg};color:${g.color};font:${g.font};line-height:1.25;transform-origin:${g.tail === 'r' ? '100%' : '0%'} 100%;opacity:0;box-shadow:0 10px 22px rgba(0,0,0,.14)`, root, g.t), g }));
  return t => B.forEach(({ d, g }) => { const sc = K.aeScale(t - g.at, 8); d.style.opacity = sc > 0 ? 1 : 0; d.style.transform = `rotate(${g.rot || 0}deg) scale(${sc.toFixed(4)})`; }); };

M.marks = (m, root) => { const G = m.items.map(g => { const w = el('div', `position:absolute;left:${g.x}px;top:${g.y}px;width:0;height:0;transform:rotate(${g.rot || 0}deg)`, root);
    const L = [0, 1, 2].map(i => el('div', `position:absolute;left:${i * (g.gap || 26)}px;top:${-(g.len || 46) / 2 + (i - 1) * 6}px;width:${g.thick || 9}px;height:${g.len || 46}px;border-radius:6px;background:${g.c || m.color};transform:rotate(${(i - 1) * 14}deg);transform-origin:50% 100%`, w)); return { w, L, g }; });
  return t => G.forEach(({ w, L, g }) => { const v = (g.sync !== undefined && window.__F3D) ? window.__F3D(t, g.sync) : null; const sc = v === null ? 1 : .55 + .7 * v; /* 옆 글자가 튀어나올 때 같이 늘고, 들어갈 때 같이 줆 */
    L.forEach((l, i) => { const a = EMOVE(seg(t, g.at + i * .04, .22)); l.style.opacity = a > 0 ? 1 : 0; l.style.transform = `rotate(${(i - 1) * 14}deg) scaleY(${(a * sc).toFixed(3)})`; }); }); };

M.selbox = (m, root) => { const b = el('div', `position:absolute;left:${m.x}px;top:${m.y}px;width:${m.w}px;height:${m.h}px;border:${m.bw || 4}px solid ${m.color};box-sizing:border-box;clip-path:inset(0 100% 0 0)`, root);
  const H = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => el('div', `position:absolute;left:${m.x + u * m.w - 11}px;top:${m.y + v * m.h - 11}px;width:22px;height:22px;background:#fff;border:${m.bw || 4}px solid ${m.color};box-sizing:border-box;opacity:0`, root));
  return t => { const a = EMOVE(seg(t, m.at, .35)); b.style.clipPath = `inset(0 ${((1 - a) * 100).toFixed(1)}% 0 0)`; H.forEach((h, i) => { const sc = K.aeScale(t - m.at - .3 - i * .04, 6); h.style.opacity = sc > 0 ? 1 : 0; h.style.transform = `scale(${sc.toFixed(4)})`; }); }; };

// 색 견본 칩(17 색 입히기) — 회색 칩에서 형광 칩으로 바뀜
M.swatches = (m, root) => { const C = m.items.map(g => { const d = el('div', `position:absolute;left:${g.x}px;top:${g.y}px;display:flex;align-items:center;gap:16px;font:500 30px 'DM Mono';color:${m.text};opacity:0`, root); const sw = el('div', `width:56px;height:56px;border-radius:10px;background:${g.from};box-shadow:inset 0 0 0 2px rgba(255,255,255,.18)`, d); const lb = el('div', '', d, g.from.toUpperCase()); return { d, sw, lb, g }; });
  return t => C.forEach(({ d, sw, lb, g }) => { const a = EIN(seg(t, g.at, .3)); d.style.opacity = a; const on = t >= g.key; sw.style.background = on ? g.to : g.from; lb.textContent = (on ? g.to : g.from).toUpperCase(); }); };

// VHS 화면 표시(22) — PLAY·SP 타임코드·주사선·위로 흐르는 트래킹 띠
M.vhs = (m, root) => { const f = "400 46px 'VT323'", sh = 'text-shadow:2px 0 0 rgba(255,40,40,.5),-2px 0 0 rgba(40,140,255,.5)';
  el('div', `position:absolute;left:96px;top:300px;font:${f};color:#fff;letter-spacing:.06em;${sh}`, root, 'PLAY ▶');
  const tc = el('div', `position:absolute;right:96px;top:300px;font:${f};color:#fff;letter-spacing:.06em;${sh}`, root, 'SP 0:00:00');
  el('div', `position:absolute;left:96px;bottom:${m.dateBottom || 430}px;font:${f};color:#fff;letter-spacing:.06em;${sh}`, root, m.date || 'OCT. 21 2026');
  el('div', 'position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 2px,rgba(0,0,0,0) 2px 4px);pointer-events:none;z-index:30', root);
  const band = el('div', 'position:absolute;left:0;width:1080px;height:70px;background:linear-gradient(180deg,rgba(255,255,255,0),rgba(255,255,255,.10) 40%,rgba(255,255,255,.18) 50%,rgba(255,255,255,.08) 60%,rgba(255,255,255,0));mix-blend-mode:screen;pointer-events:none;z-index:31', root);
  return t => { const s = Math.floor(t + 1421); tc.textContent = `SP ${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; band.style.top = (1920 - ((t * 520) % 2200)) + 'px'; }; };

// 작은 화면 글자(폴더폰·폰 안 상태 표시) — 원근 화면 안 글자 한 줄씩 켜짐
M.screenText = (m, root) => { const s = m.w / m.imgW, Q = m.quad.map(([x, y]) => [m.x + x * s, m.y + y * s]), SW = m.W || 300, SH = m.H || 400;
  const sc = el('div', `position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;transform-origin:0 0;transform:${K.quadM(SW, SH, Q)};overflow:hidden;background:${m.bg || 'transparent'}`, root);
  const L = m.lines.map(g => el('div', `position:absolute;left:0;width:${SW}px;text-align:center;top:${g.y}px;font:${g.font};color:${g.color};opacity:0;white-space:nowrap`, sc, g.t));
  return t => L.forEach((d, i) => { const g = m.lines[i]; d.style.opacity = t < g.at ? 0 : (g.blink ? (((t - g.at) % .8) < .5 ? 1 : .25) : 1); }); };
})();

// 타임코드(녹화 화면 REC) — 시작값부터 30fps로 흐름, MM:SS:FF
window.SKIT.mods.timecode = (m, root) => { const p2 = n => String(n).padStart(2, '0');
  return t => { const e = document.querySelector(m.sel); if (!e) return; const f = Math.round(m.start + Math.max(0, t - (m.at || 0)) * 30); e.textContent = `${p2(Math.floor(f / 1800))}:${p2(Math.floor(f / 30) % 60)}:${p2(f % 30)}`; }; };

// 카운트다운 잔상 펄스 — 숫자가 박자(tick초)마다 바뀌고, 바뀐 숫자의 잔상이 뒤에서 크게 퍼짐. 아래 심지가 양끝에서 타들어 가고, 끝나면 도장이 쾅.
//   숫자는 그 프레임에 바뀌고, 3프레임 뒤 같은 숫자 잔상이 1.5배로 나타나 0.28초 동안 2.8배까지 퍼짐(빠르게 시작해 길게 감속 = 1-(1-p)²),
//   밝기 .95 → .3, 0.33초에 사라짐. 퍼지는 중심 = 잉크 높이 59% 지점. 잔상은 숫자 뒤.
//   쫀득함: 숫자는 틱마다 1.3배에서 0.1초에 쾅 내려앉고(0.94까지 눌림) 한 번 튀고 멈춤. 도화선 불꽃도 틱마다 확 커짐.
window.SKIT.mods.countdown = (m, root) => { const K = window.SKIT, el = K.el, cl = K.cl, EIN = K.EIN;
  const N = m.from - m.to + 1, T0 = m.at, TK = m.tick || .5, END = T0 + N * TK, G = Object.assign({ delay: 3 / 60, s0: 1.5, s1: 2.8, grow: .28, life: .33, o0: .95, o1: .3, oy: .59 }, m.ghost || {});
  const box = `position:absolute;left:0;width:1080px;top:${m.y}px;height:${m.size}px;text-align:center;white-space:nowrap;line-height:1;font:${m.font};color:${m.color}`;
  const ghost = el('div', box + ';opacity:0;z-index:1', root), num = el('div', box + ';z-index:3', root);
  let OY = '55%';
  const init = () => { const c = document.createElement('canvas').getContext('2d'); c.font = m.font; const q = c.measureText('5'), F = m.size, base = (F - (q.fontBoundingBoxAscent + q.fontBoundingBoxDescent)) / 2 + q.fontBoundingBoxAscent;
    const top = base - q.actualBoundingBoxAscent, bot = base + q.actualBoundingBoxDescent; OY = (top + G.oy * (bot - top)).toFixed(1) + 'px'; [ghost, num].forEach(d => d.style.transformOrigin = `50% ${OY}`); };
  const F = m.fuse, L = F.x1 - F.x0, cx = (F.x0 + F.x1) / 2;
  const track = el('div', `position:absolute;left:${F.x0}px;top:${F.y}px;width:${L}px;height:${F.h}px;border-radius:${F.h}px;background:${F.track || 'rgba(255,255,255,.12)'}`, root);
  const bar = el('div', `position:absolute;top:${F.y}px;height:${F.h}px;border-radius:${F.h}px;background:${F.color};box-shadow:0 0 18px ${F.glow || 'rgba(255,210,63,.55)'}`, root);
  const spark = [0, 1].map(() => el('div', `position:absolute;top:${F.y + F.h / 2 - 34}px;width:68px;height:68px;margin-left:-34px;border-radius:50%;background:radial-gradient(circle,#fff 0%,#fff6c8 18%,${F.color} 38%,rgba(255,180,40,0) 70%);mix-blend-mode:screen;opacity:0`, root));
  const bits = Array.from({ length: 8 }, () => el('div', `position:absolute;width:6px;height:6px;border-radius:50%;background:#fff3b0;opacity:0`, root));
  // 도장 그레인: 잉크 얼룩(큰 무늬) + 잔 구멍(작은 무늬) + 거친 가장자리
  if (!document.getElementById('cm-stamp-grain')) { const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('width', 0); sv.setAttribute('height', 0); sv.style.position = 'absolute';
    sv.innerHTML = `<filter id="cm-stamp-grain" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="big"/><feDisplacementMap in="SourceGraphic" in2="big" scale="7" xChannelSelector="R" yChannelSelector="G" result="rough"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="fine"/><feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.6" result="specks"/>
      <feColorMatrix in="big" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.55" result="blotch"/><feComposite in="specks" in2="blotch" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="ink"/>
      <feComposite in="rough" in2="ink" operator="in"/></filter>`; document.body.appendChild(sv); }
  const st = m.stamp, stamp = st ? el('div', `position:absolute;left:${st.x}px;top:${st.y}px;transform-origin:0 0;opacity:0;z-index:6;padding:${st.pad || '.06em .32em .02em'};border:${st.bw || 16}px solid ${st.color};border-radius:${st.r || 28}px;color:${st.color};font:${st.font};line-height:1;white-space:nowrap;filter:url(#cm-stamp-grain)`, root, st.text) : null;
  const rnd = (a, b) => { const x = Math.sin(a * 91.7 + b * 12.3) * 43758.5453; return x - Math.floor(x); };
  window.__CD = { T0, TK, N, END, stampAt: st ? st.at : END };   // 박자 정보(다른 장식이 읽을 수 있게)
  return Object.assign(t => {
    const i = Math.floor((t - T0) / TK), n = cl(m.from - i, m.to, m.from), d = t - (T0 + Math.max(0, i) * TK);
    num.textContent = n; ghost.textContent = n;
    const gone = st && t >= st.at; num.style.opacity = t < T0 || gone ? 0 : 1;
    // 숫자 착지: 1.3 → 0.94(0.1초, 등장 곡선) → 한 번 튀고 1
    const ns = t < T0 ? 1 : (d < .1 ? 1.3 - .36 * EIN(d / .1) : 1 - .06 * Math.exp(-(d - .1) * 13) * Math.cos((d - .1) * 26));
    num.style.transform = `scale(${ns.toFixed(4)})`;
    const gl = d - G.delay;
    if (t >= T0 && !gone && i < N && gl >= 0 && gl < G.life) { const p = Math.min(1, gl / G.grow), e = 1 - Math.pow(1 - p, 2);
      const o = gl < G.grow ? G.o0 + (G.o1 - G.o0) * p : G.o1 * (1 - (gl - G.grow) / (G.life - G.grow));
      ghost.style.opacity = o.toFixed(3); ghost.style.transform = `scale(${(G.s0 + (G.s1 - G.s0) * e).toFixed(4)})`; }
    else ghost.style.opacity = 0;
    const p = cl((t - T0) / (END - T0), 0, 1), half = L / 2 * (1 - p);
    bar.style.left = (cx - half).toFixed(1) + 'px'; bar.style.width = (half * 2).toFixed(1) + 'px'; bar.style.opacity = t < T0 || p >= 1 ? 0 : 1; track.style.opacity = t < T0 ? 0 : (gone ? .4 : 1);
    const burning = t >= T0 && p < 1, fl = .75 + .25 * rnd(Math.floor(t * 30), 1), flare = 1 + .9 * Math.exp(-Math.max(0, d) * 9);
    spark.forEach((s, k) => { s.style.left = (k ? cx + half : cx - half).toFixed(1) + 'px'; s.style.opacity = burning ? fl.toFixed(3) : 0; s.style.transform = `scale(${((.8 + .4 * rnd(Math.floor(t * 30), k + 3)) * flare).toFixed(3)})`; });
    bits.forEach((b, k) => { const side = k % 2, age = ((t * 30 + k * 3.7) % 9) / 9, sx = side ? cx + half : cx - half;
      b.style.opacity = burning ? (1 - age).toFixed(3) : 0; b.style.left = (sx + (side ? 1 : -1) * age * 46 * (.5 + rnd(k, 7))).toFixed(1) + 'px'; b.style.top = (F.y + F.h / 2 - age * 40 * (rnd(k, 9) - .3) - 3).toFixed(1) + 'px'; });
    if (stamp) { const dd = t - st.at;   // 도장: 1.7배에서 0.1초에 쾅(가로 +7.5%·세로 −8.6% 눌림) → 한 번 튀고 멈춤
      const sc = dd < 0 ? 0 : (dd < .1 ? 1.7 - .75 * Math.pow(dd / .1, 2) : 1 - .05 * Math.exp(-(dd - .1) * 18) * Math.cos((dd - .1) * 40));
      const sq = dd < .1 || dd > .5 ? 0 : Math.exp(-(dd - .1) * 12) * Math.cos((dd - .1) * 30);
      stamp.style.opacity = dd < 0 ? 0 : 1; stamp.style.transform = `rotate(${st.rot || 0}deg) scale(${(sc * (1 + .075 * sq)).toFixed(4)},${(sc * (1 - .086 * sq)).toFixed(4)}) translate(-50%,-50%)`; }
  }, { init }); };
