// 계산기 숫자 (calc) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "calc",
 "key": "calc",
 "ko": "계산기 숫자",
 "lang": "KO",
 "pair": [
  "프리텐다드",
  "Caveat"
 ],
 "dur": 3.5,
 "bg": {
  "type": "block",
  "color": "#E6F0FF",
  "grain": 0.3
 },
 "stk": [],
 "pairY": 270,
 "cards": [
  {
   "in": 0.1,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "PRE9",
     "text": "따져 보면요,",
     "align": "center",
     "y": 470,
     "size": 110,
     "color": "#0B2545",
     "anim": "fade",
     "focus": true,
     "stack": "c1"
    },
    {
     "kind": "text",
     "font": "PRE9",
     "text": "남는 건 고작",
     "align": "center",
     "y": 600,
     "size": 110,
     "color": "#0B2545",
     "anim": "fade",
     "focus": true,
     "delay": 0.14,
     "stack": "c1",
     "gap": 0.15
    }
   ]
  }
 ],
 "pairCss": [
  "font-family:'Pretend';font-weight:900",
  "font-family:'Caveat';font-size:38px;font-weight:500"
 ],
 "fonts": {
  "PRE9": "font-family:'Pretend';font-weight:900;letter-spacing:-0.045em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
