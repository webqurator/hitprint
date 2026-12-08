// 타자 후 이동 (typeShift) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "typeShift",
 "key": "typeShift",
 "ko": "타자 후 이동",
 "lang": "EN",
 "pair": [
  "Playfair Display",
  "Source Sans 3"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#FFE5D9"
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
     "font": "ITG6",
     "text": "작지만",
     "align": "center",
     "y": 810,
     "size": 150,
     "color": "#4A1942",
     "fx": "typeMove"
    },
    {
     "kind": "text",
     "font": "ITG6",
     "text": "강하다.",
     "align": "center",
     "y": 985,
     "size": 150,
     "color": "#4A1942",
     "fx": "typeMove",
     "delay": 0.36
    },
    {
     "kind": "text",
     "font": "SRC4",
     "text": "머리에 박히는 사실",
     "align": "center",
     "y": 1185,
     "size": 40,
     "color": "#4A1942",
     "anim": "appear",
     "delay": 1.1
    }
   ]
  }
 ],
 "noteY": 1320,
 "pairY": 270,
 "pairCss": [
  "font-family:'Playfair Display','MaruBuri';font-weight:600",
  "font-family:'Source3','Pretend'"
 ],
 "fonts": {
  "ITG6": "font-family:'Playfair Display','MaruBuri';font-weight:600;letter-spacing:-0.02em",
  "SRC4": "font-family:'Source3','Pretend';font-weight:400;letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
