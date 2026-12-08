// 태그 더미 (tagPile) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "tagPile",
 "key": "tagPile",
 "ko": "태그 더미",
 "lang": "KO",
 "pair": [
  "수트",
  "Yellowtail"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#FEFAE0"
 },
 "stk": [],
 "mod": {
  "type": "tagstack",
  "font": "SUIT",
  "cy": 800,
  "gap": 0.12,
  "at": 0.1,
  "stagger": 0.09,
  "lines": [
   {
    "t": "삼국지",
    "size": 300,
    "color": "#283618",
    "w": 900
   },
   {
    "t": "한 줄",
    "size": 210,
    "color": "#283618",
    "w": 900
   },
   {
    "t": "요약",
    "size": 260,
    "color": "#BC6C25",
    "w": 900
   }
  ],
  "tags": [
   {
    "t": "역사",
    "line": 0,
    "ax": 0.93,
    "ay": 0.16,
    "bg": "#BC6C25",
    "color": "#fff",
    "font": "68px 'Yellowtail','Pretend'",
    "at": 0.75,
    "rot": -6
   },
   {
    "t": "드라마",
    "line": 1,
    "ax": 0.04,
    "ay": 0.92,
    "bg": "#283618",
    "color": "#fff",
    "font": "68px 'Yellowtail','Pretend'",
    "at": 0.9,
    "rot": 4
   },
   {
    "t": "반전",
    "line": 2,
    "ax": 0.92,
    "ay": 0.86,
    "bg": "#283618",
    "color": "#fff",
    "font": "68px 'Yellowtail','Pretend'",
    "at": 1.05,
    "rot": -3
   }
  ],
  "fitW": 740
 },
 "extra": [
  {
   "css": "position:absolute;left:0;width:1080px;text-align:center;top:347px;font:500 40px 'Paper';letter-spacing:-.02em;color:#283618",
   "html": "바쁜 사람을 위한 역사",
   "at": 0.05
  },
  {
   "css": "position:absolute;left:0;width:1080px;text-align:center;top:1260px;font:500 38px 'Paper';letter-spacing:-.02em;color:#283618",
   "html": "끝까지 보면 다 보여요 →",
   "at": 1.2
  }
 ],
 "pairCss": [
  "font-family:'SUIT';font-weight:600",
  "font-family:'Yellowtail','Pretend';font-size:36px"
 ],
 "fonts": {},
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
