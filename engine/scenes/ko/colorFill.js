// 색 채우기 (colorFill) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "colorFill",
 "key": "colorFill",
 "ko": "색 채우기",
 "lang": "KO",
 "pair": [
  "에스코어드림",
  "Yellowtail"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.35,
  "type": "block",
  "color": "#2D1B4E",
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
     "font": "SCD9",
     "text": "평범했던 하루가",
     "align": "center",
     "y": 520,
     "size": 118,
     "color": "#F2F0EC",
     "anim": "fade",
     "focus": true,
     "colorKeys": [
      [
       0.7,
       "#6B5F80"
      ],
      [
       1.3,
       "#F2F0EC"
      ]
     ],
     "stack": "s17"
    },
    {
     "kind": "text",
     "font": "SCD9",
     "text": "역사가 됐다",
     "align": "center",
     "y": 680,
     "size": 160,
     "color": "#5CE1E6",
     "anim": "fade",
     "focus": true,
     "delay": 0.15,
     "colorKeys": [
      [
       0.8,
       "#6B5F80"
      ],
      [
       1.4,
       "#5CE1E6"
      ]
     ],
     "stack": "s17",
     "gap": 0.15
    },
    {
     "kind": "text",
     "font": "YT",
     "text": "역사가 된 날",
     "align": "center",
     "y": 905,
     "size": 58,
     "color": "#F2F0EC",
     "anim": "soft",
     "dur": 0.6,
     "delay": 1.3,
     "stack": "s17",
     "gap": -0.06
    }
   ]
  }
 ],
 "noteY": 1300,
 "pairCss": [
  "font-family:'SCDream';font-weight:900",
  "font-family:'Yellowtail','Pretend';font-size:36px"
 ],
 "fonts": {
  "SCD9": "font-family:'SCDream';font-weight:900;letter-spacing:-0.045em",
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
