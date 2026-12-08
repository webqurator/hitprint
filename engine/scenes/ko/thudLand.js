// 쿵 착지 (thudLand) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "thudLand",
 "key": "thudLand",
 "ko": "쿵 착지",
 "lang": "KO",
 "pair": [
  "카페24 써라운드",
  "Yellowtail"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#6A040F",
  "light": true
 },
 "stk": [],
 "mod": {
  "type": "squash",
  "src": "bubble.png",
  "w": 360,
  "h": 330,
  "from": [
   1300,
   300
  ],
  "to": [
   540,
   820
  ],
  "at": 0.1,
  "dur": 0.7
 },
 "cards": [
  {
   "in": 0.95,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "C24",
     "text": "사건은 그때 터졌다",
     "align": "center",
     "y": 950,
     "size": 104,
     "color": "#F2F0EC",
     "anim": "fade",
     "focus": true,
     "stack": "s30"
    },
    {
     "kind": "text",
     "font": "YT",
     "text": "그리고, 쾅",
     "align": "center",
     "y": 1110,
     "size": 55,
     "color": "#90F1EF",
     "anim": "soft",
     "dur": 0.6,
     "delay": 0.3,
     "stack": "s30",
     "gap": -0.06
    }
   ]
  }
 ],
 "noteY": 1330,
 "pairCss": [
  "font-family:'C24Sur'",
  "font-family:'Yellowtail','Pretend';font-size:36px"
 ],
 "fonts": {
  "C24": "font-family:'C24Sur';letter-spacing:-0.03em",
  "YT": "font-family:'Yellowtail','Pretend';letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "예능"
};
