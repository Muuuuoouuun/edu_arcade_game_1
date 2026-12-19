# 403 · 디자인 · 군단 결과 v9 (568 가로 버튼)

- 대상: 군단 결과 (359 확인만 이후 가장 오래된 아르카나 화면). 작은 폰 첫 확인, 실제 판을 끝까지 둠(추천 배치 · 중간 정비 출전 반복, `c403.cjs`).
- 캔버스: v429, 보드 `LegionResultV9` (군단 줄)

## 지금
- 568×320 (패배 · 신기록 279): 다음 행동 줄 `.lr-actions` 292–352. 재도전 296–353, 가운데 y 324 → 화면 밖. 나가기 · 새 편성은 아이콘 윗부분만 보임.
  - 세로 구성: 배너 6–131(문장 50 + 리본 63 + 습격 줄) · 몸통 131–292 · 버튼 292–352.
- 640×360 · 667×375: 화면 안, 문제 없음.
- 중간 정비(568 · 640 · 667): 화면 밖 0. 출전 494–560 (396 구현).

## v9 (채택)
```css
@media (orientation:landscape) and (max-height:340px){.legion-result .lr-crest{display:none}.legion-result .lr-ribbon h2{font-size:22px}.legion-result .lr-ribbon p{font-size:10px}.legion-result .lr-kills{font-size:50px}.legion-result .lr-map{height:132px;align-self:start}.legion-result .lr-actions{margin-top:2px;padding-bottom:4px}.legion-result .lr-btn-main{min-height:46px}}
```
- 568: 배너 6–90 · 몸통 93–243 · 버튼 251–309 (아래 여백 11). 지도 93이 습격 줄 끝 90보다 아래 → 겹침 0. 화면 밖 0.
- 높이 >340인 600 · 640 · 667은 미디어 밖, 그대로.

## 실험 (보류)
- 568에서 지도 숨김: 왼쪽 점수 칸(격퇴 · 이전 최고 · 출전 군단)이 몸통 높이를 정해 버튼이 그대로 292–352 — 지도만 사라짐.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
| 안 | 점수 |
|---|---|
| 지금 (568) | 4·1·2·4 = 11 |
| v9 | 5·5·5·4 = 19 (문장 숨김 → 일관성 4) |
| 실험 | 3·1·2·3 = 9 |

## 다음
- 404 로직: legion.css 끝에 v9 + 테스트, 실제 568 판 끝 → 재도전 터치 탭 → 준비 화면으로 돌아오는지.
- 후보: 7.5배 도장이 격퇴 숫자 끝에 걸침(기존).
