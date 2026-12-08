// 잔잔 등장 (softIn) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "softIn",
 "key": "softIn",
 "ko": "잔잔 등장",
 "lang": "EN",
 "pair": [
  "Cormorant Garamond",
  "Lato"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.3,
  "type": "gridTorn",
  "color": "#5A189A",
  "line": "rgba(0,0,0,0)",
  "ty": 640,
  "th": 560,
  "seed": 11,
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
     "font": "CORI",
     "text": "바다는",
     "align": "center",
     "y": 440,
     "size": 150,
     "color": "#F8EDEB",
     "anim": "soft",
     "dur": 0.9
    },
    {
     "kind": "text",
     "font": "CORI",
     "text": "기억한다.",
     "align": "center",
     "y": 790,
     "size": 230,
     "color": "#5A189A",
     "anim": "soft",
     "dur": 0.9,
     "delay": 0.35
    },
    {
     "kind": "text",
     "font": "LATO3s",
     "text": "어느 항구의 이야기",
     "align": "center",
     "y": 1245,
     "size": 46,
     "color": "#F8EDEB",
     "anim": "soft",
     "dur": 0.9,
     "delay": 0.8
    }
   ]
  }
 ],
 "noteY": 1320,
 "pairCss": [
  "font-family:'Cormorant','MaruBuri';font-weight:600",
  "font-family:'Lato','Pretend';font-weight:400"
 ],
 "fonts": {
  "CORI": "font-family:'Cormorant','MaruBuri';font-style:italic;font-weight:500;letter-spacing:-0.02em",
  "LATO3s": "font-family:'Lato','Pretend';font-weight:300;letter-spacing:.005em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "감성"
};
