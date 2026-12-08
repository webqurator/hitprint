// 형광펜 (marker) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "marker",
 "key": "marker",
 "ko": "형광펜",
 "lang": "EN",
 "pair": [
  "Fraunces",
  "Inter"
 ],
 "dur": 2.5,
 "bg": {
  "grain": 0.3,
  "type": "dots",
  "color": "#EAF4F4"
 },
 "stk": [],
 "mod": {
  "type": "highlight",
  "y": 580,
  "color": "#22223B",
  "band": "#FF99C8",
  "at": 0.55,
  "lines": [
   {
    "font": "600 190px 'Fraunces'",
    "lh": 0.8,
    "parts": [
     {
      "t": "never"
     }
    ]
   },
   {
    "font": "600 190px 'Fraunces'",
    "lh": 0.8,
    "parts": [
     {
      "t": "forget.",
      "hl": true
     }
    ]
   }
  ]
 },
 "extra": [
  {
   "css": "position:absolute;left:0;width:1080px;text-align:center;top:1250px;font:500 30px 'DM Mono';color:rgba(17,17,17,.75);line-height:1.6",
   "html": "Some stories are better left untold.<br>This one had to be told twice.",
   "at": 1.4
  }
 ],
 "noteY": 1300,
 "pairCss": [
  "font-family:'Fraunces';font-weight:600",
  "font-family:'Inter'"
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
