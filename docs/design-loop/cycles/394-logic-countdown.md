# 394 · 로직 · 플레이그라운드 카운트다운 v6 구현

- 시안: 393 `CountdownV6` → 캔버스 v420, 보드 `CountdownBuilt394` (Play 줄)

## 변경
- `src/styles.css` 끝: 393 시안 CSS 그대로
  - `@media (orientation:landscape) and (max-height:450px) and (max-width:599px)` — 점 숨김, 링/목표/리본 -120px, `.cd-demo` absolute 오른쪽 가운데, 예시 버튼 13px · 간격 5, 짝꿍 `.game-bar` 간격 3, tray 바로! 40×36 아이콘만.
  - `@media (max-width:340px) and (orientation:portrait)` — 예시 버튼 17px · 간격 5 · min-width 0.
- 테스트 `src/lib/resultBadge.test.ts` — 규칙 존재, 두 칸 규칙(600+) · tray 기본 · 세로 예시 · 386 짝꿍 바 규칙보다 뒤에 있는지.

## 검증
- `npm test` 1005 통과 · `tsc --noEmit` 통과 · `npm run build` 통과.
- 실제 화면(시안 CSS 주입 없이) 568×320 · 599×340 · 640×360 · 320×568 · 360×640 × 숫자 · 워드 · 짝꿍 · 상식 = 20장: 모두 innerWidth = 화면, 넘침 0 (장식 `cd-rays` 제외), 콘솔 오류 0.
- 짝꿍 568 카운트다운 폭 611 → 568 (386 회귀 해결). 568 · 599 플레이 단계 바도 폭 맞음, 효과음 탭 끄기 → 켜기.

## 평가
| 안 | 점수 |
|---|---|
| 393 지금 | 3·3·4·3 = 13 |
| 394 구현 | 5·5·5·4 = 19 |

## 다음 후보
- 짝꿍 카드 긴 단어 줄바꿈 잘림(journey · honest · energy · garden) — 568 가로.
- 320 세로 카트 출발 전 단계 카드 5–8px 넘침.
