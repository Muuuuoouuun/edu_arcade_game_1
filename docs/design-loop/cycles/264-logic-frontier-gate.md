# 264 · 로직 · 아르카나 · 변경 성문 방어 v8 구현 (업그레이드도 목표는 하나)

- 시안: 263 (`FrontierGateV8`)
- 캔버스: v290, 보드 `FrontierGateBuilt264` (변경 전장 줄, y 3980)
- 개발 서버(3100)가 꺼져 있어 다시 켬.

## 바꾼 것
- `src/games/frontier/waveView.ts`
  - `upgradeTarget(s)`: 성문 방어 플레이 중 빈 패드가 없으면, 최대 레벨이 아닌 노포 중 최저 레벨 → 덮는 길(`pathCover`) 최대 → 성문에 가까운 순으로 하나. 금화와 상관없음.
  - `upgradeGoal(s)`: 금화가 업그레이드 값(90) 이상이면 `upgradeTarget`, 아니면 null.
- `src/games/frontier/gate.ts`
  - `affordableUpgrades(s)` = min(⌊금화 ÷ 90⌋, 최대가 아닌 노포 수).
  - `quietPad`: 업그레이드 목표 옆에서는 올릴 수 있는 다른 노포도 조용히. 짓기 목표 옆에서는 노포의 `업!`을 그대로 둠(211 동작 유지).
- `src/frontier.tsx`
  - `here = readyGoal(state,bp) ?? upgradeGoal(state)`. 지은 노포면 꼬리표 `▲ 여기 업!`, aria `(추천, 여기 업)`.
  - `quietPad(state,i,bp??here)`.
  - 금화 칩: `노포 ×N`이 없으면 `업 ×N`.
  - 다음 목표(칩의 `/ 90`과 패드 깃발): `nextGoal(state, widestPad(state) ?? upgradeTarget(state))`.
- `src/frontier.css`: 조용한 노포의 준비 빛 · 애니메이션 끔, `▲` 크기, `.frontier-break em{white-space:nowrap}`.

## 고친 것 (구현 중 발견)
- 금화가 모자랄 때 다음 목표가 동점(모두 78 더)에서 낮은 번호, 즉 방금 Lv2로 올린 노포를 골랐음. 금화가 차면 `upgradeGoal`이 Lv1 노포로 바꿔서 목표가 튐. 저금 목표도 `upgradeTarget`을 우선하도록 맞춤.

## 테스트
- `waveView.test.ts`에 1개 추가.
  - 빈 패드가 남아 있으면 null이고, 노포의 `업!`은 조용해지지 않음.
  - 같은 레벨에서는 덮는 길 순서, 낮은 레벨 우선, 최대 레벨 제외.
  - 조용한 노포 목록(최대 레벨 노포는 꼬리표 유지).
  - 금화 89 · 90 · 180 · 810에서 `affordableUpgrades` 0 · 1 · 2 · 3(상한).
  - 89일 때 `upgradeTarget`과 `nextGoal`이 같은 노포.
  - 지휘 모드에서는 없음.
  - tsx · css 연결.
- 전체 945 통과, `tsc --noEmit`, `npm run build` 통과.

## 실제 플레이 검증 (844×390 · 1280×800)
| 시점 | 금화 칩 | 패드 |
|---|---|---|
| 노포 4개, 금화 102 | 102 · 업 ×1 | 1번 `▲ 여기 업!`, 조용한 노포 3(애니메이션 none) |
| 올린 직후 | 12 / 90 | 3번 다음 목표 `78 더 → 업` |
| 2웨이브 중 | 82 / 90 | 같은 3번, `8 더 → 업` |
- `+50 보급` 알약은 27px로 한 줄. 가로 넘침 0, 스크롤 0, 페이지 오류 0.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 16 → 20.

## 남은 것
- 목표 꼬리표가 쉬는 시간 띠와 겹칠 때 위로 뒤집기는 하지 않음. 이번 판에서는 겹치지 않았음. 덮는 길 4위 노포(844×390 왼쪽 아래)가 목표가 될 때 다시 볼 것.
- 다음 265: 디자인 · 플레이그라운드 — 가장 오래된 플레이그라운드 화면.
