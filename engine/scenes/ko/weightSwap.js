// 굵기 바꾸기 (weightSwap) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "weightSwap",
 "key": "weightSwap",
 "ko": "굵기 바꾸기",
 "lang": "EN",
 "pair": [
  "Montserrat",
  "Lato"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.3,
  "type": "gridTorn",
  "color": "#D62828",
  "line": "rgba(255,255,255,.18)",
  "ty": 560,
  "th": 560,
  "light": true
 },
 "stk": [
  {
   "src": "sticky.png",
   "x": 80,
   "y": 250,
   "w": 250,
   "rot": -9,
   "at": 0.05
  },
  {
   "src": "paperclip.png",
   "x": 820,
   "y": 470,
   "w": 110,
   "rot": 18,
   "at": 0.2
  },
  {
   "src": "red_paper.png",
   "x": 830,
   "y": 1150,
   "w": 200,
   "rot": 12,
   "at": 0.3
  },
  {
   "src": "pixel_cursor.png",
   "x": 880,
   "y": 1040,
   "w": 100,
   "at": 1.2
  }
 ],
 "mod": {
  "type": "textSwap",
  "text": "진짜 가짜",
  "font": "Montserrat",
  "size": 104,
  "y": 720,
  "color": "#003049",
  "hiColor": "#D62828",
  "at": 0.1
 },
 "extra": [
  {
   "css": "position:absolute;left:0;width:1080px;text-align:center;top:880px;font:400 44px 'Lato','Pretend';color:#003049",
   "html": "지어낸 것 같은 사실도 있다",
   "at": 0.4
  }
 ],
 "noteY": 1320,
 "pairCss": [
  "font-family:'Montserrat','Pretend';font-weight:500",
  "font-family:'Lato','Pretend';font-weight:400"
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
