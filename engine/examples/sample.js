// 어절 밀기 (wordPush) — sample scene file
// 문구·색·폰트·길이는 아래 값을 바꾸면 돼요. 무엇을 어디서 바꾸는지는 references/customize.md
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
     "text": "영상 하나로",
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
     "text": "채널이",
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
     "text": "달라져요",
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
     "text": "hitprint",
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
 }
};
