---
name: setup
description: 히트프린트를 처음 설치한 뒤 준비 상태를 확인하거나 빠진 렌더, 영상 분석, 목소리, 그림 도구를 설치해요. 「히트프린트 설정」「히트프린트 준비됐는지 확인해줘」「히트프린트 빠진 거 설치해줘」라고 하면 써요.
---

# 히트프린트 준비하기

엔진 폴더는 이 `SKILL.md`가 있는 폴더에서 `../../engine`이에요(Claude Code에서는 `${CLAUDE_PLUGIN_ROOT}/engine`). 엔진 폴더를 명령의 작업 디렉터리로 지정해요.

1. `node --version`과 `npm --version`을 실행해요. Node.js가 없거나 22.12보다 오래됐으면 플러그인 루트의 `INSTALL.md`에서 해당 운영체제의 기본 도구 설치를 안내해요.
2. `node scripts/check.cjs`를 실행하고 점검 결과를 보여 줘요. 준비 확인만 요청했다면 여기서 끝내요.
3. 설치 요청도 받았다면 점검에서 빠진 항목을 해당 기능에 맞게 준비해요.
   - 렌더 도구(모션 클립·자막·리메이크): `npm ci`로 Chrome과 ffmpeg를 설치해요.
   - 영상 분석(리메이크, SRT 없이 자막 만들기): `node scripts/setup.cjs rea`. 리메이크용 `yt-dlp`는 `INSTALL.md`의 기본 도구 설치를 따라요.
   - 목소리(리메이크): `node scripts/setup.cjs voice`. 점검 결과에 Qwen3-TTS라고 나오면 `node scripts/setup.cjs voice-qwen`을 실행해요.
   - 그림(리메이크): 사용자가 고른 서비스 하나를 연결해요. Higgsfield는 `node scripts/setup.cjs images`를 실행한 뒤 `higgsfield auth login`으로 사용자가 로그인해요. Kie를 고르면 `~/.hitprint/.env`에 `KIE_API_KEY`를 직접 저장하는 방법을 안내해요. 채팅에 API 키를 보내 달라고 하지 않아요.
   - 내 영상 편집(autoedit, 선택): `npx -y ffmpeg-skill setup`. Python 3가 없으면 먼저 설치해요(맥 `brew install python`, 윈도우 `winget install Python.Python.3.12`). 찍어 둔 영상을 편집하지 않는 사용자는 건너뛰어요.
4. 설치한 명령이 끝나면 `node scripts/check.cjs`로 다시 확인해요. 사용자가 하려는 기능에 필요한 준비 상태와, 로그인처럼 사용자에게 남은 단계만 알려 줘요.
