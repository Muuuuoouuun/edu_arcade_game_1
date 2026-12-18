# 372 · 로직 · 아르카나 · 수정 원정 결과 v9 구현 — 결과 뒤 조작 줄 숨김, 최고 0 깃발 없음

- 레인: 로직 (371 시안 구현)
- 캔버스: v398, 보드 `FrontierSoloResultBuilt372` (변경 전장 줄 y 3980)

## 바꾼 것
- `src/frontier.css`, 339 · 340 데스크톱 규칙 바로 뒤:
  `.frontier-stage:has(.fr-result)~.frontier-controls .frontier-solo{opacity:0;visibility:hidden;pointer-events:none}`
  - 수정 원정 결과가 뜨면 조이스틱 · 강타 · 충격파 · 돌진 · 줍기(데스크톱은 WASD 카드)가 판 뒤로 비치지 않음.
  - 지휘 모드 명령 줄(`.frontier-orders`)은 범위 밖이라 그대로.
- `src/games/frontier/resultView.ts` `reachFlag`: ‘새 최고!’ 판정 뒤에 `if(before<=0)return null;`
  - 이전 기록 0에서 0이면 깃발 없음. 0에서 2로 오르면 여전히 ‘새 최고!’.
  - 사슬 aria-label에서도 ‘최고 0/6’이 빠짐.

## 테스트
- `src/games/frontier/resultView.test.ts` 새 테스트: 0→0 null, `reachFlag(0,0,0)` null, 0→2 새 최고, 기록 1은 ‘최고 1/6’, CSS 규칙 문자열.
- `npm test` 994 통과 · `tsc --noEmit` · `npm run build` 통과.

## 실제 판 확인 (`c371.cjs` + 측정 모듈, 패배)
- 844×390 최고 2: 조작 줄 hidden, 깃발 ‘최고 2/6’, 버튼 줄 아래 353. 오류 0.
- 740×360 최고 0: 조작 줄 hidden, 깃발 없음, 버튼 줄 아래 333(371 목업과 같음). 오류 0.
- 667×375 최고 4: 조작 줄 hidden, ‘최고 4/6’. 오류 0, 스크롤 0.
- 세 크기 모두 ‘다시!’를 누르면 결과가 사라지고 조작 줄이 visible로 돌아옴.

## 점수 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 폰 수정 원정 결과
- 371 지금 16 → 구현 5·5·5·5 = 20

## 다음
- 373 디자인: 플레이그라운드 차례, 가장 오래 손대지 않은 화면(상식 팡팡 플레이 325)부터.
