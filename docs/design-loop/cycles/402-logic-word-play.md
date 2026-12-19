# 402 · 로직 · 워드 캐치 플레이 v9 구현 (+ 7자 낱말)

- 시안: 401 `WordPlayV9` → 캔버스 v428, 보드 `WordPlayBuilt402` (플레이 줄)

## 변경
- `src/styles.css` 끝:
  ```css
  .app-shell main.game-word .answer-bubble{container-type:inline-size}
  .app-shell main.game-word .answer-bubble span{font-size:min(1em,30cqi)}
  .app-shell main.game-word .answer-bubble.long-answer span{font-size:min(.82em,22cqi);letter-spacing:-.3px}
  ```
- 401 시안은 긴 답(8자 이상)만 바꿨음. 검증 중 실제 플레이에서 **journey(7자, long-answer 아님)도 568 · 844에서 거품 밖으로** 나가는 것을 보고, 컨테이너를 모든 낱말 거품으로 넓히고 일반 글자에 `min(1em,30cqi)` 상한을 더함. 640 이상 세로 · 844 일반 글자는 1em 그대로라 바뀌지 않음.
- 테스트 `src/lib/resultBadge.test.ts` — 세 규칙 존재, `.82em` 긴 답 규칙 뒤, 일반 상한 뒤에 긴 답.

## 검증
- `npm test` 1009 통과 · `tsc --noEmit` · `npm run build` 통과.
- 실제 플레이(`c402.cjs`, 질문 9–11개씩 첫 거품을 터치 탭으로 답하며 모든 거품 측정):

| 크기 | 거품 폭 | 일반 / 긴 답 글자 | 최대 넘침 |
|---|---|---|---|
| 568×320 | 70 · 73 | 16.3 / 12.0px | 2 (안쪽 여백 8 안) |
| 640×360 | 79 · 82 | 18.4 / 13.5px | 2 |
| 667×375 | 83 · 86 | 19.4 / 14.2px | 2 |
| 844×390 | 86 · 89 | 20 / 14.9px | 1 |
| 320×568 | 108–112 | 25 / 17.2px | 0 |
| 360×640 | 108–112 | 25 / 17.2px | 0 |

- 거품 크기는 전과 같음(컨테이너 지정이 크기를 바꾸지 않음).
- 실제 긴 답(knowledge · language) 거품 탭 → `chosen wrong` + ✕ / `chosen correct` + 정답 표시 정상. 오류 0.

## 평가
| 안 | 점수 |
|---|---|
| 401 지금 | 3·4·4·4 = 15 |
| 402 구현 | 4·5·5·5 = 19 (568 긴 답 12px는 작음 → 가독성 4) |

## 다음 후보
- 403 디자인 · 아르카나: 회전 안내(363 확인만) · 군단 중간 정비(363).
- 568 워드 '잡은 단어 · 로켓' 칩이 콤보 줄과 겹침(오답 뒤), 세로 메달장 0/16 걸침.
