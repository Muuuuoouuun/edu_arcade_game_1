# 254 · 로직 · 숫자 팡팡 플레이 v6 구현 (콤보 레일 하나 · 켜진 구슬 고침)

레인: 로직(253 시안 구현). 캔버스 v280 · 보드 `MathPlayBuilt254` (미니게임 플레이 줄).

## 바꾼 것
- `src/games/playHud.ts`: `railLabel(combo)` — 0이면 ‘피버’, 그 뒤 ‘🔥n’.
- `src/components/Game.tsx`: `math-track`이 `aria-hidden` → `role="group"` + `aria-label={comboAria}`(가로에서 칩이 숨으므로), 머리 `railLabel`, 피버면 `<em>×2</em>`.
- `src/styles.css`
  - 켜진 구슬 규칙(`main.game-math|quiz|memory .combo-pips>i[data-on]`)을 게임별 색 규칙 뒤에 다시 선언 — 세로 피버에서 켜진 구슬이 빈칸으로 보이던 버그.
  - `@media (orientation:landscape)`: 숫자 팡팡 `ribbon-flame` 숨김(레일이 보이는 조건과 같음), 레일 머리 11px, 피버 빛, ×2 꼬리표.
- 테스트 1개(`number pop rail head and lit pips`): railLabel 세 값 + CSS 계약(켜진 구슬 규칙이 세 게임 규칙보다 뒤, 가로 칩 숨김).

## 검증
- 브라우저 계단식 확인(`c254chk.cjs`): math · quiz · memory · word에 켜진/꺼진 구슬을 넣어 계산값을 읽음 → 네 게임 모두 켜진 구슬은 주황 그라디언트, 꺼진 구슬은 게임 색 유지.
- 실제 판(`c253.cjs`, OUT=c254): 844×390 피버 · 레벨 5(🔥24) · 오답, 390×844 피버, 1280×800 피버. 위 칩 없음, 레일 머리 🔥n, 피버 ×2, 오답 뒤 ‘피버’로 돌아감. 세로 피버 구슬 금빛. 카드 넘침 0, 오류 0.
- `npm test` 939 통과(+1), `tsc --noEmit`, `npm run build` 통과.
- 상식 · 짝꿍은 계단식 계산으로만 확인(실제 판 피버 화면은 안 찍음).

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 186 구현 4·5·5·3 = 17 → 254 구현 5·5·5·5 = 20
- 남은 것: 🔥24처럼 두 자리면 머리 글자가 레일 폭(28px)을 조금 넘음.

## 다음
- 디자인 차례(아르카나). 후보: 변경 성문 방어(211), 기록(213), 변경 지휘(215).
