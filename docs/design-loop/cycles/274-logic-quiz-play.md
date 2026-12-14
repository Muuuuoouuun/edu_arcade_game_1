# 274 · 로직 · 상식 팡팡 플레이 — 아하 카드 v5 구현 (273 구현)

- 레인: 로직 (273 상식 플레이 v5 구현)
- 캔버스: v300, 보드 `QuizPlayBuilt274` (미니게임 플레이 줄 y 6904)

## 바뀐 것
- `src/games/playHud.ts`
  - `quizAhaMs(explanation)`: 1600ms + 공백 뺀 글자당 45ms, 최대 `QUIZ_AHA_MAX_MS` 3600ms. 해설이 없으면 1600ms.
  - `feedbackDelay(game, correct, explanation?)`: 퀴즈 오답만 `quizAhaMs`를 씀. 맞힘 280ms, 워드·숫자는 그대로.
  - `ahaMark(choices, answer)`: 정답 칸 번호(1–4)와 모양(●▲■◆).
- `src/games/useRound.ts`: 다음 문제 타이머에 지금 문제의 해설을 넘김. 시계는 기존 `holdsClock` 규칙대로 그동안 멈춤.
- `src/components/QuizQuestion.tsx`: ‘아하! 정답은 [칩] 답’, ‘다음 ▶’ 알약(aria-hidden), 바 길이 `--aha-ms`. aria는 ‘정답은 2번 직지. … 눌러서 다음 문제’.
- `src/components/Game.tsx`: 보이는 보기 순서(`question.choices`)를 넘김.
- `src/styles.css` (273 · 274 블록): 칩 색 = 칸 색(분홍·초록·보라·주황), 알약, 폰 15px, 데스크톱 18/21px.
- 테스트 `playHud.test.ts`: 짧은 · 중간 · 긴 해설 시간, 공백 제외, 맞힘/워드 영향 없음, 칩 칸·모양.

## 검증
- `npm test` 949 통과(1개 추가), `tsc --noEmit` · `npm run build` 통과.
- 실제 ‘모두 섞기’ 오답 (844×390 · 390×844 · 1280×800): 해설 길이에 따라 3.3초 · 2.9초 · 3.2초.
  2.5초에 아하 카드 그대로, 정한 시간 + 0.4초 뒤 다음 문제. 칩 칸 = 정답 칸(3/3). 스크롤 0, 오류 0.

## 점수
17 → 5 · 5 · 5 · 5 = 20.

## 다음
- 275는 디자인 · 아르카나 차례. 가장 오래된 화면은 변경 전장 결과(223).

시간 안에 완료.
