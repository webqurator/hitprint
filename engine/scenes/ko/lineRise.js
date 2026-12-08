// 줄줄이 올라오기 (lineRise) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "lineRise",
 "key": "lineRise",
 "ko": "줄줄이 올라오기",
 "lang": "KO",
 "pair": [
  "서울알림체",
  "Yellowtail"
 ],
 "dur": 2.5,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#F25C54"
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
     "font": "SAL9",
     "text": "원인과",
     "align": "center",
     "y": 470,
     "size": 150,
     "color": "#2B2D42",
     "stack": "s12"
    },
    {
     "kind": "text",
     "font": "SAL9",
     "text": "결과를",
     "align": "center",
     "y": 650,
     "size": 150,
     "color": "#2B2D42",
     "delay": 0.12,
     "stack": "s12",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "SAL9",
     "text": "정리해요",
     "align": "center",
     "y": 830,
     "size": 150,
     "color": "#2B2D42",
     "delay": 0.24,
     "stack": "s12",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "YT",
     "text": "한 단계씩",
     "align": "center",
     "y": 1060,
     "size": 55,
     "color": "#FFF1C1",
     "anim": "soft",
     "dur": 0.6,
     "delay": 0.7,
     "stack": "s12",
     "gap": -0.06
    }
   ]
  }
 ],
 "noteY": 1330,
 "extra": [
  {
   "css": "position:absolute;left:96px;top:545px;font:500 34px 'DM Mono','Galmuri11';color:rgba(17,17,17,.75);line-height:154px",
   "html": "I<br>II<br>III",
   "at": 0.3
  }
 ],
 "pairCss": [
  "font-family:'SeoulAl';font-weight:900",
  "font-family:'Yellowtail','Pretend';font-size:36px"
 ],
 "fonts": {
  "SAL9": "font-family:'SeoulAl';font-weight:900;letter-spacing:-0.04em",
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
