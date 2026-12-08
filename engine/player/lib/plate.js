// Picture layer (plate): the background pictures and graphic overlays under the captions.
// SPEC.plate = {
//   pic:   { src, zoom:[1,1.08], pan:[[.5,.5],[.5,.5]], dim:0~1, gray:true, frame:{x,y,w,h,border,pad} },  // cover crop + push in/move
//   paper: { color:'#2a2a2a' },                                                                      // paper background (instead of pic)
//   over:  [ { type:'bubble'|'tag'|'headline'|'corner', text, x, y, size, color, bg, t0, t1, pop:true }, ... ]
// }
// ponytail: all motion is a function of t. No CSS animation, because frame-by-frame capture needs seek(t) to be deterministic.
(function () {
  const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
  const lerp = (a, b, u) => a + (b - a) * u;
  // pop: kit.py pop() = 0.18s ease-out overshoot, scale 0.6 → 1.08 → 1
  const pop = (t, t0, d = 0.18) => { const u = (t - t0) / d; if (u <= 0) return 0; if (u >= 1.6) return 1; return u < 1 ? lerp(0.6, 1.08, ease(u)) : lerp(1.08, 1, (u - 1) / 0.6); };
  let S, root, img, items = [];

  function mount(spec) {
    S = spec; const P = S.plate; if (!P) return;
    const W = window.STAGE_W || 1080, H = window.STAGE_H || 1920;
    root = document.createElement('div');
    root.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;z-index:1`;
    if (P.paper && P.paper.flat) root.style.background = P.paper.color;   // flat page (white-page layout)
    else if (P.paper) {
      // paper background: base color + grain texture + soft vignette
      root.style.background = `radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,.4)), ${P.paper.color || '#2b2b2b'}`;
      const gr = document.createElement('div'); gr.style.cssText = 'position:absolute;inset:0;background:url(assets/grain_2px.png);opacity:.12;mix-blend-mode:overlay'; root.appendChild(gr);
    }
    if (P.pic) {
      const F = P.pic.frame, box = F ? { x: F.x, y: F.y, w: F.w, h: F.h } : { x: 0, y: 0, w: W, h: H };
      const wrap = document.createElement('div');
      wrap.style.cssText = `position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;overflow:hidden` +
        (F && F.border !== 0 ? `;border:${F.border ?? 5}px solid ${F.color || '#fafafa'};box-shadow:0 12px 40px rgba(0,0,0,.55)` : '');
      img = document.createElement('img'); img.src = P.pic.src;
      img.style.cssText = `width:100%;height:100%;object-fit:cover;transform-origin:50% 50%;will-change:transform;` +
        `filter:${P.pic.gray ? 'grayscale(1) ' : ''}brightness(${1 - (P.pic.dim || 0)})`;
      wrap.appendChild(img); root.appendChild(wrap);
    }
    (P.over || []).forEach(o => {
      const el = document.createElement('div'), sz = o.size || 56;
      const base = `position:absolute;white-space:pre;font-weight:900;font-family:${o.font ? `'${o.font}'` : `'Pretendard','Apple SD Gothic Neo',sans-serif`};font-size:${sz}px;line-height:1.2;`;
      if (o.type === 'bubble') el.style.cssText = base + `color:${o.color || '#141414'};background:${o.bg || '#fff'};padding:${sz * .45}px ${sz * .7}px;border-radius:${sz * .9}px;border:4px solid ${o.line || '#141414'};`;
      else if (o.type === 'tag') el.style.cssText = base + `color:${o.color || '#fff'};background:${o.bg || '#0a0a0a'};padding:${sz * .4}px ${sz * .7}px;`;
      else if (o.type === 'headline') el.style.cssText = base + `color:${o.color || '#fff'};background:${o.bg || '#c8102e'};padding:${sz * .2}px ${sz * .5}px;font-size:${sz}px;`;
      else if (o.type === 'title') el.style.cssText = base + `color:${o.color || '#111'};${o.bg ? `background:${o.bg};padding:${sz * .08}px ${sz * .3}px;` : ''}text-align:center;letter-spacing:-0.03em;`;   // page title band (static)
      else el.style.cssText = base + `color:${o.color || '#fff'};text-shadow:0 3px 10px rgba(0,0,0,.7);`; // corner
      el.textContent = o.text;
      if (o.type === 'bubble') { const tail = document.createElement('div'); tail.style.cssText = `position:absolute;left:${sz}px;bottom:${-sz * .5}px;width:0;height:0;border:${sz * .3}px solid transparent;border-top:${sz * .5}px solid ${o.line || '#141414'};`; el.appendChild(tail); }
      const anchor = o.type === 'corner' ? 'translate(0,0)' : 'translate(-50%,-50%)';
      el.style.left = (o.x ?? (o.type === 'corner' ? 40 : W / 2)) + 'px'; el.style.top = (o.y ?? (o.type === 'corner' ? 40 : H / 2)) + 'px';
      el.dataset.anchor = anchor; root.appendChild(el); items.push({ o, el });
    });
    document.body.prepend(root);
  }

  function seek(t) {
    if (!root) return; const P = S.plate, dur = S.dur || 3;
    if (img) {
      const u = ease(Math.min(1, t / dur)) , z = P.pic.zoom || [1, 1.06], pn = P.pic.pan || [[.5, .5], [.5, .5]];
      const s = lerp(z[0], z[1], u), cx = lerp(pn[0][0], pn[1][0], u), cy = lerp(pn[0][1], pn[1][1], u);
      // object position: scale with (cx,cy) as the center of the frame. Shift the overflow by the scale factor.
      img.style.transform = `translate(${(0.5 - cx) * (s - 1) * 100}%,${(0.5 - cy) * (s - 1) * 100}%) scale(${s})`;
    }
    items.forEach(({ o, el }) => {
      const t0 = o.t0 ?? 0, t1 = o.t1 ?? 1e9, on = t >= t0 && t < t1;
      const k = !on ? 0 : o.pop === false ? 1 : pop(t, t0);
      el.style.opacity = on ? Math.min(1, k * 1.6) : 0;
      el.style.transform = `${el.dataset.anchor} scale(${k || 0.001})`;
    });
  }
  window.PLATE = { mount, seek };
})();
