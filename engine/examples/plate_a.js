window.SPEC = {
 "id": "wordPush",
 "key": "wordPush",
 "ko": "어절 밀기",
 "lang": "KO",
 "why": "어절마다 밀려 들어와서 한글 어절 리듬이 그대로 살아요",
 "pair": [
  "어그로체",
  "Yellowtail"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.35,
  "type": "block",
  "color": "#111111",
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
     "text": "그림 위에",
     "align": "center",
     "y": 640,
     "size": 150,
     "color": "#FF6A1A",
     "fx": "slide",
     "stack": "s01"
    },
    {
     "kind": "text",
     "font": "AGR7",
     "text": "자막이",
     "align": "center",
     "y": 800,
     "size": 150,
     "color": "#FF6A1A",
     "fx": "slide",
     "delay": 0.34,
     "stack": "s01",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "AGR7",
     "text": "올라가요",
     "align": "center",
     "y": 960,
     "size": 150,
     "color": "#FF6A1A",
     "fx": "slide",
     "delay": 0.6,
     "stack": "s01",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "YT",
     "text": "",
     "align": "center",
     "y": 1130,
     "size": 112,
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
 "note": "",
 "noteY": 1300,
 "mods": [],
 "pairCss": [
  "font-family:'Aggro';font-weight:700",
  "font-family:'Yellowtail';font-size:36px"
 ],
 "fonts": {
  "AGR7": "font-family:'Aggro';font-weight:700;letter-spacing:-0.04em",
  "YT": "font-family:'Yellowtail';letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "plate": {
  "pic": {
   "src": "../examples/pic1.jpg",
   "zoom": [
    1,
    1.12
   ],
   "pan": [
    [
     0.5,
     0.5
    ],
    [
     0.6,
     0.4
    ]
   ],
   "dim": 0.45
  },
  "over": [
   {
    "type": "tag",
    "text": "EP.01",
    "x": 540,
    "y": 420,
    "size": 52,
    "t0": 0.3
   },
   {
    "type": "corner",
    "text": "hitprint",
    "size": 40,
    "t0": 0,
    "pop": false
   }
  ]
 }
};
