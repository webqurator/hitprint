// 통통 글자 (hopChars) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "hopChars",
 "key": "hopChars",
 "ko": "통통 글자",
 "lang": "KO",
 "pair": [
  "원스토어 POP체",
  "Great Vibes"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.35,
  "type": "block",
  "color": "#FF4F79",
  "light": true
 },
 "stk": [
  {
   "src": "pixel_cursor.png",
   "x": 800,
   "y": 1080,
   "w": 120,
   "at": 1.9
  }
 ],
 "cards": [
  {
   "in": 0.15,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "POP",
     "text": "깜짝 놀랄",
     "align": "center",
     "y": 520,
     "size": 150,
     "color": "#FFF8E7",
     "fx": "dropChars",
     "stagger": 0.1,
     "delay": 0.5,
     "rhythm": [
      0,
      -22,
      12,
      -10,
      18
     ],
     "stack": "s18"
    },
    {
     "kind": "text",
     "font": "POP",
     "text": "반전썰",
     "align": "center",
     "y": 720,
     "size": 190,
     "color": "#1B1464",
     "fx": "dropChars",
     "stagger": 0.1,
     "delay": 0,
     "rhythm": [
      8,
      -18,
      14
     ],
     "stack": "s18",
     "gap": 0.2
    },
    {
     "kind": "text",
     "font": "GV",
     "text": "말도 안 돼",
     "align": "center",
     "y": 975,
     "size": 66,
     "color": "#FFF8E7",
     "anim": "soft",
     "dur": 0.6,
     "delay": 1.5,
     "stack": "s18",
     "gap": -0.04
    }
   ]
  }
 ],
 "noteY": 1320,
 "pairCss": [
  "font-family:'OnePop'",
  "font-family:'Great Vibes','Pretend';font-size:38px"
 ],
 "fonts": {
  "POP": "font-family:'OnePop';letter-spacing:-0.03em",
  "GV": "font-family:'Great Vibes','Pretend';letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "예능"
};
