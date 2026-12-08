// 어절 밀기 (wordPush) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "wordPush",
 "key": "wordPush",
 "ko": "어절 밀기",
 "lang": "KO",
 "pair": [
  "어그로체",
  "Yellowtail"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.35,
  "type": "block",
  "color": "#14213D",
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
     "font": "AGR7",
     "text": "말 한마디로",
     "align": "center",
     "y": 640,
     "size": 150,
     "color": "#FCA311",
     "fx": "slide",
     "stack": "s01"
    },
    {
     "kind": "text",
     "font": "AGR7",
     "text": "역사가",
     "align": "center",
     "y": 800,
     "size": 150,
     "color": "#FCA311",
     "fx": "slide",
     "delay": 0.34,
     "stack": "s01",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "AGR7",
     "text": "바뀌었다",
     "align": "center",
     "y": 960,
     "size": 150,
     "color": "#FCA311",
     "fx": "slide",
     "delay": 0.6,
     "stack": "s01",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "YT",
     "text": "단 한마디로",
     "align": "center",
     "y": 1130,
     "size": 67,
     "color": "#F2F0EC",
     "anim": "soft",
     "dur": 0.7,
     "delay": 1.05,
     "stack": "s01",
     "gap": -0.06
    }
   ]
  }
 ],
 "noteY": 1300,
 "pairCss": [
  "font-family:'Aggro';font-weight:700",
  "font-family:'Yellowtail','Pretend';font-size:36px"
 ],
 "fonts": {
  "AGR7": "font-family:'Aggro';font-weight:700;letter-spacing:-0.04em",
  "YT": "font-family:'Yellowtail','Pretend';letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
