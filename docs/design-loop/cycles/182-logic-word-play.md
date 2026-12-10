# 182 · 로직 · 플레이그라운드 · 워드 캐치 플레이 v5 구현

181회차 시안 `WordPlayV5`를 구현했다. 캔버스 보드는 `WordPlayBuilt182`(미니게임 플레이 줄, v208)이다.

## 바꾼 것
- `src/games/playHud.ts` · `caughtPairs(trail, max)`
  - `recent`를 새 것부터 돌려준다.
  - `fresh`는 맨 앞 쌍에만 붙는다. 마지막 답이 정답일 때만이다.
  - 띠가 좁으면 오래된 쌍부터 빠진다.
- `src/components/Game.tsx`
  - `SHORT_LAND`(`(orientation: landscape) and (max-height: 500px)`)를 `matchMedia`로 지켜본다.
  - 짧은 가로 화면이면 `max`는 2, 그 밖은 3이다.
  - 화면을 돌리면 바로 바뀐다.
- `src/styles.css`
  - 새 쌍이 아닌 쌍은 72% 흐리게 한다.
  - 오답 직후처럼 새 쌍이 없으면 맨 앞 쌍은 흐리게 하지 않는다.
- `playHud.test.ts`
  - 순서와 `fresh` 기대값을 새 것부터로 바꿨다.
  - 2쌍 띠를 확인하는 단언을 더했다. 최근 둘이 남고, 맨 앞 쌍이 `fresh`다.

## 검증
- `npm test` 906개 통과, `npx tsc --noEmit` 통과, `npm run build` 통과.
- 실제 플레이를 844×390, 390×844, 1280×800에서 확인했다. 확인한 상태는 정답 4개 뒤, 피버 중 정답 직후, 오답 직후다.
- 세 크기 모두 띠가 넘치지 않는다(scrollWidth = clientWidth: 224 · 297 · 313).
- 181 시안에서 캡처하지 못한 피버 상태도 확인했다.
- 페이지 오류는 0건이다.

## 평가
- 현재 18 → 구현 5·5·5·4 = 19
- 일관성이 4점인 이유: 띠의 쌍 수가 화면마다 다르다.

## 다음
183 · 디자인 · 아르카나.
