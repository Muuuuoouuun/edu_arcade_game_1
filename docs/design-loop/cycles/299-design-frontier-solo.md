# 299 · 디자인 · 변경 수정 원정 v7 (데스크톱: 조이스틱 대신 WASD 키 카드)

레인: 디자인(아르카나). 캔버스 v325 · 보드 `FrontierSoloV7` (변경 전장 줄, x 196593).

## 고른 화면
- 아르카나 화면 중 마지막 디자인이 가장 오래된 것: 수정 원정 전투(247 시안 · 248 구현).
- 실제 판을 다시 캡처함(`c248.cjs`, 844×390 · 1280×800). 오류 0, 말풍선과 무리 표지 겹침 0. 248의 수정은 그대로 유지됨.

## 문제 (1280×800)
- 마우스·키보드 화면에도 손가락용 조이스틱(112px)이 왼쪽 아래에 그대로 있음. 드래그로만 움직이고, WASD 안내는 aria-label에만 있어 눈에 보이지 않음.
- 기술 버튼(58px)과 상단 상태 바(34px)가 1280 폭에서 작음. 화면 모서리에 붙어 있어 시선이 영웅에서 멀어짐.
- 가로 화면(터치)은 문제없음.

## v7
- `(pointer:fine) and (min-width:1000px) and (min-height:640px)`일 때 조이스틱을 숨기고, 같은 자리에 W·A·S·D 키캡 카드(‘이동’)를 둠. 300에서 누르는 키를 빛나게 할 예정.
- 상단 상태 바 zoom 1.28, 기술 버튼 zoom 1.3. 터치 화면은 바꾸지 않음.
- 목업 측정: 헛손질 · 걸음 · 닿음 단계 모두 오류 0, 말풍선 겹침 0, 거리칩 ‘지금!’은 강타 버튼 왼쪽에 그대로 있음.

## 실험 (보류)
- 키 카드와 기술 버튼을 한 판으로 묶은 핫바. 거리 칩 ‘↑27m / 지금!’이 D 키를 덮고, `.frontier-controls` 안에서 가운데 정렬이 안 돼 왼쪽으로 쏠림.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 지금 4·3·5·4 = 16
- v7 5·5·5·4 = 19 (키가 빛나는 것까지 구현하면 20)
- 실험 4·4·5·4 = 17

## 300 구현 메모
- `games/frontier/touch.ts`(또는 soloView)에 `heldKeys(keys:Set<string>)` → `{w,a,s,d}` 순수 함수 + 테스트. 방향키도 같은 칸으로 묶음.
- `frontier.tsx`: `.frontier-solo` 맨 앞에 `.frontier-keys`(aria-hidden), 칸마다 `data-on`.
- `frontier.css` 299·300 블록: 데스크톱 미디어에서 `.frontier-stick{display:none}`, `.frontier-keys{display:flex}`, `.frontier-status` zoom 1.28, `.frontier-solo .frontier-actions` zoom 1.3, 기본은 `.frontier-keys{display:none}`.
