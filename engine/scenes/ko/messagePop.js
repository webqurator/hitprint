// 메시지 팝 (messagePop) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "messagePop",
 "key": "messagePop",
 "ko": "메시지 팝",
 "lang": "EN",
 "pair": [
  "Abril Fatface",
  "Raleway"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#3DDC97"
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
     "font": "ABR",
     "text": "잠깐,",
     "align": "center",
     "y": 430,
     "size": 230,
     "color": "#1B1F3B",
     "fx": "random",
     "stack": "s08"
    },
    {
     "kind": "text",
     "font": "ABR",
     "text": "뭐라고?",
     "align": "center",
     "y": 640,
     "size": 230,
     "color": "#FFFFFF",
     "fx": "random",
     "delay": 0.2,
     "stack": "s08",
     "gap": 0.3
    },
    {
     "kind": "text",
     "font": "RAL3",
     "text": "이야기는 점점 이상해진다",
     "align": "center",
     "y": 840,
     "size": 42,
     "color": "#1B1F3B",
     "anim": "appear",
     "delay": 0.9,
     "stack": "s08",
     "gap": 0.6
    }
   ]
  }
 ],
 "noteY": 1320,
 "pairCss": [
  "font-family:'Abril','MaruBuri'",
  "font-family:'Raleway','Pretend';font-weight:400"
 ],
 "fonts": {
  "ABR": "font-family:'Abril','MaruBuri';letter-spacing:-0.01em",
  "RAL3": "font-family:'Raleway','Pretend';font-weight:300;letter-spacing:0"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "감성"
};
