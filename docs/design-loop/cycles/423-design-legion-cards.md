# 423 · 디자인 · 아르카나 · 군단 전투 유닛 카드 v12 — 습격 중 ‘금화 부족’ 칩이 전열/후열 칩을 덮지 않게

- 레인: 디자인 (아르카나 차례)
- 캔버스: v450, 보드 `LegionCardsV12` (군단 줄 y 3230)

## 고른 화면
- 아르카나(러시 제외)에서 가장 오래된 화면은 군단 전투(383/384)다.
- 383에서는 상단 리본만 다뤘다. 이번에는 아래쪽 유닛 카드 줄을 봤다.

## 캡처 (`c423.cjs` = c383 + 카드 안쪽 측정, 실제 판)
- 흐름: 추천 배치 → 습격 시작 → 습격 중. 크기는 568 · 640 · 667, 오류 0.
- 습격 중에 금화가 0–24G로 모자라면 카드 4장이 모두 빨간 `N G 부족` 칩을 단다.
- 568에서 이 칩이 전열/후열 칩을 덮는다:
  - 방패병: 역할 칩 178–202, 부족 칩 183–240 (19px 덮음)
  - 나머지 세 장도 같은 모양이다.
- 빨간 칩 4개가 동시에 떠서 시끄럽다.

## v12 (채택) — 가로 높이 ≤400
```css
@media (orientation:landscape) and (max-height:400px){.legion-game .legion-cards .lc[data-block] .lc-row{left:3px;padding:0 2px;letter-spacing:-.5px}.legion-game .legion-cards .lc[data-block=gold] em.lc-block{right:2px;padding:0 3px;font-size:9px;letter-spacing:-.6px;background:#3a2422;color:#ffb3a0;box-shadow:inset 0 0 0 1px #ff8a7055}}
```
- 막힌 카드에서 역할 칩을 왼쪽 3으로 옮기고 좁혔다.
- 금화 부족 칩은 9px, 오른쪽 2, 어두운 바탕에 빨간 테로 바꿨다.
- 역할 칩 끝 → 부족 칩 시작 사이 간격:

| 크기 | 간격 |
|---|---|
| 568 | 2 · 6 · 3 · 2 |
| 640 | 2 · 6 · 3 · 2 |
| 667 | 16 · 20 · 17 · 16 |

- 병력 가득(cap) 칩은 그대로 둔다.

## 실험 (탈락) — 부족 칩을 카드 위쪽으로
```css
@media (orientation:landscape) and (max-height:400px){.legion-game .legion-cards .lc em.lc-block{top:4px;bottom:auto;right:4px;left:auto;padding:0 4px;font-size:9px;letter-spacing:-.3px;background:#2a1a18e6;color:#ffb3a0}}
```
- 역할 칩은 비지만, 부족 칩이 그림 오른쪽 위의 ×3 수 칩을 가린다.

## 점수 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 568 · 640 습격 중

| 안 | 점수 |
|---|---|
| 지금 | 3·4·3·3 = 13 |
| v12 | 5·4·4·5 = 18 |
| 실험 | 3·4·4·3 = 14 |

## 다음
- 424 로직: `legion.css` 끝에 v12와 테스트를 넣는다.
- 실제 판에서 확인할 것:
  - 금화가 모이면 칩이 값(코인)으로 돌아온다.
  - 준비 단계 카드는 그대로다.
