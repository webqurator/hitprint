---
name: update
description: 히트프린트가 설치된 마켓플레이스에서 최신 버전을 받아요. 「히트프린트 업데이트」「히트프린트 새 버전 받아줘」라고 하면 써요.
---

# 업데이트

현재 사용 중인 앱에 맞는 명령을 사용해요.

## ChatGPT 데스크톱 / Codex

1. `codex plugin list --marketplace hitprint --json`에서 `hitprint@hitprint` 설치 버전을 확인해요.
2. `codex plugin marketplace upgrade hitprint`로 GitHub에서 목록을 새로 받아요.
3. `codex plugin add hitprint@hitprint --json`을 실행하고 결과의 `version`을 앞에서 확인한 버전과 비교해요. 새 버전이면 앱을 다시 열고 새 대화를 시작하라고 안내해요.

## Claude Code

1. 플러그인 루트의 `.claude-plugin/plugin.json`에서 현재 `version`을 확인해요.
2. `claude plugin marketplace update hitprint`로 목록을 새로 받아요.
3. `claude plugin update hitprint@hitprint`를 실행해요. 새 버전이면 `/reload-plugins`를 입력하거나 Claude Code를 다시 열라고 안내해요.

`not found`나 `404`가 나오면 인터넷 연결과 https://github.com/webqurator/hitprint 가 브라우저에서 열리는지 확인하라고 안내해요. 명령이 성공했을 때만 업데이트 결과를 알려 줘요.
