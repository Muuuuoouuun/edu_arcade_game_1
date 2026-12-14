# 282 · 로직 · 플레이그라운드 · 워드 캐치 결과 v3 구현 — 막대 끝 ★ · 겹침 고침 · 데스크톱 1.32배

- 레인: 로직 (281 시안 구현)
- 캔버스: v308, 보드 `WordResultBuilt282` (미니게임 플레이 줄, y 6904)

## 바꾼 것
- `src/lib/resultBadge.ts` `starTick(correct, total)` → `{ tag: '+n' | '✓', all }` (`nextStar` 재사용, 문제 0개면 null).
- `src/components/AnswerTrail.tsx` 잡음/맞힘 줄(워드 캐치 · 숫자 팡팡): ‘★3까지 n개’ 칩(`.at-star`)을 빼고 막대 끝 금별 `.at-goal3` + 위 ‘+n’. 화면 읽기 문장(‘별 3개까지 5문제 더’)은 그대로.
- `src/styles.css` 281·282 블록:
  - `.at-bar[data-goal]` overflow visible, 170px, 콤보와 12px.
  - 낮은 가로(높이 ≤ 500) 결과 점수 46px · 별 26px.
  - 데스크톱(≥ 1200×720) `.dialog.result-stage` zoom 1.32, max-height도 1.32로 나눔 — 모든 미니게임 결과가 같이 커짐.
- 테스트(`resultBadge.test.ts`): +n은 nextStar.need와 같음, 3별 ✓, 0문제 null.

## 검증
- `npm test` 953 통과, `tsc` · 빌드 통과.
- 워드 캐치 실제 한 판(26문제 중 5개 틀림) 가로 · 세로 · 데스크톱: 가로 카드 아래 275 < 버튼 위 283 (전 296 > 288), ‘★+5’, 칩 0개, 오류 0.
- 숫자 팡팡 실제 한 판 가로 · 데스크톱: ‘★+1’ · ‘★+8’, 약점 알약 옆에 그대로, 카드–버튼 겹침 없음.

## 점수
지금 17 → 구현 19 (5 · 5 · 4 · 5).

## 다음
- 283 디자인: 아르카나 차례 — 가장 오래된 화면 군단 결과(231).
