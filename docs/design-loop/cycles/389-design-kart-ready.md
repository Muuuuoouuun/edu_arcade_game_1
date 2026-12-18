# 389 · 디자인 · 플레이그라운드 · 사이언스 카트 출발 전 v5 (568 가로 두 칸)

- 레인: 디자인 (플레이그라운드 차례)
- 캔버스: v415, 보드 `KartReadyV5` (플레이 줄)

## 고른 화면
- 가장 오래된 플레이그라운드 화면은 사이언스 카트 출발 전입니다(341에서 마지막으로 봄). 작은 폰에서는 이번이 처음입니다.
- `c389.cjs`로 실제 판을 열어 찍었습니다. `c289.cjs`를 바탕으로 크기를 고를 수 있게(`ONLY`) 하고 CSS 덧씌우기(`CSS`)를 넣은 스크립트입니다.
- 크기는 568×320, 667×375, 360×640, 320×568입니다. 네 크기 모두 '출발!'을 누르면 카운트다운 3이 뜨고, 오류는 0입니다.

## 문제
- **568×320**: 패널 내용이 174px 넘칩니다. '출발!' 버튼(410–464)이 화면(높이 320) 밖에 있어서, 패널 안을 스크롤해야 출발할 수 있습니다.
  - 원인: `race.css`의 `max-width:600` 블록에 있는 `.race-ready-panel{display:block}`(세로 쌓기)이 가로 화면에도 걸립니다.
  - 뒤에 오는 `landscape · max-height:520` 블록은 그리드 칸 너비만 정하고 `display`를 grid로 되돌리지 않습니다.
- **667**: 카트가 왼쪽, 내용이 오른쪽인 두 칸이라 문제없습니다.
- **360 세로**: 문제없습니다.
- **320 세로**: 단계 카드가 5–8px, 패널이 11px 넘칩니다. 이번에는 다루지 않고 다음 후보로 둡니다.

## v5 (채택)
```css
@media (orientation:landscape) and (max-height:520px) and (max-width:600px){.race-page .race-ready-panel{display:grid;grid-template-columns:140px minmax(0,1fr);gap:12px;padding:10px 14px 8px;text-align:left}.race-page .race-ready-overlay{padding:8px 12px}.race-page .race-ready-panel>.art{width:100%;height:auto;max-height:150px;margin:0}.race-page .race-ready-panel h2{font-size:22px;padding:4px 16px 6px}.race-page .race-steps{margin:8px 0 6px;gap:6px}.race-page .race-ready-chips{margin-bottom:6px}.race-page .race-ready-panel .race-go{min-height:46px;font-size:22px}.race-page .race-ready-foot{gap:8px}}
```
- 목업(CSS 덧씌움) 결과:

| 크기 | 패널 넘침 | 출발! 위치 |
|---|---|---|
| 568×320 | 0 | 256–302, 패널 10–310 안 |
| 600×340 | 0 | 266–312 |

- 단계 카드 넘침 0, 가로 스크롤 0, 오류 0입니다.

## 실험 (보류)
- 카트 그림을 빼고 한 칸으로 두는 안입니다.
- 패널 넘침이 21px 남고, 카트 게임 느낌이 사라져서 보류합니다.

## 점수 (상태 가독성 · 조작 · 다음 행동 · 일관성)

| 안 | 점수 |
|---|---|
| 지금 | 4·2·2·3 = 11 |
| v5 | 5·5·5·5 = 20 |
| 실험 | 4·4·5·3 = 16 |

## 다음
- 390 로직: `race.css`에 v5 규칙을 넣고 테스트를 추가합니다.
- 실제 568·600 화면에서 '출발!'을 탭해 카운트다운 3이 뜨는지 확인합니다.
- 320 세로 단계 카드 넘침은 그다음 후보입니다.
