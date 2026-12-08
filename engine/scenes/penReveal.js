// 쓱 써지기 (penReveal) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "penReveal",
 "key": "penReveal",
 "ko": "쓱 써지기",
 "lang": "EN",
 "pair": [
  "Pacifico",
  "Montserrat"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.35,
  "type": "gridTorn",
  "color": "#14385C",
  "line": "rgba(0,0,0,0)",
  "ty": 520,
  "th": 700,
  "seed": 5,
  "light": true
 },
 "stk": [
  {
   "src": "tape_gen_yellow.png",
   "x": 410,
   "y": 470,
   "w": 230,
   "rot": 10,
   "at": 0.02
  }
 ],
 "cards": [
  {
   "in": 0.15,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "PAC",
     "text": "dear,",
     "align": "center",
     "y": 598,
     "size": 190,
     "color": "#FFD166",
     "anim": "wipe",
     "dur": 0.7,
     "stack": "s14"
    },
    {
     "kind": "text",
     "font": "PAC",
     "text": "diary",
     "align": "center",
     "y": 818,
     "size": 190,
     "color": "#FFD166",
     "anim": "wipe",
     "dur": 0.8,
     "delay": 0.55,
     "stack": "s14",
     "gap": 0.05
    },
    {
     "kind": "text",
     "font": "MON4",
     "text": "an old letter found in 1945",
     "align": "center",
     "y": 1088,
     "size": 44,
     "color": "#2F2F4F",
     "anim": "appear",
     "delay": 1.3,
     "stack": "s14",
     "gap": 0.7
    }
   ]
  }
 ],
 "noteY": 1300,
 "pairCss": [
  "font-family:'Pacifico'",
  "font-family:'Montserrat';font-weight:500"
 ],
 "fonts": {
  "PAC": "font-family:'Pacifico';letter-spacing:0",
  "MON4": "font-family:'Montserrat';font-weight:400;letter-spacing:-0.01em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "감성"
};
