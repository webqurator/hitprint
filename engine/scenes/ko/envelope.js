// 봉투 카드 (envelope) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "envelope",
 "key": "envelope",
 "ko": "봉투 카드",
 "lang": "EN",
 "pair": [
  "Montserrat",
  "Lato"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.35,
  "type": "block",
  "color": "#3A0F2E",
  "light": true
 },
 "stk": [],
 "cards": [
  {
   "in": 1,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "MON8",
     "text": "설마",
     "align": "center",
     "y": 710,
     "size": 128,
     "color": "#F8E9D6",
     "fx": "rot3d",
     "stack": "s04"
    },
    {
     "kind": "text",
     "font": "MON8",
     "text": "진짜?",
     "align": "center",
     "y": 850,
     "size": 128,
     "color": "#E63946",
     "fx": "rot3d",
     "delay": 0.3,
     "stack": "s04",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "LATO4",
     "text": "아무도 예상 못 한 결말",
     "align": "center",
     "y": 1040,
     "size": 40,
     "color": "#F8E9D6",
     "anim": "fade",
     "focus": true,
     "delay": 0.8,
     "stack": "s04",
     "gap": 0.6
    }
   ]
  }
 ],
 "noteY": 1320,
 "pairY": 270,
 "pairCss": [
  "font-family:'Montserrat','Pretend';font-weight:500",
  "font-family:'Lato','Pretend';font-weight:400"
 ],
 "fonts": {
  "MON8": "font-family:'Montserrat','Pretend';font-weight:800;letter-spacing:-0.03em",
  "LATO4": "font-family:'Lato','Pretend';font-weight:400;letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "감성"
};
