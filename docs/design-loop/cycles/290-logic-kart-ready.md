# 290 · 로직 레인 · 사이언스 카트 출발 전 구현 (289 섞음)

- 캔버스: v316 · 보드 `KartReadyBuilt290` (플레이 줄, x 308807).

## 바꾼 것
- `src/games/race/raceView.ts` — `KartReady.track = { from, cars }`: 출발 순위와 1위까지 앞에 있는 차 수. 순위가 깨지면(NaN) 1위 · 0대.
- `src/components/RaceGame.tsx` — 준비 패널 foot: 2위 이하면 목표 알약 대신 미니 트랙 `.race-mini` (‘4위 🏎️ · · · 🏁 1위!’, role=img, 라벨 ‘목표: 4위 출발 → 1위!’), 1위면 ‘🏁 1위를 지켜!’ 알약 그대로. 출발 버튼에 `aria-keyshortcuts="Space Enter"` + `.race-go-key` ‘Space’.
- `src/games/race/useRace.ts` — 준비 상태에서 Space / Enter → 출발 (`startRef`로 최신 start 사용, 버튼에 초점이 있으면 버튼 클릭에 맡겨 두 번 출발 막음, 트랙 그림이 안 실렸으면 start가 그대로 무시).
- `src/race.css` 289·290 블록 — 미니 트랙 도로 띠, Space 키 표시(pointer:fine에서만), ≥1200×720 패널 zoom 1.16.
- 테스트: `raceView.test.ts` kartReady에 track 세 경우(4위 → 3대, 1위 → 0대, NaN → 0대).

## 검증
- 가로 844×390 · 세로 390×844 · 데스크톱 1280×800: 세 화면 모두 Space 키로 출발 → 카운트다운 3, 가로 넘침 0, 패널 넘침 0, 콘솔 오류 0.
- `npm test` 955 통과 · `npx tsc --noEmit` · `npm run build` 통과.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 19 → 20 (5·5·5·5): 키보드 출발과 그 표시로 조작 +1, 몇 대 추월할지 그림으로 보임.

## 다음
- 291 디자인 레인 · 아르카나 차례: frontier lobby(287) 다음으로 오래된 아르카나 화면 (군단 막간 등).
