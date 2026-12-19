# 397 · 디자인 · 허브 카드 v8 (568 가로 · 320 세로)

- 대상: 미니게임 허브 (349 확인만 이후 가장 오래된 플레이그라운드 화면). 작은 폰 첫 확인.
- 캔버스: v423, 보드 `HubCardsV8` (허브 줄)

## 지금
- 568×320: 오른쪽 4열 카드가 61px. 판 이름 잘림 — 사이언스 카트 69/43, 아르카나 수비대 80/43, 3D 카드 수비대 66/49 (scrollWidth/clientWidth). `.hub` min-height 330 때문에 페이지 높이 350, 세로 30px 스크롤.
- 640×360: 같은 세 이름 잘림 (69/61 · 80/61 · 75/67).
- 320×568: 헤더 효과음 버튼 280–320이 흰 바(14–306) 밖으로 나옴.
- 360 · 390 세로, 844 가로: 문제 없음.

## v8 (채택)
```css
@media (orientation:landscape) and (max-height:400px) and (max-width:700px){.hub{grid-template-columns:196px minmax(0,1fr);gap:10px;min-height:0}.hub-daily .hub-bubble{display:none}.hub-rail ul{gap:6px}.hub-rail .hub-card .hub-plate{left:3px;right:3px;padding-left:2px;padding-right:2px}.hub-rail .hub-card .hub-plate b{font-size:10.5px;letter-spacing:-.6px;white-space:nowrap}.hub-rail .hub-card .hub-plate small{font-size:9px;letter-spacing:-.4px}.hub-rail .hub-card-proto .hub-plate{font-size:10px;letter-spacing:-.6px}.hub-rail .hub-shelf .hub-shelf-row{display:none}.hub-rail .hub-shelf .hub-shelf-count{top:16px;font-size:24px}}
@media (orientation:portrait) and (max-width:340px){.hub-bar{gap:4px;padding-right:8px}.hub-logo{font-size:14px;gap:5px}}
```
- 568: 높이 320, 잘림 0, 메달장 개수 214–244 · 판 261부터 (겹침 0). 640: 잘림 0.
- 320: 효과음 258–298, 바 오른쪽 306 안. 360 · 390 · 844 변화 없음, 오류 0.
- 첫 판 말풍선(`hub-bubble`)은 좁아진 도전 칸에서 '오늘의 도전' 리본을 덮어 숨김. 도전! 버튼과 리본이 같은 안내를 함.

## 실험 (보류)
- 568 3×2: 3D 실험 · 메달장 칸 숨김, 카드 106. 이름은 넉넉하지만 메달장 입구가 사라져 다른 크기와 어긋남.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
| 안 | 점수 |
|---|---|
| 지금 | 3·3·4·3 = 13 |
| v8 | 5·5·5·4 = 19 |
| 실험 | 4·5·4·3 = 16 |

## 다음
- 398 로직: styles.css 끝에 v8 + 테스트, 실제 568 · 640 · 320 확인, 카드 탭 → 게임 진입.
- 후보: 세로 메달장 0/16이 판 위쪽에 약 10px 걸침(기존), 짝꿍 카드 긴 단어 잘림.
