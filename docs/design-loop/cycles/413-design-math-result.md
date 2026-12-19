# 413 · 디자인 · 플레이그라운드 · 숫자 팡팡 결과 v4 (작은 폰)

- 캔버스: v440 · 보드 `MathResultV4` (플레이 줄)
- 가장 오래된 플레이그라운드 화면: 숫자 팡팡 결과(361/362).

## 지금 (`c413.cjs`, 실제 판 25문제 중 8개 틀림, 5개 크기, 오류 0)
- 568×320
  - 가로인데도 `@media(max-width:600px)` 세로 쌓기 규칙이 적용된다.
  - 결과 판이 스크롤된다(509/304). 첫 화면에는 리본, 그림, 점수만 보인다.
  - 금 도전(419–481)과 틀린 식(359–401)은 화면 아래에 있다. 다음 행동이 첫 화면에 없다.
- 640×360 · 667×375
  - 오늘의 기록 줄(`.at-catch{flex-wrap:nowrap}`)에서 약점 알약이 화면 밖으로 나간다.
  - 640: 572–699, 59px 넘침. 667: 40px 넘침.
- 320×568
  - 금 도전이 542–634라 화면 아래로 66px 넘친다. 스크롤해야 보인다.
- 360×640
  - 거의 맞는다(632/616).

## v4 (`m413.css`, 목업 주입)
```css
@media (orientation:landscape) and (max-height:400px){
.result-stage .at-catch{gap:6px}
.result-stage .at-catch .at-bar{min-width:48px}
.result-stage .at-weakp{font-size:12px;padding-right:8px;gap:4px}
}
@media (orientation:landscape) and (max-height:340px) and (max-width:600px){
.dialog.result-stage{padding:10px 14px;column-gap:12px;grid-template-columns:150px minmax(0,1fr);grid-template-rows:auto 1fr auto;grid-template-areas:"ribbon main" "hero main" "hero actions";text-align:left}
.result-stage .rs-hero{height:auto}.result-stage .rs-art{width:140px;height:140px}
.result-stage .rs-main{display:block;align-self:start;padding-top:6px}
.result-stage .rs-ribbon h2{height:36px;font-size:19px;padding:0 16px}
.result-stage .rs-score{font-size:36px;margin:0 0 2px}.result-stage .rs-score small{font-size:17px}
.result-stage .rs-star{width:24px;height:24px}.result-stage .rs-star:nth-child(2){width:30px;height:30px}
.result-stage .rs-gauge{max-width:none}
.result-stage .rs-actions{justify-content:flex-end;gap:10px;margin-top:4px}
.result-stage .rs-go{height:50px;min-width:150px;font-size:22px;margin-bottom:0}
.result-stage .rs-stamp{left:auto;right:0;top:0}
}
```

결과
- 568: 한 화면에 다 보인다. 별(24–54), 점수, 막대, 맞힘 줄, 틀린 식(207–249), 금 도전(252–302), 목록 순서.
- 640 · 667: 약점 알약이 화면 안에 들어온다. 화면 밖 0.
- 대가: 568에서 그림이 140으로 작아지고 리본이 19px이 된다.

## 실험 (`x413.css`) — 568 금 도전 고정 띠
- 세로 쌓기는 그대로 두고 버튼 줄만 아래에 고정했다(`position:sticky`).
- 버튼은 보인다. 하지만 띠가 점수와 막대를 덮고, 틀린 식은 여전히 스크롤해야 보인다. 그래서 채택하지 않았다.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 568 · 640
| 안 | 점수 |
|---|---|
| 지금 | 3·3·2·3 = 11 |
| v4 | 5·5·5·4 = 19 |
| 실험 | 3·5·5·3 = 16 |

## 다음
- 414 로직
  - v4 CSS를 `src/styles.css` 끝에 넣고 테스트를 단다.
  - 568 · 640 · 667 · 844에서 실제 판을 끝까지 하고, 금 도전을 탭해 다시 시작되는지 확인한다.
- 남은 후보
  - 320 세로에서 금 도전이 화면 아래에 있다.
