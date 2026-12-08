// 전구 켜짐 (bulbOn) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "bulbOn",
 "key": "bulbOn",
 "ko": "전구 켜짐",
 "lang": "EN",
 "pair": [
  "Anton",
  "Mulish"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.35,
  "type": "block",
  "color": "#1A0B12",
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
     "font": "ANT",
     "text": "미제",
     "align": "center",
     "y": 560,
     "size": 200,
     "color": "#FFE1E8",
     "fx": "flicker",
     "stagger": 0.3,
     "stack": "s07",
     "glow": "rgba(255,200,215,.55)"
    },
    {
     "kind": "text",
     "font": "ANT",
     "text": "사건",
     "align": "center",
     "y": 770,
     "size": 260,
     "color": "#FF3B5C",
     "fx": "flicker",
     "delay": 0.62,
     "stack": "s07",
     "gap": 0.12,
     "glow": "rgba(255,59,92,.65)"
    },
    {
     "kind": "text",
     "font": "MUL4",
     "text": "오늘 밤 7화 공개",
     "align": "center",
     "y": 1080,
     "size": 44,
     "color": "rgba(242,240,236,.75)",
     "anim": "appear",
     "delay": 1.3,
     "stack": "s07",
     "gap": 0.5
    }
   ]
  }
 ],
 "noteY": 1330,
 "extra": [
  {
   "css": "position:absolute;left:0;width:1080px;text-align:center;top:1210px;font:400 46px 'VT323','Galmuri11';letter-spacing:.02em;color:#FF3B5C;text-shadow:0 0 12px rgba(255,59,92,.6)",
   "html": "사건 번호 1987-0412",
   "at": 1.4
  }
 ],
 "pairCss": [
  "font-family:'Anton','GMK'",
  "font-family:'Mulish','Pretend'"
 ],
 "fonts": {
  "ANT": "font-family:'Anton','GMK';letter-spacing:0",
  "MUL4": "font-family:'Mulish','Pretend';font-weight:400;letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "감성"
};
