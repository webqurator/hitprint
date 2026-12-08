---
name: clips
description: 글자만으로 짧은 모션 영상을 만들어요. 「타이틀 영상」「인트로/아웃트로」「문구 하나 효과로 만들어줘」「효과 미리보기」「여러 장면 이어서 전환 넣어줘」라고 하면 이 스킬을 써요. 장면 효과 42개를 문구·색만 바꿔 쓰고, 장면 사이에 전환 12종을 넣어요.
---

# 모션 클립 (문구 → 짧은 영상)

엔진 폴더는 이 `SKILL.md`가 있는 폴더에서 `../../engine`이에요(Claude Code에서는 `${CLAUDE_PLUGIN_ROOT}/engine`). 엔진 폴더를 명령의 작업 디렉터리로 지정해요. 렌더 도구가 없으면 그 폴더에서 `npm ci`를 실행해요. 효과 목록 `references/effects.md`, 미리보기 `references/catalog.jpg` · `catalog_ko.jpg`.

> **엔진만 써요.** 렌더가 느려 보여도(장면당 1~3분, 처음엔 웹 글꼴 받느라 더 걸림) 멈춘 게 아니에요 — 명령이 끝날 때까지 기다려요. ffmpeg 등으로 엔진을 대신해 직접 합성하지 않아요(자막 효과·전환·효과음이 빠져 상품 결과가 아니게 돼요). 실패하면 오류 메시지를 사용자에게 보여 주고 멈춰요.

## 한 장면
1. 효과를 골라요(사용자가 이름을 말하거나, 카탈로그를 보여 주고 고르게).
2. `scenes/<id>.js`(영어 예시) 또는 `scenes/ko/<id>.js`(한국어 예시)를 작업 폴더로 복사해서 **문구·색만** 바꿔요. 움직임 값(dur, anim, 시간 값)은 건드리지 않아요. 글자 수는 원래와 비슷하게(±20%) — 길면 넘쳐요.
3. 미리보기 한 장: `node scripts/render.cjs <파일.js> --still 2 --out <폴더>/preview.png` → 보고 고쳐요.
4. 영상: `node scripts/render.cjs <파일.js> --out <폴더>/<이름>.mp4` (1080×1920, 30fps).

## 브랜드
켜진 브랜드가 있으면(`node scripts/lib/brand.cjs show`):
- 문구를 바꿀 때 색·글꼴도 브랜드로: 배경 = 브랜드 `color`(없으면 그대로), 강조 글자색 = `caption.accent`, 한글 글꼴 = `caption.font`(장면의 fonts 값에서 font-family만 바꿈: 프리텐다드→Pretend, G마켓 산스→GMK, 어그로체→Aggro, 페이퍼로지→Paper, 마루 부리→MaruBuri, 주아→Jua). 움직임 값은 그대로.
- 렌더에 `--brand` → 로고/워터마크. 인트로·아웃트로까지 붙이려면 `--brand --brand-cards`(짧은 클립엔 보통 안 붙여요).

## 여러 장면 이어 붙이기
`seq.json`:
```json
{ "scenes": [ { "spec": "a.js" }, { "spec": "b.js", "in": { "kind": "slide", "ms": 400 } } ] }
```
`node scripts/sequence.cjs seq.json --out <폴더>/<이름>.mp4`
전환: cut · fade · dissolve · blur · slide · slideup · wipe · push · circle · zoom · pixel · flash · dip

## 내 영상 위에 얹기
`node scripts/render.cjs <파일.js> --over <내영상.mp4> --out <결과.mp4>` (소리는 내 영상 그대로). 글자만 있는 효과(✓)가 잘 어울려요.
