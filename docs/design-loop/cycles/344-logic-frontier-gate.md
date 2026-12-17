# 344 · 로직 · 아르카나 · 변경 성문 방어 v10 구현 — 데스크톱 쉬는 시간 띠를 오른쪽 세로 줄로

- 레인: 로직 (343 시안 구현)
- 캔버스: v370, 보드 `FrontierGateBuilt344` (변경 전장 줄 y 3980)

## 바꾼 것
- `src/frontier.css` 307·308 데스크톱 블록(`pointer:fine`, 1000×640 이상):
  - `.frontier[data-mode=defense] .frontier-break{scale:1.3;transform-origin:100% 50%;top:calc(50% - 20px);right:64px;left:auto;bottom:auto;transform:translateY(-50%);flex-direction:column;gap:14px}`
  - `.frontier[data-mode=defense] .frontier-break .frontier-call{margin-left:0}`
- 폰(터치)은 기본 규칙(아래 가운데) 그대로.

## 테스트
- `src/games/frontier/waveView.test.ts`:
  - 308 배율 테스트의 띠 기준점을 `100% 50%`로 바꿈(배율 1.3은 그대로 `GATE_DESK_SCALE.break`).
  - 새 테스트: 세로 줄 값 7개, 바로 부르기 여백 0, 폰 기본 규칙(아래 가운데) 그대로.
- `npm test` 980 통과 · `tsc --noEmit` · `npm run build` 통과.

## 실제 판 확인 (`c344.cjs` · `c344b.cjs`, 노포 4개 → 2웨이브 쉬는 시간)
- 1280×800: 띠 [1012,179,1216,506], 343 목업과 같은 값. 성문 · 길 · 노포가 모두 보임.
- 바로 부르기: 버튼 가운데가 실제로 버튼에 닿음(elementFromPoint), 남은 2초에서 클릭 후 150ms 안에 띠가 사라지고 금화 12 → 16.
- 844×390: 띠 [208,292,636,376] 아래 가운데 그대로.
- 로그에 페이지 오류 없음.

## 점수 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 데스크톱 성문 방어 쉬는 시간
- 343 지금 18 → 구현 5·5·5·5 = 20

## 다음
- 345 디자인: 플레이그라운드 차례, 가장 오래 손대지 않은 화면부터(카트 멈춤 293 · 카운트다운 297 · 허브 카드 301 순).
