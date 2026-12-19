# 395 · 디자인 · 군단 준비 v10 (568 가로 출전 버튼)

- 대상: 군단 준비 (355 이후 가장 오래된 아르카나 화면). 작은 폰(568 · 640 가로, 320 · 360 세로) 첫 확인.
- 캔버스: v421, 보드 `LegionPrepV10` (군단 줄)

## 지금
- 568×320: 출전 버튼 570–642로 **화면 밖**. 추천 → 출전 탭 시 탭 중심 x 606, 준비 단계 그대로 — 게임을 시작할 수 없음.
- 640×360: 출전 570–642, 오른쪽 2px 잘림 (탭은 됨, wave 진입).
- 667×375: 넘침 0. 320 · 360 세로는 회전 안내 화면(가려진 카드가 밖에 있을 뿐).
- 원인: 하단 바 = 금고 ≈105 + 카드 92×4 + 간격 + 추천 48 + 출전 72 + 여백 ≈ 654px. 출전 기본 규칙에 `width:100%`가 있어 flex:none만 주면 커짐.

## v10 (채택)
```css
@media (orientation:landscape) and (max-height:600px) and (max-width:660px){.legion-game .legion-command{gap:6px;padding-left:8px;padding-right:8px}.legion-game .legion-command .legion-funds{min-width:0;padding:5px 7px}.legion-game .legion-command .legion-cards{gap:5px}.legion-game .legion-command .legion-cards .lc{width:76px;min-width:0;flex:none}.legion-game .legion-cards .lc .lc-art{width:42px;height:58px;top:-12px}.legion-game .legion-command .legion-primary-actions{min-width:0;flex:none;gap:6px}.legion-game .legion-primary-actions .legion-suggest{width:44px;height:44px;flex:none}.legion-game .legion-primary-actions .legion-start{flex:none;width:66px;min-width:0;padding:0 6px;font-size:17px}.legion-game .legion-cards .lc .lc-row{left:4px;padding:0 3px;font-size:9px}.legion-game .legion-cards .lc b.lc-cost{right:4px;gap:2px;font-size:12px}.legion-game .legion-cards .lc b.lc-cost::before{width:9px;height:9px}}
```
- 568: 금고 8–113 · 카드 119–438 · 추천 444–488 · 출전 494–560. 600 · 640도 넘침 0, 667은 미디어 밖이라 그대로.
- 카드 안 칩(전열/후열) 125–149 · 비용 156–189 — 겹침 0.
- 568 · 640 추천 → 출전 터치 탭 → wave 진입.
- 주의: legion.css는 늦게 로드되어 같은 특이도면 목업 style을 이김 → 선택자에 `.legion-command` 등을 붙여 특이도를 올림. 구현 때도 그대로 씀.

## 실험 (보류)
- 카드 줄 `overflow-x:auto` 가로 스크롤 — 카드 크기는 그대로지만 영물 카드가 가려지고 스크롤 단서가 없음.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
| 안 | 점수 |
|---|---|
| 지금 (568) | 4·1·1·3 = 9 |
| v10 | 5·5·5·4 = 19 |
| 실험 | 4·4·3·4 = 15 |

## 다음
- 396 로직: legion.css 끝에 v10 + 테스트, 실제 568 · 600 · 640 추천 → 출전 탭 → 전투, 667 변화 없음 확인.
