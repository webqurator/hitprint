// 공 튀기기 (ballBounce) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "ballBounce",
 "key": "ballBounce",
 "ko": "공 튀기기",
 "lang": "KO",
 "pair": [
  "꾸불림체",
  "Great Vibes"
 ],
 "dur": 2.5,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#FFE3EC"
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
     "font": "KKB",
     "text": "두근",
     "align": "center",
     "y": 470,
     "size": 300,
     "color": "#7A1238",
     "scaleIn": {
      "frames": 7
     },
     "stack": "s09"
    },
    {
     "kind": "text",
     "font": "KKB",
     "text": "두근",
     "align": "center",
     "y": 760,
     "size": 300,
     "color": "#7A1238",
     "scaleIn": {
      "frames": 7
     },
     "delay": 0.22,
     "stack": "s09",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "GV",
     "text": "심장이 쿵쿵",
     "align": "center",
     "y": 1075,
     "size": 66,
     "color": "#2E5BFF",
     "anim": "soft",
     "dur": 0.7,
     "delay": 0.7,
     "stack": "s09",
     "gap": -0.06
    }
   ]
  }
 ],
 "noteY": 1330,
 "pairCss": [
  "font-family:'Kkubu'",
  "font-family:'Great Vibes','Pretend';font-size:38px"
 ],
 "fonts": {
  "KKB": "font-family:'Kkubu';letter-spacing:-0.02em",
  "GV": "font-family:'Great Vibes','Pretend';letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "예능"
};
