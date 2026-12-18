# 375 · 디자인 · 아르카나 · 타이틀 모드 카드 v7 — 작은 가로 폰에서 4카드 · 설정 톱니 모두 보이게

- 레인: 디자인 (아르카나 차례)
- 캔버스: v401, 보드 `TitleCardsV7` (타이틀 줄 y 980)

## 고른 화면
- 아르카나(러시 제외)에서 가장 오래된 화면은 타이틀(307 · 343 확인만)과 변경 성문(343).
- 타이틀은 343에서 7크기(390 · 844 · 1024 · 1280 · 1440 · 1920 · 2560)만 봤음.
- 373에서 짧은 폰 문제가 나왔으므로 작은 폰 5크기를 새로 찍음.

## 캡처 (`c375t.cjs` · `c375m.cjs`)
- 세로 360×640 · 320×568 · 375×667: 모두 들어감. 오류 0.
- **568×320 가로**(작은 폰): 카드 줄 오른쪽이 628 > 568.
  - 4번째 카드 ‘전술 훈련’이 반쯤 잘림.
  - 오른쪽 위 설정 톱니가 화면 밖.
  - 페이지 가로 스크롤은 0이라 갈 방법이 없음.
- 667×375 · 740×360: 들어가지만 ‘마을 수비’ · ‘전술 훈련’ 글자가 판보다 넓음(667에서 62 > 56, 740에서 65 > 62).

## 원인
- `arcana-shell.css` 36행, 가로 · 높이 540 이하 규칙의 칸이 `minmax(220px,1fr) minmax(360px,1.4fr)`.
- 여기에 간격 24와 좌우 여백 48을 더하면 652px 아래로 줄어들지 못함.

## v7 (채택) — 가로 · 높이 540 이하 · 폭 760 이하
```css
@media(max-height:540px) and (orientation:landscape) and (max-width:760px){.arcana-title-content:has(.arcana-mode-picker){grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);column-gap:14px;padding:10px 16px 14px}.arcana-title-content:has(.arcana-mode-picker) .arcana-wordmark{font-size:clamp(36px,7vw,52px)}.ah-cards{gap:6px}.ah-plate,.is-first .ah-plate{font-size:15px;padding-inline:3px}}@media(max-height:540px) and (orientation:landscape) and (max-width:620px){.ah-plate,.is-first .ah-plate{font-size:13px;letter-spacing:-.5px;padding-inline:1px}}
```
- 목업 결과:

  | 크기 | 카드 줄 | 판 글자 | 비고 |
  |---|---|---|---|
  | 568×320 | [231–552] | 48/48 | 톱니 보임 |
  | 667×375 | [269–651] | 62/62 | |
  | 740×360 | [297–724] | 72/72 | |

- 844×390은 조건 밖이라 그대로. 스크롤 0, 오류 0.

## 실험 (보류)
- 좁은 가로에서 브랜드 칸을 빼고 카드만 화면 폭 전체(568에서 [16–552]).
- 카드는 넓지만 ARCANA 로고가 사라져 첫 화면 느낌이 약함.

## 점수 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 작은 가로 폰 타이틀
- 지금(568) 3·3·5·4 = 15
- v7 5·5·5·5 = 20
- 실험 5·5·5·3 = 18

## 다음
- 376 로직: `arcana-shell.css`에 v7 규칙 + 테스트.
- 실제로 568 · 667 · 740 · 844에서 4번째 카드와 톱니를 눌러 확인.
