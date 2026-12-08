// 손폰 스티커 (phoneSticker) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "phoneSticker",
 "key": "phoneSticker",
 "ko": "손폰 스티커",
 "lang": "KO",
 "pair": [
  "Wanted Sans",
  "DM Mono"
 ],
 "dur": 2.5,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#2D6A4F",
  "light": true
 },
 "stk": [],
 "cards": [
  {
   "in": 0.15,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "WAN9",
     "text": "이 이야기",
     "align": "center",
     "y": 380,
     "size": 130,
     "color": "#F2F0EC",
     "anim": "fade",
     "focus": true
    },
    {
     "kind": "text",
     "font": "WAN9",
     "text": [
      {
       "t": "실화 주의",
       "chip": "#FF70A6",
       "c": "#1A1033",
       "r": 0,
       "cp": "0 0.14em 0"
      }
     ],
     "align": "center",
     "y": 505,
     "size": 130,
     "color": "#F2F0EC",
     "anim": "appear",
     "chipWipe": {
      "dur": 0.38
     },
     "focus": false,
     "delay": 0.35
    }
   ]
  }
 ],
 "noteY": 1300,
 "pairY": 270,
 "pairCss": [
  "font-family:'Wanted';font-weight:900",
  "font-family:'DM Mono';font-weight:500"
 ],
 "fonts": {
  "WAN9": "font-family:'Wanted';font-weight:900;letter-spacing:-0.04em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
