// 한글 조립 (hangulBuild) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "hangulBuild",
 "key": "hangulBuild",
 "ko": "한글 조립",
 "lang": "KO",
 "pair": [
  "펴진고딕",
  "DM Mono"
 ],
 "dur": 4,
 "bg": {
  "grain": 0.3,
  "type": "paperTex",
  "color": "#F3E9D2"
 },
 "stk": [],
 "cards": [
  {
   "in": 0.05,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "PYJ7",
     "text": "글자 하나씩",
     "align": "center",
     "y": 290,
     "size": 110,
     "color": "#0F3D3E",
     "anim": "fade",
     "focus": true,
     "stack": "s35"
    },
    {
     "kind": "text",
     "font": "PYJ7",
     "text": "맞춰서 완성돼요",
     "align": "center",
     "y": 410,
     "size": 110,
     "color": "#7B2CBF",
     "anim": "fade",
     "focus": true,
     "delay": 0.12,
     "stack": "s35",
     "gap": 0.15
    }
   ]
  }
 ],
 "mod": {
  "type": "hangulType",
  "bar": {
   "x": 110,
   "y": 570,
   "w": 860,
   "h": 120
  },
  "text": "세계사 미스터리",
  "font": "500 58px 'A2Z'",
  "acc": "#7B2CBF",
  "kps": 11,
  "at": 0.55,
  "sugg": [
   "세계사 미스터리 TOP 10",
   "세계사 미스터리 정리",
   "세계사 미스터리 실화"
  ],
  "hands": "typing_hands.png",
  "hx": 80,
  "hy": 1010,
  "hw": 920
 },
 "labelKnock": "#B9C9C9",
 "pairCss": [
  "font-family:'Pyeojin';font-weight:700",
  "font-family:'DM Mono';font-weight:500"
 ],
 "fonts": {
  "PYJ7": "font-family:'Pyeojin';font-weight:700;letter-spacing:-0.04em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "감성"
};
