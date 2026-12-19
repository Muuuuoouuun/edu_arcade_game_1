# 405 · 디자인 · 숫자 팡팡 플레이 v9 (작은 폰)

- 레인: 디자인 (홀수) · 플레이그라운드 — 가장 오래된 화면 숫자 팡팡 플레이(353)
- 캔버스: v431 · 보드 `MathPlayV9` (플레이 줄)

## 지금 (실제 판 `c405.cjs`, 6개 크기 × 시작 · 4연속 정답 · 오답)
| 크기 | 무대 / 카드 폭 | 카드 밖 넘침 | 겹침 |
|---|---|---|---|
| 568×320 | 236 / 170 | 94px (레벨 줄 · ? 칸이 답 거품 13 밑) | — |
| 640×360 | 308 / 222 | 42px | — |
| 667×375 | | 레벨 줄 · ? 칸 넘침 (화면 확인) | — |
| 320×568 | 레일 286 고정 > 무대 215 | 0 | 레일 top 1 → 상단 바 1664 · 카드 2112 |
| 360×640 | | 0 | 레일 머리 '피버' 무대 위 끝에 잘림 |
| 390×844 | | 0 | 없음 (353 · 354 그대로) |

- 가로: arena 열 `236px 250px` — 답 칸 250 중 거품 2×70+16 = 156만 씀.

## v9 시안 (`m405.css`, 목업 주입)
```css
@media (orientation:landscape) and (max-height:450px) and (max-width:700px){
.app-shell[data-chrome=game] main.game-math .arena{grid-template-columns:minmax(0,1fr) auto;column-gap:14px}
.app-shell[data-chrome=game] main.game-math .question-cloud{width:calc(100% - 44px);padding-left:12px;padding-right:12px}
.app-shell[data-chrome=game] main.game-math .question-cloud h2{font-size:42px}
.app-shell[data-chrome=game] main.game-math .answers{column-gap:12px;padding-right:4px}
}
@media (orientation:portrait) and (max-height:700px){
.app-shell[data-chrome=game] main.game-math .math-track{top:26px;bottom:10px;height:auto;padding:24px 0 14px}
.app-shell[data-chrome=game] main.game-math .math-track i{width:16px;height:16px}
.app-shell[data-chrome=game] main.game-math .question-cloud{width:auto;margin-left:30px;flex:1;padding-left:10px;padding-right:10px}
.app-shell[data-chrome=game] main.game-math .question-cloud h2{font-size:36px}
}
```
- 결과: 568 카드 76–365(289폭) 넘침 0 · 답 379–536; 640 카드 344폭 · 667 364폭, 넘침 0.
- 320 레일 [19,112,51,291] 무대 안, 카드 57–293, 겹침 0 (레벨 줄 '다음' 4px 걸침); 360 레일 112–363.
- 오답 때 넘침 14px = '아깝다!' 스티커(의도된 모서리 걸침, 390에서도 같음).
- 390×844 그대로 (레일 277–563).
- 화면 밖 0, 스크롤 0, 오류 0.

## 실험 (`x405.css`) — 세로 레일 가로 눕힘
- 카드 아래 가로 레일(🔥n 머리 왼쪽, ×2 오른쪽). 카드가 무대 전체 폭을 씀.
- 320에서 레일이 로켓 위에 겹치고, 가로 화면의 세로 레일과 모양이 달라짐 → 채택 안 함.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
| 안 | 점수 |
|---|---|
| 지금 | 3·4·3·3 = 13 |
| v9 | 5·5·5·4 = 19 |
| 실험 | 4·5·4·3 = 16 |

## 다음
- 406 로직: v9 CSS를 `src/styles.css` 끝에 붙이고 테스트, 6개 크기 실제 판(넘침 · 겹침 · 탭).
- 320 레벨 줄 '다음' 4px 걸침은 구현 때 함께 확인.
