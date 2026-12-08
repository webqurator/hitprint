// 상자 열기 (boxOpen) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "boxOpen",
 "key": "boxOpen",
 "ko": "상자 열기",
 "lang": "KO",
 "pair": [
  "G마켓 산스",
  "Yellowtail"
 ],
 "dur": 2.5,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#1B4D3E"
 },
 "stk": [
  {
   "src": "megaphone.png",
   "x": 740,
   "y": 350,
   "w": 230,
   "rot": 8,
   "at": 0.05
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
     "font": "YT",
     "text": "넘기지 마요",
     "align": "center",
     "y": 940,
     "size": 58,
     "color": "#FFD8A8",
     "anim": "soft",
     "dur": 0.6,
     "delay": 0.8
    }
   ]
  }
 ],
 "noteY": 1300,
 "pairCss": [
  "font-family:'GMK'",
  "font-family:'Yellowtail','Pretend';font-size:36px"
 ],
 "fonts": {
  "YT": "font-family:'Yellowtail','Pretend';letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
