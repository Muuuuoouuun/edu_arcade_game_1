# 272 · 로직 · 군단 전투 — 증원 버튼 유지 (271 구현)

- 레인: 로직 (271 군단 전투 v8 구현)
- 캔버스: v298, 보드 `LegionBattleBuilt272` (군단 줄 y 3230)

## 바뀐 것
- `src/games/legion/battleView.ts` `reinforceSpot`: 습격(wave) 중 후보 점을 (dx 0, 48, −48) × (dy 0, 32, −32, 64, −64)로 넓힘.
  첫 분대가 띠 가운데를 차지해도 옆 48px 칸을 찾아 `quickReinforce`가 계속 버튼을 줌. 인터미션(보스 2겹 포함)은 그대로.
- `src/components/LegionGame.tsx`: 빠른 증원을 누르면 `pop` 상태(그 점 70px 위, `+n 이름`)를 900ms 띄움.
- `src/components/LegionBoard.tsx`: `pop` 속성 → `.legion-pop` 꼬리표(aria-hidden, 화면 비율 위치).
- `src/legion.css`: `.legion-pop` 초록 꼬리표 + 0.9초 떠오름, 동작 줄이기면 애니메이션 없음.
- 테스트 `battleView.test.ts` (quickReinforce): 한 번 증원 뒤에도 버튼 유지 · 새 점은 옆 48px · 두 번째 탭으로 24/24 · 가득 차면 null.

## 검증
- `npm test` 948 통과, `tsc --noEmit` · `npm run build` 통과.
- 844×390 · 1280×800 실제 습격 2/4에서: 473G 17/24 → 탭 → 373G 20/24, ‘+3 방패병’ 표시, 버튼 ‘방패병 1번 가능’ 유지, 금색 ＋ 고리 표시
  → 두 번째 탭 → 23/24, 버튼이 ‘영물 140G’로 바뀌어 남음. 페이지 오류 0.

## 점수
271 지금 14 → 구현 4 · 4 · 5 · 4 = 17.

## 남은 것
- 상태 상자 ‘증원 n번 가능’(가장 싼 카드 기준)과 버튼의 횟수 기준이 다를 수 있음 — 다음 군단 회차 후보.

시간 안에 완료.
