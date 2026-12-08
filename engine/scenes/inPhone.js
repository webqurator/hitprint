// 폰 속 자막 (inPhone) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "inPhone",
 "key": "inPhone",
 "ko": "폰 속 자막",
 "lang": "KO",
 "pair": [
  "우아한 세리프",
  "갈무리11"
 ],
 "dur": 3.5,
 "bg": {
  "grain": 0.25,
  "type": "dark",
  "color": "#0B1F3A",
  "center": "#1A3358"
 },
 "stk": [],
 "mod": {
  "type": "phone",
  "src": "phone_hand.png",
  "x": 62,
  "y": 560,
  "w": 900,
  "sx": 307,
  "sy": 616,
  "sw": 476,
  "sh": 1012,
  "r": 60,
  "screen": "#FFF4E0"
 },
 "cards": [
  {
   "in": 0.05,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "GRACE7",
     "text": "폰으로 봐도",
     "align": "center",
     "y": 372,
     "size": 118,
     "color": "#FFF4E0",
     "anim": "fade",
     "focus": true
    },
    {
     "kind": "text",
     "font": "GAL11",
     "text": "이 이야기,",
     "align": "center",
     "y": 820,
     "size": 55,
     "color": "#0B1F3A",
     "fx": "slide",
     "delay": 0.6,
     "cx": 438,
     "stack": "s39b"
    },
    {
     "kind": "text",
     "font": "GAL11",
     "text": "끝까지",
     "align": "center",
     "y": 920,
     "size": 55,
     "color": "#0B1F3A",
     "fx": "slide",
     "delay": 0.8,
     "cx": 438,
     "stack": "s39b",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "GAL11",
     "text": "보게 돼요",
     "align": "center",
     "y": 1020,
     "size": 55,
     "color": "#E5383B",
     "fx": "slide",
     "delay": 1,
     "cx": 438,
     "stack": "s39b",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "SUIT6",
     "text": "오늘 밤 열 시, 2화 공개",
     "align": "center",
     "y": 1270,
     "size": 26,
     "color": "rgba(17,17,17,.62)",
     "anim": "sub",
     "delay": 1.5,
     "cx": 438
    }
   ]
  }
 ],
 "pairY": 270,
 "pairCss": [
  "font-family:'Grace';font-weight:700",
  "font-family:'Galmuri11';font-weight:700"
 ],
 "fonts": {
  "GRACE7": "font-family:'Grace';font-weight:700;letter-spacing:-0.03em;word-spacing:-0.16em",
  "GAL11": "font-family:'Galmuri11';font-weight:700;letter-spacing:0",
  "SUIT6": "font-family:'SUIT';font-weight:600;letter-spacing:-0.02em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
