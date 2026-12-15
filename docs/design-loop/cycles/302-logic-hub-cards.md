# 302 · 로직 · 미니게임 허브 카드 v7 구현 (다음 메달을 글자로)

레인: 로직(301 시안 구현). 캔버스 v328 · 보드 `HubCardsBuilt302` (미니게임 허브 줄).

## 바꾼 것
- `src/lib/hubLobby.ts`
  - `stepText(next, toNext)` 추가: ‘다이아까지 1,707’처럼 메달 이름을 글자로 씀.
  - 남은 점수는 올림하고, 음수는 0으로 둠.
  - 메달 이름은 trophyRoom의 `MEDAL_LABEL`을 씀(기록 화면과 같은 이름).
- `src/components/Lobby.tsx`: `hub-step` 줄이 ‘까지 n’ 대신 `stepText`를 씀.
- `src/styles.css` 301·302 블록
  - 메달 줄 글자를 700 굵기로.
  - 데스크톱(≥900×620): 메달 줄이 있는 카드 이름 20px, 줄 15px.
  - 메달 동그라미는 원래 20px 그대로. 시안 목업에서 16px로 줄였던 건 실제 CSS가 이미 20px이어서 되돌림.
  - 가로 780 이하 미디어의 12px · 자간 규칙도 그대로 둠.
- 테스트 1개(`hub card step line names the next medal in words`).

## 검증 (실제 허브, 목업 없음 · `c301.cjs` + `c302m.js`)
- 가로 · 세로 · 데스크톱 모두 가로 스크롤 0, `.hub-plate` · 줄 넘침 0, 오류 0.
- 줄 글자: 다이아까지 1,707 · 금까지 1,380 · 은까지 300 · 금까지 520. 데스크톱 15px, 가로 · 세로 13px. 메달 20px.
- 데스크톱 게임 카드 이름 20px으로 통일(남은 16px은 ‘내 메달장’ 판으로, 따로 쓰는 스타일).
- `npm test` 960 통과(+1), `tsc --noEmit`, `npm run build` 통과.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 301 시점 4·5·5·4 = 18 → 302 구현 5·5·5·5 = 20

## 다음
303 · 디자인 · 아르카나. 오래된 화면 후보: rotate-gate(251), frontier-solo-result(255), title-cards(259).
