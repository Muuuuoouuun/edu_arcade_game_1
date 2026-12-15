# 310 · 로직 · 숫자 팡팡 플레이 v7 구현

- 레인: 로직 (309 시안 구현). 캔버스 v336, 보드 `MathPlayBuilt310` (플레이 줄).

## 변경
- `src/styles.css` 309·310 블록 (≥900×620):
  - `.game-math .answers{padding-left:28%;justify-content:center}` — 무대 폭 비율이라 큰 화면의 무대 폭 상한에도 맞음.
  - 답 공 150px.
  - 피버 레일 40px, 구슬 20px, 머리 🔥n 15px 남색 알약(피버 땐 주황 그라데이션), ×2 16px.
- `src/games/playHud.ts`: `MATH_DESK = { alignPct: 28, bubble: 150, railHead: 15, pip: 20 }`.
- `src/games/playHud.test.ts`: CSS 블록이 상수와 같은지 대조 + 309 실측(무대 94/1092, 카드 400/786)으로 `columnDrift` ≤ 4, 패딩 없으면 > 100.

## 검증
- `npm test` 963 통과, `tsc --noEmit` 통과, `npm run build` 통과.
- 실제 앱(목업 없이) 카드·답 중심 어긋남: 1024 0px · 1280 0px · 1440 0px · 1920 0px.
- 가로 844×390 · 세로 390×844 변화 없음, 카드 넘침 0, 페이지 오류 없음.

## 평가
- 309 지금 15 → 구현 5·5·5·4 = 19.
- 남은 1점: 피버 표시가 숫자 팡팡(세로 레일)·워드(가로 알약)·세로 화면(공통 `.combo-pips`) 셋으로 갈림 → 미니게임 공통 피버 시안 후보.
