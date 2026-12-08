// 반전 카드 (flipCard) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "flipCard",
 "key": "flipCard",
 "ko": "반전 카드",
 "lang": "KO",
 "pair": [
  "나눔스퀘어 네오",
  "Yellowtail"
 ],
 "dur": 2.5,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#7FB7BE"
 },
 "stk": [],
 "mod": {
  "type": "flip",
  "at": 0.8,
  "x": 150,
  "y": 380,
  "w": 780,
  "h": 900,
  "front": {
   "bg": "#F7F3E8",
   "html": "<div style=\"position:absolute;left:0;width:100%;text-align:center;top:360px;font:400 92px sans-serif;color:#9A8F80\">그냥 정보</div><div style=\"position:absolute;left:36px;top:30px;font:500 24px 'DM Mono';color:rgba(17,17,17,.4)\">PLAIN</div>"
  },
  "back": {
   "bg": "#3D1E6D",
   "html": "<div style=\"position:absolute;left:0;width:100%;text-align:center;top:250px;font:900 150px/1.02 'NSNeo';color:#F2F0EC;letter-spacing:-.04em\">이게<br>썰입니다</div><div style=\"position:absolute;left:0;width:100%;text-align:center;top:565px;font:110px 'Yellowtail';color:#7FE7C4\">plot twist</div><div style=\"position:absolute;left:36px;top:30px;font:500 24px 'DM Mono';color:rgba(242,240,236,.5)\">STORY</div>"
  }
 },
 "noteY": 1340,
 "pairCss": [
  "font-family:'NSNeo';font-weight:900",
  "font-family:'Yellowtail';font-size:36px"
 ],
 "fonts": {},
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
