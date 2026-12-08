// 멀어지며 교체 (zoomSwap) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "zoomSwap",
 "key": "zoomSwap",
 "ko": "멀어지며 교체",
 "lang": "KO",
 "pair": [
  "Ok단단체",
  "DM Mono"
 ],
 "dur": 3,
 "bg": {
  "grain": 0.35,
  "type": "block",
  "color": "#2B0F3A",
  "light": true
 },
 "stk": [],
 "cards": [
  {
   "in": 0.15,
   "out": 0.95,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "OKD",
     "text": "고대",
     "align": "center",
     "y": 560,
     "size": 300,
     "color": "#FFD6FF",
     "fx": "zoomOut",
     "stack": "s02a"
    },
    {
     "kind": "text",
     "font": "MONO",
     "text": "고대",
     "align": "center",
     "y": 900,
     "size": 60,
     "color": "#FFD6FF",
     "anim": "appear",
     "stack": "s02a",
     "gap": 0.3
    }
   ]
  },
  {
   "in": 0.95,
   "out": 1.75,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "OKD",
     "text": "중세",
     "align": "center",
     "y": 560,
     "size": 300,
     "color": "#FFD6FF",
     "fx": "zoomOut",
     "stack": "s02b"
    },
    {
     "kind": "text",
     "font": "MONO",
     "text": "중세",
     "align": "center",
     "y": 900,
     "size": 60,
     "color": "#FFD6FF",
     "anim": "appear",
     "stack": "s02b",
     "gap": 0.3
    }
   ]
  },
  {
   "in": 1.75,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "OKD",
     "text": "현대",
     "align": "center",
     "y": 560,
     "size": 300,
     "color": "#FFD6FF",
     "fx": "zoomOut",
     "stack": "s02c"
    },
    {
     "kind": "text",
     "font": "MONO",
     "text": "근대",
     "align": "center",
     "y": 900,
     "size": 60,
     "color": "#FFD6FF",
     "anim": "appear",
     "stack": "s02c",
     "gap": 0.3
    }
   ]
  }
 ],
 "noteY": 1330,
 "extra": [
  {
   "css": "position:absolute;left:96px;top:330px;font:500 40px 'DM Mono','Galmuri11';color:rgba(242,240,236,.7);letter-spacing:0",
   "html": "연대표",
   "at": 0.1
  }
 ],
 "pairCss": [
  "font-family:'OkDan'",
  "font-family:'DM Mono','Galmuri11';font-weight:500"
 ],
 "fonts": {
  "OKD": "font-family:'OkDan';letter-spacing:-0.02em",
  "MONO": "font-family:'DM Mono','Galmuri11';font-weight:500;letter-spacing:-0.03em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
