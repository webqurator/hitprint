// New caption effects (named). Runs side by side with the existing engine (engine.js); everything is a function of t.
// SPEC.caps = [ { fx:'블록 쌓기', lines:['첫 줄','둘째 줄'], x:540, y:900, size:84, t0:0.2, gap:0.22, color:'#111', box:'#FFE14D', box2:'#fff' }, ... ]
(function () {
  const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
  const back = x => { if (x <= 0) return 0; if (x >= 1) return 1; const c = 1.70158, u = x - 1; return 1 + (c + 1) * u * u * u + c * u * u; }; // overshoot
  const FONT = "'Pretendard','Apple SD Gothic Neo',sans-serif";
  const FX = {};

  // Block stack: from the top line down, boxes drop in and stack (a small bounce on landing). Then the text rises inside the box.
  FX['블록 쌓기'] = {
    mount(c, root) {
      const size = c.size || 84, padY = size * 0.28, padX = size * 0.5, lh = size * 1.18 + padY * 2;
      const total = c.lines.length * lh + (c.lines.length - 1) * (c.space ?? 10);
      return c.lines.map((txt, i) => {
        const box = document.createElement('div'), mask = document.createElement('div'), tx = document.createElement('div');
        const y = (c.y ?? 960) - total / 2 + i * (lh + (c.space ?? 10));
        box.style.cssText = `position:absolute;left:${c.x ?? 540}px;top:${y}px;height:${lh}px;transform-origin:50% 100%;` +
          `background:${i % 2 && c.box2 ? c.box2 : c.box || '#FFE14D'};border-radius:${size * 0.12}px;box-shadow:0 ${size * .1}px 0 rgba(0,0,0,.28)`;
        mask.style.cssText = `position:relative;overflow:hidden;padding:${padY}px ${padX}px;height:${lh - padY * 2}px`;
        tx.style.cssText = `font:900 ${size}px/${(lh - padY * 2)}px ${c.font ? `'${c.font}'` : FONT};color:${c.color || '#111'};white-space:pre;letter-spacing:-0.02em`;
        tx.textContent = txt; mask.appendChild(tx); box.appendChild(mask); root.appendChild(box);
        return { box, tx, i, H: lh };
      });
    },
    seek(c, parts, t) {
      const t0 = c.t0 ?? 0.2, gap = c.gap ?? 0.22, fall = 0.32, n = parts.length;
      parts.forEach(({ box, tx, i, H }) => {
        // the bottom line drops first: the stack fills from the bottom up
        const s = t0 + (n - 1 - i) * gap, u = (t - s) / fall;
        const dy = u <= 0 ? -1400 : u >= 1 ? 0 : -1400 * (1 - ease(u));
        // landing squash: right after touchdown, flatten for a moment and bounce back (0.16s)
        const l = (t - s - fall) / 0.16, sq = l > 0 && l < 1 ? Math.sin(l * Math.PI) * 0.12 : 0;
        box.style.opacity = u <= 0 ? 0 : 1;
        box.style.transform = `translate(-50%,${dy}px) scale(${1 + sq},${1 - sq})`;
        const r = back((t - s - fall - 0.04) / 0.28);
        tx.style.transform = `translateY(${(1 - r) * H}px)`;
      });
    }
  };


  // ── helpers ──
  const clamp = x => Math.max(0, Math.min(1, x));
  const el = (root, css, txt) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;white-space:pre;' + css; if (txt != null) d.textContent = txt; root.appendChild(d); return d; };
  const font = (c, w = 900) => `font-weight:${w};font-family:${c.font ? `'${c.font}'` : FONT};font-size:${c.size || 84}px;line-height:1.15;letter-spacing:-0.02em`;
  const at = c => `left:${c.x ?? 540}px;top:${c.y ?? 960}px`;
  // Split into one span per character (for per-character effects). Returns { box, chars }.
  const charLine = (root, c, css) => { const box = el(root, at(c) + ';transform:translate(-50%,-50%);' + font(c, c.weight) + ';' + (css || '')); const chars = [...(c.text || '')].map(ch => { const s = document.createElement('span'); s.textContent = ch; s.style.cssText = 'display:inline-block;white-space:pre'; box.appendChild(s); return s; }); return { box, chars }; };

  // Number chip: circled numbers spin in and stick to the left of each line, then the line slides in sideways
  FX['번호 칩'] = {
    mount(c, root) { const size = c.size || 72, lh = size * 1.7, n = c.lines.length, top = (c.y ?? 960) - (n * lh) / 2;
      return c.lines.map((t, i) => { const box = el(root, `left:${c.x ?? 140}px;top:${top + i * lh}px;display:flex;align-items:center;gap:${size * .35}px`);
        const chip = el(box, `position:relative;width:${size * 1.2}px;height:${size * 1.2}px;border-radius:50%;background:${c.chip || '#FF5A36'};color:#fff;display:flex;align-items:center;justify-content:center;${font(c)};font-size:${size * .7}px`, String(i + 1));
        const tx = el(box, `position:relative;${font(c, 800)};color:${c.color || '#fff'}`, t); return { box, chip, tx, i }; }); },
    seek(c, P, t) { const t0 = c.t0 ?? .2, g = c.gap ?? .35; P.forEach(({ chip, tx, i }) => { const s = t0 + i * g, u = clamp((t - s) / .3), v = clamp((t - s - .15) / .3);
      chip.style.transform = `rotate(${(1 - back(u)) * -200}deg) scale(${back(u)})`; chip.style.opacity = u > 0 ? 1 : 0;
      tx.style.transform = `translateX(${(1 - ease(v)) * 60}px)`; tx.style.opacity = ease(v); }); }
  };

  // Stamp slam: drops from 2.2x to 1x in 0.12s, and the whole screen shakes for 0.1s right after
  FX['스탬프 쾅'] = {
    mount(c, root) { const box = el(root, at(c) + `;${font(c)};color:${c.color || '#E8202A'};border:${(c.size || 84) * .08}px solid currentColor;padding:${(c.size || 84) * .15}px ${(c.size || 84) * .35}px;border-radius:${(c.size || 84) * .12}px`, c.text); return [{ box, root }]; },
    seek(c, [{ box, root }], t) { const s = c.t0 ?? .3, u = clamp((t - s) / .12), k = 2.2 - 1.2 * ease(u), sh = t - s - .12;
      box.style.opacity = t < s ? 0 : 1; box.style.transform = `translate(-50%,-50%) rotate(${c.rot ?? -8}deg) scale(${k})`;
      const amp = sh > 0 && sh < .1 ? 14 * (1 - sh / .1) : 0; root.style.transform = amp ? `translate(${Math.sin(t * 190) * amp}px,${Math.cos(t * 150) * amp}px)` : ''; }
  };

  // Speech bubble pop: grows out of the tail point (tail = the side where the speaker is)
  FX['말풍선 팝'] = {
    mount(c, root) { const sz = c.size || 64, tail = c.tail || 'left';
      const box = el(root, at(c) + `;${font(c, 800)};font-size:${sz}px;color:#141414;background:#fff;border:${sz * .07}px solid #141414;border-radius:${sz}px;padding:${sz * .4}px ${sz * .7}px;transform-origin:${tail === 'left' ? '15%' : '85%'} 120%`, c.text);
      el(box, `${tail === 'left' ? 'left' : 'right'}:${sz * .8}px;bottom:${-sz * .55}px;width:0;height:0;border:${sz * .28}px solid transparent;border-top:${sz * .55}px solid #141414`); return [{ box }]; },
    seek(c, [{ box }], t) { const s = c.t0 ?? .3, u = clamp((t - s) / .35); box.style.opacity = u > 0 ? 1 : 0; box.style.transform = `translate(-50%,-50%) scale(${back(u)})`; }
  };

  // Ink bleed: serif text resolves from blur + spread to sharp (each character slightly offset)
  FX['먹 번짐'] = {
    mount(c, root) { return [charLine(root, Object.assign({ font: '마루 부리', weight: 700 }, c), `color:${c.color || '#F4EBDD'}`)]; },
    seek(c, [{ chars }], t) { const s = c.t0 ?? .2; chars.forEach((ch, i) => { const u = clamp((t - s - i * .07) / .6);
      ch.style.opacity = ease(u); ch.style.filter = `blur(${(1 - ease(u)) * 18}px)`; ch.style.transform = `scale(${1.25 - .25 * ease(u)})`; }); }
  };

  // Year counter: the number rolls up from `from` to `to`, overshoots slightly, and lands
  FX['연도 카운터'] = {
    mount(c, root) { const box = el(root, at(c) + `;transform:translate(-50%,-50%);${font(c, 800)};font-variant-numeric:tabular-nums;color:${c.color || '#F4EBDD'}`); return [{ box }]; },
    seek(c, [{ box }], t) { const s = c.t0 ?? .2, d = c.dur ?? 1.2, u = clamp((t - s) / d), v = Math.round((c.from ?? 1000) + ((c.to ?? 2000) - (c.from ?? 1000)) * (1 - Math.pow(1 - u, 4)));
      box.textContent = (c.prefix || '') + v + (c.suffix || ''); box.style.opacity = t < s ? 0 : 1;
      const l = (t - s - d) / .2; box.style.transform = `translate(-50%,-50%) scale(${l > 0 && l < 1 ? 1 + Math.sin(l * Math.PI) * .12 : 1})`; }
  };

  // Breath: rises slowly, going from blurry to sharp and dim to bright (1.2s)
  FX['숨결'] = {
    mount(c, root) { const box = el(root, at(c) + `;${font(c, c.weight || 500)};color:${c.color || '#fff'};text-shadow:0 0 30px rgba(255,255,255,.35)`, c.text); return [{ box }]; },
    seek(c, [{ box }], t) { const u = ease(clamp((t - (c.t0 ?? .2)) / 1.2)); box.style.opacity = u; box.style.filter = `blur(${(1 - u) * 14}px)`; box.style.transform = `translate(-50%,calc(-50% + ${(1 - u) * 40}px))`; }
  };

  // Letter-by-letter settle: each character descends gently, like a leaf (sideways sway + rotation)
  FX['한 글자씩 내려앉기'] = {
    mount(c, root) { return [charLine(root, Object.assign({ weight: 600 }, c), `color:${c.color || '#fff'}`)]; },
    seek(c, [{ chars }], t) { const s = c.t0 ?? .2; chars.forEach((ch, i) => { const u = clamp((t - s - i * .09) / .7), e = ease(u);
      ch.style.opacity = e; ch.style.transform = `translate(${Math.sin(u * Math.PI * 2) * 12 * (1 - e)}px,${(1 - e) * -120}px) rotate(${(1 - e) * (i % 2 ? 18 : -18)}deg)`; }); }
  };

  // Caption over picture (common): text flows slightly opposite to the plate push/move (parallax)
  FX['그림 위 자막'] = {
    mount(c, root) { const box = el(root, at(c) + `;${font(c)};color:${c.color || '#fff'};text-shadow:0 4px 18px rgba(0,0,0,.65),0 0 2px rgba(0,0,0,.9)`, c.text); return [{ box }]; },
    seek(c, [{ box }], t) { const S = window.SPEC, d = S.dur || 3, u = ease(clamp(t / d)), pn = (S.plate && S.plate.pic && S.plate.pic.pan) || [[.5, .5], [.5, .5]];
      const dx = -(pn[1][0] - pn[0][0]) * 160 * u - 30 * u, a = ease(clamp((t - (c.t0 ?? .2)) / .4));
      box.style.opacity = a; box.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${(1 - a) * 30}px))`; }
  };

  // Cut-synced emphasis (common): pops out right at the cut moment (t0) with a short flash. Pair with the sfx 'pop'.
  FX['컷 맞춤 강조'] = {
    mount(c, root) { const box = el(root, at(c) + `;${font(c)};color:${c.color || '#FFE14D'};-webkit-text-stroke:${(c.size || 84) * .05}px #111;paint-order:stroke fill`, c.text);
      const fl = el(root, `left:0;top:0;width:${window.STAGE_W || 1080}px;height:${window.STAGE_H || 1920}px;background:#fff;opacity:0`); return [{ box, fl }]; },
    seek(c, [{ box, fl }], t) { const s = c.t0 ?? .5, u = clamp((t - s) / .2); box.style.opacity = t < s ? 0 : 1;
      box.style.transform = `translate(-50%,-50%) scale(${t < s ? .001 : u < 1 ? .3 + 1.0 * ease(u) : 1.3 - .3 * ease(clamp((t - s - .2) / .15))})`;
      fl.style.opacity = t >= s && t < s + .08 ? .55 * (1 - (t - s) / .08) : 0; }
  };

  // Source-position caption (common): drops onto the box that rea-video measured (x,y,w,h) for the source caption. The font size fits the box height.
  FX['원본 자리 자막'] = {
    mount(c, root) { const b = c.box || { x: 140, y: 1500, w: 800, h: 110 };
      const box = el(root, `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;display:flex;align-items:center;justify-content:${c.align || 'center'};${font(c, 800)};font-size:${b.h * .62}px;color:${c.color || '#fff'};` +
        (c.fill ? `background:${c.fill};border-radius:${b.h * .15}px;` : c.stroke ? `-webkit-text-stroke:${b.h * .09}px ${c.stroke};paint-order:stroke fill;text-shadow:0 ${b.h * .06}px 0 ${c.stroke};` : `text-shadow:0 3px 10px rgba(0,0,0,.7);`), c.text);
      box.style.width = 'auto'; box.style.padding = `0 ${b.h * .3}px`; if (c.align !== 'left') box.style.left = (b.x + b.w / 2) + 'px'; box.dataset.cx = c.align !== 'left' ? '1' : '';
      // fit the font size to the box width (shrink long lines)
      let fs = b.h * .62; while (box.scrollWidth > b.w && fs > 12) { fs -= 2; box.style.fontSize = fs + 'px'; } return [{ box }]; },
    seek(c, [{ box }], t) { const u = ease(clamp((t - (c.t0 ?? .1)) / .18)); box.style.opacity = u; const k = c.pop ? (u < 1 ? .6 + .55 * back(clamp((t - (c.t0 ?? .1)) / .2)) : 1) : 1; box.style.transform = `${box.dataset.cx ? 'translateX(-50%) ' : ''}translateY(${c.pop ? 0 : (1 - u) * 16}px) scale(${k})`; }
  };

  // Word as spoken (common): words light up one at a time in sync with the voice word timings (words:[{w,t}])
  FX['말하는 대로 단어'] = {
    mount(c, root) { const box = el(root, at(c) + `;transform:translate(-50%,-50%);${font(c, 800)};color:${c.dim || 'rgba(255,255,255,.45)'};text-shadow:0 3px 10px rgba(0,0,0,.5)`);
      const ws = (c.words || []).map((w, i) => { const s = document.createElement('span'); s.textContent = w.w + (i < c.words.length - 1 ? ' ' : ''); s.style.cssText = 'display:inline-block;white-space:pre;transition:none'; box.appendChild(s); return { s, t: w.t }; }); return [{ box, ws }]; },
    seek(c, [{ ws }], t) { ws.forEach(({ s, t: wt }, i) => { const on = t >= wt, cur = on && (i === ws.length - 1 || t < ws[i + 1].t), k = cur ? 1 + .12 * (1 - ease(clamp((t - wt) / .15))) : 1;
      s.style.color = on ? (c.color || '#FFE14D') : ''; s.style.transform = `scale(${k})`; }); }
  };

  let list = [];
  window.CAPS = {
    mount(S) {
      if (!S.caps) return;
      // Load the web fonts the effects use (the pairing font list). Default fonts per effect are included too.
      const want = new Set(S.caps.map(c => c.font || (c.fx === '먹 번짐' ? '마루 부리' : null)).filter(Boolean));
      (window.PAIRING_FONTS || []).forEach(f => { if (want.has(f.name) || want.has(f.family)) { const st = document.createElement('style'); st.textContent = f.css; document.head.appendChild(st); (window.__sheets = window.__sheets || []).push(document.fonts.load(`700 40px '${f.family}'`, '가A1').catch(() => null)); } });
      const famOf = n => { const f = (window.PAIRING_FONTS || []).find(x => x.name === n); return f ? f.family : n; };
      S.caps.forEach(c => { const n = c.font || (c.fx === '먹 번짐' ? '마루 부리' : null); if (n) c.font = famOf(n); });
      const root = document.createElement('div');
      root.style.cssText = `position:absolute;left:0;top:0;width:${window.STAGE_W || 1080}px;height:${window.STAGE_H || 1920}px;z-index:6;pointer-events:none`;
      document.body.appendChild(root);
      list = S.caps.map(c => { const f = FX[c.fx]; if (!f) { console.error('⛔ Unknown effect name: ' + c.fx + ' (available: ' + Object.keys(FX).join(', ') + ')'); return null; } return { c, f, parts: f.mount(c, root) }; }).filter(Boolean);
    },
    seek(t) { list.forEach(({ c, f, parts }) => { const on = t >= (c.t0 ?? 0) - 1 && t < (c.t1 ?? 1e9); parts.forEach(p => (p.box || p.el).style.visibility = on ? 'visible' : 'hidden'); f.seek(c, parts, t); }); },
    names: () => Object.keys(FX)
  };
})();
