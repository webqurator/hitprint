// hitprint caption engine

// hitprint caption engine
// 글꼴 준비: cards.js에서 window.FONT_CSS(@font-face 문자열, scripts/font_css.py가 만듦)·window.FONTS(역할별 CSS)를 받는다. window.KIT = 어도비 웹 프로젝트 키트 ID(선택).
(function(d){ if(window.FONT_CSS){ const st=d.createElement('style'); st.textContent=window.FONT_CSS; d.head.appendChild(st); }
 const kit=window.KIT||''; if(!kit){ d.documentElement.className+=' wf-active'; return; }
 var config={kitId:kit,scriptTimeout:3000,async:true},h=d.documentElement,t=setTimeout(function(){h.className=h.className.replace(/\bwf-loading\b/g,"")+" wf-inactive";},config.scriptTimeout),tk=d.createElement("script"),f=false,s=d.getElementsByTagName("script")[0],a;h.className+=" wf-loading";tk.src='https://use.typekit.net/'+config.kitId+'.js';tk.async=true;tk.onload=tk.onreadystatechange=function(){a=this.readyState;if(f||a&&a!="complete"&&a!="loaded")return;f=true;clearTimeout(t);try{Typekit.load(config)}catch(e){}};s.parentNode.insertBefore(tk,s)})(document);

// 타이포 모션 엔진: cards.json(window.CARDS)을 읽어 요소를 만들고 seek(t)로 프레임을 그린다.
// 이징 = 3곡선 · 텍스트는 scale 금지(y 이동만) · 착지 바운스는 point 요소 옵션
function bez(x1,y1,x2,y2){ return function(x){ if(x<=0) return 0; if(x>=1) return 1; let lo=0,hi=1,t=x; for(let i=0;i<40;i++){ t=(lo+hi)/2; const cx=3*x1*t*(1-t)*(1-t)+3*x2*t*t*(1-t)+t*t*t; if(cx<x) lo=t; else hi=t; } return 3*y1*t*(1-t)*(1-t)+3*y2*t*t*(1-t)+t*t*t; }; }
const EIN=bez(0,0,0,1), EMOVE=bez(0.65,0,0.35,1), EOUT=bez(0.55,0,0.9,0.45);
function landSq(t,k){ k=k||1; const K=[[0,1,1,0],[0.10,1+0.075*k,1-0.086*k,0.03*k],[0.27,1-0.04*k,1+0.025*k,-0.015*k],[0.40,1,1,0]]; if(t<=0||t>=0.4) return [1,1,0]; for(let i=0;i<3;i++){ const a=K[i], b=K[i+1]; if(t<=b[0]){ const u=EMOVE((t-a[0])/(b[0]-a[0])); return [a[1]+(b[1]-a[1])*u, a[2]+(b[2]-a[2])*u, a[3]+(b[3]-a[3])*u]; } } return [1,1,0]; }
const KEYB=bez(0.3333,0,0.8333,0.8333), DROP=bez(0.1667,0,0,1);   // KEYB = 에펙 첫 키 Easy Ease Out(33.33%) + 도착 선형 · DROP = 위에서 내려오는 줄
// 스케일 바운스(아누아 에펙 원문): 글자 정중앙 앵커, 스케일 0→100% N프레임 + Inertial Bounce 익스프레션을 스케일에
//   value + v·amp·sin(freq·t·2π)/exp(decay·t), v = 도착 키 직전(프레임/10) 속도 · 기본 amp .025 / freq 2.0 / decay 3.0
const BOUNCE=Object.assign({amp:0.025,freq:2.0,decay:3.0},window.BOUNCE||{});
const FPS=window.FPS||30;
// 드롭 바운스 = 에펙 드롭 익스프레션(위에서 바닥으로 떨어뜨린 포지션 키에 거는 식) 그대로: e .7(탄성) · g 5000(중력 px/s²) · nMax 9(최대 튀는 횟수)
//   바닥에 닿기 직전 속도(velocityAtTime(key−.001))를 거꾸로 × e로 튕기고, 한 번 튈 때마다 높이·시간이 e배로 줄며 포물선 vl·t − g·t²/2
const DROPB=Object.assign({e:0.7,g:5000,nMax:9},window.DROPB||{});
function dropBounceY(d,dy,dur,curve){   // d = 낙하 시작 뒤 시간, dy = 시작 높이(음수 = 위), dur = 낙하 키 길이 → 지금 y(0 = 바닥, 음수 = 위)
  const C=curve||(x=>x); if(d<=0) return dy; if(d<dur) return dy*(1-C(d/dur));
  const h=0.001, vArr=Math.abs(dy*(C(1)-C((dur-h)/dur))/h); let vl=vArr*DROPB.e, seg=2*vl/DROPB.g, tCur=0, tNext=seg, nb=1; const t=d-dur;
  while(tNext<t && nb<=DROPB.nMax){ vl*=DROPB.e; seg*=DROPB.e; tCur=tNext; tNext+=seg; nb++; }
  if(nb<=DROPB.nMax){ const dl=t-tCur; return -(dl*(vl-DROPB.g*dl/2)); } return 0; }   // 렌더 프레임 속도. 바운스 frames는 에펙 24fps 기준 프레임 수(시간으로 환산해서 어느 fps든 같은 길이)
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const rgba=c=>{ if(c[0]==='#') return [...hex(c),1]; const m=c.match(/[\d.]+/g).map(Number); return [m[0],m[1],m[2],m[3]??1]; };   // 색 입히기: 투명도 있는 색(rgba)도 받음
function scaleAt(dd,frames){ const T=frames/24; if(dd<=0) return 0; if(dd<T) return KEYB(dd/T);
  const u=dd-T, x0=1-(1/240)/T, v=(KEYB(x0+1e-4)-KEYB(x0-1e-4))/2e-4/T; return 1+v*BOUNCE.amp*Math.sin(BOUNCE.freq*u*2*Math.PI)/Math.exp(BOUNCE.decay*u); }
const seg=(t,a,d)=>Math.min(1,Math.max(0,(t-a)/d)); const px=v=>Math.round(v);
const FONTS=Object.assign({H:'font-family:sans-serif;font-weight:800;letter-spacing:-0.03em',B:'font-family:sans-serif;font-weight:700;letter-spacing:-0.03em',L:'font-family:sans-serif;font-weight:300'},window.FONTS||{});
// 명조·세리프 글꼴인지(파도타기·까딱까딱 금지용): CSS의 첫 글꼴 이름으로 판단
const SERIF_FAM=new Set(['마루 부리','나눔명조','고운바탕','부크크 명조','조선일보명조체','우아한 세리프','MaruBuri','Grace','Gloock','Fraunces','Bodoni','Cormorant','Playfair','Abril','Instrument Serif','DM Serif Display','Young Serif','Bodoni Moda','Cormorant Garamond','Libre Caslon Display','Playfair Display','Abril Fatface','Lora']);
function serifFam(css){ const m=/font-family:\s*'?([^',;]+)/.exec(css||''); if(!m) return false; const f=m[1].trim(); return SERIF_FAM.has(f)||(/명조|부리|바탕|세리프|Myeongjo|Batang|Serif/i.test(f)&&!/sans/i.test(f)); }
const ELS=[];
// 글자 채우기: text = 문자열 또는 조각 배열 [{t, c(색), k(크기 배수), dy, grad:[위,아래], gradH:[왼,…,오른]}]
function fill(node,e){
  const segs=Array.isArray(e.text)?e.text:[{t:e.text}]; let ci=0;
  const FXW=e.fx==='slide'||e.fx==='flicker'||e.fx==='ticktock', FXC=e.fx==='wave'||e.fx==='sway'||e.fx==='shiver'||e.fx==='heartbeat'||e.fx==='tilt'||e.fx==='hop'||e.fx==='droop'||e.fx==='dash'||e.fx==='manga'||e.fx==='neonFlicker'||e.fx==='type'||e.fx==='typeMove'||e.fx==='random'||e.fx==='bounceChars'||e.fx==='dropChars'||e.fx==='pop3d'||e.fx==='stretch'||e.fx==='kkk'||e.fx==='shine';
  for(const g of segs){ const chars=FXW?g.t.split(/(\s+)/).filter(x=>x.length):FXC?[...g.t]:(e.rhythm&&!g.chip)?[...g.t]:[g.t];
    for(const ch of chars){ if(FXW&&!ch.trim()){ node.appendChild(document.createTextNode(ch)); continue; }
      const sp=document.createElement('span'); sp.textContent=ch; sp.style.position='relative'; if(FXW){ sp.dataset.w='1'; sp.style.display='inline-block'; } if(FXC){ sp.dataset.c='1'; sp.style.whiteSpace='pre'; }
      if(g.f) sp.style.cssText+=FONTS[g.f]+';'; if(g.k) sp.style.fontSize=g.k+'em'; if(g.lh!==undefined) sp.style.lineHeight=String(g.lh); if(g.flt) sp.style.filter=g.flt;
      if(g.chip){ sp.dataset.cbox='1'; if(g.fit) sp.dataset.fit=g.fit.join(','); if(g.grp) sp.dataset.grp=g.grp; Object.assign(sp.style,{display:'inline-block',background:g.chip,color:g.c||e.color,padding:g.cp||'0.07em 0.2em 0.03em',borderRadius:(typeof g.r==='string'?g.r:g.r!==undefined?g.r+'px':'0.16em'),margin:'0 0.06em',lineHeight:'1.1'}); if(g.bd) sp.style.border=g.bd; if(g.bs) sp.style.boxShadow=g.bs; if(g.bd||g.bs||typeof g.r==='string') sp.dataset.bar='1';
        if(e.chipWipe){ sp.textContent=''; if(segs.every(x=>x.chip)) sp.style.overflow='hidden';   /* 칩과 보통 글자가 섞인 줄은 overflow를 열어 둬야 칩 글자가 줄 기준선에 맞음(숨김이면 기준선 = 칩 아래 끝). 가리기는 clip-path가 함 */ sp.style.verticalAlign='baseline'; const inn=document.createElement('span'); inn.textContent=ch; inn.style.display='inline-block'; sp.appendChild(inn); sp.dataset.chip='1'; }   // 아누아 칩: 너비 와이프 + 글자 상승
        node.appendChild(sp); continue; }
      const dy=(g.dy||0)+(e.rhythm&&ch.trim()?e.rhythm[ci++%e.rhythm.length]:0); if(dy) sp.style.top=dy+'px';
      const gr=g.grad||e.grad, col=g.c||e.color;
      const gh=g.gradH||e.gradH;
      if(gh){ sp.style.background=`linear-gradient(90deg,${gh.join(',')})`; sp.style.webkitBackgroundClip='text'; sp.style.color='transparent'; }
      else if(gr){ sp.style.background=`linear-gradient(180deg,${gr[0]},${gr[1]})`; sp.style.webkitBackgroundClip='text'; sp.style.color='transparent'; } else sp.style.color=col;
      { const LK=lookOf(g.look?g:e); if(LK){ if(/gradient\(/.test(LK.fill||'')) sp.style.background=''; lookSpan(sp,LK,(e.size||100)*(g.k||1),ch); if(g.c&&!g.look&&!/gradient\(/.test(LK.fill||'')) sp.style.color=g.c; } }
      node.appendChild(sp); } }
  if(e.fx==='type'){ const cu=document.createElement('span'); cu.textContent='|'; cu.dataset.cursor='1'; cu.style.cssText='position:relative;font-weight:300;margin-left:0.04em;color:'+(e.cursorColor||e.color||'#fff'); node.appendChild(cu); }
  if(e.glow||lookOf(e)) node.style.filter=glowCss(e).trim();
}
//   look = 이름(아래 LOOKS) 또는 { fill: 색|CSS 그라데이션, ring:[{c,w}], glow:[{c,r,y}] }. w·r·y = 글자 크기 배수(em)
//   ring = 글자 둘레 둥근 테두리(안쪽부터 여러 겹, 모서리 둥글게 = 그림자 원형 팽창) · glow = 둘레 번짐(여러 겹) · fill = 글자 채움(그라데이션 OK)
//   자막바(상자)는 칩 조각에 bd(테두리)·bs(상자 그림자·번짐)·r(모서리, '50%'면 타원)를 줘요
const LOOKS={
  '하얀 빛':     { fill:'#FFFFFF', ring:[{c:'rgba(24,24,30,.9)',w:0.018}], glow:[{c:'rgba(255,255,255,.9)',r:0.08},{c:'rgba(255,255,255,.85)',r:0.3}] },
  '자홍 빛': { fill:'#FFF7FC', ring:[{c:'rgba(70,6,46,.9)',w:0.018}], glow:[{c:'rgba(214,36,150,.7)',r:0.08},{c:'rgba(200,30,140,.9)',r:0.28}], xstar:{g:'rgba(255,110,205,.95)'} },
  '주황 네온':     { fill:'linear-gradient(180deg,#FFF6E6 22%,#FFB46B 80%)', ring:[{c:'#FF6A12',w:0.045}], glow:[{c:'rgba(255,110,20,.95)',r:0.05},{c:'rgba(255,90,10,.6)',r:0.09}] },
  '분홍 네온':     { fill:'linear-gradient(180deg,#FFF1F8 22%,#FF8FCB 80%)', ring:[{c:'#F2369F',w:0.045}], glow:[{c:'rgba(255,70,175,.95)',r:0.05},{c:'rgba(255,50,160,.6)',r:0.09}] },
  '파란 빛':   { fill:'#FFFFFF', ring:[{c:'rgba(6,18,60,.9)',w:0.018}], glow:[{c:'rgba(70,130,255,.95)',r:0.05},{c:'rgba(40,100,255,.85)',r:0.16}], xstar:{g:'rgba(110,170,255,.95)'} },
  '메탈':          { fill:'linear-gradient(180deg,#FFFFFF 16%,#D7DADF 44%,#8E939B 52%,#C9CCD2 66%,#F4F5F7 86%)', ring:[{c:'#24272D',w:0.02}], glow:[{c:'rgba(255,255,255,.7)',r:0.1}] },
  '석양': { fill:'linear-gradient(180deg,#FFE65C 24%,#FF7B2E 82%)', ring:[{c:'rgba(46,18,0,.85)',w:0.018}] },
  '오로라': { fill:'linear-gradient(90deg,#9B86FF 0%,#58C6FF 50%,#A6F07C 100%)', ring:[{c:'rgba(16,18,40,.85)',w:0.018}], glow:[{c:'rgba(150,170,255,.5)',r:0.12}] },
  '사이다': { fill:'linear-gradient(180deg,#FFFFFF 24%,#8FD8FF 82%)', ring:[{c:'#1B4F8A',w:0.03}] },
  '솜사탕': { fill:'linear-gradient(90deg,#FF7EC8 0%,#FFA66B 32%,#FFE45A 62%,#6EF0C2 100%)', ring:[{c:'#FFFFFF',w:0.035}], glow:[{c:'rgba(255,190,120,.55)',r:0.12}] },
  '무지개':    { fill:'linear-gradient(90deg,#FF8AD8 0%,#FFC86B 28%,#FFF27A 52%,#8EF59B 76%,#7FD8FF 100%)', ring:[{c:'#3B2160',w:0.02},{c:'#FFFFFF',w:0.032}] },
  '주황 딱지':   { fill:'#FFFFFF', ring:[{c:'#FF7A1A',w:0.075}] },
  '노랑 딱지':   { fill:'#FFE14D', ring:[{c:'#15151A',w:0.05},{c:'#FFFFFF',w:0.035}] },
  '두 겹 테두리':   { fill:'#FFFFFF', ring:[{c:'#15151A',w:0.04},{c:'#8CCBFF',w:0.05}] },
  '보라 딱지':   { fill:'#FFFFFF', ring:[{c:'#15151A',w:0.03},{c:'#8C6CFF',w:0.06}] },
  //   ext = 입체 그림자 { c 색, x 오른쪽, y 아래 } (글자 크기 배수). 강조어는 위→아래 그라데이션(밝은 위·짙은 아래)
  '방송 흰':   { fill:'#FFFFFF', ring:[{c:'#15151B',w:0.024}], ext:{c:'#15151B',x:0.012,y:0.05} },
  '방송 노랑': { fill:'linear-gradient(180deg,#FFF7A8 6%,#FFE23C 46%,#FFB01C 96%)', ring:[{c:'#15151B',w:0.024}], ext:{c:'#15151B',x:0.012,y:0.05} },
  '방송 보라': { fill:'linear-gradient(180deg,#EFE4FF 6%,#BE9BFF 48%,#8656F2 96%)', ring:[{c:'#15151B',w:0.024}], ext:{c:'#15151B',x:0.012,y:0.05} },
  '방송 연두': { fill:'linear-gradient(180deg,#F6FFB0 6%,#D2F53E 50%,#9FD81C 96%)', ring:[{c:'#15151B',w:0.024}], ext:{c:'#15151B',x:0.012,y:0.05} },
  '방송 하늘': { fill:'linear-gradient(180deg,#F2FBFF 6%,#8FD6FF 50%,#3C97EE 96%)', ring:[{c:'#0D2B52',w:0.026}], ext:{c:'#0D2B52',x:0.012,y:0.05} },
  '방송 분홍': { fill:'linear-gradient(180deg,#FFE9F5 6%,#FF96CC 46%,#EE3D93 96%)', ring:[{c:'#FFFFFF',w:0.022},{c:'#7E0C4C',w:0.026}], ext:{c:'#5A0835',x:0.012,y:0.05} },
  '방송 빨강': { fill:'#FF2E2E', ring:[{c:'#FFFFFF',w:0.02},{c:'#2A0808',w:0.024}], ext:{c:'#2A0808',x:0.012,y:0.05} },
  '천사 날개': { fill:'linear-gradient(180deg,#FFFFFF 38%,#DDF2FF 100%)', ring:[{c:'#8CCBF2',w:0.012}], ext:{c:'#62B8EE',x:0,y:0.05}, glow:[{c:'rgba(110,195,255,.95)',r:0.06},{c:'rgba(90,180,255,.85)',r:0.2}] },
  '한숨 김': { fill:'linear-gradient(180deg,#FFFFFF 18%,#ECEDF1 52%,#C4C7CF 100%)', ring:[{c:'#22232E',w:0.016}], ext:{c:'#15151B',x:0.02,y:0.035}, glow:[{c:'rgba(70,120,230,.85)',r:0.14},{c:'rgba(80,130,235,.75)',r:0.34}] },
  '따옴표':   { fill:'#FFFFFF', glow:[{c:'rgba(0,0,0,.5)',r:0.05,y:0.025},{c:'rgba(0,0,0,.3)',r:0.16}] },
  '하트 뿅': { fill:'#FFFFFF', glow:[{c:'rgba(255,80,150,.95)',r:0.05},{c:'rgba(235,55,125,.85)',r:0.2},{c:'rgba(220,50,120,.55)',r:0.45}] },
  'ㅋㅋ 폭발':   { fill:'linear-gradient(#FF8A3D,#FF8A3D)', ring:[{c:'#FFFFFF',w:0.07}], glow:[{c:'rgba(0,0,0,.35)',r:0.04,y:0.03}] },
  '공포':      { fill:`url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .25  0 0 0 0 .22  0 0 0 0 .24  0 0 0 -1.6 1.05'/></filter><rect width='240' height='240' filter='url(%23g)'/></svg>") 0 0/240px 240px, linear-gradient(180deg,#FFFFFF 8%,#E4E1E2 48%,#A8A2A6 100%)`, glow:[{c:'rgba(0,0,0,.65)',r:0.04,y:0.03},{c:'rgba(8,16,36,.75)',r:0.22}] },
  '불맛':    { fill:'linear-gradient(180deg,#FF6A3D 4%,#F21B12 46%,#B00606 96%)', ring:[{c:'#FFE7D6',w:0.016},{c:'#1C0202',w:0.05}], ext:{c:'#1C0202',x:0.014,y:0.055} },
  '방송 금빛': { fill:'linear-gradient(180deg,#FFF8D6 4%,#FFE27A 24%,#D8981E 50%,#FFD966 66%,#A4670B 98%)', ring:[{c:'#2D1903',w:0.026}], ext:{c:'#1D1002',x:0.012,y:0.05}, glow:[{c:'rgba(255,196,70,.45)',r:0.14}] },
};
function lookOf(e){ const L=e&&e.look; if(!L) return null; return typeof L==='string'?(LOOKS[L]||(console.warn('⛔ 없는 룩 이름:',L),null)):L; }
function lookPad(e){ const L=lookOf(e), S=e.size||100; if(!L) return 0; const rw=(L.ring||[]).reduce((a,r)=>a+r.w,0), gr=Math.max(0,...(L.glow||[]).map(g=>g.r*2.2+Math.abs(g.y||0))), ex=L.ext?(L.ext.y+Math.abs(L.ext.x||0)):0; return Math.ceil((rw+gr+ex)*S)+6; }
// 둥근 테두리 = 글자를 둘레 여러 방향으로 옮긴 그림자(반지름 1.4px 간격, 방향 1.2px 간격) — 테두리 선(text-stroke)은 모서리가 뾰족해져서 안 씀
function ringShadow(rings,S){ const out=[]; let prev=0;
  for(const r of rings){ const R=prev+r.w*S; for(let rho=R; rho>Math.max(prev,0.3)-1e-6; rho-=1.4){ const n=Math.max(8,Math.ceil(2*Math.PI*rho/1.2)); for(let i=0;i<n;i++){ const a=2*Math.PI*i/n; out.push(`${(rho*Math.cos(a)).toFixed(2)}px ${(rho*Math.sin(a)).toFixed(2)}px 0 ${r.c}`); } } prev=R; }
  return out.join(','); }
let LOOK_N=0, LOOK_ST=null;
function lookSpan(sp,L,S,ch){ const grad=/gradient\(/.test(L.fill||'');
  if(!(L.ring&&L.ring.length) && !grad){ if(L.fill) sp.style.color=L.fill; return; }
  const id='lk'+(++LOOK_N); sp.classList.add(id); sp.dataset.t=ch; sp.style.display='inline-block'; sp.style.isolation='isolate'; sp.style.whiteSpace='pre';
  const base=`content:attr(data-t);position:absolute;left:0;top:0;padding:inherit;white-space:pre;pointer-events:none;`;
  let css='';
  //   → 테두리 층(::before) text-shadow에 같이 그림: 바깥 테두리 둘레 점들을 1px씩 아래(·오른쪽)로 n번 옮긴 그림자(글자 안티에일리어싱 그대로)
  let extSh=''; if(L.ext){ const E=L.ext, D=E.y*S, n=Math.max(2,Math.ceil(D/0.33)), dy=D/n, ux=(E.x||0)*S/n, R=(L.ring||[]).reduce((a,r)=>a+r.w,0)*S, m=Math.max(8,Math.ceil(2*Math.PI*Math.max(R,0.5)/1.5)), o=[];   // 1px씩 쌓으면 곡선 모서리마다 1px 턱(계단) → 0.33px 간격 + 0.45px 흐림
    for(let k=1;k<=n;k++){ if(R<0.5){ o.push(`${(k*ux).toFixed(2)}px ${(k*dy).toFixed(2)}px 0.45px ${E.c}`); continue; } for(let i=0;i<m;i++){ const a=2*Math.PI*i/m; o.push(`${(R*Math.cos(a)+k*ux).toFixed(2)}px ${(R*Math.sin(a)+k*dy).toFixed(2)}px 0.45px ${E.c}`); } } extSh=o.join(','); }
  if((L.ring&&L.ring.length)||extSh){ const rc=(L.ring&&L.ring.length)?L.ring[0].c:L.ext.c, rs=(L.ring&&L.ring.length)?ringShadow(L.ring,S):''; css+=`.${id}::before{${base}z-index:-1;color:${rc};-webkit-text-fill-color:${rc};text-shadow:${[rs,extSh].filter(Boolean).join(',')}}`; }
  if(grad){ sp.style.color='transparent'; sp.dataset.lkg='1'; sp.style.setProperty('--lkbg',L.fill);
    // → 칠하는 상자를 위아래 .45em씩 넓히고(border+top 보정), 넓힌 곳은 그라데이션 첫 색·끝 색으로 채움
    const cs=(L.fill.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g)||['#fff']), c0=cs[0], c1=cs[cs.length-1];
    css+=`.${id}::after{${base}top:-.45em;border-top:.45em solid transparent;border-bottom:.45em solid transparent;border-right:.25em solid transparent;z-index:1;color:transparent;-webkit-text-fill-color:transparent;background:var(--lkbg) var(--lkbp,0 0)/var(--lkbs,100% 100%) no-repeat padding-box,var(--lkbg) 0 0/100% 100% no-repeat border-box,linear-gradient(180deg,${c0} 50%,${c1} 50%) 0 0/100% 100% no-repeat border-box;-webkit-background-clip:text;background-clip:text}`; }
  else sp.style.color=L.fill||sp.style.color;
  // (입체 그림자는 위 ::before text-shadow로 옮김 — filter 사슬은 가장자리를 깨뜨림)
  if(!LOOK_ST){ LOOK_ST=document.createElement('style'); document.head.appendChild(LOOK_ST); } LOOK_ST.textContent+=css+'\n'; }
function build(cards){
  cards.forEach(c=>{ for(const k of ['in','out']){ const f=c[k]*FPS, r=Math.round(f); if(isFinite(f) && Math.abs(f-r)<0.03) c[k]=r/FPS; } });
  for(const c of cards){ for(const e of c.items){
    if((e.fx==='wave'||e.fx==='ticktock')&&serifFam(FONTS[e.font||'H'])){ console.warn(`⛔ ${e.fx==='wave'?'파도타기':'까딱까딱'}는 명조·세리프 글꼴에 쓰지 않아요 → 효과 없이 나와요`); e.fx=null; }
    const it={...e, card:c};
    if(e.kind==='circle'){ const m=document.createElement('div'); m.className='mask'; m.style.cssText+=`left:${e.x-10}px;top:${e.y-40}px;width:${e.d+20}px;height:${e.d+80}px`;
      const c=document.createElement('div'); c.className='t'; c.style.cssText+=`left:10px;top:40px;width:${e.d}px;height:${e.d}px;border-radius:50%;background:${e.bg};display:flex;flex-direction:column;align-items:center;justify-content:center;white-space:nowrap`;
      for(const ln of e.lines){ const d=document.createElement('div'); d.style.cssText=`${FONTS[ln.font||'H']};font-size:${ln.size}px;color:${ln.color||e.color};line-height:1.05`; d.textContent=ln.t; c.appendChild(d); }
      m.appendChild(c); document.body.appendChild(m); it.node=c; it.mnode=m; it.size=e.d*0.8; it.mh=e.d+40; }
    else if(e.kind==='img'){ const m=document.createElement('div'); m.className='mask'; m.style.cssText+=`left:${e.x}px;top:${e.y-40}px;width:${e.w}px;height:${e.h+80}px`; const im=document.createElement('img'); im.src=e.src; im.className='t'; im.style.cssText+=`top:40px;width:${e.w}px`; m.appendChild(im); document.body.appendChild(m); it.node=im; it.mnode=m; if(e.pop==='scale'||e.pop==='ae'){ m.style.overflow='visible'; im.style.transformOrigin=e.origin||'50% 50%'; } /* 에펙 바운스 이미지도 매트를 연다: 확대 순간이 매트 좌우에 잘렸음(, 오니스트 Shine) */ if(e.pop==='ae'||e.anim==='soft'||e.anim==='fade'||e.anim==='appear'){ m.style.overflow='visible'; im.style.transformOrigin=e.origin||'50% 50%'; } }
    else if(e.kind==='box'){ const b=document.createElement('div'); b.className='box'; b.style.cssText+=`left:${e.x}px;top:${e.y}px;height:${e.h}px;background:${e.bg}`; document.body.appendChild(b); it.bnode=b;
      const m=document.createElement('div'); m.className='mask'; m.style.cssText+=`left:${e.x}px;top:${e.y}px;width:1000px;height:${e.h}px`; const s=document.createElement('div'); s.className='t'; s.style.cssText+=`${FONTS[e.font||'H']};font-size:${e.size}px;left:${e.padx||14}px;top:${(e.h-e.size)/2+1+(e.ty||0)}px`; fill(s,e); if(e.r) b.style.borderRadius=e.r+'px'; m.appendChild(s); document.body.appendChild(m); it.node=s; it.mnode=m; }
    else { const m=document.createElement('div'); m.className='mask'; const pad=e.pad!==undefined?e.pad:Math.max(lookPad(e),(e.bounce?40:(e.glow||e.anim==='wipe'?30:4))); m.style.cssText+=`left:${e.x-10}px;top:${e.y-pad}px;width:${(window.STAGE_W||1080)-40}px;height:${e.size*1.25+pad*2}px`; const s=document.createElement('div'); s.className='t'; if(e.id) s.id=e.id; s.style.cssText+=`${FONTS[e.font||'H']};font-size:${e.size}px;left:10px;top:${pad}px`; fill(s,e); if(e.anim==='wipe') it.mask=m; m.appendChild(s); document.body.appendChild(m); it.node=s; it.mnode=m; it.pad=pad; it.mh=e.size*1.25+pad; }
    if(it.mnode && (e.anim==='fade'||e.anim==='appear'||e.anim==='soft'||e.anim==='sub')) it.mnode.style.overflow='visible';
    if(it.speed && it.speed!==1){ const a0=c.in+(e.delay||0); it._cs=Object.assign({},c,{out:a0+(c.out-a0)*it.speed}); }   // 효과 속도 배수(영상 자막 pace fast): 움직임만 빨라지고 사라지는 시각은 그대로
    ELS.push(it); } }
}

//    전부 글자 상자(N)의 자식 = 등장 모션·투명도를 같이 탐. 글자보다 먼저 넣어서(첫 자식) 글자가 위에 그려짐(불꽃)
let DECO_N=0;
const STAR4='M0,-1 C.12,-.12 .12,-.12 1,0 C.12,.12 .12,.12 0,1 C-.12,.12 -.12,.12 -1,0 C-.12,-.12 -.12,-.12 0,-1Z';
function mkDiv(css){ const d=document.createElement('div'); d.style.cssText='position:absolute;pointer-events:none;'+css; return d; }
function decoBuild(it){ const N=it.node, S=it.size||100, L=lookOf(it), W=N.offsetWidth, ik=inkOf(it), off=parseFloat(N.style.top)||0, top=ik.top-off, bot=ik.bot-off, D={x:[],sp:[]}; const id='dc'+(++DECO_N);
  if(it.mnode) it.mnode.style.overflow='visible';
  const xs=it.xstar||(L&&L.xstar);
  if(xs){ const X=typeof xs==='object'?xs:{}, g=X.g||'rgba(255,255,255,.9)', R=S*(X.size||2.1);
    const svg=`<svg viewBox="-1 -1 2 2" width="100%" height="100%" style="overflow:visible"><defs><linearGradient id="${id}r"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><radialGradient id="${id}c"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`
      +`<rect x="-1" y="-.008" width="2" height=".016" fill="url(#${id}r)" transform="rotate(45)"/><rect x="-1" y="-.008" width="2" height=".016" fill="url(#${id}r)" transform="rotate(-45)"/>`
      +`<rect x="-.32" y="-.007" width=".64" height=".014" fill="url(#${id}r)"/><rect x="-.32" y="-.007" width=".64" height=".014" fill="url(#${id}r)" transform="rotate(90)"/><circle r=".09" fill="url(#${id}c)"/></svg>`;
    for(const [cx,cy,k,ph] of [[-0.06*S,top+0.06*S,1,0],[W+0.04*S,bot-0.06*S,0.9,2.1]]){ const el=mkDiv(`left:${(cx-R*k/2).toFixed(1)}px;top:${(cy-R*k/2).toFixed(1)}px;width:${(R*k).toFixed(1)}px;height:${(R*k).toFixed(1)}px;filter:drop-shadow(0 0 ${(0.05*S).toFixed(1)}px ${g}) drop-shadow(0 0 ${(0.13*S).toFixed(1)}px ${g});opacity:0`); el.innerHTML=svg; N.appendChild(el); D.x.push({el,ph}); } }
  if(it.sparkle!==false&&(it.sparkle||it.fx==='shine')){ const SP=[[-0.12,top/S-0.04,0.62,0],[0.16,top/S-0.28,0.3,1.3],[-0.36,top/S+0.24,0.2,2.6],[0.1,0,0,0]];    // 왼쪽 위 무리
    const BR=[[W/S+0.1,bot/S-0.06,0.56,0.7],[W/S-0.14,bot/S+0.16,0.28,2.0],[W/S+0.36,bot/S-0.3,0.18,3.3]];   // 오른쪽 아래 무리
    for(const [x,y,k,ph] of SP.slice(0,3).concat(BR)){ const z=S*k, el=mkDiv(`left:${(x*S-z/2).toFixed(1)}px;top:${(y*S-z/2).toFixed(1)}px;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;filter:drop-shadow(0 0 ${(0.04*S).toFixed(1)}px #FFD45A) drop-shadow(0 0 ${(0.11*S).toFixed(1)}px rgba(255,186,60,.85));opacity:0`);
      el.innerHTML=`<svg viewBox="-1 -1 2 2" width="100%" height="100%"><path d="${STAR4}" fill="#FFFBE8"/></svg>`; N.appendChild(el); D.sp.push({el,ph}); } }
  if(it.warp){ const Wp=typeof it.warp==='object'?it.warp:{}, sv=document.createElementNS('http://www.w3.org/2000/svg','svg'); sv.setAttribute('width','0'); sv.setAttribute('height','0'); sv.style.position='absolute';
    sv.innerHTML=`<filter id="${id}w" x="-25%" y="-40%" width="150%" height="180%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${(1.1/S).toFixed(5)} ${(2.05/S).toFixed(5)}" numOctaves="1" seed="${Wp.seed||3}" result="n"/><feGaussianBlur in="n" stdDeviation="${(0.04*S).toFixed(1)}" result="ns"/><feDisplacementMap in="SourceGraphic" in2="ns" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="0.5"/></filter>`;
    document.body.appendChild(sv); if(it.mnode){ it.mnode.style.overflow='visible'; it.mnode.style.filter=`url(#${id}w)`; } WARPS.push(it); D.warp={fid:`url(#${id}w)`,seed:Wp.seed||3,tu:sv.querySelector('feTurbulence'),dm:sv.querySelector('feDisplacementMap'),S,amp:(Wp.amp??0.105)*S,per:Wp.period??2.67}; }
  if(it.wings){ const Wg=typeof it.wings==='object'?it.wings:{}, th=bot-top, wh=th*(Wg.k||1.15), ww=wh*1.3, g=Wg.g||'rgba(110,195,255,.95)', cy=(top+bot)/2; D.wg=[];   // 날개: 깃털 세 겹, 글자 양끝에 붙어 살랑
    const wing=`<svg viewBox="0 0 100 76" width="100%" height="100%" style="overflow:visible"><defs><linearGradient id="${id}wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCF1FF"/></linearGradient></defs><path d="M2,52 C14,14 60,2 98,10 C102,24 94,33 80,33 C90,40 84,52 66,50 C72,60 62,68 46,62 C46,72 30,74 18,66 C10,62 4,58 2,52 Z" fill="url(#${id}wg)"/><path d="M30,40 C48,30 66,26 84,22 M28,50 C42,44 54,42 66,42 M24,58 C32,55 40,54 48,54" stroke="#BFE3FA" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/></svg>`;
    for(const sd of [-1,1]){ const el=mkDiv(`left:${(sd<0?-ww-0.04*S:W+0.04*S).toFixed(1)}px;top:${(cy-wh*0.62).toFixed(1)}px;width:${ww.toFixed(1)}px;height:${wh.toFixed(1)}px;transform-origin:${sd<0?'98%':'2%'} 70%;filter:drop-shadow(0 0 ${(0.05*S).toFixed(1)}px ${g}) drop-shadow(0 0 ${(0.16*S).toFixed(1)}px ${g});opacity:0`);
      el.innerHTML=wing; if(sd<0) el.firstChild.style.transform='scaleX(-1)'; N.appendChild(el); D.wg.push({el,sd}); } }
  if(it.twinkle){ const n=typeof it.twinkle==='number'?it.twinkle:11, th=bot-top, r=prng(31), g=(typeof it.wings==='object'&&it.wings.g)||'rgba(110,195,255,.95)'; D.tw=[];   // 작은 별 글로우: 글자 둘레에 흩뿌려 반짝
    for(let i=0;i<n;i++){ const z=S*(0.06+r()*0.09), x=-0.08*W+r()*1.16*W, y=(i%2? top-0.55*th+r()*0.45*th : bot+r()*0.45*th), el=mkDiv(`left:${(x-z/2).toFixed(1)}px;top:${(y-z/2).toFixed(1)}px;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;filter:drop-shadow(0 0 ${(0.03*S).toFixed(1)}px ${g}) drop-shadow(0 0 ${(0.08*S).toFixed(1)}px ${g});opacity:0`);
      el.innerHTML=`<svg viewBox="-1 -1 2 2" width="100%" height="100%"><path d="${STAR4}" fill="#FFFFFF"/></svg>`; N.appendChild(el); D.tw.push({el,ph:r()*6.28,per:0.8+r()*0.6,t0:0.15+r()*0.35}); } }
  if(it.steam){ const th=bot-top, sw=Math.max(2,0.05*th); D.st=[];
    const L=[[-0.95,-0.45,1.15],[-0.7,-0.5,0.8],[-0.52,-0.55,0.8],[-0.33,-0.5,0.8]], R=[[W/th+0.75,-0.6,1.0],[W/th+0.98,-0.65,1.0],[W/th+0.24,0.15,0.75],[W/th+0.46,0.1,0.75]];
    const sv=document.createElementNS('http://www.w3.org/2000/svg','svg'); sv.style.cssText=`position:absolute;left:0;top:0;overflow:visible;pointer-events:none;filter:drop-shadow(0 ${(0.02*th).toFixed(1)}px ${(0.03*th).toFixed(1)}px rgba(0,0,0,.45))`; sv.setAttribute('width','1'); sv.setAttribute('height','1');
    const defs=document.createElementNS('http://www.w3.org/2000/svg','defs'); sv.appendChild(defs);
    L.concat(R).forEach(([x,y,len],i)=>{ const gid=id+'sg'+i, lg=document.createElementNS('http://www.w3.org/2000/svg','linearGradient'); lg.setAttribute('id',gid); lg.setAttribute('gradientUnits','userSpaceOnUse'); lg.setAttribute('x1','0'); lg.setAttribute('x2','0');
      lg.innerHTML='<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".15" stop-color="#fff" stop-opacity="1"/><stop offset=".86" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>'; defs.appendChild(lg);
      const pa=document.createElementNS('http://www.w3.org/2000/svg','path'); pa.setAttribute('fill','none'); pa.setAttribute('stroke',`url(#${gid})`); pa.setAttribute('stroke-width',sw.toFixed(1)); pa.setAttribute('stroke-linecap','round'); sv.appendChild(pa); D.st.push({pa,lg,x:x*th,y:top+y*th,len:len*th,th,i,sp:(typeof it.steam==='object'&&it.steam.speed)||1});  });
    N.appendChild(sv); }
  if(it.qOpen||it.qClose){ const th=bot-top, Qc=(typeof (it.qOpen||it.qClose)==='string')?(it.qOpen||it.qClose):'#E58DB8', cv=document.createElement('canvas').getContext('2d'); D.q=[];
    for(const [on,ch] of [[it.qOpen,'\u201C'],[it.qClose,'\u201D']]){ if(!on) continue; cv.font='bold 100px Georgia'; const mm=cv.measureText(ch), gh=mm.actualBoundingBoxAscent+mm.actualBoundingBoxDescent, fs=100*(1.0*th)/gh;
      cv.font=`bold ${fs}px Georgia`; const m2=cv.measureText(ch), el=mkDiv(`font:bold ${fs.toFixed(1)}px Georgia;line-height:1;color:${Qc};white-space:pre;filter:drop-shadow(0 ${(0.03*th).toFixed(1)}px ${(0.05*th).toFixed(1)}px rgba(0,0,0,.35));opacity:0`); el.textContent=ch;
      const iy=top-0.08*th, ix=ch==='\u201C'? -0.14*th-m2.actualBoundingBoxRight : W+0.1*th+m2.actualBoundingBoxLeft;   // 여는 따옴표 = 첫 글자 왼쪽, 닫는 따옴표 = 끝 글자 오른쪽(둘 다 윗선 맞춤)
      el.style.left=ix.toFixed(1)+'px'; el.style.top=(iy-(fs-(m2.fontBoundingBoxAscent+m2.fontBoundingBoxDescent))/2-(m2.fontBoundingBoxAscent-m2.actualBoundingBoxAscent)).toFixed(1)+'px'; el.style.transformOrigin='50% 30%'; N.appendChild(el); D.q.push({el,open:ch==='\u201C'}); } }
  if(it.hearts){ const th=bot-top, r=prng(it.seed||21), HP='M0,-.32 C-.12,-.62 -.62,-.62 -.62,-.18 C-.62,.18 -.2,.42 0,.62 C.2,.42 .62,.18 .62,-.18 C.62,-.62 .12,-.62 0,-.32Z'; D.hs=[];
    const HL=[[-0.55,0.15,0.7,-14],[-0.3,-0.4,0.42,10],[-0.85,-0.3,0.32,-8],[-0.4,0.85,0.36,6]], HR=[[W/th+0.35,0.1,0.75,12],[W/th+0.05,-0.4,0.45,-10],[W/th+0.75,-0.25,0.38,8],[W/th+0.15,0.8,0.4,-6],[W/th+0.85,0.55,0.3,14]];
    HL.concat(HR).forEach(([x,y,k,rot],i)=>{ const z=k*th, el=mkDiv(`left:${(x*th-z/2).toFixed(1)}px;top:${(top+y*th-z/2).toFixed(1)}px;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;filter:drop-shadow(0 0 ${(0.05*th).toFixed(1)}px rgba(255,255,255,.9)) drop-shadow(0 0 ${(0.14*th).toFixed(1)}px rgba(255,90,160,.85));opacity:0`);
      el.innerHTML=`<svg viewBox="-.7 -.7 1.4 1.4" width="100%" height="100%"><defs><linearGradient id="${id}h${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE0EE"/><stop offset="1" stop-color="#F57FB6"/></linearGradient></defs><path d="${HP}" fill="url(#${id}h${i})"/></svg>`; N.appendChild(el); D.hs.push({el,rot,i,ph:r()*6.28}); });
    for(let i=0;i<8;i++){ const z=th*(0.06+r()*0.06), x=(r()<0.5?-0.9+r()*0.9:W/th+r()*0.9), y=-0.5+r()*1.5, el=mkDiv(`left:${(x*th).toFixed(1)}px;top:${(top+y*th).toFixed(1)}px;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;border-radius:50%;background:#FFFFFF;box-shadow:0 0 ${(0.08*th).toFixed(1)}px rgba(255,150,200,.9);opacity:0`); N.appendChild(el); D.hs.push({el,rot:0,i:9+i,ph:r()*6.28,dot:true}); } }
  if(it.nametag){ const NT=typeof it.nametag==='object'?it.nametag:{}, th=bot-top, c=NT.c||'#3F8CFF', px=(NT.px??0.75)*th, py=(NT.py??0.42)*th, w=W+2*px, h=(bot-top)+2*py, x0=-px, y0=top-py, r=0.32*h, tq=NT.tail==='center'?0.5:(typeof NT.tail==='number'?NT.tail:null), tl=tq!=null?0.26*h:0.2*h, tipX=tq!=null?Math.min(w-r-0.2*h,Math.max(r+0.2*h,tq*w)):-0.13*h, tipY=tq!=null?h+0.24*h:h+0.17*h;    /* 꼬리 = 왼쪽 아래 모서리에서 왼쪽 아래로 휘어 나감 */
    const sps=[...N.children].filter(e=>e.tagName==='SPAN'&&e.textContent.trim()), divX=sps.length>1?(sps[0].offsetLeft+sps[0].offsetWidth+sps[1].offsetLeft)/2+px:null;
    const el=mkDiv(`left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${w.toFixed(1)}px;height:${(h+tl).toFixed(1)}px;overflow:visible;filter:${NT.glow?`drop-shadow(0 0 ${(0.08*S).toFixed(1)}px rgba(255,255,255,.95)) drop-shadow(0 0 ${(0.3*S).toFixed(1)}px rgba(255,255,255,.8))`:`drop-shadow(0 ${(0.05*th).toFixed(1)}px ${(0.09*th).toFixed(1)}px rgba(0,0,0,.28))`}`);
    const sz=0.6*th, sx=w-0.04*h, sy=-0.04*h;
    const f=v=>v.toFixed(1), body=`M${f(r)},0 H${f(w-r)} A${f(r)},${f(r)} 0 0 1 ${f(w)},${f(r)} V${f(h-r)} A${f(r)},${f(r)} 0 0 1 ${f(w-r)},${f(h)} H${f(0.62*h)} C${f(0.34*h)},${f(h)} ${f(0.1*h)},${f(h+0.03*h)} ${f(tipX)},${f(tipY)} C${f(0.03*h)},${f(h-0.04*h)} 0,${f(h-0.22*h)} 0,${f(h-0.52*h)} V${f(r)} A${f(r)},${f(r)} 0 0 1 ${f(r)},0 Z`;
    const tw=0.2*h, bodyC=tq==null?body:`M${f(r)},0 H${f(w-r)} A${f(r)},${f(r)} 0 0 1 ${f(w)},${f(r)} V${f(h-r)} A${f(r)},${f(r)} 0 0 1 ${f(w-r)},${f(h)} H${f(tipX+tw)} Q${f(tipX+0.3*tw)},${f(h)} ${f(tipX)},${f(tipY)} Q${f(tipX-0.3*tw)},${f(h)} ${f(tipX-tw)},${f(h)} H${f(r)} A${f(r)},${f(r)} 0 0 1 0,${f(h-r)} V${f(r)} A${f(r)},${f(r)} 0 0 1 ${f(r)},0 Z`;   /* 가운데 꼬리: 말풍선과 한 외곽선(아래 변 → 오목하게 꼬리 끝 → 다시 아래 변) */
    el.innerHTML=`<svg width="${w.toFixed(1)}" height="${(h+tl).toFixed(1)}" style="overflow:visible"><path d="${bodyC}" fill="${c}"/>`
      +(divX?`<rect x="${(divX-0.012*h).toFixed(1)}" y="${(0.26*h).toFixed(1)}" width="${(0.024*h).toFixed(1)}" height="${(0.48*h).toFixed(1)}" rx="${(0.012*h).toFixed(1)}" fill="#FFFFFF" opacity=".7"/>`:'')
      +`<path class="sp" transform="translate(${sx.toFixed(1)},${sy.toFixed(1)}) scale(${(sz/2).toFixed(2)})" d="${STAR4}" fill="#FFFFFF"/></svg>`;
    if(NT.textGlow) N.style.textShadow=`0 0 1px rgba(24,24,30,.9),0 0 ${(0.08*S).toFixed(1)}px rgba(255,255,255,.9),0 0 ${(0.3*S).toFixed(1)}px rgba(255,255,255,.8)`;
    N.insertBefore(el,N.firstChild); D.nt={el,sp:el.querySelector('.sp'),sx,sy,sz,ox:x0+tipX,oy:y0+tipY}; }   /* 바운스 축 = 꼬리 끝 */
  if(it.blood){ const B=typeof it.blood==='object'?it.blood:{}, th=bot-top, cv=document.createElement('canvas'), cs=getComputedStyle(N), Wc=Math.ceil(W)+4, Hc=Math.ceil(bot+0.4*th);   // 핏물: 글자 아래쪽 획 끝을 캔버스로 재서 그 자리에서 흘러내림
    cv.width=Wc; cv.height=Hc; const g=cv.getContext('2d'); g.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.textBaseline='alphabetic'; try{ g.letterSpacing=cs.letterSpacing; }catch(e){} const mm=g.measureText(N.textContent), S2=parseFloat(cs.fontSize), base=(S2-(mm.fontBoundingBoxAscent+mm.fontBoundingBoxDescent))/2+mm.fontBoundingBoxAscent; g.fillStyle='#000'; g.fillText(N.textContent,0,base);
    const im=g.getImageData(0,0,Wc,Hc).data, ink=(x,y)=>x>=0&&y>=0&&x<Wc&&y<Hc&&im[(y*Wc+x)*4+3]>140;
    const E=new Map(); for(let x=1;x<Wc-1;x+=2){ for(let y=1;y<Hc-1;y++){ if(ink(x,y)&&!ink(x,y+1)){ if(!E.has(x)) E.set(x,[]); E.get(x).push(y); } } }
    const used=new Set(), segs=[]; [...E.keys()].sort((p,q)=>p-q).forEach(x=>E.get(x).forEach(y=>{ const k=x+','+y; if(used.has(k)) return; const pts=[[x,y]]; used.add(k); let cx=x, cy=y;
      for(;;){ const nx=cx+2, ys=E.get(nx)||[], ny=ys.find(v=>Math.abs(v-cy)<=3&&!used.has(nx+','+v)); if(ny===undefined) break; used.add(nx+','+ny); pts.push([nx,ny]); cx=nx; cy=ny; } if(pts.length*2>=0.1*th) segs.push(pts); }));
    const r=prng(B.seed||13), sh=segs.map(sg=>[r()*(0.6+Math.min(1,sg.length*2/th)),sg]).sort((p,q)=>q[0]-p[0]).map(z=>z[1]), pick=[];
    for(const sg of sh){ const pt=sg[Math.floor(sg.length*(0.25+r()*0.6))]; if(pick.every(q=>Math.hypot(q.pt[0]-pt[0],q.pt[1]-pt[1])>0.42*th)) pick.push({pt,sg}); if(pick.length>=(B.n||8)) break; }
    // 핏자국: 고른 아랫변 위쪽 획 속을 붉게(캔버스에 번진 점을 찍고 글자 모양으로 오려 냄) + 획 끝 몇 군데 분홍빛
    const sc=document.createElement('canvas'); sc.width=Wc; sc.height=Hc; const c2=sc.getContext('2d');
    const blob=(x,y,rx,ry,col,al)=>{ c2.save(); c2.translate(x,y); c2.scale(1,ry/rx); const gr=c2.createRadialGradient(0,0,0,0,0,rx); gr.addColorStop(0,`rgba(${col},${al})`); gr.addColorStop(1,`rgba(${col},0)`); c2.fillStyle=gr; c2.beginPath(); c2.arc(0,0,rx,0,6.283); c2.fill(); c2.restore(); };
    for(const {pt,sg} of pick){ blob(pt[0],pt[1]-0.03*th,th*(0.14+r()*0.08),th*(0.08+r()*0.04),'150,12,18',0.95); const e=sg[r()<0.5?0:sg.length-1]; if(r()<0.6) blob(e[0],e[1]-0.05*th,th*0.2,th*0.14,'214,96,110',0.5); }
    c2.globalCompositeOperation='destination-in'; c2.font=g.font; try{ c2.letterSpacing=cs.letterSpacing; }catch(e){} c2.fillStyle='#000'; c2.fillText(N.textContent,0,base);
    const stain=document.createElement('img'); stain.src=sc.toDataURL(); stain.style.cssText=`position:absolute;left:0;top:0;width:${Wc}px;height:${Hc}px;pointer-events:none;opacity:0`; N.appendChild(stain);
    const sv=document.createElementNS('http://www.w3.org/2000/svg','svg'); sv.style.cssText='position:absolute;left:0;top:0;overflow:visible;pointer-events:none'; sv.setAttribute('width','1'); sv.setAttribute('height','1');
    sv.innerHTML=`<defs><linearGradient id="${id}bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E0508"/><stop offset=".5" stop-color="#9B0E12"/><stop offset="1" stop-color="#C21A1E"/></linearGradient></defs>`; D.bl=[]; D.stain=stain;
    pick.forEach(({pt},ix)=>{ const nS=2+Math.floor(r()*3), t0=0.4+r()*0.7; for(let j=0;j<nS;j++){ const x=pt[0]+(r()-0.5)*th*0.13, L=th*(j===0?0.06+r()*0.13:0.025+r()*0.07), w0=th*(0.005+r()*0.006), y=pt[1];   // 아주 짧은 가닥 2~4개(글자 높이 2.5~19%)
      const pa=document.createElementNS('http://www.w3.org/2000/svg','path'), dr=document.createElementNS('http://www.w3.org/2000/svg','circle'), st=document.createElementNS('http://www.w3.org/2000/svg','ellipse'); st.setAttribute('opacity','0');
      pa.setAttribute('fill',`url(#${id}bl)`); dr.setAttribute('fill','#A3121A'); sv.append(st,pa,dr); D.bl.push({x,y:y+0.06*L+w0,L,w0,pa,dr,st,t0:t0+j*0.08,du:0.7+r()*0.7,sub:true}); } });
    const SP=[[-0.25,0.05,0.09],[W/th+0.15,-0.25,0.07],[0.35*W/th,-0.45,0.05],[0.8*W/th,1.15,0.06],[-0.1,1.05,0.045]].slice(0,B.splat??5); D.sp2=[];
    for(const [ax,ay,k] of SP){ const e=document.createElementNS('http://www.w3.org/2000/svg','ellipse'); e.setAttribute('cx',(ax*th).toFixed(1)); e.setAttribute('cy',(top+ay*th).toFixed(1)); e.setAttribute('rx',(k*th*(ax<0?2.2:1)).toFixed(1)); e.setAttribute('ry',(k*th).toFixed(1)); e.setAttribute('fill','#8E0D11'); e.setAttribute('transform',`rotate(${ax<0?-25:0} ${(ax*th).toFixed(1)} ${(top+ay*th).toFixed(1)})`); e.style.filter=`blur(${(0.012*th).toFixed(1)}px)`; sv.appendChild(e); D.sp2.push(e); }
    N.appendChild(sv); }
  if(it.tape&&typeof it.tape==='object'&&it.tape.v===2){ const TP=it.tape, iw=N.offsetWidth, px=(TP.px??0.32)*S, py=(TP.py??0.2)*S, tx=-px, ty=top-py, tw=iw+2*px, tH=(bot-top)+2*py, r=prng(TP.seed||7);
    const edge=(x0,dir)=>{ const pts=[], n=Math.max(9,Math.round(tH/(0.045*S))); for(let i=0;i<=n;i++){ const y=tH*i/n, k=(i===0||i===n)?0.35:1, j=(0.015+r()*0.07)*S*k; pts.push(`${(x0+dir*j).toFixed(1)}px ${y.toFixed(1)}px`); } return pts; };   // 손으로 찢은 끝: 일정하지 않은 톱니(깊이 0.012~0.062×글자)
    const L=edge(0,1), R=edge(tw,-1).reverse(), POLY=L.concat(R).map(q=>q.split(' ').map(v=>parseFloat(v)));
    const fib=`url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='120'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='.006 .55' numOctaves='2' seed='11'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .48  0 0 0 0 .44  0 0 0 .2 0'/></filter><rect width='240' height='120' filter='url(%23f)'/></svg>")`;   // 가로 섬유 결
    const grain=`url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='1' seed='3'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .22 0'/></filter><rect width='120' height='120' filter='url(%23g)'/></svg>")`;
    const c0=TP.c||'#F4F0E6', wrap=mkDiv(`left:${tx.toFixed(1)}px;top:${ty.toFixed(1)}px;width:${tw.toFixed(1)}px;height:${tH.toFixed(1)}px;`);
    const body=mkDiv(`left:0;top:0;width:100%;height:100%;background:${fib},${grain},linear-gradient(180deg,rgba(0,0,0,.07) 0%,rgba(0,0,0,0) 9%,rgba(255,255,255,.18) 30%,rgba(0,0,0,0) 62%,rgba(0,0,0,.08) 100%),${c0};background-size:${(2.4*S).toFixed(0)}px ${(1.2*S).toFixed(0)}px,${(0.9*S).toFixed(0)}px ${(0.9*S).toFixed(0)}px,100% 100%,100% 100%;background-blend-mode:multiply,soft-light,normal,normal;opacity:${TP.op??0.93};clip-path:polygon(${L.concat(R).join(',')})`);   // 살짝 비치는 미색 + 위아래 가장자리 음영(얇은 종이 두께)
    wrap.appendChild(body); N.insertBefore(wrap,N.firstChild); D.tape={tx,ty,tw,tH,wrap,v:2,POLY,c0}; if(it.fx==='tapeTurn') tapeTurnBuild(it,D); }
  else if(it.tape){ const TP=typeof it.tape==='object'?it.tape:{}, iw=N.offsetWidth, px=(TP.px??0.5)*S, py=(TP.py??0.34)*S, tx=-px, ty=top-py, tw=iw+2*px, tH=(bot-top)+2*py, zz=[];
    const nT=8, a=0.055*S; for(let i=0;i<=nT;i++) zz.push(`${(i%2?a:0).toFixed(1)}px ${(tH*i/nT).toFixed(1)}px`); const zr=[]; for(let i=nT;i>=0;i--) zr.push(`${(tw-(i%2?0:a)).toFixed(1)}px ${(tH*i/nT).toFixed(1)}px`);   // 양끝 지그재그(손으로 찢은 끝)
    const noise=`url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='5'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .5 0'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>")`;
    const tp=mkDiv(`left:${tx.toFixed(1)}px;top:${ty.toFixed(1)}px;width:${tw.toFixed(1)}px;height:${tH.toFixed(1)}px;background:${noise},linear-gradient(180deg,${TP.c0||'#FFFFFF'} 0%,${TP.c1||'#EEEEEC'} 55%,${TP.c2||'#D3D3D1'} 100%);background-blend-mode:soft-light,normal;opacity:${TP.op??0.95};clip-path:polygon(${zz.concat(zr).join(',')});filter:drop-shadow(0 ${(0.03*S).toFixed(1)}px ${(0.06*S).toFixed(1)}px rgba(0,0,0,.35))`);
    N.insertBefore(tp,N.firstChild); D.tape={tx,ty,tw,tH}; }
  if(it.fire){ const F=typeof it.fire==='object'?it.fire:{}, th=bot-top, Hf=th*2.6+0.05*S, Wf=W*1.04, x0=-W*0.02, y0=bot+0.03*S-Hf;
    const box=mkDiv(`left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${Wf.toFixed(1)}px;height:${Hf.toFixed(1)}px;transform-origin:50% 100%;filter:drop-shadow(0 0 ${(0.1*S).toFixed(1)}px rgba(255,80,0,.45));opacity:0`);
    const K=Math.max(6,Math.round(Wf/(0.34*S))), r0=prng(F.seed||77), T=[]; for(let i=0;i<K;i++){ const tall=r0()<(F.tall??0.3), ab=tall?(0.45+r0()*1.0):(-0.85+r0()*0.3);   // ab = 글자 윗선보다 몇 배 위까지(음수면 글자 뒤에 숨음)
      T.push({x:(i+0.5)*Wf/K+(r0()-0.5)*0.3*Wf/K, w:Wf/K*(tall?(2.1+r0()*0.5):(1.25+r0()*0.35)), h:Math.max(th*0.3,th*(1+ab)+0.03*S)}); }
    box.innerHTML=`<svg viewBox="0 0 ${Wf.toFixed(0)} ${Hf.toFixed(0)}" width="100%" height="100%" style="overflow:visible"><defs><linearGradient id="${id}o" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFB43A"/><stop offset=".35" stop-color="#FF7A1E"/><stop offset=".65" stop-color="#E8401A" stop-opacity=".92"/><stop offset=".9" stop-color="#B8220E" stop-opacity=".7"/><stop offset="1" stop-color="#8E0E08" stop-opacity="0"/></linearGradient><linearGradient id="${id}y" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFF6C8"/><stop offset=".45" stop-color="#FFD84A"/><stop offset="1" stop-color="#FF9A2A" stop-opacity="0"/></linearGradient>`
      +[0,1].map(j=>`<filter id="${id}f${j}" x="-20%" y="-30%" width="140%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="${(1.6/S).toFixed(4)} ${(5/S).toFixed(4)}" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="${(0.22*S).toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.8"/></filter>`).join('')+`</defs>`
      +[0,1].map(j=>`<g class="L${j}" filter="url(#${id}f${j})"><g class="o"></g><g class="y"></g></g>`).join('')+`</svg>`;
    { const rc=N.getBoundingClientRect(); box.style.left=(rc.left+x0).toFixed(1)+'px'; box.style.top=(rc.top+y0).toFixed(1)+'px'; { const m0=document.querySelector('body > .mask'); document.body.insertBefore(box,m0||document.body.firstChild); } }   /* 배경판(견본판 bg block) 위·자막 매트들 아래 */
    D.fire={box,T,Wf,Hf,id,sp:F.speed??0.3,L:[0,1].map(j=>({g:box.querySelector('.L'+j),o:box.querySelector('.L'+j+' .o'),y:box.querySelector('.L'+j+' .y'),tu:box.querySelector('#'+id+'f'+j+' feTurbulence')}))}; }
  it._deco=D; }
const EOUT2=x=>1-(1-x)*(1-x);
function tongue(x,w,h,base){ return `M${(x-w/2).toFixed(1)},${base.toFixed(1)} C${(x-w/2).toFixed(1)},${(base-h*0.42).toFixed(1)} ${(x-w*0.16).toFixed(1)},${(base-h*0.72).toFixed(1)} ${x.toFixed(1)},${(base-h).toFixed(1)} C${(x+w*0.16).toFixed(1)},${(base-h*0.72).toFixed(1)} ${(x+w/2).toFixed(1)},${(base-h*0.42).toFixed(1)} ${(x+w/2).toFixed(1)},${base.toFixed(1)} Z`; }
// 앞면 곡면 → 뒷면 곡면 → 납작한 뒷면(비치는 테이프라 글자가 뒤집혀 옅게) 순서로 1px 줄무늬로 그림. 날개 그림자는 붙은 쪽 위에. 접힘 위치 = 예비 동작(살짝 더 들림) → 빠르게 → 길게 감속(쫀득)
function tapeTurnBuild(it,D){ const N=it.node, T=D.tape, S=it.size||100, TP=it.tape, r=prng((TP.seed||7)+101), W=Math.ceil(T.tw), H=Math.ceil(T.tH);
  const mk=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
  const face=(back,sil)=>{ const c=mk(W,H), g=c.getContext('2d'); g.save(); g.beginPath(); T.POLY.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])); g.closePath(); g.clip();
    g.fillStyle=sil||(back?'#EFEBE2':T.c0); g.fillRect(0,0,W,H); if(sil){ g.restore(); return c; }
    const id=g.getImageData(0,0,W,H), px=id.data, rg=prng((TP.seed||7)+(back?7:3)); for(let i=0;i<px.length;i+=4){ const v=(rg()-0.5)*14; px[i]+=v; px[i+1]+=v; px[i+2]+=v*0.9; } g.putImageData(id,0,0);   // 고운 결
    g.globalAlpha=1; for(let k=0;k<H*0.9;k++){ const y=rg()*H, x0=rg()*W*0.6, l=W*(0.25+rg()*0.6); g.strokeStyle=`rgba(120,110,95,${((0.02+rg()*0.05)*(back?0.45:1)).toFixed(3)})`; g.lineWidth=0.5+rg()*0.9; g.beginPath(); g.moveTo(x0,y); g.lineTo(x0+l,y+(rg()-0.5)*1.2); g.stroke(); }   // 가로 섬유
    const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(0,0,0,.07)'); gr.addColorStop(0.09,'rgba(0,0,0,0)'); gr.addColorStop(0.3,'rgba(255,255,255,.18)'); gr.addColorStop(0.62,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,.08)'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    const cs=getComputedStyle(N); g.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.textBaseline='alphabetic'; g.fillStyle=cs.color; g.globalAlpha=back?0.09:1;
    const nb=N.getBoundingClientRect(), walk=document.createTreeWalker(N,NodeFilter.SHOW_TEXT); let tn; const fm=g.measureText('가');
    while((tn=walk.nextNode())){ if(!tn.textContent.trim()) continue; const rg2=document.createRange(); rg2.selectNodeContents(tn); for(const rc of rg2.getClientRects()){ const x=rc.left-nb.left-T.tx, base=rc.top-nb.top+fm.fontBoundingBoxAscent*(rc.height/(fm.fontBoundingBoxAscent+fm.fontBoundingBoxDescent))-T.ty; g.fillText(tn.textContent,x,base); } }
    g.restore(); return c; };
  const A=(TP.ang??7)*Math.PI/180, ca=Math.cos(A), sa=Math.sin(A), cn=[[0,0],[W,0],[W,H],[0,H]].map(([x,y])=>[x*ca+y*sa,-x*sa+y*ca]);
  const nMin=Math.min(...cn.map(q=>q[0])), nMax=Math.max(...cn.map(q=>q[0])), mMin=Math.min(...cn.map(q=>q[1])), mMax=Math.max(...cn.map(q=>q[1])), RW=Math.ceil(nMax-nMin), RH=Math.ceil(mMax-mMin);
  const rot=(src)=>{ const c=mk(RW,RH), g=c.getContext('2d'); g.translate(-nMin,-mMin); g.rotate(-A); g.drawImage(src,0,0); return c; };
  const F=rot(face(false)), B=rot(face(true)), K=rot(face(false,'#000')), Wh=rot(face(false,'#FFF')), pad=Math.ceil(Math.max(0.45*W,0.6*S)), cv=mk(W+2*pad,H+2*pad); cv.style.cssText=`position:absolute;pointer-events:none;opacity:0`;
  it.mnode.appendChild(cv); it.mnode.style.overflow='visible'; N.style.visibility='hidden';
  D.tt={cv,g:cv.getContext('2d'),F,B,K,Wh,sh:mk(W+2*pad,H+2*pad),A,nMin,nMax,mMin,RW,RH,pad,S,W,H,R0:(TP.r??0.1)*S,f0:TP.f0??0.56,du:it.dur||0.72,ease:bez(...(TP.ease||[0.5,-0.22,0.12,1]))}; }
function tapeTurnSeek(it,D,d,on){ const Q=D.tt, T=D.tape, N=it.node, g=Q.g, cv=Q.cv, S=Q.S;
  cv.style.left=(N.offsetLeft+T.tx-Q.pad).toFixed(1)+'px'; cv.style.top=(N.offsetTop+T.ty-Q.pad).toFixed(1)+'px';
  cv.style.opacity=on&&d>=0?Math.min(1,d/0.06).toFixed(3):0; cv.dataset.t=on&&d>=0?Math.min(d,Q.du+0.4).toFixed(3):'-'; if(!(on&&d>=0)) return;   // 캔버스 그림은 innerHTML에 안 드러남 → 렌더러가 같은 프레임으로 보고 건너뛰지 않게 진행 시각을 속성으로
  const p=Q.ease(Math.min(1,Math.max(0,d)/Q.du)), span=Q.nMax-Q.nMin, c=Q.nMin+span*(Q.f0+(1-Q.f0)*p)+ (p>=1?1e6:0), R=Q.R0*(1-0.55*Math.max(0,p));
  g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,cv.width,cv.height); g.translate(Q.pad,Q.pad); g.rotate(Q.A); g.translate(Q.nMin,Q.mMin);   // 이제 (x,y) = 접힘 좌표(n−nMin, m−mMin)
  const xc=Math.min(Q.RW,c-Q.nMin), flap=Q.RW-xc;
  if(xc>0) g.drawImage(Q.F,0,0,xc,Q.RH,0,0,xc,Q.RH);   // 붙은 쪽
  if(flap>0.5){ const L=flap, cols=[];   // [원래 열 s, 그릴 자리, 면(F/B), 명암(+어둡게 −밝게)]
    for(let s=0;s<Math.min(L,Math.PI*R/2);s+=1){ const th=s/R; cols.push([s,xc+R*Math.sin(th),Q.F,0.32*Math.pow(th/(Math.PI/2),1.6)]); }   // 앞면 곡면: 들리며 어두워짐
    for(let s=Math.PI*R/2;s<L;s+=1){ const th=s/R; if(s<Math.PI*R) cols.push([s,xc+R*Math.sin(th),Q.B,0.2*(1-(th-Math.PI/2)/(Math.PI/2))-0.1*Math.sin(th-Math.PI/2)]); else cols.push([s,xc-(s-Math.PI*R),Q.B,0.03+0.05*Math.min(1,(s-Math.PI*R)/(0.6*S))]); }   // 뒷면 곡면(위로 갈수록 밝게) → 납작한 뒷면
    // 날개 그림자: 날개 실루엣을 아래·옆으로 밀어 흐리게(붙은 쪽 위에)
    const sh=Q.sh, h=sh.getContext('2d'); h.setTransform(1,0,0,1,0,0); h.clearRect(0,0,sh.width,sh.height); h.translate(Q.pad,Q.pad); h.rotate(Q.A); h.translate(Q.nMin,Q.mMin);
    for(const [s,dx,src] of cols) if(src===Q.B) h.drawImage(Q.K,xc+s,0,1,Q.RH,dx-0.03*S,0.05*S,1.15,Q.RH);
    g.save(); g.setTransform(1,0,0,1,0,0); g.globalAlpha=0.24; g.filter=`blur(${(0.045*S).toFixed(1)}px)`; g.drawImage(sh,0,0); g.restore();
    for(const [s,dx,src,shd] of cols){ g.drawImage(src,xc+s,0,1,Q.RH,dx,0,1.15,Q.RH); if(Math.abs(shd)>0.004){ g.globalAlpha=Math.abs(shd); g.drawImage(shd>0?Q.K:Q.Wh,xc+s,0,1,Q.RH,dx,0,1.15,Q.RH); g.globalAlpha=1; } } }
  else g.drawImage(Q.F,0,0);
  const lift=1-Math.min(1,Math.max(0,(d-Q.du*0.85)/0.3)), done=p>=1;   // 붙은 뒤 그림자가 좁아지며 눌려 안착
  cv.style.filter=`drop-shadow(0 ${((0.01+0.03*lift)*S).toFixed(1)}px ${((0.012+0.05*lift)*S).toFixed(1)}px rgba(0,0,0,${(0.22-0.08*lift).toFixed(3)}))`;
  const pz=Math.min(1,Math.max(0,(d-Q.du*0.9)/0.3)); cv.style.transform=done||p>0.97?`translateY(${(0.006*S*Math.sin(Math.PI*pz)*(1-pz)).toFixed(2)}px)`:''; }
function decoSeek(it,d,on){ const D=it._deco, f=d*30;
  for(const {el,ph} of D.x){ const e=EIN(seg(d,0.15,0.25)), sc=e*(0.92+0.1*Math.sin(2*Math.PI*d/1.3+ph)), rot=7*Math.sin(2*Math.PI*d/2.6+ph); el.style.opacity=(e*(0.85+0.15*Math.sin(2*Math.PI*d/1.1+ph))).toFixed(3); el.style.transform=`rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`; }   // X 별: 등장 0.15초 뒤 커지고, 천천히 숨 쉬듯 반짝(크기 ±5%·기울기 ±7°)
  D.sp.forEach(({el,ph},i)=>{ const e=EIN(seg(d,0.22+0.04*i,0.18)), tw=0.5+0.5*Math.sin(2*Math.PI*d/0.8+ph), sc=e*(0.5+0.5*tw); el.style.opacity=(e*(0.55+0.45*tw)).toFixed(3); el.style.transform=`rotate(${(12*Math.sin(2*Math.PI*d/1.6+ph)).toFixed(1)}deg) scale(${sc.toFixed(3)})`; });   // 금빛 반짝이: 착지 뒤 하나씩 톡, 0.8초 주기로 커졌다 작아짐
  if(D.warp){ const Q=D.warp, sc=Q.amp*EOUT2(seg(d,0,0.5)), u=2*Math.PI*Math.max(0,d)/Q.per; Q.dm.setAttribute('scale',sc.toFixed(2));
    Q.tu.setAttribute('baseFrequency',`${(1.1/Q.S*(1+0.32*Math.sin(u))).toFixed(5)} ${(2.05/Q.S*(1+0.32*Math.sin(u*0.73+1.1))).toFixed(5)}`); }   // 세기 0.5초 동안 커지고(power2.out), 물결 모양이 2.67초 주기로 천천히 바뀜
  if(D.wg) for(const {el,sd} of D.wg){ const e=seg(d,0.06,0.3), op=EIN(e), sc=0.3+0.7*(1-Math.pow(1-e,3))+0.08*Math.sin(Math.PI*e), fl=-sd*14-sd*(e<1?(1-e)*-35:0)-sd*6*Math.sin(2*Math.PI*Math.max(0,d-0.36)/0.9);  el.style.opacity=op.toFixed(3); el.style.transform=`rotate(${fl.toFixed(1)}deg) scale(${sc.toFixed(3)})`; }   // 날개: 접힌 채(−35°) 작게 → 0.3초에 펼쳐지고 → 0.9초 주기로 ±6° 살랑
  if(D.tw) for(const q of D.tw){ const e=EIN(seg(d,q.t0,0.2)), tw=0.5+0.5*Math.sin(2*Math.PI*d/q.per+q.ph); q.el.style.opacity=(e*(0.35+0.65*tw)).toFixed(3); q.el.style.transform=`scale(${(e*(0.5+0.5*tw)).toFixed(3)})`; }
  if(D.nt){ const k=scaleAt(d+0.001,7), q=D.nt, e=EIN(seg(d,0.28,0.18)), tw=0.6+0.4*Math.sin(2*Math.PI*Math.max(0,d-0.46)/1.4), M=it.mnode, N=it.node;
    if(M&&N){ M.style.transformOrigin=`${(N.offsetLeft+q.ox).toFixed(1)}px ${(N.offsetTop+q.oy).toFixed(1)}px`; M.style.transform=Math.abs(k-1)>1e-4?`scale(${Math.max(0,k).toFixed(4)})`:''; } q.sp.setAttribute('transform',`translate(${q.sx.toFixed(1)},${q.sy.toFixed(1)}) scale(${(q.sz/2*e*tw).toFixed(2)})`); q.sp.setAttribute('opacity',(e*(0.6+0.4*tw)).toFixed(2)); }   // 말풍선이 꼬리 끝에서 톡(정중앙 바운스 7프레임), 0.28초 뒤 별이 반짝
  if(D.bl) for(const q of D.bl){ const g=seg(d,q.t0,q.du), e=1-Math.pow(1-g,2.2), len=q.L*e, w=q.w0, x=q.x, y=q.y-0.06*q.L-q.w0;   // 핏물: 획 끝에서 천천히 흘러내림(처음 빠르고 끝에 느려짐), 끝에 방울
    q.pa.setAttribute('d',len<1?'':`M${(x-w*1.8).toFixed(1)},${y.toFixed(1)} C${(x-w*0.9).toFixed(1)},${(y+len*0.15).toFixed(1)} ${(x-w*0.7).toFixed(1)},${(y+len*0.6).toFixed(1)} ${(x-w*0.45).toFixed(1)},${(y+len).toFixed(1)} L${(x+w*0.45).toFixed(1)},${(y+len).toFixed(1)} C${(x+w*0.7).toFixed(1)},${(y+len*0.6).toFixed(1)} ${(x+w*0.9).toFixed(1)},${(y+len*0.15).toFixed(1)} ${(x+w*1.8).toFixed(1)},${y.toFixed(1)} Z`);   /* 위는 획에 붙어 넓고 아래로 가늘어짐 */
    q.dr.setAttribute('cx',x.toFixed(1)); q.dr.setAttribute('cy',(y+len).toFixed(1)); q.dr.setAttribute('r',(len<1?0:w*(0.8+0.45*e)).toFixed(1)); if(!q.sub) q.st.setAttribute('opacity',(0.85*EIN(seg(d,q.t0-0.1,0.2))).toFixed(2)); }
  if(D.stain) D.stain.style.opacity=(0.92*EIN(seg(d,0.3,0.6))).toFixed(3);   // 획이 붉게 물드는 건 0.3초부터 0.6초 동안
  if(D.sp2) D.sp2.forEach((e,i)=>{ const a=seg(d,0.08+0.05*i,0.12); e.setAttribute('opacity',(0.9*a).toFixed(2)); });   // 튄 핏방울: 글자 나올 때 하나씩 탁
  if(D.q) for(const {el,open} of D.q){ const e=seg(d,open?0:0.12,0.28), sc=e<=0?0:(e<1?0.5+0.62*EOUT2(e)-0.12*Math.max(0,(e-0.7)/0.3):1); el.style.opacity=EIN(Math.min(1,e*2)).toFixed(3); el.style.transform=`scale(${sc.toFixed(3)}) rotate(${((1-Math.min(1,e))*(open?-12:12)).toFixed(1)}deg)`; }   // 따옴표: 기울어진 채 작게 → 0.28초에 살짝 넘쳤다 제자리(닫는 쪽 0.12초 늦게)
  if(D.hs) for(const q of D.hs){ const t0=(D.hsT0??0.24)+0.04*q.i, sc=scaleAt(d-t0,9), bob=Math.sin(2*Math.PI*Math.max(0,d-t0)/2.4+q.ph);
    q.el.style.opacity=(d<t0?0:(q.dot?0.55+0.45*Math.abs(bob):1)).toFixed(3); q.el.style.transform=`translateY(${(q.dot?0:-2*bob).toFixed(1)}px) rotate(${(q.rot+2*bob).toFixed(1)}deg) scale(${(sc*(q.dot?0.75+0.25*Math.abs(bob):1)).toFixed(4)})`; }
  if(D.st) for(const q of D.st){ const e=EOUT2(seg(d,0.3+0.05*q.i,0.35)), A=0.07*q.th, lam=0.45*q.th, ph=2*Math.PI*Math.max(0,d)*q.sp/1.4, L=q.len*e, dy=0.15*q.sp*q.th*Math.max(0,d-0.3-0.05*q.i), pts=[];
    for(let k=0;k<=24;k++){ const yy=L*k/24, xx=A*Math.sin(2*Math.PI*yy/lam-ph+q.i); pts.push(`${(q.x+xx).toFixed(1)},${(q.y+dy+yy).toFixed(1)}`); }
    q.pa.setAttribute('d',L>0.5?'M'+pts.join(' L'):''); q.lg.setAttribute('y1',(q.y+dy).toFixed(1)); q.lg.setAttribute('y2',(q.y+dy+L).toFixed(1));   /* 페더는 지금 보이는 길이 기준(자라는 끝도 부드럽게) */ q.pa.setAttribute('opacity',(0.85+0.15*Math.sin(ph+q.i)).toFixed(2)); }
  if(it.fx==='tapeTurn'&&D.tt) tapeTurnSeek(it,D,d,on);
  if(it.fx==='tapeStick'&&D.tape&&D.tape.v===2){ const T=D.tape, N=it.node, S=it.size||100, du=it.dur||0.46, on=d>=0;
    const e=EMOVE(seg(d,0,du)), p=seg(d,du*0.55,0.34), pe=EIN(p), lift=1-pe, m=0.6*S;
    const xr=T.tx-m+(T.tw+2*m)*e; N.style.clipPath=!on?'polygon(0 0,0 0,0 0)':(e>=1?'':`polygon(${(T.tx-m).toFixed(1)}px ${(T.ty-m).toFixed(1)}px,${xr.toFixed(1)}px ${(T.ty-m).toFixed(1)}px,${xr.toFixed(1)}px ${(T.ty+T.tH+m).toFixed(1)}px,${(T.tx-m).toFixed(1)}px ${(T.ty+T.tH+m).toFixed(1)}px)`);
    const dy=(-0.022*lift+0.006*Math.sin(Math.PI*p)*(1-p))*S; N.style.transform=`translateY(${dy.toFixed(2)}px)`;
    if(!T.fr&&it.mnode){ T.fr=mkDiv(`width:${(0.5*S).toFixed(1)}px;height:${T.tH.toFixed(1)}px;background:linear-gradient(90deg,rgba(0,0,0,.2),rgba(0,0,0,0));filter:blur(${(0.05*S).toFixed(1)}px);opacity:0`); it.mnode.appendChild(T.fr); }   // 아직 안 붙은 테이프 끝이 앞에 드리우는 옅은 그림자(당겨 붙이는 느낌)
    if(T.fr){ T.fr.style.left=(N.offsetLeft+xr-m+0.02*S).toFixed(1)+'px'; T.fr.style.top=(N.offsetTop+T.ty+dy+0.05*S).toFixed(1)+'px'; T.fr.style.opacity=(on&&e<1?Math.min(1,e*6)*(1-e):0).toFixed(3); }   // 살짝 떠 있다가 눌려 내려앉고 한 번 덜 튐
    T.wrap.style.filter=`drop-shadow(0 ${((0.01+0.035*lift)*S).toFixed(1)}px ${((0.012+0.06*lift)*S).toFixed(1)}px rgba(0,0,0,${(0.24-0.1*lift).toFixed(3)})) drop-shadow(0 ${((0.03+0.05*lift)*S).toFixed(1)}px ${((0.07+0.08*lift)*S).toFixed(1)}px rgba(0,0,0,.08))`; }
  if(it.fx==='pageTurn'&&D.tape){ const T=D.tape, N=it.node, S=it.size||100, du=it.dur||0.6, g=Math.min(1,Math.max(0,d)/du), e=1-Math.pow(1-g,3);
    const u=[-0.88,0.48], sOf=p=>(p[0]-(T.tx+T.tw))*u[0]+(p[1]-T.ty)*u[1], C=[[T.tx,T.ty],[T.tx+T.tw,T.ty],[T.tx+T.tw,T.ty+T.tH],[T.tx,T.ty+T.tH]], sMax=Math.max(...C.map(sOf)), c=sMax*1.02*(1-e);
    const cut=(keep)=>{ const out=[]; for(let i=0;i<4;i++){ const A=C[i], B=C[(i+1)%4], sa=sOf(A)-c, sb=sOf(B)-c, ina=keep(sa), inb=keep(sb); if(ina) out.push(A); if(ina!==inb){ const k=sa/(sa-sb); out.push([A[0]+(B[0]-A[0])*k, A[1]+(B[1]-A[1])*k]); } } return out; };
    const vis=cut(x=>x>=0), hid=cut(x=>x<0);
    if(!it._pt){ const sv=document.createElementNS('http://www.w3.org/2000/svg','svg'); sv.style.cssText='position:absolute;left:0;top:0;overflow:visible;pointer-events:none'; sv.setAttribute('width','1'); sv.setAttribute('height','1'); const gid='pt'+(++DECO_N);
      sv.innerHTML=`<defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#B9B9B6"/><stop offset=".25" stop-color="#F4F4F2"/><stop offset="1" stop-color="#DADAD7"/></linearGradient><filter id="${gid}b"><feGaussianBlur stdDeviation="${(0.05*S).toFixed(1)}"/></filter></defs><polygon class="sh" fill="rgba(0,0,0,.32)" filter="url(#${gid}b)"/><polygon class="fl" fill="url(#${gid})"/>`;
      it.mnode.appendChild(sv); it._pt={sv,gr:sv.querySelector('linearGradient'),sh:sv.querySelector('.sh'),fl:sv.querySelector('.fl')}; }
    const P=it._pt, ox=N.offsetLeft, oy=N.offsetTop, on=d>=0;
    if(!on||vis.length<3){ N.style.clipPath='polygon(0 0,0 0,0 0)'; } else N.style.clipPath=g>=1?'':`polygon(${vis.map(p=>`${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;
    const fl=on&&hid.length>=3&&g<1?hid.map(p=>{ const k=2*(c-sOf(p)); return [p[0]+k*u[0]+ox, p[1]+k*u[1]+oy]; }):[];   // 접힌 뒷면 = 숨은 부분을 접힌 선에 대해 뒤집은 모양
    P.fl.setAttribute('points',fl.map(p=>p.join(',')).join(' ')); P.sh.setAttribute('points',fl.map(p=>`${p[0]+0.05*S*u[0]},${p[1]+0.05*S*u[1]+0.03*S}`).join(' '));
    if(fl.length){ const f0=[T.tx+T.tw+c*u[0]+ox, T.ty+c*u[1]+oy]; P.gr.setAttribute('x1',f0[0]); P.gr.setAttribute('y1',f0[1]); P.gr.setAttribute('x2',f0[0]+u[0]*c); P.gr.setAttribute('y2',f0[1]+u[1]*c); } }
  if(D.fire){ const R=D.fire, g=seg(d,0.03,0.24), e=g<1?1-Math.pow(1-g,3)*(1-0.0):1;   // 불꽃: 글자가 꽂히면 아래에서 솟고(0.24초), 2프레임마다 모양·높이가 바뀌며 일렁임
    R.box.style.opacity=(!on||d<0.03)?0:Math.min(1,g*3).toFixed(3); R.box.style.transform=`scaleY(${(e*(g<1?1.08-0.08*g:1)).toFixed(3)})`;
    const P=(2/30)/R.sp, u=Math.max(0,d)/P, k=Math.floor(u), ph=u-k, w=ph*ph*(3-2*ph);
    R.L.forEach((Ly,j)=>{ const key=k+j, r=prng(1000+key*13); Ly.tu.setAttribute('seed',String(1+key%97)); let o='', y='';
      R.T.forEach(t=>{ const kk=0.82+0.26*r(), sx=(r()-0.5)*0.06*t.w; o+=`<path d="${tongue(t.x+sx,t.w,t.h*kk,R.Hf)}" fill="url(#${R.id}o)"/>`; y+=`<path d="${tongue(t.x+sx*0.6,t.w*0.5,t.h*kk*0.58,R.Hf)}" fill="url(#${R.id}y)"/>`; });
      Ly.o.innerHTML=o; Ly.y.innerHTML=y; Ly.g.style.opacity=Math.min(1,(j?w:1-w)*1.6).toFixed(3); }); } }
function layout(){
  for(const it of ELS){ if(it.fx&&it.node){ it.node.style.transformOrigin='50% 55%'; if(it.mnode) it.mnode.style.overflow='visible'; const W=it.node.getBoundingClientRect().width;
      for(const sp of it.node.querySelectorAll('[data-w],[data-c]')) if(sp.dataset.lkg){ sp.style.setProperty('--lkbs',W+'px 100%'); sp.style.setProperty('--lkbp',(-sp.offsetLeft)+'px 0'); } else if(sp.style.background){ sp.style.backgroundSize=W+'px 100%'; sp.style.backgroundPosition=(-sp.offsetLeft)+'px 0'; } } }
  for(const it of ELS){
    if(it.maxW && it.kind==='text'){ const w=it.node.getBoundingClientRect().width; if(w>it.maxW){ const ns=it.size*it.maxW/w; it.size=ns; it.node.style.fontSize=ns+'px'; it.mnode.style.height=(ns*1.25+it.pad*2)+'px'; it.mh=ns*1.25+it.pad; } }   // 영상 자막: 화면 폭을 넘을 때만 줄임
    if(it.fitW && it.kind==='text'){ const w=it.node.getBoundingClientRect().width; const ns=it.size*it.fitW/w; it.size=ns; it.node.style.fontSize=ns+'px';
      const pad=it.pad; it.mnode.style.height=(ns*1.25+pad*2)+'px'; it.mh=ns*1.25+pad; }
    if(it.kind==='text' && it.mnode){ // 단어 박스(chip)가 줄 높이보다 크면 마스크가 박스 아래를 자른다 → 실제 높이로 마스크를 넓힌다
      const nh=it.node.getBoundingClientRect().height, pad=it.pad||4, cur=parseFloat(it.mnode.style.height)||0;
      if(nh+pad*2>cur){ it.mnode.style.height=(nh+pad*2)+'px'; it.mh=nh+pad; } }
    if(it.align==='right' && it.kind==='text'){ const w=it.node.getBoundingClientRect().width; it.mnode.style.left=((it.rx||1024)-w-10)+'px'; continue; }   // 오른쪽 정렬: rx = 글자 오른쪽 끝
    if(it.align!=='center') continue; const cx=it.cx||(window.STAGE_W||1080)/2;
    if(it.kind==='box'){ const w=it.node.getBoundingClientRect().width+(it.padx||14)*2; it.bnode.style.left=(cx-w/2)+'px'; it.mnode.style.left=(cx-w/2)+'px'; }
    else if(it.kind==='img'){ it.mnode.style.left=(cx-it.w/2)+'px'; }
    else if(it.kind==='circle'){ it.mnode.style.left=(cx-it.d/2-10)+'px'; }
    else { const w=it.node.getBoundingClientRect().width; it.mnode.style.left=(cx-w/2-10)+'px'; }
  }
  for(const it of ELS){ if(!it.scaleIn || it.kind!=='text') continue;   // 앵커 = 잉크 정중앙
    const cs=getComputedStyle(it.node), cv=document.createElement('canvas').getContext('2d'); cv.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; try{ cv.letterSpacing=cs.letterSpacing; }catch(e){}
    const m=cv.measureText(it.node.textContent), S=parseFloat(cs.fontSize), fA=m.fontBoundingBoxAscent, fD=m.fontBoundingBoxDescent, base=(S-(fA+fD))/2+fA;
    const cy=base+(m.actualBoundingBoxDescent-m.actualBoundingBoxAscent)/2, cx=(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2;
    it.node.style.transformOrigin=`${cx.toFixed(1)}px ${cy.toFixed(1)}px`; if(it.mnode) it.mnode.style.overflow='visible'; }
  const GRP={};   // 같은 grp(번호 목록)의 칩은 가장 큰 칩 크기로 맞춤
  // 칩(색 상자) 안 글자를 잉크 기준 정가운데로: 글자 모양(숫자 1의 왼쪽 여백, 한글 받침 등) 때문에 생기는 1~4px 치우침을 상자 안쪽 여백으로 보정. 상자 크기는 그대로
  for(const it of ELS){ if(!it.node) continue; for(const sp of it.node.querySelectorAll('[data-cbox]')){
    const cs=getComputedStyle(sp), c=document.createElement('canvas').getContext('2d'); c.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; try{ c.letterSpacing=cs.letterSpacing; }catch(e){}
    if(sp.dataset.fit){ // 잉크 맞춤 칩: 상자 = 글자 잉크 + 여백(좌우 fx·위아래 fy × 잉크 높이). 가 그린 크기 = 0.26 · 0.16
      const [fx,fy]=sp.dataset.fit.split(',').map(Number), mm=c.measureText(sp.textContent), SS=parseFloat(cs.fontSize);
      const aA=mm.actualBoundingBoxAscent, aD=mm.actualBoundingBoxDescent, iH=aA+aD, mx=fx*iH, my=fy*iH, fAD=mm.fontBoundingBoxAscent+mm.fontBoundingBoxDescent;
      let LH=SS, bs, P; for(let k=0;k<3;k++){ bs=(LH-fAD)/2+mm.fontBoundingBoxAscent; P=[my-(bs-aA), mm.actualBoundingBoxRight+mx-mm.width, (bs+aD+my)-LH, mm.actualBoundingBoxLeft+mx];   // 위·오른·아래·왼
        const m0=Math.min(P[0],P[2]); if(m0>=-0.5) break; LH-=2*(-m0); }   // 글자 상자가 잉크보다 위아래로 남으면(폰트마다 다름) 줄 높이를 줄여 여백을 맞춤
      sp.style.lineHeight=(LH/SS).toFixed(4);
      if(P.some(v=>v<-0.5)) console.warn('칩 여백 음수(줄 상자보다 잉크 맞춤이 작음)', sp.textContent, P.map(v=>v.toFixed(1)).join(' '));
      sp.style.padding=P.map(v=>Math.max(0,v).toFixed(2)+'px').join(' ');
      if(sp.dataset.grp){ (GRP[sp.dataset.grp]=GRP[sp.dataset.grp]||[]).push({ sp, mm, SS, LH, bs, w: mm.width+Math.max(0,P[1])+Math.max(0,P[3]), h: LH+Math.max(0,P[0])+Math.max(0,P[2]) }); }
      continue; }
    const m=c.measureText(sp.textContent), S=parseFloat(cs.fontSize), LH=parseFloat(cs.lineHeight)||S*1.1;
    const dx=m.width/2-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2, base=(LH-(m.fontBoundingBoxAscent+m.fontBoundingBoxDescent))/2+m.fontBoundingBoxAscent, dy=LH/2-(base+(m.actualBoundingBoxDescent-m.actualBoundingBoxAscent)/2);
    const pl=parseFloat(cs.paddingLeft), pr=parseFloat(cs.paddingRight), pt=parseFloat(cs.paddingTop), pb=parseFloat(cs.paddingBottom);
    sp.style.padding=`${(pt+dy).toFixed(2)}px ${(pr-dx).toFixed(2)}px ${(pb-dy).toFixed(2)}px ${(pl+dx).toFixed(2)}px`; } }
  // 번호 목록: 같은 묶음 칩을 같은 크기(가장 큰 것)로, 숫자는 잉크 기준 정가운데. 칩 폭이 같으니 뒤의 내용 글은 왼쪽 시작점이 맞음
  for(const g of Object.values(GRP)){ const W=Math.max(...g.map(x=>x.w)), H=Math.max(...g.map(x=>x.h));
    for(const {sp,mm,SS,LH,bs} of g){ const pl=W/2-(mm.actualBoundingBoxRight-mm.actualBoundingBoxLeft)/2, pr=W-mm.width-pl, pt=H/2-(bs+(mm.actualBoundingBoxDescent-mm.actualBoundingBoxAscent)/2), pb=H-LH-pt;
      sp.style.padding=[pt,pr,pb,pl].map(v=>Math.max(0,v).toFixed(2)+'px').join(' '); } }
  // 잉크 기준 왼쪽 정렬: 왼쪽 정렬 줄은 첫 글자의 실제 잉크 왼쪽 끝이 x에 오게. 칩으로 시작하는 줄은 상자가 x 밖으로 나가고 칩 안 글자가 맞음. 번호 목록 칩(grp)은 상자끼리 맞추려고 뺌
  for(const it of ELS){ if(!it.inkLeft || it.kind!=='text' || !it.node || !it.mnode || it.align==='center' || it.align==='right') continue;
    const walk=document.createTreeWalker(it.node,NodeFilter.SHOW_TEXT,{acceptNode:n=>/\S/.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP}), tn=walk.nextNode(); if(!tn) continue;
    const host=tn.parentElement, chip=host.closest('[data-cbox]'); if(chip && chip.dataset.grp) continue;
    const i0=tn.nodeValue.search(/\S/), rg=document.createRange(); rg.setStart(tn,i0); rg.setEnd(tn,i0+1); const r=rg.getBoundingClientRect();
    const cs=getComputedStyle(host), c=document.createElement('canvas').getContext('2d'); c.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const ink=r.left-c.measureText(tn.nodeValue[i0]).actualBoundingBoxLeft, dx=it.x-ink; if(Math.abs(dx)>0.3) it.mnode.style.left=(parseFloat(it.mnode.style.left)+dx).toFixed(2)+'px'; }
  for(const it of ELS){ if(it.kind!=='text'||it.align!=='center'||!it.node||!it.mnode||!it.node.querySelector('[data-bar]')) continue; const cx=it.cx||(window.STAGE_W||1080)/2, w=it.node.getBoundingClientRect().width; it.mnode.style.left=(cx-w/2-10)+'px'; }
  popAlign(); stackPass(); popAlignY(); safePass();
  for(const it of ELS){ if(!it.uline||it.kind!=='text'||!it.node) continue;
    const U=typeof it.uline==='string'?{c:it.uline}:it.uline, S=it.size||100, ik=inkOf(it), off=parseFloat(it.node.style.top)||0, b=document.createElement('div');
    b.style.cssText=`position:absolute;left:${(-0.03*S).toFixed(1)}px;width:calc(100% + ${(0.06*S).toFixed(1)}px);top:${(ik.bot-off+(U.dy??0.0)*S).toFixed(1)}px;height:${((U.h??0.15)*S).toFixed(1)}px;border-radius:${((U.h??0.15)*S/2).toFixed(1)}px;background:${U.c||'#9A6BFF'};transform-origin:0 50%;transform:scaleX(0)`;
    it.node.insertBefore(b,it.node.firstChild); it._ul=b; it._ulU=U; }
  for(const it of ELS){ if(it.kind!=='text'||!it.node) continue; const L=lookOf(it); if(it.xstar||(L&&L.xstar)||(it.sparkle!==false&&(it.sparkle||it.fx==='shine'))||it.fire||it.warp||it.tape||it.wings||it.twinkle||it.steam||it.qOpen||it.qClose||it.hearts||it.nametag||it.blood) decoBuild(it); }
  window.__sizes=ELS.map(it=>({text:typeof it.text==='string'?it.text:(it.text||[]).map?.(g=>g.t).join(''),size:it.size&&Math.round(it.size*10)/10}));
}
//   gap = 윗줄 기준선(한글은 잉크 바닥)부터 아랫줄 잉크 머리까지 / 윗줄 글자 높이. 음수면 겹침(필기체 걸치기)
//   묶음은 원래 첫 줄 위~마지막 줄 아래의 가운데를 그대로 지킨다
const HANGUL=/[\u3131-\uD7A3]/;
function inkOf(it){ const cs=getComputedStyle(it.node), c=document.createElement('canvas').getContext('2d'); c.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; try{ c.letterSpacing=cs.letterSpacing; }catch(e){}
  const txt=it.node.textContent.replace('|',''), m=c.measureText(txt), S=parseFloat(cs.fontSize), fa=m.fontBoundingBoxAscent, fd=m.fontBoundingBoxDescent, base=(S-(fa+fd))/2+fa;   // line-height 1 상자 안 기준선
  const top=base-m.actualBoundingBoxAscent, bot=HANGUL.test(txt)?base+m.actualBoundingBoxDescent:base;
  const off=parseFloat(it.node.style.top)||0; return { top:top+off, bot:bot+off, h:bot-top }; }
// 자막 한 묶음(같은 card)의 글자 상자를 재서, 안전 영역(가로 x0~x1, 세로 y0~y1, 세로 yBand 아래는 오른쪽 끝 x1b) 안쪽 margin까지 통째로 옮겨요. 위 계정·오디오 띠(top)도 피함
function safePass(){ const Z=window.SAFE; if(!Z) return; const M=Z.margin??40, W=window.STAGE_W||1080, groups=new Map(); window.__safe=[];
  ELS.forEach(it=>{ if(it.kind!=='text'||!it.mnode||!it.node||!it.card||it.noSafe||it.font==='TAG') return;  if(!groups.has(it.card)) groups.set(it.card,[]); groups.get(it.card).push(it); });
  const box=g=>{ let L=1e9,T=1e9,R=-1e9,B=-1e9; for(const it of g){ const r=it.node.getBoundingClientRect(); if(!r.width) continue; L=Math.min(L,r.left); T=Math.min(T,r.top); R=Math.max(R,r.right); B=Math.max(B,r.bottom); } return [L,T,R,B]; };
  // 대신 그 줄의 가운데(cx, 기본 540)를 축으로 글자를 줄여 왼쪽 끝(50+여백)·오른쪽 끝(960 아래는 버튼 열 886−여백, 위는 1030−여백) 안에 넣음.
  const CEN=g=>g.some(it=>it.align==='center');
  const fitCen=g=>{ const [L,T,R,B]=box(g); if(L>R) return 1; const cs=g.filter(it=>it.align==='center'), c=cs.reduce((a,it)=>a+(it.cx||W/2),0)/cs.length;
    const lim0=Z.x0+M, lim1=(B>Z.yBand?Z.x1b:Z.x1)-M; let f=1; if(L<lim0&&c>lim0) f=Math.min(f,(c-lim0)/(c-L)); if(R>lim1&&c<lim1) f=Math.min(f,(lim1-c)/(R-c)); return f; };
  const scaleG=(g,f)=>{ for(const it of g){ const fs=parseFloat(getComputedStyle(it.node).fontSize); it.node.style.fontSize=(fs*f).toFixed(2)+'px'; it.size=(it.size||fs)*f; if(it.mnode&&it.align==='center'){ const w=it.node.getBoundingClientRect().width; it.mnode.style.left=((it.cx||W/2)-w/2-10)+'px'; } } };
  let shrunk=false; const fitLog=new Map(); for(const g of groups.values()){
    if(CEN(g)){ let tot=1; for(let k=0;k<4;k++){ const f=fitCen(g); if(f>0.999) break; scaleG(g,f*0.995); tot*=f*0.995; shrunk=true; } if(tot<0.999) fitLog.set(g,tot); continue; }
    const [L,T,R,B]=box(g); if(L>R) continue; const allow=(B>Z.yBand?Z.x1b:Z.x1)-Z.x0-2*M;   // 왼쪽·오른쪽 정렬 묶음: 안전 폭보다 넓으면 같이 줄임(위아래 간격은 stackPass로 다시)
    if(R-L>allow){ scaleG(g,allow/(R-L)); shrunk=true; } }
  if(shrunk){ stackPass(); for(const g of groups.values()) if(CEN(g)){ const f=fitCen(g); if(f<0.999){ scaleG(g,f*0.995); fitLog.set(g,(fitLog.get(g)||1)*f*0.995); } } stackPass(); }   // 줄인 뒤 줄 간격이 바뀌어 960 경계를 넘나들 수 있어 한 번 더 잼
  for(const g of groups.values()){ const [L,T,R,B]=box(g);
    if(L>R) continue; const x0=Z.x0+M, y0=Z.y0+M, y1=Z.y1-M, x1=(B>Z.yBand?Z.x1b:Z.x1)-M; let dx=0, dy=0;
    if(CEN(g)){ dx=0; if(fitLog.has(g)) window.__safe.push({ text:g.map(it=>it.node.textContent).join(' / ').slice(0,30), note:'가운데 유지 · 버튼 열에 안 닿게 글자 줄임', scale:+fitLog.get(g).toFixed(3) }); }
    else if(R-L<=x1-x0){ if(L<x0) dx=x0-L; else if(R>x1) dx=x1-R; } else dx=(x0+x1)/2-(L+R)/2;
    if(T<y0) dy=y0-T; else if(B>y1) dy=y1-B;
    if(Z.top){ const [a,b,c,d]=Z.top; if(T+dy<d+M && R+dx>a && L+dx<c) dy=d+M-T; }
    if(Math.abs(dx)<0.5&&Math.abs(dy)<0.5) continue;
    for(const it of g){ it.mnode.style.left=(parseFloat(it.mnode.style.left)+dx).toFixed(1)+'px'; it.mnode.style.top=(parseFloat(it.mnode.style.top)+dy).toFixed(1)+'px';
      if(it.align==='right'&&it.rx!==undefined) it.rx+=dx; else if(it.align==='center') it.cx=(it.cx||W/2)+dx; else if(it.x!==undefined) it.x+=dx; }   // 매 프레임 다시 가운데 맞추는 효과(타자기·카운트)도 옮긴 자리 기준으로
    window.__safe.push({ text:g.map(it=>it.node.textContent).join(' / ').slice(0,30), dx:Math.round(dx), dy:Math.round(dy) }); } }
// → 글자 잉크 폭(canvas)과 dd를 재서 흰 면이 가운데(오른쪽 정렬이면 오른쪽 끝)에 오게 가로를 옮기고, 세로도 dd만큼 내려 줄 간격을 지킴
function popRest(it){ const cs=getComputedStyle(it.node), S=parseFloat(cs.fontSize), P=Object.assign({amp:.47,peak2:.43},it.pop||{}); return S*0.72*P.amp*P.peak2; }
function popAlign(){ const W=window.STAGE_W||1080; for(const it of ELS){ if(it.fx!=='pop3d'||it.kind!=='text'||!it.mnode||!it.node) continue;
  const cs=getComputedStyle(it.node), c=document.createElement('canvas').getContext('2d'); c.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; try{ c.letterSpacing=cs.letterSpacing; }catch(e){}
  const m=c.measureText(it.node.textContent), r=it.node.getBoundingClientRect(), dd=popRest(it), fL=r.left-m.actualBoundingBoxLeft-dd, fR=r.left+m.actualBoundingBoxRight-dd;
  let tc=it.cx||W/2; if(it.align==='center'&&it.stack!==undefined){ const mates=ELS.filter(o=>o!==it&&o.stack===it.stack&&o.node); const ch=mates.flatMap(o=>[...o.node.querySelectorAll('[data-cbox]')]).map(e=>e.getBoundingClientRect()).filter(b=>b.width);
    if(ch.length) tc=ch.reduce((a,b)=>a+(b.left+b.right)/2,0)/ch.length; }   // 같은 묶음에 색 칩이 있으면 칩 상자 가운데에 맞춤(빨간 박스 = 칩 양 끝)
  const dx = it.align==='right' ? (it.rx||1024)-fR : it.align==='center' ? tc-(fL+fR)/2 : 0;
  if(Math.abs(dx)>0.5) it.mnode.style.left=(parseFloat(it.mnode.style.left)+dx).toFixed(1)+'px'; } }
function popAlignY(){ for(const it of ELS){ if(it.fx!=='pop3d'||it.kind!=='text'||!it.mnode) continue; it.mnode.style.top=(parseFloat(it.mnode.style.top)+popRest(it)).toFixed(1)+'px'; } }
function stackPass(){
  const groups={}; ELS.forEach(it=>{ if(it.kind==='text'&&it.stack!==undefined&&it.mnode){ (groups[it.stack]=groups[it.stack]||[]).push(it); } });
  for(const g of Object.values(groups)){ g.sort((a,b)=>a.y-b.y); const ink=g.map(inkOf), mt=g.map(it=>parseFloat(it.mnode.style.top));
    const c0=(mt[0]+ink[0].top + mt[g.length-1]+ink[g.length-1].bot)/2;
    if(g.every(it=>it.lh)){ // 행간 모드(CSS line-height처럼): 줄 상자 높이 = 글자 크기 × lh, 글자는 줄 상자 가운데. 묶음 가운데는 그대로
      const L=g.map(it=>it.size*it.lh), tot=L.reduce((a,b)=>a+b,0); let top=c0-tot/2;
      g.forEach((it,i)=>{ const emTop=top+(L[i]-it.size)/2; it.mnode.style.top=(emTop-(it.pad||4)).toFixed(1)+'px'; top+=L[i]; }); continue; }
    const nt=[mt[0]];
    for(let i=1;i<g.length;i++){ const gap=(g[i].gap!==undefined?g[i].gap:0.15); const prevBase=nt[i-1]+ink[i-1].bot; const base=g[i].gapMin? Math.min(ink[i-1].h,ink[i].h) : ink[i-1].h; nt.push(prevBase+gap*base+(g[i].gapPx||0)-ink[i].top); }
    const c1=(nt[0]+ink[0].top + nt[g.length-1]+ink[g.length-1].bot)/2, sh=c0-c1;
    g.forEach((it,i)=>{ it.mnode.style.top=(nt[i]+sh).toFixed(1)+'px'; }); }
  window.__stack=Object.fromEntries(Object.entries(groups).map(([k,g])=>[k,g.map(it=>Math.round(parseFloat(it.mnode.style.top)))]));
}
function glowCss(it){ const L=lookOf(it), S=it.size||100; let s='';
  if(L&&L.glow) for(const g of L.glow) s+=` drop-shadow(0 ${Math.round((g.y||0)*S)}px ${(g.r*S).toFixed(1)}px ${g.c})`;
  if(!it.glow) return s; const r=it.glowR||13, y=it.shY||0; return s+` drop-shadow(0 ${y}px ${r}px ${it.glow}) drop-shadow(0 ${Math.round(y/2)}px ${Math.round(r/2)}px ${it.glow})`; }
// ── 등장 효과 8종 (tuned values) ──
//   원칙: 등장은 등장 곡선 (0,0,0,1) · 다 들어오면 완전히 멈춤(계속 커지거나 깜빡이지 않음 = AI 티) · 거리는 글자 크기에 비례
const EXPO=x=>x>=1?1:1-Math.pow(2,-10*x);
function prng(seed){ let a=seed|0; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function fxSeek(it,t,a0,d,out){ const c=it._cs||it.card, vis=!(t<a0-0.01||t>c.out-1e-6); const N=it.node; N.style.opacity=vis?(1-out):0; if(it._ov) it._ov.style.opacity=vis?(1-out):0; if(it._gl&&it._gl.box) it._gl.box.style.opacity=vis?(1-out):0; if(!vis) return;
  const gl=glowCss(it).trim(), S=it.size||100;
  if(it.fx==='slide'){ const st=it.stagger||0.12, dist=(it.dist||0.32)*S, du=it.dur||0.5; let k=0;   // 단어 0.12초 간격, 글자 크기의 0.32배 오른쪽에서 0.5초, 흐림 6→0
    for(const sp of N.querySelectorAll('[data-w]')){ const dk=d-k*st, p=EIN(Math.min(1,Math.max(0,dk)/du)); sp.style.opacity=Math.min(1,Math.max(0,dk)/(4/FPS)); sp.style.transform=`translateX(${((1-p)*dist).toFixed(2)}px)`; const b=6*(1-EIN(Math.min(1,Math.max(0,dk)/0.25))); sp.style.filter=b>0.05?`blur(${b.toFixed(2)}px)`:''; k++; }
    N.style.filter=gl; return; }
  if(it.fx==='flicker'){ const st=it.stagger||0.22; let k=0;   // 단어마다 0.25초 동안 형광등처럼(밝기를 1~3프레임씩 유지) 켜지고 그대로 멈춤
    if(!it._fl){ it._fl=[...N.querySelectorAll('[data-w]')].map((_,i)=>{ const r=prng((it.seed||11)+i*97), tr=[]; let v=0, h=0; for(let f=0;f<Math.round(0.25*FPS);f++){ if(h<=0){ v=[0.15,0.85,0.3,1,0.5][Math.floor(r()*5)]; h=1+Math.floor(r()*3); } h--; tr.push(v); } return tr; }); }
    for(const sp of N.querySelectorAll('[data-w]')){ const dk=d-k*st, tr=it._fl[k], f=Math.floor(dk*FPS); sp.style.opacity= dk<0?0 : f<tr.length? tr[f] : 1; k++; }
    N.style.filter=gl; return; }
  if(it.fx==='random'){ const sps=[...N.querySelectorAll('[data-c]')], n=sps.length; const win=it.win||0.6;   // 글자 무작위 순서로 0.6초 안에, 글자마다 0.15초 동안 0.12배 아래에서 떠오르며
    if(!it._ord){ const r=prng(it.seed||7); it._ord=sps.map((_,i)=>[r(),i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]); }
    it._ord.forEach((ci,rank)=>{ const st=rank/Math.max(1,n-1)*win, a=EIN(Math.min(1,Math.max(0,d-st)/0.15)); sps[ci].style.opacity=a; sps[ci].style.transform=a<1?`translateY(${((1-a)*0.12*S).toFixed(2)}px)`:''; sps[ci].style.display='inline-block'; });
    N.style.filter=gl; return; }
  if(it.fx==='count'){ const E=bez(.5,0,.15,1), p=E(Math.min(1,Math.max(0,d)/(it.dur||1.6))), v=Math.round((it.from||0)+((it.to||0)-(it.from||0))*p);   // 숫자 카운트 = 에펙 Slider Control + Math.round(effect("Slider Control")("Slider"))와 같은 일: 값 곡선을 반올림해 글자로
    { const num=(it.comma===false?String(v):v.toLocaleString('en-US'));
      if(it.numF||it.sufF){ const key=num+'|'+(it.suffix||''); if(N._ck!==key){ N._ck=key; N.innerHTML=`${it.prefix||''}<span style="${it.numF?FONTS[it.numF]:''};${it.numK?'font-size:'+it.numK+'em':''}">${num}</span><span style="${it.sufF?FONTS[it.sufF]:''};${it.sufK?'font-size:'+it.sufK+'em':''};${it.sufC?'color:'+it.sufC:''}">${it.suffix||''}</span>`; } }
      else N.textContent=(it.prefix||'')+num+(it.suffix||''); }
    N.style.fontVariantNumeric='tabular-nums'; N.style.color=it.color||'';
    if(it.align==='center'&&it.mnode){ const w=N.getBoundingClientRect().width; it.mnode.style.left=((it.cx||(window.STAGE_W||1080)/2)-w/2-10)+'px'; }
    let lt=''; if(it.land){ const D=it.dur||1.6, dd=d-D; N.style.transformOrigin='50% 58%'; if(dd>=0){ const sc=dd<.1? 1.28-.34*Math.pow(dd/.1,2) : 1-.06*Math.exp(-(dd-.1)*13)*Math.cos((dd-.1)*26); lt=`scale(${sc.toFixed(4)})`; } }
    N.style.filter=gl; N.style.transform=lt; N.style.opacity=(it.instant? (d<0?0:1) : (d<0?0:Math.min(1,d/0.2)))*(1-out); return; }
  if(it.fx==='dropChars'){ const st=it.stagger||0.1, du=it.dur||0.3, dist=(it.dist||2.6)*S; let k=0;   // 글자마다 위에서 떨어져 제자리(바닥)에서 통통 — 드롭 익스프레션, 낙하 키는 선형(에펙 기본 키)
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; const dk=d-k*st, yy=dropBounceY(dk,-dist,du); sp.style.opacity=dk<0?0:Math.min(1,dk/(2/FPS)); sp.style.transform=Math.abs(yy)>0.01?`translateY(${yy.toFixed(2)}px)`:''; k++; }
    N.style.filter=gl; return; }
  if(it.fx==='sway'){ const A=it.swayAmp||7, hz=it.swayHz||0.75, st=it.stagger||0.05; let k=0;   // 잎사귀 흔들림: 글자마다 앵커 = 아래 가운데, 좌우로 흔들림. 등장은 글자마다 살짝 아래에서 톡
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; sp.style.transformOrigin='50% 100%'; const dk=d-k*st, a=dk<0?0:Math.min(1,dk/0.22), e=1-Math.pow(1-a,3);
      const ang=A*Math.sin(2*Math.PI*hz*Math.max(0,dk)+k*1.1)*e; sp.style.opacity=a.toFixed(3); sp.style.transform=`translateY(${((1-e)*S*0.18).toFixed(1)}px) rotate(${ang.toFixed(2)}deg)`; k++; }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  // 곡선 = 3곡선(등장 EIN·이동 EMOVE·퇴장 EOUT), 착지 = landSq(폭 +7.5% 높이 −8.6% → 폭 −4% 높이 +2.5% → 안착, 0.4초), 정착 출렁 = 바운스 익스프레션(진폭·주파수 2·감쇠 3)
  if(it.fx==='shiver'){ const A=(it.amp||0.032)*S, st=it.stagger||0.03, per=it.period||0.62, on=0.34; let k=0;
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; sp.style.transformOrigin='50% 60%'; const dk=d-k*st; if(dk<0){ sp.style.opacity=0; k++; continue; }
      const a=EIN(Math.min(1,dk/0.18)), sc=0.6+0.4*a, u=dk%per, env=u<on?Math.sin(Math.PI*u/on):0, step=Math.floor(dk*24/2)%2?1:-1, sg=k%2?1:-1;
      const yb=(k%2?1:-1)*(it.stepY!==undefined?it.stepY:0.05)*S;
      const dx=A*env*step*sg, dy=A*0.35*env*-step+yb; sp.style.opacity=a.toFixed(3); sp.style.transform=(sc<0.999||env>0.01||yb)?`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${sc.toFixed(4)})`:''; k++; }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  if(it.fx==='heartbeat'){ const per=it.period||1.15, st=it.stagger||0.03, B1=it.beat||0.10; let k=0;
    const pulse=x=>x<0?0:x<0.1?EMOVE(x/0.1):Math.exp(-(x-0.1)*6)*Math.cos(2*Math.PI*2.2*(x-0.1));   // 예전: 0.07초에 확 부풀고 초당 3.5번 출렁(14·22) → 방정맞음
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; sp.style.transformOrigin='50% 55%'; const dk=d-k*st;
      const base=scaleAt(dk,9), u=dk-0.5, beat=u<0?-1:(u%per), sc=base*(1+B1*pulse(beat)+B1*0.7*pulse(beat-0.3));
      sp.style.opacity=base>0.0005?1:0; sp.style.transform=Math.abs(sc-1)>1e-4?`scale(${sc.toFixed(4)})`:''; k++; }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  if(it.fx==='tilt'){ const A=it.tiltAmp||11, st=it.stagger||0.035, du=it.dur||0.32; let k=0;   // 갸웃: 떠오르며 등장(EIN) → 이동 곡선(EMOVE)으로 한쪽으로 기울고 → 바운스 익스프레션으로 한 번 넘었다 멈춤(아래 가운데 축, 이웃 글자가 조금씩 늦게)
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; sp.style.transformOrigin='50% 100%'; const dk=d-k*st; if(dk<0){ sp.style.opacity=0; k++; continue; }
      const a=EIN(Math.min(1,dk/0.25)), m=Math.min(1,Math.max(0,(dk-0.1)/du)), te=dk-0.1-du;
      let ang=A*EMOVE(m)+(te>0?A*0.22*Math.sin(2*Math.PI*2.0*te)*Math.exp(-3.0*te*2.2):0); const y=(1-a)*S*0.12;
      if(it.tiltBack){ const TB=typeof it.tiltBack==='object'?it.tiltBack:{}, tb=te-(TB.hold??0.3); if(tb>0) ang*=1-EMOVE(Math.min(1,tb/(TB.dur??0.4))); }
      sp.style.opacity=a.toFixed(3); sp.style.transform=`translateY(${y.toFixed(1)}px) rotate(${ang.toFixed(2)}deg)`; k++; }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  if(it.fx==='hop'){ const st=it.stagger||0.05, H=(it.height||0.4)*S; let k=0;   // 깜짝·톡: 살짝 웅크렸다(0.07초) → 늘어나며 뛰어올라 포물선 → 착지 눌림·튐(landSq) → 멈춤
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; sp.style.transformOrigin='50% 100%'; const dk=d-k*st; let y=0, sx=1, sy=1;
      if(dk<0){ sp.style.opacity=0; k++; continue; }
      if(dk<0.07){ const u=EIN(dk/0.07); sy=1-0.12*u; sx=1+0.07*u; }
      else if(dk<0.33){ const u=(dk-0.07)/0.26; y=-H*(1-Math.pow(2*u-1,2)); const st2=u<0.5?(1-2*u):0, fall=u>0.55?Math.pow((u-0.55)/0.45,2):0; sy=1+0.12*st2+0.07*fall-0.12*Math.max(0,1-u/0.12); sx=1/Math.max(0.7,sy); }   // 올라갈 때·떨어질 때 늘어남(떨어질수록 더)
      else { const [lx,ly,ld]=landSq(dk-0.33,1); sx=lx; sy=ly; y=ld*S; }
      sp.style.opacity=1; sp.style.transform=(Math.abs(y)>0.05||Math.abs(sx-1)>1e-3||Math.abs(sy-1)>1e-3)?`translateY(${y.toFixed(1)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`:''; k++; }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  if(it.fx==='wave'){ const st=it.stagger||0.022, H=(it.height||0.4)*S, up=it.up||0.12, hold=it.hold||0.12, dn=it.down||0.08, per=it.period||2.0, tw=it.onTwos!==false; let k=0;
    const dq=tw?Math.floor(Math.max(0,d)*15+1e-6)/15:d;
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()){ k++; continue; } sp.style.display='inline-block'; const dk=dq-k*st; let y=0;
      if(dk>=0){ const u=dk%per; if(u<up) y=-H*EIN(u/up); else if(u<up+hold) y=-H; else if(u<up+hold+dn) y=-H*(1-EOUT((u-up-hold)/dn)); }
      sp.style.opacity=d<0?0:1; sp.style.transform=Math.abs(y)>0.05?`translateY(${y.toFixed(1)}px)`:''; k++; }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  if(it.fx==='ticktock'){ const A=it.tickAmp||7, per=it.period||0.5, sn=it.snap||0.1, tw=it.onTwos!==false; let k=0;
    const dq=tw?Math.floor(Math.max(0,d)*15+1e-6)/15:Math.max(0,d), n=Math.floor(dq/per), u=dq-n*per, p=EIN(Math.min(1,u/sn)), to=n%2?-1:1, from=n===0?0:-to;
    for(const sp of N.querySelectorAll('[data-w]')){ sp.style.display='inline-block'; sp.style.transformOrigin='50% 60%'; const sg=k%2?-1:1, ang=sg*A*(from+(to-from)*p);
      sp.style.opacity=d<0?0:1; sp.style.transform=Math.abs(ang)>0.01?`rotate(${ang.toFixed(2)}deg)`:''; k++; }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  if(it.fx==='droop'){ const st=it.stagger||0.06, du=it.dur||0.5, Y=(it.drop||0.15)*S, A=it.droopAmp||6; let k=0;   // 시무룩: 나타난 뒤 숨 들이쉬듯 살짝 떴다가(EIN) → 축 처지며 좌우 번갈아 기울고 살짝 눌림(EMOVE) → 바닥에서 한 번 출렁 → 멈춤
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; sp.style.transformOrigin='50% 100%'; const a=d<0?0:EIN(Math.min(1,d/0.15)), s0=0.15+k*st;
      const t1=d-s0, lift=t1<0?0:t1<0.14?EIN(t1/0.14):1, m=Math.min(1,Math.max(0,(t1-0.14)/du)), e=EMOVE(m), te=t1-0.14-du;
      const y=-0.04*S*lift*(1-e)+Y*e+(te>0?Y*0.14*Math.sin(2*Math.PI*2.0*te)*Math.exp(-3.0*te*2):0), ang=(k%2?1:-1)*A*e, sy=1-0.05*e;
      sp.style.opacity=a.toFixed(3); sp.style.transform=(t1>0)?`translateY(${y.toFixed(1)}px) rotate(${ang.toFixed(2)}deg) scaleY(${sy.toFixed(4)})`:''; k++; }
        if(it.gloom!==false){
      if(!it._gl){ const sps=[...N.querySelectorAll('[data-c]')].filter(s=>s.textContent.trim()), w=Math.max(2,(it.gloomW||0.034)*S), col=it.gloomColor||'rgba(0,0,0,0.5)';
        const R0=it.gloomLines||[[0.0,-0.126,0.199],[0.087,-0.083,0.204],[0.177,-0.199,0.248]];   // 오른쪽: 마지막 글자 잉크 오른쪽 끝·아래 끝 기준(표시 1, 첫 줄이 꼬리에 닿지 않게 +0.05)
        const L0=it.gloomLeft||[[-0.13,-0.18,0.108],[-0.075,-0.224,0.18],[-0.02,-0.141,0.18]];   // 왼쪽: 첫 글자 잉크 맨 왼쪽 점 기준(표시 2, 셋째 줄이 ㅅ 획에 닿지 않게 −0.07·줄끼리 안 붙게 간격 0.055)
        const host=it.mnode||N, offx=host===N?0:N.offsetLeft, offy=host===N?0:N.offsetTop, cv=document.createElement('canvas'), g=cv.getContext('2d');
        const pose=(sp,k)=>{ const bw=Math.ceil(sp.offsetWidth+S*0.3), bh=Math.ceil(S*1.2); cv.width=bw; cv.height=bh; g.font=getComputedStyle(sp).font; const mt=g.measureText(sp.textContent), base=(S-(mt.fontBoundingBoxAscent+mt.fontBoundingBoxDescent))/2+mt.fontBoundingBoxAscent; g.textBaseline='alphabetic'; g.fillText(sp.textContent,0,base);
          const a=g.getImageData(0,0,bw,bh).data, edge=[]; for(let y=0;y<bh;y++){ let l=-1,r=-1; for(let x=0;x<bw;x++) if(a[(y*bw+x)*4+3]>140){ if(l<0) l=x; r=x; } if(l>=0) edge.push([l,y],[r,y]); }   // 줄마다 잉크 양 끝
          const ang=(k%2?1:-1)*(it.droopAmp||6)*Math.PI/180, Y=(it.drop||0.15)*S, sy=0.95, ox=sp.offsetWidth/2, oy=sp.offsetHeight;   // 다 처진 뒤 자세(내려옴·기울기·눌림)로 옮김
          return edge.map(([x,y])=>{ const dx=x-ox, dy=(y-oy)*sy; return [sp.offsetLeft+ox+dx*Math.cos(ang)-dy*Math.sin(ang), sp.offsetTop+oy+Y+dx*Math.sin(ang)+dy*Math.cos(ang)]; }); };
        const pr=pose(sps[sps.length-1],sps.length-1), RX=Math.max(...pr.map(p=>p[0])), RY=Math.max(...pr.map(p=>p[1]));
        const pl=pose(sps[0],0), LX=Math.min(...pl.map(p=>p[0])), near=pl.filter(p=>p[0]<LX+1.5), LY=near.reduce((s,p)=>s+p[1],0)/near.length;
        const box=document.createElement('div'); box.style.cssText='position:absolute;left:0;top:0;pointer-events:none'; if(host===N) host.appendChild(box); else host.insertBefore(box,N);   // 글자 그림자가 줄에 묻지 않게 글자 밖(자막 상자)에, 글자보다 아래 층
        const mk=(ax,ay,[gx,gy,gl],t0)=>{ const e=document.createElement('div'); e.style.cssText=`position:absolute;left:${(offx+ax+gx*S-w/2).toFixed(1)}px;top:${(offy+ay+gy*S).toFixed(1)}px;width:${w.toFixed(1)}px;height:${(gl*S).toFixed(1)}px;border-radius:${w}px;background:${col};transform-origin:50% 0;transform:scaleY(0)`; box.appendChild(e); return { e, t0 }; };
        it._gl={ box, L:[...(it.gloomLeft===false?[]:L0.map((v,i)=>mk(LX,LY,v,i*0.07))), ...(it.gloomLines===false?[]:R0.map((v,i)=>mk(RX,RY,v,0.12+i*0.07)))] }; }
      const ts=it.gloomAt!==undefined?it.gloomAt:0.78; it._gl.box.style.opacity=(d<0?0:1)*(1-out);
      it._gl.L.forEach(({e,t0},i)=>{ const p=EMOVE(seg(d,ts+t0,0.22)), u=d-ts-t0-0.22, br=u>0?1+0.06*Math.sin(2*Math.PI*0.55*u+i*1.7)*Math.min(1,u/0.4):1; e.style.transform=`scaleY(${(p*br).toFixed(4)})`; e.style.opacity=p>0?1:0; }); }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  if(it.fx==='dash'){
    const sps=[...N.querySelectorAll('[data-c]')].filter(sp=>sp.textContent.trim());
    if(!it._ds){ const r=prng(it.seed||5), h=Math.max(2,(it.lineH||0.042)*S), col=it.lineColor||getComputedStyle(sps[0]||N).color, rgb=(col.match(/\d+(\.\d+)?/g)||[255,255,255]).slice(0,3).join(',');
      sps.forEach(sp=>{ sp.style.display='inline-block'; });
      const cv=document.createElement('canvas'), g=cv.getContext('2d');
      const ed=sps.map(sp=>{ const w=Math.ceil(sp.offsetWidth+S*0.5), H=Math.ceil(S*1.2); cv.width=w; cv.height=H; g.font=getComputedStyle(sp).font; const m=g.measureText(sp.textContent), base=(S-(m.fontBoundingBoxAscent+m.fontBoundingBoxDescent))/2+m.fontBoundingBoxAscent;
        g.clearRect(0,0,w,H); g.fillStyle='#000'; g.textBaseline='alphabetic'; g.fillText(sp.textContent,0,base); const a=g.getImageData(0,0,w,H).data, left=[];
        for(let y=0;y<H;y++){ let x0=-1; for(let x=0;x<w;x++){ if(a[(y*w+x)*4+3]>140){ x0=x; break; } } left.push(x0); } return { sp, x:sp.offsetLeft, y:sp.offsetTop, left }; });   // 글자마다 줄(픽셀 행)별 잉크 왼쪽 끝
      const rows=ed[0].left.map((_,y)=>ed.some(e=>e.left[y]>=0)), y0=rows.indexOf(true), y1=rows.lastIndexOf(true), nb=it.lines||6, bands=[];
      for(let i=0;i<nb;i++){ const y=Math.round(y0+(y1-y0)*((i+0.5)/nb)+(r()-0.5)*(y1-y0)/nb*0.6-h/2); bands.push(y); }
      const box=document.createElement('div'); box.style.cssText='position:absolute;left:0;top:0'; N.appendChild(box); const L=[];
      bands.forEach((y,bi)=>{ const hit=ed.map((e,k)=>{ let mn=1e9; for(let yy=y;yy<y+h;yy++){ const v=e.left[yy-e.y]; if(v===undefined||v<0) return null; mn=Math.min(mn,v); } return { k, x:e.x+mn }; }).filter(Boolean); if(!hit.length) return;
        const pick=[hit[0]]; if(hit.length>1&&r()<0.55) pick.push(hit[1+Math.floor(r()*(hit.length-1))]);
        pick.forEach(p=>{ const len=S*(p.k===0?0.45+0.65*r():0.18+0.4*r()), el=document.createElement('div');
          el.style.cssText=`position:absolute;top:${y}px;height:${h.toFixed(1)}px;background:linear-gradient(90deg,rgba(${rgb},0) 0%,rgba(${rgb},1) 42%);border-radius:${h/2}px 0 0 ${h/2}px`; box.appendChild(el); L.push({ el, x:p.x+0.02*S, len, ph:r()*6.28 }); }); });
      const cuts=bands.filter(()=>r()<0.7).map(y=>[y-Math.max(1.5,0.5*h)-1, y-1]);   // 속도선 바로 위를 얇게 잘라 획이 찢긴 듯
      sps.forEach(sp=>{ const oy=sp.offsetTop, st=['#000 0px']; cuts.forEach(([a,b])=>{ st.push(`#000 ${(a-oy).toFixed(1)}px`,`transparent ${(a-oy).toFixed(1)}px`,`transparent ${(b-oy).toFixed(1)}px`,`#000 ${(b-oy).toFixed(1)}px`); }); st.push('#000 100%'); const mk=`linear-gradient(180deg,${st.join(',')})`; sp.style.webkitMaskImage=mk; sp.style.maskImage=mk; });
      it._ds={ L }; }
    const T1=it.dur||0.22, D=(it.dist||2.4)*S, eps=1e-3, v0=(EIN(eps)-EIN(0))/eps; let x=0, v=0, sk=-(it.skew||10), sx=1;
    if(d<T1){ const p=Math.max(0,d)/T1; x=-D*(1-EIN(p)); v=Math.min(1,((EIN(Math.min(1,p+eps))-EIN(p))/eps)/v0); sk-=6*v; sx=1+0.1*v; }
    else { const u=d-T1, sp=Math.sin(2*Math.PI*2.2*u)*Math.exp(-6*u); x=0.05*S*sp; sk-=8*sp; sx=1-0.05*sp; }
    N.style.transformOrigin='100% 60%'; N.style.transform=`translateX(${x.toFixed(1)}px) skewX(${sk.toFixed(2)}deg) scaleX(${sx.toFixed(4)})`;
    it._ds.L.forEach(o=>{ const br=d>T1?1+0.1*Math.sin(2*Math.PI*0.8*(d-T1)+o.ph)*Math.min(1,(d-T1)/0.5):1, len=o.len*(1+2.6*v)*br; o.el.style.left=(o.x-len).toFixed(1)+'px'; o.el.style.width=len.toFixed(1)+'px'; o.el.style.opacity=d<0?0:Math.min(1,d/0.05).toFixed(3); });
    N.style.filter=gl; return; }
  if(it.fx==='manga'){
    const W=window.STAGE_W||1080, H=window.STAGE_H||1920;
    if(!it._mg){ const r=prng(it.seed||9), rc=N.getBoundingClientRect(), fx=rc.left+rc.width/2, fy=rc.top+rc.height/2, col=it.spikeColor||getComputedStyle(N.querySelector('[data-c]')||N).color, n=it.spikes||18, up=it.spikesUp||-0.3;
      const ov=document.createElement('div'); ov.style.cssText=`position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:4;pointer-events:none;opacity:0`; ov.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible"></svg>`; document.body.appendChild(ov); it._ov=ov;
      const sv=ov.firstChild, sp=[], hw=rc.width/2+0.2*S, hh=rc.height/2+0.2*S;
      const edge=(dx,dy)=>Math.min(dx>0?(W-fx)/dx:dx<0?-fx/dx:1e9, dy>0?(H-fy)/dy:dy<0?-fy/dy:1e9), inBox=(dx,dy)=>Math.min(Math.abs(dx)>1e-6?hw/Math.abs(dx):1e9, Math.abs(dy)>1e-6?hh/Math.abs(dy):1e9);
      for(let i=0;i<n;i++){ const th=(i+0.5+(r()-0.5)*0.7)/n*2*Math.PI, dx=Math.cos(th), dy=Math.sin(th), Rf=edge(dx,dy), Ri=Math.max(inBox(dx,dy), Rf*(0.36+0.26*r()));
        if(dy<up) continue;   // 위(얼굴 쪽)에서 오는 선은 빼서 얼굴을 안 가림. spikesUp:-1이면 사방
        if(Ri>Rf-0.35*S) continue; const pg=document.createElementNS('http://www.w3.org/2000/svg','polygon'); pg.setAttribute('fill',col); sv.appendChild(pg); sp.push({ pg, dx, dy, Ro:Rf+0.3*S, Ri, wb:S*(0.11+0.11*r()), dl:r()*0.05, ph:r()*6.28 }); }
      it._mg={ sp, fx, fy, floor: it.warp ? it.warp!=='ceil' : fy>H*0.5 }; }
    const M=it._mg, A=it.warpDeg||42, P=(it.persp||1.4)*S; let s=1, ang=A, dx=0, sy=1, sx=1;
    if(d<0.1){ const q=EOUT(Math.max(0,d)/0.1); s=1.75-0.75*q; ang=A*q; }
    else if(d<0.5){ const u=d-0.1, [lx,ly]=landSq(u,1.4); sx=lx; sy=ly; ang=A+5*Math.sin(2*Math.PI*2*u)*Math.exp(-5*u); const v=u/0.3; if(v<1) dx=S*0.035*Math.sin(2*Math.PI*3*v)*(1-v); }
    const cosA=Math.cos(ang*Math.PI/180), k=1/Math.max(0.3,cosA);   // 눕혀도 글자 높이는 그대로(위아래 폭만 달라짐)
    N.style.transformOrigin=M.floor?'50% 100%':'50% 0%'; N.style.transform=`translateX(${dx.toFixed(1)}px) perspective(${P.toFixed(0)}px) rotateX(${((M.floor?1:-1)*ang).toFixed(2)}deg) scale(${(s*sx).toFixed(4)},${(s*sy*k).toFixed(4)})`;
    for(const o of M.sp){ const g=EIN(seg(d,0.07+o.dl,0.16)), br=d>0.4?0.07*(0.5-0.5*Math.cos(2*Math.PI*1.1*(d-0.4)+o.ph)):0, rr=o.Ro-(o.Ro-o.Ri)*g+(o.Ro-o.Ri)*br, px=-o.dy, py=o.dx;
      const bx=M.fx+o.dx*o.Ro, by=M.fy+o.dy*o.Ro, tx=M.fx+o.dx*rr, ty=M.fy+o.dy*rr; o.pg.setAttribute('points',`${(bx+px*o.wb/2).toFixed(1)},${(by+py*o.wb/2).toFixed(1)} ${(bx-px*o.wb/2).toFixed(1)},${(by-py*o.wb/2).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`); }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  if(it.fx==='impact'){ N.style.transformOrigin='50% 58%'; let sx=1, sy=1, dx=0, dy=0;   // 쾅: 1.8배에서 가속하며(EOUT) 0.1초에 꽂힘 → 착지 눌림·튐 1.6배(landSq) + 좌우 흔들림이 감쇠하며 멈춤
    if(d>=0&&d<0.1){ const s1=1.8-0.8*EOUT(d/0.1); sx=sy=s1; }
    else if(d>=0.1&&d<0.5){ const [lx,ly,ld]=landSq(d-0.1,1.6); sx=lx; sy=ly; dy=ld*S; const v=(d-0.1)/0.3; if(v<1) dx=S*0.045*Math.sin(2*Math.PI*3*v)*(1-v); }
    N.style.transform=(Math.abs(sx-1)>1e-3||Math.abs(sy-1)>1e-3||Math.abs(dx)>0.05)?`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`:''; N.style.opacity=(d<0?0:1)*(1-out); N.style.filter=gl; return; }
  if(it.fx==='neonFlicker'){ const f=Math.floor(d*FPS), set=Math.round((it.settle||1.1)*FPS); let k=0;   // 네온 간판 깜빡임을 영상 위 글자에: 글자마다 따로 깜빡이며 켜지고(어둠·중간·밝음 유지 프레임), set 뒤로는 거의 켜진 채 가끔 깜빡
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block';
      if(!sp._tr){ let x=(it.seed||7)*9301+k*49297+233; const r=()=>{ x=(x*16807)%2147483647; return x/2147483647; }; const tr=[]; let v=0, h=0;
        for(let i=0;i<240;i++){ if(h<=0){ const q=r(), late=i>set, pD=late?0.03:0.22, pM=late?0.05:0.18; v= q<pD? .30+r()*.12 : q<pD+pM? .55+r()*.15 : .86+r()*.14; h=Math.max(1,Math.round((q<pD?1+r()*2:2+r()*6)/1.4)); } h--; tr.push(v); } sp._tr=tr; }
      const v=d<0?0:sp._tr[Math.min(f,239)], g=Math.max(0,(v-.45)/.55); sp.style.opacity=(0.08+0.92*v).toFixed(3);
      const gc=it.glowColor||'255,200,90'; if(it.neonGlow===false){ sp.style.textShadow=''; k++; continue; } sp.style.textShadow=`0 0 ${(14*g).toFixed(1)}px rgba(${gc},${(.6*g).toFixed(2)}),0 0 ${(36*g).toFixed(1)}px rgba(${gc},${(.38*g).toFixed(2)}),0 0 ${(72*g).toFixed(1)}px rgba(${gc},${(.22*g).toFixed(2)})`; k++; }
    N.style.filter=gl; N.style.opacity=(d<0?0:1)*(1-out); return; }
  if(it.fx==='bounceChars'){ const st=it.stagger||0.14, fr=it.frames||9; let k=0;   // 글자마다 정중앙 스케일 바운스(젤리 글자와 같은 값: 0.14초 간격 · 9프레임 · 에펙 Inertial Bounce), 귀여운 무드만
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; sp.style.transformOrigin='50% 60%'; const sc=scaleAt(d-k*st,fr); sp.style.opacity=sc>0.0005?1:0; sp.style.transform=Math.abs(sc-1)>1e-5?`scale(${sc.toFixed(5)})`:''; k++; }
    N.style.filter=gl; return; }
  if(it.fx==='type'||it.fx==='typeMove'){ const sps=[...N.querySelectorAll('[data-c]')]; const cps=it.cps||(it.fx==='type'?18:24), lead=it.fx==='type'?(it.lead||0.12):0;   // 타자기 초당 18자(커서 먼저) / 타이핑 이동 초당 24자, 새 글자는 2프레임 페이드
    const pos=(d-lead)*cps, n=Math.max(0,Math.min(sps.length,Math.floor(pos)+1)); sps.forEach((sp,i)=>{ sp.style.display=i<n&&d>=lead?'inline':'none'; sp.style.opacity=(it.fx==='typeMove'&&i===n-1)?Math.min(1,((pos-i)/cps)/(2/FPS)).toFixed(3):''; });
    const cu=N.querySelector('[data-cursor]'); if(cu){ const done=(sps.length-1)/cps+lead, typing=d<done; cu.style.opacity= typing?1 : (d-done<1.0 ? (((d-done)%0.5)<0.27?1:0) : 0); }   // 다 치면 두 번 깜빡이고 사라짐
    if(it.align==='center'&&it.mnode){ const w=N.getBoundingClientRect().width; it.mnode.style.left=((it.cx||(window.STAGE_W||1080)/2)-w/2-10)+'px'; }
    N.style.filter=gl; return; }
  if(it.fx==='pop3d'){
    // 장면 06과 같은 값(큰 봉우리 backOut 1.9 → 내려옴 → 43% 작은 봉우리, 글자당 1.3프레임 늦게). 자막은 작은 봉우리에서 멈춰 입체로 남음(계속 출렁이지 않게)
    const P=Object.assign({amp:.47,lag:1.3,peak2:.43,backOut:1.9,backIn:1.3,stroke:.022,lead:2},it.pop||{});
    const OUTE=x=>{const c=P.backOut;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2);}, INE=x=>{const c=P.backIn;return (c+1)*x*x*x-c*x*x;};
    const SL=P.slow||1, SEG=[[9,0,1,OUTE],[6,1,1,null],[6,1,0,INE],[3,0,0,null],[7,0,P.peak2,OUTE]].map(g=>[g[0]*SL,g[1],g[2],g[3]]);
    const wave=f=>{ if(f<0) return 0; let x=f; for(const [len,v0,v1,ez] of SEG){ if(x<len) return ez? v0+(v1-v0)*ez(x/len) : v0; x-=len; } return P.peak2; };
    const ext=it.ext||'#1C1B22', CAPH=S*0.72, sw=CAPH*P.stroke*2, f=d*FPS-P.lead; let k=0;
    for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; sp.style.webkitTextStroke=sw.toFixed(1)+'px '+ext; sp.style.paintOrder='stroke fill';
      const dd=CAPH*P.amp*wave(f-k*P.lag); sp.style.transform=dd>0.05?`translate(${(-dd).toFixed(1)}px,${(-dd).toFixed(1)}px)`:''; const o=[]; for(let i=1;i<=Math.round(dd);i++) o.push(`${i}px ${i}px 0 ${ext}`); sp.style.textShadow=o.join(','); k++; }
    N.style.opacity=(d<0?0:Math.min(1,d/(3/FPS)))*(1-out); N.style.filter=gl; return; }
  if(it.fx==='stretch'){
    // 폭 축이 있는 폰트(Roboto 등, vf)는 진짜 폭 75→100 + 굵기, 한글처럼 폭 축이 없으면 글자 가로 배율(0.5→1.08→1)에 자리 폭도 같이 바꿔 줄이 같이 넓어짐
    const P=Object.assign({lag:4,dur:18,from:.35,over:1.1,vf:false,wd:[75,100],wg:null},it.str||{});   // 장면 22(주기 30프레임 물결)에 맞춰 글자당 0.6초·이웃 4프레임
    const SM=u=>(1-Math.cos(Math.PI*Math.min(1,Math.max(0,u))))/2;   // 펴지는 곡선 = 사인 반주기(늘었다 줄었다 장면과 같은 모양)
    const sps=[...N.querySelectorAll('[data-c]')], mid=(sps.length-1)/2, f=d*FPS;
    if(!it._w0) it._w0=sps.map(sp=>{ sp.style.display='inline-block'; return sp.getBoundingClientRect().width; });
    let done=true;
    sps.forEach((sp,k)=>{ const fk=f-Math.abs(k-mid)*P.lag, u=Math.min(1,Math.max(0,fk/P.dur)); if(u<1) done=false; sp.style.opacity=f<0?0:1;
      if(P.vf){ const e=SM(u); let wd=P.wd[0]+(P.wd[1]-P.wd[0])*e, wg=P.wg? P.wg[0]+(P.wg[1]-P.wg[0])*e : null;
        if(P.wave&&u>=1){ const W=Object.assign({period:16,amp:1},P.wave===true?{}:P.wave), c=(1+Math.cos(2*Math.PI*(fk-P.dur)/W.period))/2, q=W.amp*(1-c);   // 다 펴진 뒤에도 폭·굵기가 계속 출렁임(가운데 글자부터 lag만큼 늦게 → 물결)
          wd=P.wd[1]-(P.wd[1]-P.wd[0])*q; if(P.wg) wg=P.wg[1]-(P.wg[1]-P.wg[0])*q; }
        sp.style.fontVariationSettings=(u>=1&&!P.wave)?'':`'wdth' ${wd.toFixed(1)}`+(wg!=null?`,'wght' ${wg.toFixed(0)}`:''); return; }
      const e=u<.7? P.from+(P.over-P.from)*SM(u/.7) : P.over-(P.over-1)*SM((u-.7)/.3), w=it._w0[k];
      sp.style.transformOrigin='50% 60%'; sp.style.transform=u>=1?'':`scaleX(${e.toFixed(4)})`; const m=u>=1?0:(e-1)*w/2; sp.style.margin=Math.abs(m)>0.01?`0 ${m.toFixed(2)}px`:''; });
    if(it.mnode){ const w=N.getBoundingClientRect().width; if(it.align==='center') it.mnode.style.left=((it.cx||(window.STAGE_W||1080)/2)-w/2-10)+'px'; else if(it.align==='right') it.mnode.style.left=((it.rx||1024)-w-10)+'px'; }   // 폭이 바뀌는 동안 가운데·오른쪽 기준 유지
    N.style.opacity=(d<0?0:1)*(1-out); N.style.filter=gl; return; }
  if(['slam','springY','popIn','shake','riseUp','creep','shine','kkk'].includes(it.fx)){ const f=d*30, KF=(a,x)=>{ if(x<=0) return a[0]; const n=a.length-1; if(x>=n) return a[n]; const i=Math.floor(x); return a[i]+(a[i+1]-a[i])*(x-i); };
    let sx=1, sy=1, dx=0, dy=0, op=1, end=10; N.style.transformOrigin='50% 55%';
    if(it.fx==='slam'){ sx=sy=KF([2.4,1.66,0.78,0.92,1.03,1.06,1.02,1],f); op=KF([0.45,0.85,1],f); end=8; }
    else if(it.fx==='springY'){ sy=KF([0.3,0.9,1.35,1.25,1.15,0.86,0.93,0.99,1],f); N.style.transformOrigin='50% 85%'; end=9; }
    else if(it.fx==='popIn'){ sx=sy=KF([0.06,0.42,0.86,1.04,1],f); end=5; }
    else if(it.fx==='shake'){ sx=sy=KF([0.1,0.6,0.95,1.01,1],f); end=16; if(f>=3&&f<15){ const r=prng((it.seed||5)*131+Math.floor(f)), A=S*(0.11*(1-(f-3)/12)+0.025); dx=(r()*2-1)*A; dy=(r()*2-1)*A*0.6; } }
    else if(it.fx==='riseUp'||it.fx==='shine'){ sy=KF([2.1,1],f); dy=0.75*S*KF([0.45,0.32,-0.27,-0.21,-0.08,-0.01,-0.06,-0.03,0],f); op=KF([0.5,1],f); N.style.transformOrigin='50% 85%'; end=9; }
    else if(it.fx==='creep'){ sx=sy=0.72+0.28*Math.min(1,f/24); op=Math.min(1,f/3); end=25; }
    if(it.fx==='kkk'){ const G=it.kGap||2, R=it.rotMax??14, V=it.kVar??1, cols=it.kkkColors; let k=0;   // 글자마다 G프레임 간격으로 0→1.18→0.96→1(3프레임), 기울기 ±R°, 크기 0.85~1.2(V=0이면 고르게)
      for(const sp of N.querySelectorAll('[data-c]')){ if(!sp.textContent.trim()) continue; sp.style.display='inline-block'; sp.style.transformOrigin='50% 60%'; const r=prng((it.seed||3)*977+k*31), rot=(r()*2-1)*R, sc0=1+V*(r()*0.35-0.15), yy=V*(r()*2-1)*0.08*S, fk=f-(it.kTimes&&it.kTimes[k]!==undefined?it.kTimes[k]*30:k*G);
        const sc=fk<0?0:KF([0,1.18,0.96,1],fk)*sc0; sp.style.opacity=fk<0?0:1; sp.style.transform=`translateY(${yy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(4)})`; if(cols){ const c=cols[k%cols.length]; if(sp.dataset.lkg) sp.style.setProperty('--lkbg',(it.kkkDots?'radial-gradient(circle, rgba(255,255,255,.32) 0 24%, transparent 27%) 0 0/0.2em 0.2em, ':'')+`linear-gradient(${c},${c})`); else sp.style.color=c; } k++; }
      N.style.transform=''; N.style.opacity=(d<0?0:1)*(1-out); N.style.filter=gl; return; }
    let bl=''; if(it.fx==='shine'){ const k=f<2?0:Math.max(0,1-(f-2)/16); if(k>0.01) bl=` drop-shadow(0 0 ${(0.32*S*k).toFixed(1)}px rgba(255,214,110,${(0.95*k).toFixed(2)}))`; }
    N.style.opacity=(d<0?0:op)*(1-out); N.style.transform=f>=end?'':`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`; N.style.filter=(gl+bl).trim();
    if(it.star){ const s0=it.fx==='shine'?1:0;   // 별 반짝(yqH): 오른쪽 → 가운데 → 왼쪽으로 4프레임씩 건너뛰며 커졌다 작아짐
      if(!it._star){ const st=document.createElement('div'); st.innerHTML='<svg viewBox="-1 -1 2 2" width="100%" height="100%"><path d="M0,-1 C.1,-.1 .1,-.1 1,0 C.1,.1 .1,.1 0,1 C-.1,.1 -.1,.1 -1,0 C-.1,-.1 -.1,-.1 0,-1Z" fill="#fff"/></svg>'; st.style.cssText=`position:absolute;width:${(S*0.95).toFixed(0)}px;height:${(S*0.95).toFixed(0)}px;pointer-events:none;filter:drop-shadow(0 0 ${(S*0.06).toFixed(1)}px #fff) drop-shadow(0 0 ${(S*0.16).toFixed(1)}px rgba(255,240,200,.9));z-index:3`; N.appendChild(st); it._star=st; }
      const W=N.offsetWidth, H=N.offsetHeight, P=[0.86,0.5,0.14], fs=f-(s0?6:1), hop=Math.floor(fs/4), u=(fs-hop*4)/4, st=it._star;
      if(fs<0||hop>2){ st.style.opacity=0; } else { const e=Math.sin(Math.PI*u); st.style.opacity=e.toFixed(3); st.style.left=(W*P[hop]-S*0.475).toFixed(1)+'px'; st.style.top=(H*0.42-S*0.475).toFixed(1)+'px'; st.style.transform=`scale(${(0.35+0.85*e).toFixed(3)}) rotate(${(u*40).toFixed(1)}deg)`; } }
    if(it.glint){ const sps=[...N.querySelectorAll('[data-c]')].filter(sp=>sp.textContent.trim()), n=sps.length, f0=it.fx==='shine'?10:6, dur=(it.shineFor??1.4)*30;
      const slot=Math.floor((f-f0)/2), on=new Set(); if(f>=f0&&f<f0+dur&&n){ const r=prng((it.seed||9)*7919+slot); on.add(Math.floor(r()*n)); if(slot%3===0) on.add(Math.floor(r()*n)); }
      sps.forEach((sp,i)=>{ if(sp.dataset.lkg){ if(sp._lk0===undefined) sp._lk0=sp.style.getPropertyValue('--lkbg'); sp.style.setProperty('--lkbg',on.has(i)?'linear-gradient(#FFFFFF,#FFFDF2)':sp._lk0); } else { if(sp._c0===undefined) sp._c0=sp.style.color; sp.style.color=on.has(i)?'#FFFFFF':sp._c0; } }); }
    return; }
  let tr='', b=0, op=1;
  if(it.fx==='zoomOut'){ const p=EIN(Math.min(1,d/0.5)); tr=`scale(${(1.35-0.35*p).toFixed(4)})`; b=8*(1-EIN(Math.min(1,d/0.3))); op=EIN(Math.min(1,d/0.2)); }   // 1.35배 → 1, 0.5초, 그 뒤 멈춤
  else if(it.fx==='zoomIn'){ const p=EIN(Math.min(1,d/0.5)); tr=`scale(${(0.72+0.28*p).toFixed(4)})`; b=6*(1-EIN(Math.min(1,d/0.3))); op=EIN(Math.min(1,d/0.2)); }   // 0.72배 → 1, 0.5초, 그 뒤 멈춤
  else if(it.fx==='rot3d'){ const p=EIN(Math.min(1,d/0.6)); N.style.transformOrigin='50% 100%'; tr=`perspective(900px) rotateX(${(75*(1-p)).toFixed(2)}deg)`; op=EIN(Math.min(1,d/0.25)); }   // 바닥을 축으로 75° 누웠다가 일어섬, 0.6초
  N.style.opacity=op*(1-out); N.style.transform=d>=(it.fx==='rot3d'?0.6:0.5)?'':tr; N.style.filter=((b>0.05?`blur(${b.toFixed(2)}px)`:'')+gl).trim(); }   // 다 들어오면 변형을 지워 완전히 멈춤(떨림 0)
const WARPS=[];
window.__warpState=function(T){ const out=[]; WARPS.forEach((it,i)=>{ const c=it._cs||it.card, a0=c.in+(it.delay||0), t=it.speed&&it.speed!==1? a0+(T-a0)*it.speed : T, d=t-a0;
    if(t<a0-0.01||t>c.out-1e-6||!it.mnode||!it._deco||!it._deco.warp) return; const Q=it._deco.warp, r=it.mnode.getBoundingClientRect(), S=Q.S, m=0.8*S;
    out.push({ i, S, d, e:EOUT2(seg(d,0,0.5)), per:Q.per, seed:Q.seed, amp:(Q.amp/(0.105*S)), x:Math.floor(r.left-m), y:Math.floor(r.top-m), w:Math.ceil(r.width+2*m), h:Math.ceil(r.height+2*m) }); }); return out; };
window.__warpMode=function(m){ let st=document.getElementById('cms-wonly-css'); if(!st){ st=document.createElement('style'); st.id='cms-wonly-css'; st.textContent='.cms-wonly *{visibility:hidden!important}.cms-wonly .cms-w,.cms-wonly .cms-w *{visibility:visible!important}html.cms-wonly,html.cms-wonly body{background:transparent!important}'; document.head.appendChild(st); }
  const R=document.documentElement; R.classList.toggle('cms-wonly',m==='only');
  for(const it of WARPS){ const N=it.mnode; if(!N) continue; N.classList.toggle('cms-w',m==='only'); N.style.visibility=m==='others'?'hidden':''; N.style.filter=m==='all'?it._deco.warp.fid:'none'; } };
window.seek=function(T){
  for(const it of ELS){ const c=it._cs||it.card, a0=c.in+(it.delay||0), t=it.speed&&it.speed!==1? a0+(T-a0)*it.speed : T, noexit=(window.NOEXIT||c.exit===false), out=noexit?0:EOUT(seg(t,c.out-0.28,0.28)); let y=0, op=1;
    const d=t-a0;
    if(it._deco) decoSeek(it,d,!(t<a0-0.01||t>c.out-1e-6));
    if(it._ul){ const U=it._ulU, p=EMOVE(seg(d,U.at??0.2,U.dur??0.28)); it._ul.style.transform=p>=1?'':`scaleX(${p.toFixed(4)})`; }
    if(it.cut){ const vis=!(t<a0-1e-6||t>c.out-1e-6); it.node.style.opacity=vis?1:0; it.node.style.transform=''; it.node.style.filter=(it.shY!==undefined||lookOf(it))?glowCss(it).trim():''; continue; }
    if(it.fx){ fxSeek(it,t,a0,d,out); continue; }
    if(it.colorKeys){ const k=it.colorKeys, a=seg(t,k[0][0],k[1][0]-k[0][0]), c0=rgba(k[0][1]), c1=rgba(k[1][1]); const col=`rgba(${c0.map((v,i)=>i<3?Math.round(v+(c1[i]-v)*a):(v+(c1[i]-v)*a).toFixed(3)).join(',')})`; it.node.style.color=col; for(const sp of it.node.children) if(!sp.style.background) sp.style.color=col; }   // 글자 전체 색(조각 색 덮어씀)
    if(it.scaleIn && it.kind==='text'){ // 스케일 바운스(정중앙) — 등장은 스케일만, 퇴장 없음이면 컷과 같이 사라짐
      const sc=scaleAt(d,it.scaleIn.frames||7); let yy=0; if(it.drop){ yy=(1-DROP(seg(t,a0,it.drop.dur||0.46)))*it.drop.dy; }
      const vis=!(t<a0-0.01||t>c.out-1e-6||sc<=0.0005); it.node.style.opacity=vis?(1-out):0;
      it.node.style.transform=((Math.round(yy)?`translateY(${Math.round(yy)}px) `:'')+(Math.abs(sc-1)>1e-5?`scale(${sc.toFixed(5)})`:'')).trim();
      const b=it.focus?12*(1-EIN(seg(t,a0,0.22))):0; it.node.style.filter=((b>0.05?`blur(${b.toFixed(2)}px)`:'')+glowCss(it)).trim(); continue; }
    if(it.drop){ const a=DROP(seg(t,a0,it.drop.dur||0.46)); const fa=EIN(seg(t,a0,0.45)); it.node.style.opacity=(t<a0-0.01||t>c.out-1e-6)?0:fa*(1-out);
      const yy=Math.round((1-a)*it.drop.dy); it.node.style.transform=yy?`translateY(${yy}px)`:''; if(it.mnode) it.mnode.style.overflow='visible'; continue; }
    if(it.kind==='box' && it.scaleIn){
      const vis=!(t<a0-0.01||t>c.out-1e-6), w=it.node.offsetWidth+(it.padx||14)*2, sc=vis?scaleAt(d,it.scaleIn.frames||7):0, tf=Math.abs(sc-1)>1e-5?`scale(${sc.toFixed(5)})`:'';
      it.bnode.style.width=px(w)+'px'; it.bnode.style.transformOrigin='50% 50%'; it.bnode.style.transform=tf; it.mnode.style.transformOrigin=`${(w/2).toFixed(1)}px ${(it.h/2).toFixed(1)}px`; it.mnode.style.transform=tf; it.mnode.style.overflow='visible';
      const on=vis&&sc>0.0005; it.bnode.style.opacity=on?(1-out):0; it.node.style.opacity=on?1:0; it.node.style.transform=''; continue; }
    if(it.kind==='box'){ const vis=!(t<a0-0.01||t>c.out-1e-6); const bb=EIN(seg(t,a0,0.38)); it.bnode.style.width=px((it.node.getBoundingClientRect().width+(it.padx||14)*2)*bb)+'px'; it.bnode.style.opacity=vis?(1-out):0; it.node.style.opacity=vis?1:0;
      const tt=EIN(seg(t,a0+0.1,0.4)); y=(1-tt)*it.h; it.node.style.transform=`translateY(${px(y-out*it.h)}px)`; continue; }
    if(it.kind==='img' && it.pop==='ae'){ // 이미지도 에펙 스케일 바운스(정중앙, 기본 9프레임)
      const sc=scaleAt(d,it.frames||9); const vis=!(t<a0-0.01||t>c.out-1e-6||sc<=0.0005); it.node.style.opacity=vis?(1-out):0;
      it.node.style.transform=Math.abs(sc-1)>1e-5?`scale(${sc.toFixed(5)})`:''; const b=10*(1-EIN(seg(t,a0,0.22))); it.node.style.filter=b>0.05?`blur(${b.toFixed(2)}px)`:''; continue; }
    if(it.kind==='img' && it.pop==='scale'){ // 오브젝트 스케일 바운스(정중앙 기준): 0.6→1.10 → 0.96 → 1.02 → 1 (눌림·튐·안착)
      let sc; if(d<0) sc=0.6; else if(d<0.30) sc=0.6+0.5*EIN(d/0.30); else if(d<0.44) sc=1.10-0.14*EMOVE((d-0.30)/0.14); else if(d<0.58) sc=0.96+0.06*EMOVE((d-0.44)/0.14); else if(d<0.72) sc=1.02-0.02*EMOVE((d-0.58)/0.14); else sc=1;
      const o=EIN(seg(t,a0,0.12))*(1-out); it.node.style.opacity=(t<a0-0.01||t>c.out+0.01)?0:o; it.node.style.transform=Math.abs(sc-1)>0.0005?`scale(${sc.toFixed(4)})`:'';
      const b=10*(1-EIN(seg(t,a0,0.22))); it.node.style.filter=b>0.05?`blur(${b.toFixed(2)}px)`:''; continue; }
    if(it.anim==='wipe'){ const a=EMOVE(seg(t,a0,it.dur||0.6)); it.node.style.clipPath= a>=1 ? '' : `inset(-60px calc(${((1-a)*100).toFixed(2)}% - ${(60*a).toFixed(1)}px) -60px -60px)`; op=1-out; y=-out*30; }
    else if(it.anim==='appear'){ const a=EIN(seg(t,a0,0.3)); op=a*(1-out); y=0; }   // 제자리 페이드(칩 와이프와 같이)
    else if(it.anim==='sub'){ op=seg(t,a0,4/FPS)*(1-seg(t,c.out-0.12,0.12)); y=0; it.node.style.opacity=(t<a0-1e-6||t>c.out-1e-6)?0:op; it.node.style.transform=''; it.node.style.filter=glowCss(it).trim(); continue; }   // 하단 나레이션 자막: 한 문장씩 통째로(타이핑 금지 — 눈이 자막만 따라감). 말 시작 0.1초 전에 in을 둔다
    else if(it.anim==='fade'){ const a=EIN(seg(t,a0,0.45)); op=a*(1-out); y=(1-a)*24-out*30; }
    else if(it.anim==='soft'){ const a=EIN(seg(t,a0,it.dur||0.9)); op=a*(1-out); y=(1-a)*(it.rise||28)-out*30; }
    else if(it.bounce){ if(d<0) y=it.size*1.3; else if(d<0.40) y=it.size*1.3*(1-EIN(d/0.40)); else { const u=d-0.40; y = u<0.10? -18*EIN(u/0.10) : u<0.24? -18+24*EMOVE((u-0.10)/0.14) : u<0.38? 6-6*EMOVE((u-0.24)/0.14) : 0; } y-=out*it.size*1.3; }
    else { const a=EIN(seg(t,a0,0.5)); const H=it.kind==='img'?it.h+40:it.mh; y=(1-a)*H - out*H; }
    it.node.style.opacity=(t<a0-0.01||t>c.out+(noexit?-1e-6:0.01))?0:op;
    const yy=px(y); it.node.style.transform=yy?`translateY(${yy}px)`:'';
    if(it.chipWipe){ for(const sp of it.node.querySelectorAll('[data-chip]')){ const w=EIN(seg(t,a0,it.chipWipe.dur||0.38)); sp.style.clipPath=`inset(-2px ${((1-w)*100).toFixed(2)}% -2px -2px round ${sp.style.borderRadius})`;
        const r=EIN(seg(t,a0+(it.chipWipe.lag||0.08),it.chipWipe.rise||0.42)); const inn=sp.firstChild; const hh=sp.getBoundingClientRect().height; const yy=Math.round((1-r)*hh); inn.style.transform=yy?`translateY(${yy}px)`:''; } }
    if(it.focus!==false && it.anim!=='wipe' && (it.focus || it.align || it.kind==='circle')){ const b=(it.anim==='soft'?14:12)*(1-EIN(seg(t,a0,it.anim==='soft'?(it.dur||0.9)*0.75:0.22))); const fl=(b>0.05?`blur(${b.toFixed(2)}px)`:'')+glowCss(it); it.node.style.filter=fl.trim(); }
  }
};
window.__clipCheck=function(t){ window.seek(t); const out=[];
  for(const it of ELS){ if(!it.mnode||!it.node) continue; const op=parseFloat(it.node.style.opacity||'1'); if(op<0.02) continue;
    if(getComputedStyle(it.mnode).overflow==='visible') continue;
    const f=it.node.style.filter||''; const bl=(f.match(/blur\(([\d.]+)px\)/)||[0,0])[1]*2; const gl=Math.max(it.glow?(it.glowR||13):0,lookPad(it)); const m=Math.max(+bl,gl);
    const r=it.node.getBoundingClientRect(), k=it.mnode.getBoundingClientRect();
    const over={top:k.top-(r.top-m), bottom:(r.bottom+m)-k.bottom, left:k.left-(r.left-m), right:(r.right+m)-k.right};
    for(const [side,v] of Object.entries(over)) if(v>1) out.push({t, item:(typeof it.text==='string'?it.text:(it.text||[]).map?.(g=>g.t).join(''))||it.src, side, px:Math.round(v)}); }
  return out; };
const kitDone=()=>new Promise(r=>{ const t0=Date.now(); (function w(){ if(/wf-(active|inactive)/.test(document.documentElement.className)||Date.now()-t0>15000) r(); else setTimeout(w,100); })(); });
Promise.resolve(window.CARDS).then(cards=>{ build(cards); return kitDone(); }).then(()=>window.__fontsReady).then(()=>document.fonts.ready).then(()=>new Promise(r=>setTimeout(r,300))).then(()=>{ layout(); window.seek(0); window.__ready=true; });
