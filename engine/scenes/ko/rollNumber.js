// 숫자 굴리기 (rollNumber) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "rollNumber",
 "key": "rollNumber",
 "ko": "숫자 굴리기",
 "lang": "EN",
 "pair": [
  "Rajdhani",
  "Roboto"
 ],
 "dur": 4,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#90E0EF"
 },
 "stk": [],
 "mod": {
  "type": "odometer",
  "cx": 540,
  "y": 540,
  "digits": 5,
  "value": 73915,
  "comma": true,
  "cellW": 132,
  "H": 300,
  "step": 230,
  "size": 200,
  "font": "Rajdhani",
  "weight": 700,
  "bg": "#03045E",
  "fg": "#CAF0F8",
  "shade": "rgba(6,9,20,.92)",
  "r": 44,
  "inAt": 0.05,
  "at": 0.35,
  "dur": 2.3
 },
 "cards": [
  {
   "in": 0.05,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "ROB4",
     "text": "하룻밤 조회수",
     "align": "center",
     "y": 445,
     "size": 46,
     "color": "#023E8A",
     "anim": "appear"
    },
    {
     "kind": "text",
     "font": "RAJ6",
     "text": "+3,460 시간당",
     "align": "center",
     "y": 900,
     "size": 70,
     "color": "#03045E",
     "fx": "count",
     "from": 0,
     "to": 3460,
     "prefix": "+",
     "suffix": " 시간당",
     "dur": 2,
     "delay": 0.45
    }
   ]
  }
 ],
 "noteY": 1330,
 "pairCss": [
  "font-family:'Rajdhani','GMK';font-weight:600",
  "font-family:'Roboto','Pretend'"
 ],
 "fonts": {
  "ROB4": "font-family:'Roboto','Pretend';font-weight:400;letter-spacing:0",
  "RAJ6": "font-family:'Rajdhani','GMK';font-weight:600;letter-spacing:-0.01em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
