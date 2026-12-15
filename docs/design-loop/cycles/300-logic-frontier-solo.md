# 300 · 로직 · 변경 수정 원정 v7 구현 (데스크톱 WASD 키 카드)

레인: 로직(299 시안 구현). 캔버스 v326 · 보드 `FrontierSoloBuilt300` (변경 전장 줄).

## 바꾼 것
- `src/games/frontier/touch.ts`: `heldKeys(keys)` → `{w,a,s,d}`. 방향키도 같은 칸을 켬. 대소문자는 무시하고, 기술 키(q·e·f·space)도 무시. 반대 키를 함께 누르면 둘 다 켬(이동에서는 서로 상쇄되지만 카드에서는 누른 그대로 보여 줌).
- `src/frontier.tsx`: `.frontier-solo` 맨 앞에 `.frontier-keys` 카드를 둠(aria-hidden, 조이스틱 aria-label에 이미 WASD 안내가 있음). keydown · keyup · blur 때 `paintKeys()`가 칸의 `data-on`만 바꿈. 키는 지금도 ref에 들고 있어서 React는 다시 그리지 않음.
- `src/frontier.css` 299·300 블록: 기본은 키 카드를 숨김. `(pointer:fine) and (min-width:1000px) and (min-height:640px)`일 때만 다음을 적용.
  - 조이스틱을 숨기고 키 카드를 zoom 1.15로 보여 줌.
  - 상단 바 zoom 1.28. `.frontier:has(.frontier-solo)`에만 적용하므로 지휘·방어 모드는 그대로.
  - 기술 버튼 zoom 1.3.

## 검증 (실제 판, 목업 없음 · `c300.cjs` + `c300k.js`)
- 데스크톱 1280×800: 키 카드는 flex, 조이스틱은 none. 강타 버튼 99px(이전 76px). W+D를 누르면 ‘WD’가 켜지고, 떼면 켜진 칸 0. 헛손질 · 걸음 · 닿음 모두 말풍선 겹침 0, 오류 0.
- 가로 844×390(터치): 키 카드 none, 조이스틱 block. 248 동작(side=up, 겹침 0)도 그대로.
- `npm test` 959 통과(+1), `tsc --noEmit`, `npm run build` 통과.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 299 시점 4·3·5·4 = 16 → 300 구현 5·5·5·5 = 20

## 남은 것
- 지휘 모드의 데스크톱 명령 버튼도 작음. 다음 수정 원정 · 지휘 시안 때 같은 zoom 기준을 맞출지 검토.

## 다음
301 · 디자인 · 플레이그라운드. 가장 오래된 화면 후보: hub-daily(245), word-play(249), math-play(253), memory-play(257).
