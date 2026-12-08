// 낙하 (fallIn) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "fallIn",
 "key": "fallIn",
 "ko": "낙하",
 "lang": "EN",
 "pair": [
  "Bodoni Moda",
  "Poppins"
 ],
 "dur": 2.5,
 "bg": {
  "grain": 0.3,
  "type": "concrete",
  "color": "#b9c4d0"
 },
 "stk": [],
 "cards": [
  {
   "in": 0.7,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "BOD5",
     "text": "그리고",
     "align": "center",
     "y": 900,
     "size": 150,
     "color": "#14213D",
     "drop": {
      "dy": -231,
      "dur": 0.46
     },
     "stack": "s13"
    },
    {
     "kind": "text",
     "font": "BODI",
     "text": "정적.",
     "align": "center",
     "y": 1040,
     "size": 122,
     "color": "#D62828",
     "anim": "fade",
     "focus": true,
     "delay": 0.42,
     "stack": "s13",
     "gap": 0.08
    },
    {
     "kind": "text",
     "font": "POP5",
     "text": "아무도 못 움직였다",
     "align": "center",
     "y": 1170,
     "size": 34,
     "color": "#14213D",
     "anim": "appear",
     "delay": 0.8,
     "stack": "s13",
     "gap": 0.6
    }
   ]
  }
 ],
 "noteY": 1270,
 "textRot": {
  "deg": 2,
  "ox": 540,
  "oy": 1030
 },
 "pairCss": [
  "font-family:'Bodoni','MaruBuri';font-weight:500",
  "font-family:'Poppins','Pretend';font-weight:500"
 ],
 "fonts": {
  "BOD5": "font-family:'Bodoni','MaruBuri';font-weight:500;letter-spacing:-0.02em",
  "BODI": "font-family:'Bodoni','MaruBuri';font-style:italic;font-weight:500;letter-spacing:-0.02em",
  "POP5": "font-family:'Poppins','Pretend';font-weight:500;letter-spacing:-0.01em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
