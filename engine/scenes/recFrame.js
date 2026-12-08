// 녹화 화면 (recFrame) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "recFrame",
 "key": "recFrame",
 "ko": "녹화 화면",
 "lang": "KO",
 "pair": [
  "Neo둥근모",
  "Orbitron"
 ],
 "dur": 3.5,
 "bg": {
  "grain": 0.3,
  "type": "paperTex",
  "color": "#E9E4F5"
 },
 "stk": [],
 "cards": [
  {
   "in": 0.05,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "NDGM",
     "text": "그날 밤에",
     "align": "center",
     "y": 330,
     "size": 128,
     "color": "#2B2D42",
     "anim": "fade",
     "focus": true,
     "stack": "s40"
    },
    {
     "kind": "text",
     "font": "NDGM",
     "text": "찍힌 장면",
     "align": "center",
     "y": 470,
     "size": 128,
     "color": "#3A86FF",
     "anim": "fade",
     "focus": true,
     "delay": 0.12,
     "stack": "s40",
     "gap": 0.15
    }
   ]
  }
 ],
 "mod": {
  "type": "camcorder",
  "x": 100,
  "y": 700,
  "scale": 1.9,
  "capAt": 1,
  "cap": "새벽 세 시의 기록",
  "cps": 12,
  "skew": 3,
  "capSize": 26,
  "lcd": [
   [
    240,
    158
   ],
   [
    412,
    191
   ],
   [
    410,
    323
   ],
   [
    241,
    286
   ]
  ]
 },
 "pairCss": [
  "font-family:'NeoDGM'",
  "font-family:'Orbitron';font-size:26px"
 ],
 "fonts": {
  "NDGM": "font-family:'NeoDGM';letter-spacing:0;text-shadow:8px 0 0 currentColor"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "감성"
};
