# 417 · 디자인 · 플레이그라운드 · 상식 팡팡 결과 v6 — 568 겹침, 320 세로 아래 잘림

- 레인: 디자인 (플레이그라운드 차례)
- 캔버스: v444, 보드 `QuizResultV6` (플레이 줄)

## 고른 화면
- 플레이그라운드에서 가장 오래된 화면인 상식 결과(365/366)를 골랐다.
- 414에서 확인 못 한 화면(주제 고르기를 거쳐야 함)이기도 하다.
- 캡처: `c417.cjs` = c414 + `.qs-go` 탭. GAME=상식, 실제 판을 끝까지 했다.

## 지금

| 크기 | 상태 |
|---|---|
| **568×320** | 겹침 (아래 설명) |
| **320×568 세로** | 행동 줄 559–651 > 568. 다시! 가 화면 아래라 창 안을 스크롤해야 함. 다시! 폭은 72뿐. |
| 640 · 667 · 844 · 360 세로 | 들어감 |

568의 겹침:
- 414의 공용 2단 규칙에서 상식만 넘친다. 맞힘 칸이 두 줄이고, 주제 칩과 힌트 띠가 더 있기 때문이다.
- 주제 칩 [225–257]과 행동 줄 [246–302]이 11px 겹친다.
- 해설 버튼(배지 20)이 약점 연습 버튼을 덮는다.
- 힌트 띠 ‘다시 맞히면 🔥3 출발’이 행동 줄 뒤에 숨는다.
- 판마다 주제 칩이 두 줄로 접히기도 한다.

## v6 (채택)
```css
@media (orientation:landscape) and (max-height:340px) and (max-width:600px){.result-stage .rs-main{position:relative}.result-stage .rs-main>.rs-stars{position:absolute;right:0;top:0;width:auto;margin:0}.result-stage .at-hint{display:none}.result-stage .at-topics{flex-wrap:nowrap;gap:4px}.result-stage .at-topic .at-bar{display:none}}
@media (orientation:portrait) and (max-width:340px) and (max-height:600px){.result-stage .rs-stars{margin:0}.result-stage .rs-star{width:30px;height:30px}.result-stage .rs-star:nth-child(2){width:38px;height:38px}.result-stage .rs-score{font-size:50px;margin:0 0 4px}.result-stage .rs-score small{font-size:18px}.result-stage .at-hint{display:none}.result-stage .rs-actions{align-items:center;gap:8px}.result-stage .rs-square,.result-stage:has(.rs-topic) .rs-square{font-size:0;gap:0;min-width:48px}.result-stage .rs-sq-face{width:48px;height:48px}.dialog.result-stage .rs-go{height:56px;flex:1 1 auto;width:auto;min-width:0}}
```

| 크기 | 결과 |
|---|---|
| 568 | 별은 점수 줄 오른쪽 위. 주제 칩 한 줄(진행 막대 숨김) [203–235], 행동 [239–295]. 겹침 0. |
| 320 | 행동 [467–543], 다시! 폭 96. 화면 아래로 나가는 것 0. |

- 힌트 띠는 원래 `aria-hidden`인 장식이다. 작은 화면 두 곳에서만 숨긴다.

## 실험 (보류)
- 320에서 부엉이를 숨기고 힌트 띠를 남긴다. 행동 줄은 [450–526].
- 힌트는 살지만 부엉이가 빠져 다른 결과 화면과 모양이 달라진다.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 568 · 320

| 안 | 점수 |
|---|---|
| 지금 | 4·2·3·3 = 12 |
| v6 | 5·5·4·5 = 19 |
| 실험 | 5·5·5·3 = 18 |

## 다음
- 418 로직: `styles.css` 끝에 v6 + 테스트.
- 상식 · 숫자 · 워드를 568과 320에서 실제로 끝까지 해서 다른 게임 결과가 흐트러지지 않는지 확인한다.
- 특히 320 숫자의 금 도전 버튼(414 남은 후보)이 같이 풀리는지 본다.
