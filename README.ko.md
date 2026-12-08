# 히트프린트 (hitprint)

[English](README.md) | 한국어

터진 쇼츠의 **짜임**은 따라가고, 대본·그림·목소리·자막 효과는 **새로** 만드는 ChatGPT 데스크톱·Codex·Claude Code 플러그인이에요. 영상은 내 컴퓨터에서 만들어요.

## 설치
공개 저장소 `webqurator/hitprint`에서 바로 설치할 수 있어요. 맥·윈도우 처음 설치는 [설치 가이드](INSTALL.md)를 참고하세요.

ChatGPT 데스크톱 / Codex 터미널에서 실행해요.

```sh
codex plugin marketplace add webqurator/hitprint
codex plugin add hitprint@hitprint
```

ChatGPT 데스크톱을 다시 열면 **플러그인 → WebQurator → 히트프린트**에서 찾을 수 있어요. Codex CLI에서는 새 세션에서 사용해요.

Claude Code에서는 아래 명령을 입력해요.
```
/plugin marketplace add webqurator/hitprint
/plugin install hitprint@hitprint
```

## 할 수 있는 것 (말로 시키면 돼요)
| 기능 | 이렇게 말해요 |
|---|---|
| 리메이크 | 「이 영상처럼 만들어줘 <링크>」 |
| 내 영상 편집 | 「이 영상처럼 내 영상 편집해줘 <링크> <내 파일>」 (찍어 둔 영상을 레퍼런스 방식으로 컷 편집 + 자막) |
| 자막 입히기 | 「내 영상에 자막 입혀줘」 「예능 자막으로」 |
| 모션 클립 | 「인트로 영상 만들어줘」 「이 문구 효과로」 |
| 고치기 | 「3번 그림 다시」 「목소리 바꿔」 「더 화려하게」 |
| 쉬는 구간 자르기 | 「쉬는 부분 잘라줘」 (말하는 영상의 빈 구간 자동 삭제) |
| 진행 보드 | 「보드 열어줘」 → 단계와 그림이 만들어지는 걸 화면으로 |
| 피드백 페이지 | 「피드백 페이지 열어줘」 → 영상 멈추고 동그라미+한 줄 → 「피드백 확인」 |
| 채널 브랜드 | 「브랜드 만들어줘」 → 이후 모든 영상이 그 스타일로 |

효과 목록·미리보기: `engine/references/effects.md`, `catalog.jpg`, `catalog_ko.jpg`

## 알아 두기
- 이용 약관·사용권: [LICENSE.md](LICENSE.md) — 특히 3항(리메이크와 책임)
- 오픈소스·글꼴: [THIRD_PARTY.md](THIRD_PARTY.md)
- 그림·외부 목소리 서비스 요금은 별도예요.
