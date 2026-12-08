// 초점 (focusIn) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "focusIn",
 "key": "focusIn",
 "ko": "초점",
 "lang": "KO",
 "pair": [
  "온글잎 박다현체",
  "DM Mono"
 ],
 "dur": 2.5,
 "bg": {
  "grain": 0.3,
  "type": "gridTorn",
  "color": "#C1121F",
  "line": "rgba(255,255,255,.16)",
  "ty": 5000,
  "th": 10,
  "light": true
 },
 "stk": [],
 "cards": [
  {
   "in": 0.55,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "MARU7",
     "text": "잊혀졌던 게",
     "align": "center",
     "y": 795,
     "size": 146,
     "color": "#F1FAEE",
     "anim": "fade",
     "focus": true,
     "stack": "s11"
    },
    {
     "kind": "text",
     "font": "MARU7",
     "text": "되살아나요",
     "align": "center",
     "y": 960,
     "size": 146,
     "color": "#F1FAEE",
     "anim": "fade",
     "focus": true,
     "delay": 0.25,
     "stack": "s11",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "MONO",
     "text": "1953년 기록 보관소에서",
     "align": "center",
     "y": 1150,
     "size": 40,
     "color": "#F1FAEE",
     "anim": "appear",
     "delay": 0.8,
     "stack": "s11",
     "gap": 0.6
    }
   ]
  }
 ],
 "noteY": 1365,
 "extra": [
  {
   "css": "position:absolute;left:300px;top:642px;font:500 26px 'DM Mono','Galmuri11';color:rgba(241,250,238,.7);letter-spacing:0;transform-origin:240px 675.6px",
   "html": "사건 파일 1953",
   "at": 0.4,
   "rot": -1.5
  }
 ],
 "textRot": {
  "deg": -1.5,
  "ox": 540,
  "oy": 1317.6
 },
 "pairCss": [
  "font-family:'온글잎 박다현체'",
  "font-family:'DM Mono','Galmuri11';font-weight:500"
 ],
 "fonts": {
  "MARU7": "font-family:'온글잎 박다현체';font-weight:400;letter-spacing:0;word-spacing:-0.14em",
  "MONO": "font-family:'DM Mono','Galmuri11';font-weight:500;letter-spacing:-0.03em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "감성"
};
