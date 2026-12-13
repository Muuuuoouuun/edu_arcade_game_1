# 250 · 로직 · 워드 캐치 플레이 v6 구현 (콤보 한 곳 · 피버 알약)

레인: 로직(249 시안 구현). 캔버스 v276 · 보드 `WordPlayBuilt250` (미니게임 플레이 줄).

## 바꾼 것
- `src/games/playHud.ts`
  - `wordComboHint(combo)`: 피버면 ‘n콤보 · FEVER! 점수 ×2’(5를 넘는 연속도 보임), 아니면 기존 `comboHint`.
  - `comboAria(combo)`: ‘콤보 n’ / ‘콤보 n, 피버 점수 2배’ — 칩과 구슬 줄이 같은 이름.
- `src/components/Game.tsx`
  - `word-pips`: `aria-hidden` → `role="group"` + `aria-label={comboAria}`(넓은 화면에서 칩이 숨으므로 이름을 넘겨받음), 🔥 아이콘, `wordComboHint`.
  - `ribbon-flame` aria도 `comboAria`로(문구 동일).
- `src/styles.css`: 481px 이상 워드 캐치에서만 `ribbon-flame` 숨김(숫자 · 상식 · 짝꿍은 그대로), 피버면 구슬 줄이 주황 알약(1.08배) · 흰 글씨 · 구슬 금테.
- 테스트 1개(`word catch combo line …`).

## 검증 (실제 판, `c250.cjs`)
- 844×390 · 1280×800: 피버 정답 직후 `ribbon-flame` display none, `word-pips` flex, 글 ‘5콤보 · FEVER! 점수 ×2’, aria ‘콤보 5, 피버 점수 2배’.
- 390×844: 그대로(칩 · word-pips 없음, combo-pips 줄).
- 잡은 단어 띠 넘침 없음(234 · 306 · 297), 오류 0.
- `npm test` 937 통과(+1), `tsc --noEmit`, `npm run build` 통과.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 182 구현 4·5·5·4 = 18 → 250 구현 5·5·5·5 = 20

## 다음
- 디자인 차례(아르카나). 오래된 후보: 변경 성문 방어(211), 기록(213), 변경 지휘(215).
