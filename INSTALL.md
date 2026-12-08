# 히트프린트 설치 가이드 (처음부터 차근차근)

개발을 몰라도 따라 할 수 있게 썼어요. 처음 한 번만 하면 되고, 30분~1시간쯤 걸려요(대부분 내려받는 시간).
막히면 오류 메시지를 복사해서 사용 중인 앱에 「이거 왜 안 돼?」라고 물어보세요.

---

## 0. 준비물
| | 맥 | 윈도우 |
|---|---|---|
| 컴퓨터 | Apple Silicon(M1 이상) 권장. 인텔 맥은 목소리가 느려요 | Windows 10/11 64비트. 그래픽카드가 있으면 목소리가 빨라요 |
| 저장 공간 | 10GB 이상 | 10GB 이상 |
| 계정 | 사용하려는 앱의 계정(GitHub 계정은 필요 없어요) | 같음 |
| 그림 도구 | Higgsfield 구독 **또는** Kie 크레딧 중 하나(유료, 별도 결제) | 같음 |

> 쇼츠 한 편에 그림 크레딧이 대략 Higgsfield 3~9 정도 들어요(장면 수에 따라).

---

## 1. 터미널 열기
- **맥:** `⌘ + Space` → 「터미널」 입력 → Enter
- **윈도우:** 시작 버튼 우클릭 → 「터미널」(또는 「Windows PowerShell」)

아래에 나오는 회색 상자의 글은 터미널에 **붙여 넣고 Enter** 하면 돼요.

## 2. 기본 도구 설치
### 맥
1. Homebrew(맥 앱 설치 도구):
   ```
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```
   비밀번호를 물으면 맥 로그인 비밀번호를 입력해요(글자가 안 보여도 입력되고 있어요). 끝에 나오는 「Next steps」 두 줄도 그대로 붙여 넣어요.
2. 나머지 한 번에:
   ```
   brew install node yt-dlp git
   ```
### 윈도우
```
winget install OpenJS.NodeJS.LTS yt-dlp.yt-dlp Git.Git
```
설치가 끝나면 **터미널을 닫았다가 다시 열어요.**

렌더 도구에 Node.js 22.12 이상이 필요해요. `node --version`으로 확인할 수 있어요.

## 3. 플러그인 설치

### ChatGPT 데스크톱 / Codex

터미널에서 아래 명령을 차례로 실행해요.

```sh
npm install -g @openai/codex
codex plugin marketplace add webqurator/hitprint
codex plugin add hitprint@hitprint
```

ChatGPT 데스크톱을 다시 열고 **플러그인 → WebQurator → 히트프린트**를 선택해요. 새 로컬 대화에서 사용하세요. Codex CLI를 쓰면 터미널에서 `codex`로 새 세션을 시작해요. [ChatGPT 데스크톱 다운로드](https://chatgpt.com/download/)

### Claude Code
```
npm install -g @anthropic-ai/claude-code
claude
```
처음 실행하면 Claude 계정으로 로그인해요. 그다음 Claude 안에서:
```
/plugin marketplace add webqurator/hitprint
/plugin install hitprint@hitprint
```

## 4. 나머지는 AI에게 맡기기
새 로컬 대화에서 히트프린트를 선택하고 아래처럼 말해요.
> **히트프린트 준비됐는지 확인하고, 빠진 거 설치해줘**

AI가 확인 목록(✔/✘)을 보여 주고 빠진 것을 설치해요. 이때 받는 것:
- 렌더 도구(Chrome·ffmpeg) — 자동
- 영상 분석 도구(rea-video) — 자동
- 목소리(ZONOS3, 약 1.2GB) — 자동. 윈도우는 미리 만들어 둔 프로그램을 받아요
- 그림 도구 — 아래 5번

## 5. 그림 도구 연결 (하나만)
- **Higgsfield(추천):** AI에게 「그림 도구 설치해줘」 → 브라우저가 열리면 Higgsfield 계정으로 로그인
- **Kie:** kie.ai에서 API 키를 만든 뒤 AI에게 「Kie 키 넣고 싶어」라고 하면 키 파일(`~/.hitprint/.env`)을 열어 줘요. `KIE_API_KEY=키값` 한 줄을 넣고 저장해요. **키는 채팅창에 붙여 넣지 마세요.**

## 6. 첫 영상
> **이 영상처럼 만들어줘 https://youtube.com/shorts/...**

- 만든 영상은 **동영상 폴더/hitprint** 에 저장돼요(맥 `동영상`(Movies), 윈도우 `동영상`(Videos)).
- 처음 하는 일 추천 순서: ① 「브랜드 만들어줘」로 내 채널 스타일 정하기 → ② 리메이크 한 편 → ③ 「3번 그림 다시」처럼 고쳐 보기

## 7. 이런 것도 할 수 있어요
| 하고 싶은 것 | 이렇게 말해요 | 알아 둘 것 |
|---|---|---|
| 찍어 둔 내 영상을 편집 | 「이 영상처럼 내 영상 편집해줘 <링크> <내 영상 파일>」 | 처음 쓸 때 컷 편집 도구(무료)를 설치할지 물어봐요. 「네」라고 하면 돼요(아래 참고) |
| 말 사이 빈 구간 자르기 | 「쉬는 부분 잘라줘」 | 원본은 그대로 두고 `_trim` 파일을 새로 만들어요 |
| 화면 보면서 고치기 | 「피드백 페이지 열어줘」 | 영상을 멈추고 → 고칠 자리를 누르고 → 한 줄 적고 Enter → 「클로드에게 보내기」 → 「피드백 확인」이라고 말해요 |
| 만드는 과정 보기 | 「보드 열어줘」 | 단계와 그림이 만들어지는 게 화면에 떠요. 같은 와이파이의 폰에서도 열려요 |
| 만들기 전에 비용 보기 | (자동) | 리메이크는 대본을 쓰기 전에 콘셉트 2~3개와 예상 크레딧·시간을 먼저 보여 줘요 |
| 다 만든 영상 검사 | (자동) | 화면 크기·길이·음량을 검사한 ✓ 카드가 나와요 |

**내 영상 편집을 쓸 때만 필요한 것:** Python 3 (다른 기능만 쓰면 건너뛰어요)
- 맥: `brew install python`
- 윈도우: `winget install Python.Python.3.12` → 터미널을 닫았다 다시 열기

---

## 자주 막히는 곳
| 증상 | 해결 |
|---|---|
| `command not found` / `'node'은(는) … 아닙니다` | 터미널을 닫았다 다시 열기. 그래도 안 되면 2번 다시 |
| 플러그인 추가 때 `not found` | 인터넷 연결을 확인하고, 브라우저에서 https://github.com/webqurator/hitprint 가 열리는지 본 뒤 다시 실행 |
| `codex plugin` 명령을 찾을 수 없음 | `npm install -g @openai/codex`로 최신 Codex를 설치하고 터미널 다시 열기 |
| 렌더가 오래 걸림 | 정상이에요(장면당 1~3분). 맥은 렌더 중 화면 잠금이 자동으로 막혀요 |
| 목소리가 안 나옴 | AI에게 「목소리 서버 켜줘」 |
| 피드백 페이지가 폰에서 안 열림 | 컴퓨터와 폰이 같은 와이파이인지 확인. 컴퓨터 방화벽이 물으면 「허용」 |
| 내 영상 편집에서 `python` 오류 | 위 7번의 Python 설치 후 터미널 다시 열기 |
| 그림이 안 만들어짐 | 크레딧 잔액 확인, AI에게 「그림 도구 확인해줘」 |
