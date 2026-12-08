---
name: brand
description: 내 채널 스타일(자막 글꼴·색, 목소리, 강조 효과, 전환, 로고·워터마크, 인트로·아웃트로)을 한 벌 정해 두면 리메이크·자막 입히기 등 모든 영상이 그 스타일로 나와요. 「브랜드 만들어줘」「내 채널 스타일 정하기」「채널 브랜딩」「브랜드 바꿔」「브랜드 끄기」라고 하면 이 스킬을 써요.
---

# 채널 브랜드

엔진 폴더는 이 `SKILL.md`가 있는 폴더에서 `../../engine`이에요(Claude Code에서는 `${CLAUDE_PLUGIN_ROOT}/engine`). 엔진 폴더를 명령의 작업 디렉터리로 지정해요. 브랜드 파일 = `~/.hitprint/brands/<이름>.json`, 지금 쓰는 브랜드 = `~/.hitprint/brand.txt`.
브랜드가 켜져 있으면 remake·captions가 자동으로 따라요(목소리·속도, 자막 글꼴·색·모양, 강조 효과, 전환, 효과음, 워터마크/로고, 인트로·아웃트로).

## 만들기: 질문은 **한 번에 하나씩**
> **질문 하나를 보낸 뒤에는 거기서 이번 응답을 끝내고 사용자 답을 기다려요.** 답을 짐작해서 다음 질문으로 넘어가거나, 남은 항목을 알아서 채우거나, 저장하지 않아요(사용자가 「다 알아서 해줘」라고 한 경우만 예외).
각 질문마다 보기를 번호로 보여 주고, 사용자가 고른 걸 기록한 뒤 다음 질문으로 가요. 「추천대로」면 ★를 골라요. 「건너뛰기」면 그 항목은 비워요(묶음 기본값을 써요).

1. **브랜드 이름** (채널 이름. 파일 이름으로도 씀)
2. **채널 분위기** → `bundle`: ① 정보 ② 예능 ③ 다큐 ④ 감성. (채널 주제를 듣고 ★ 하나 추천)
3. **자막 글꼴** → `caption.font`: ① 프리텐다드(깔끔) ② G마켓 산스(굵고 또렷) ③ 어그로체(예능 강함) ④ 페이퍼로지(부드러움) ⑤ 마루 부리(명조, 다큐·감성) ⑥ 주아(귀여움)
4. **자막 모양** → `caption.style`: ① 검은 띠 위 흰 글자(`box`) ② 굵은 테두리 글자(`stroke`, 예능) ③ 그림자만(`shadow`, 깔끔)
5. **강조색** → `caption.accent`: ① 노랑 #FFE14D ② 하늘 #7FE3FF ③ 형광 연두 #C8FF3D ④ 주황 #FF8A3D ⑤ 분홍 #FF6FAE ⑥ 직접 입력(#RRGGBB)
6. **자막 크기** → `caption.scale`: ① 보통 1.0 ② 크게 1.15 ③ 아주 크게 1.3
7. **강조 효과** → `emph` (1~2개): 스탬프 쾅 · 말풍선 팝 · 컷 맞춤 강조 · 블록 쌓기 · 먹 번짐 · 숨결. 고르기 어려우면 `references/catalog_ko.jpg`를 보여 줘요.
8. **전환** → `transitions` (2~3개): ① 깔끔(dissolve·fade) ② 빠름(slide·push·wipe) ③ 임팩트(flash·zoom·pixel) ④ 부드러움(blur·dip·slideup)
9. **목소리** → `voice`: `node scripts/voice.cjs --list`의 프리셋 중 하나. 속도 → `speed`: ① 1.1 ② 1.15(기본) ③ 1.2
10. **효과음** → `sfx`: ① 넣기(true) ② 빼기(false)
11. **로고·워터마크**: ① 로고 이미지(PNG 경로를 받아 `~/.hitprint/brands/<이름>_logo.png`로 **복사**하고 그 경로를 `logo.file`에 — 원본이 지워져도 안 빠지게, 위치 `logo.corner`: 오른쪽 위·왼쪽 위·오른쪽 아래·왼쪽 아래, 크기 `logo.size` 0.12~0.2) ② 글자 워터마크(예: @채널이름 → `watermark.text`, `watermark.corner`) ③ 없음
12. **인트로** (영상 맨 앞 1~2초 카드) → `intro`: ① 채널 이름 카드 ② 없음. 있으면 문구(`intro.text`)와 효과(`intro.fx`: 스탬프 쾅·블록 쌓기·숨결·컷 맞춤 강조)
13. **아웃트로** (맨 끝 카드) → `outro`: ① 「구독하고 다음 편」 같은 카드(문구 받기, 줄바꿈은 \n) ② 없음
14. **카드 배경색** → `color` (인트로·아웃트로 바탕): 브랜드에 어울리는 어두운 색 ★ 추천, 또는 직접 입력

## 저장 → 미리보기 → 확정
1. `~/.hitprint/brands/<이름>.json`에 써요:
```json
{ "name": "내채널", "bundle": "다큐", "voice": "뉴스 앵커 남자", "speed": 1.15,
  "caption": { "font": "G마켓 산스", "color": "#FFFFFF", "accent": "#7FE3FF", "style": "stroke", "scale": 1.1 },
  "emph": ["스탬프 쾅"], "transitions": ["dissolve", "slideup"], "sfx": true, "color": "#0E2233",
  "watermark": { "text": "@내채널", "corner": "오른쪽 위" },
  "intro": { "text": "역사 한 컷", "fx": "스탬프 쾅", "dur": 1.4 },
  "outro": { "text": "구독하고\n다음 편", "fx": "블록 쌓기", "dur": 1.8 } }
```
2. `node scripts/lib/brand.cjs use <이름>` (지금 브랜드로 켜기)
3. `node scripts/lib/brand.cjs preview <이름>` → `~/.hitprint/brands/<이름>_preview.mp4`(인트로 → 자막·강조 → 아웃트로, 워터마크 포함)를 열어서 보여 줘요. 「색 바꿔」 같은 요청은 그 항목만 고치고 다시 미리보기.

## 관리
- 목록(● = 지금 브랜드): `node scripts/lib/brand.cjs list`
- 바꾸기: `use <이름>` · 끄기: `off` · 내용 보기: `show <이름>`
- 영상 한 편만 다른 브랜드: 그 편 `meta.json`에 `"brand": "<이름>"`, 브랜드 없이: `"brand": false`
- 자막 입히기에서 한 번만 끄기: 자막 파일에 `"brand": false`, 인트로/아웃트로만 빼기: `"intro": false` / `"outro": false`
- 사용자가 영상 만들 때 묶음(`--bundle`)을 직접 말하면 그게 브랜드 묶음보다 우선이에요.
