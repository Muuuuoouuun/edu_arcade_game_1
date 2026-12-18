# 385 · 디자인 · 플레이그라운드 · 짝꿍 찾기 결과 v5 (작은 폰: 상단 바 · 짝 줄 · 도장)

- 레인: 디자인 (플레이그라운드 차례)
- 캔버스: v411, 보드 `MemoryResultV5` (플레이 줄 y 6904)

## 고른 화면
- 플레이그라운드에서 가장 오래된 화면인 짝꿍 찾기 결과(337)를 골랐습니다.
- `c285.cjs`로 실제 한 판을 끝까지 치르고 찍었습니다. 크기는 360×640 · 320×568 · 568×320 · 667×375 · 390×844이고, 도장 애니메이션이 끝나도록 2.6초 기다렸습니다. 오류 0.
- 390×844와 667×375는 그대로 괜찮습니다.

## 문제
1. **568×320 (가로)**: 플레이 상단 바가 화면 밖으로 넘칩니다.
   - 짝 트레이(256px)가 넓고, 판이 끝날 무렵 콤보 칩 '×2'가 붙으면 바가 더 길어집니다.
   - 효과음 버튼이 592–636에 놓여 화면 밖으로 나가고, isMobile 브라우저가 페이지 폭을 636으로 늘립니다. 결과 화면에서는 664까지 늘어나 오른쪽이 잘립니다.
   - 같은 이유로 640×360도 넘칩니다.
2. **320×568**: `.rs-pair-sum`이 nowrap이라 '6/6 짝 · 점 · 콤보 · 헷갈림' 줄이 카드 양옆으로 넘칩니다.
3. **360×640 · 320×568**: 382에서 짧은 세로 폰의 마스코트를 줄인 뒤, 337에서 잡아 둔 도장 위치(`top:-46px`)가 가운데 별을 다시 11–12px 덮습니다.

## v5 (채택)
```css
@media (orientation:landscape) and (max-width:660px){ /* game-memory 상단 바 압축 */ }
@media (orientation:landscape) and (max-width:660px){.app-shell main.game-memory .game-bar{gap:5px}.app-shell main.game-memory .ribbon-plaque{min-width:100px;padding-right:8px}.app-shell main.game-memory .ribbon-flame{padding:0 8px 0 6px}.app-shell main.game-memory .ribbon-tray{gap:3px;padding:0 6px}.app-shell main.game-memory .ribbon-tray>i{width:10px;height:18px;border-radius:4px}.app-shell main.game-memory .ribbon-tray .tray-fresh{margin-left:3px;padding:0 5px 0 2px}}
@media (max-width:600px) and (orientation:portrait){.result-stage .rs-pair-sum{flex-wrap:wrap;justify-content:center;row-gap:4px;white-space:normal}.result-stage .rs-pair-row[data-v2]{row-gap:16px}}
@media (max-width:340px) and (orientation:portrait){.result-stage .rs-pair-clean>span{font-size:13px}}
@media (max-width:600px) and (orientation:portrait) and (max-height:700px){.result-stage .rs-stamp{top:-76px;scale:.8;transform-origin:100% 100%}}
```
- 목업(CSS 덧씌움) 측정:
  - 568 플레이: 페이지 폭 568. 효과음 버튼이 510–554에 있고, 마지막 콤보 ×2가 붙어도 514–558로 화면 안입니다.
  - 568 결과: 페이지 폭 568.
  - 640: 페이지 폭 640. 효과음 버튼 582–626.
  - 360: 도장 [215,91,326,149], 가운데 별 top 157이라 8px 띄워집니다. 다시!와 목록은 525–627로 화면 안이고, 카드 안 스크롤은 17px입니다.
  - 320: 짝 줄이 감싸져 카드 안에 들어옵니다. 깔끔 칩은 한 줄로 나오고, 다시!는 카드를 스크롤해야 닿습니다.

## 실험 (보류)
- 폭 660 이하 가로에서 남은 시간 다이얼과 '새 카드' 칩을 숨겼습니다.
- 568에서 바가 화면 안에 들어오지만(효과음 510–554), 남은 시간이 보이지 않아 보류합니다.

## 점수 (상태 가독성 · 조작 · 다음 행동 · 일관성)

| 안 | 점수 |
|---|---|
| 지금 | 3·2·4·3 = 12 |
| v5 | 5·5·5·4 = 19 |
| 실험 | 3·5·5·4 = 17 |

## 다음
- 386 로직: `styles.css`에 v5 규칙을 넣고 테스트를 추가합니다.
- 실제 판에서 확인할 것:
  - 568과 640에서 페이지 폭이 화면 폭과 같은지, 효과음 버튼을 탭할 수 있는지
  - 320과 360에서 도장과 별이 겹치지 않는지, 짝 줄이 넘치지 않는지
