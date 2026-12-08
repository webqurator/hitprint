// 기본 하단 자막 (bottomSub) — scene file. Change the text, colors and fonts here.
window.SPEC = {
 "id": "bottomSub",
 "key": "bottomSub",
 "ko": "기본 하단 자막",
 "lang": "KO",
 "pair": [
  "우아한 세리프",
  "온글잎 박다현체"
 ],
 "dur": 4,
 "bg": {
  "grain": 0.3,
  "type": "block",
  "color": "#1E3A5F",
  "light": true
 },
 "stk": [],
 "cards": [
  {
   "in": 0.1,
   "out": 99,
   "exit": false,
   "items": [
    {
     "kind": "text",
     "font": "GRACE7",
     "text": "그날 밤에는",
     "align": "center",
     "y": 430,
     "size": 120,
     "color": "#F5E6C8",
     "anim": "fade",
     "focus": true,
     "stack": "s19"
    },
    {
     "kind": "text",
     "font": "GRACE7",
     "text": "불이 꺼졌다",
     "align": "center",
     "y": 570,
     "size": 120,
     "color": "#FFB547",
     "anim": "fade",
     "focus": true,
     "delay": 0.15,
     "stack": "s19",
     "gap": 0.15
    }
   ]
  },
  {
   "in": 0.6,
   "out": 2.05,
   "items": [
    {
     "kind": "text",
     "font": "SUIT6",
     "text": "1912년 4월, 타이타닉이 출항했어요.",
     "align": "center",
     "y": 1222,
     "size": 45,
     "color": "#FFFFFF",
     "anim": "sub"
    }
   ]
  },
  {
   "in": 2.1,
   "out": 99,
   "items": [
    {
     "kind": "text",
     "font": "SUIT6",
     "text": "그리고 나흘 뒤, 빙산을 만났습니다.",
     "align": "center",
     "y": 1222,
     "size": 45,
     "color": "#FFFFFF",
     "anim": "sub"
    }
   ]
  }
 ],
 "extra": [
  {
   "css": "position:absolute;left:90px;top:760px;width:900px;height:560px;background:linear-gradient(180deg,#1a1f2b,#07090d);border-radius:6px;box-shadow:0 30px 50px rgba(0,0,0,.35)",
   "html": "<div style=\"position:absolute;left:24px;top:20px;font:400 30px 'VT323';color:rgba(255,255,255,.7)\"><span style=\"color:#FF2B2B;text-shadow:0 0 10px rgba(255,43,43,.85)\">●</span> REC <span class=\"tc19\">01:52:07</span></div><div style=\"position:absolute;right:24px;top:20px;font:400 30px 'VT323';color:rgba(255,255,255,.55)\">4K</div>",
   "at": 0.3,
   "rise": 0
  }
 ],
 "pairCss": [
  "font-family:'Grace';font-weight:700",
  "font-family:'온글잎 박다현체'"
 ],
 "fonts": {
  "GRACE7": "font-family:'Grace';font-weight:700;letter-spacing:-0.03em;word-spacing:-0.16em",
  "SUIT6": "font-family:'온글잎 박다현체';font-weight:400;letter-spacing:0;word-spacing:-0.14em"
 },
 "chrome": {
  "header": false,
  "title": "",
  "handle": "",
  "pair": false
 },
 "bundle": "정보"
};
