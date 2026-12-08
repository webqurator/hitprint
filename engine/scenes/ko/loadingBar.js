// 로딩 바 (loadingBar) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "loadingBar",
 "key": "loadingBar",
 "ko": "로딩 바",
 "lang": "EN",
 "pair": [
  "Michroma",
  "Orbitron"
 ],
 "dur": 4,
 "bg": {
  "grain": 0.25,
  "type": "dark",
  "color": "#0D0221",
  "center": "#241046"
 },
 "stk": [
  {
   "src": "sparkle.png",
   "x": 955,
   "y": 449,
   "w": 54,
   "at": 0.9
  }
 ],
 "mod": {
  "type": "y2k",
  "lines": [
   {
    "t": "다음",
    "y": 490,
    "font": "140px 'Michroma','GMK'"
   },
   {
    "t": "단계",
    "y": 660,
    "font": "140px 'Michroma','GMK'",
    "dx": -12,
    "maxW": 930
   }
  ],
  "at": 0.1,
  "shineAt": 0.85,
  "sub": "3장",
  "subY": 869,
  "subFont": "400 40px 'Orbitron','Galmuri11'",
  "blue": "#FF6EC7",
  "barW": 872,
  "barH": 46,
  "barY": 1049,
  "segs": 12,
  "loadAt": 0.9,
  "loadDur": 2
 },
 "pairCss": [
  "font-family:'Michroma','GMK'",
  "font-family:'Orbitron','Galmuri11';font-size:26px"
 ],
 "fonts": {},
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "예능"
};
