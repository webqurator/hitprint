// 확 다가옴 (zoomIn) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "zoomIn",
 "key": "zoomIn",
 "ko": "확 다가옴",
 "lang": "EN",
 "pair": [
  "Playfair Display",
  "Montserrat"
 ],
 "dur": 2.5,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#B5E48C"
 },
 "stk": [
  {
   "src": "magnifier.png",
   "x": 600,
   "y": 1040,
   "w": 420,
   "rot": -14,
   "at": 0.55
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
     "font": "PFI",
     "text": "다시.",
     "align": "center",
     "y": 650,
     "size": 250,
     "color": "#1E3D2F",
     "fx": "zoomIn",
     "stack": "s03"
    },
    {
     "kind": "text",
     "font": "MON4",
     "text": "숨은 얼굴을 찾아라",
     "align": "center",
     "y": 970,
     "size": 46,
     "color": "#1E3D2F",
     "anim": "fade",
     "focus": true,
     "delay": 0.55,
     "stack": "s03",
     "gap": 0.22
    }
   ]
  }
 ],
 "noteY": 1300,
 "pairCss": [
  "font-family:'Playfair','MaruBuri';font-weight:600",
  "font-family:'Montserrat','Pretend';font-weight:500"
 ],
 "fonts": {
  "PFI": "font-family:'Playfair','MaruBuri';font-style:italic;font-weight:500;letter-spacing:-0.02em",
  "MON4": "font-family:'Montserrat','Pretend';font-weight:400;letter-spacing:-0.01em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "예능"
};
