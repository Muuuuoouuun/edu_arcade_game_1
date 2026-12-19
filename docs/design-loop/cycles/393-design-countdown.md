# 393 · 디자인 · 플레이그라운드 카운트다운 v6

- 대상: 4게임 공통 카운트다운 (345 이후 가장 오래된 플레이그라운드 화면)
- 캔버스: v419, 보드 `CountdownV6` (Play 줄)

## 지금 (568×320 · 640×360 · 360×640 · 320×568, 4게임, 오류 0)
1. 568 숫자 · 워드 · 상식 — 두 칸 규칙(styles.css `@media(max-height:450px) and (min-width:600px)`)이 600 미만에 안 걸려 세로 쌓기, `.cd-demo` 239–353이 화면(아래 312) 밖으로 잘림.
2. 320 워드 — `.cd-demo-bs` 버튼 -6..326 옆으로 넘침.
3. 568 짝꿍 — tray 바로! 글자 버튼(`.cd-skip.cd-skip-tray`, 아이콘 규칙은 max-width:480에만)이 바를 밀어 페이지 폭 611, 효과음 버튼 화면 밖. **386 회귀**: 386은 700ms 시점만 찍어 카운트다운 단계를 놓쳤음.
- 640 · 360은 장식 `cd-rays` 외 넘침 없음.

## v6 (채택)
```css
@media (orientation:landscape) and (max-height:450px) and (max-width:599px){.cd-v2 .cd-dots{display:none}.cd-v2 .cd-ring{margin:0}.cd-v2 .cd-ribbon,.cd-v2 .cd-goal,.cd-v2 .cd-ring{translate:-120px 0}.cd-v2 .cd-demo{position:absolute;left:calc(50% - 4px);top:50%;transform:translateY(-50%);margin:0}.cd-v2 .cd-demo-bs{gap:5px}.cd-v2 .cd-demo-b{padding:0 7px;font-size:13px}.app-shell main.game-memory .game-bar{gap:3px}.app-shell main.game-memory .cd-skip.cd-skip-tray{width:40px;height:36px;padding:0;justify-content:center}.app-shell main.game-memory .cd-skip.cd-skip-tray span{display:none}}
@media (max-width:340px) and (orientation:portrait){.cd-v2 .cd-demo-bs{gap:5px}.cd-v2 .cd-demo-b{min-width:0;padding:0 8px;font-size:17px}}
```
- 568 · 599 가로 4게임: 폭 = 화면, 넘침 0 (cd-rays 제외). 짝꿍 바로! 468, 효과음 514.
- 320 세로 4게임: 넘침 0.

## 실험 (보류)
- 568 가로에서 `.cd-demo` 숨김 — 깔끔하지만 첫 판 예시가 사라지고 짝꿍 폭 611은 그대로.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
| 안 | 점수 |
|---|---|
| 지금 | 3·3·4·3 = 13 |
| v6 | 5·5·5·4 = 19 |
| 실험 | 4·5·3·4 = 16 |

## 다음
- 394 로직: 위 CSS를 styles.css 끝에 + 테스트, 실제 568에서 4게임 카운트다운 → 첫 문제 확인.
- 후보: 짝꿍 카드 긴 단어 잘림(knowledge → nowledg, energy, garden), 320 세로 카트 출발 전 단계 카드.
