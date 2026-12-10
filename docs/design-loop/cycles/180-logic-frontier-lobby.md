# 180 · 로직 · 아르카나 · 변경 전장 로비 v5 구현 (최고 별 기억)

179회차 시안 `FrontierLobbyV5`를 구현했다. 캔버스 보드는 `FrontierLobbyBuilt180`(변경 전장 줄, v206)이다.

## 바꾼 것
- `src/games/frontier/progress.ts`
  - `FrontierEntry`에 `stars?`(최고 별 1~3)를 더했다.
  - `entryStars(e)`
    - 돌파 전에는 0이다.
    - 돌파했는데 별 기록이 없는 옛 저장은 1로 읽는다.
  - `recordFrontier(…, 'clear', stars)`
    - 승리한 판의 별을 저장한다.
    - 더 낮은 승리를 해도 최고 별은 내려가지 않는다.
  - `parseProgress`가 `stars`를 0~3으로 잘라 읽는다.
  - `frontierTally`는 `{ cleared, total, stars, maxStars: 18 }`을 돌려준다.
  - `cardStar`는 `{ earned, stars, text, label, next }`를 돌려준다.
    - `next`는 결과 화면 `starGoals`와 같은 기준으로 다음 별 조건을 말한다.
      - 성문 방어 · 변경 지휘: ‘성문 90+ 지키기’ 또는 ‘성문 159+ 지키기’
      - 수정 원정: ‘체력 n+ 남기기’
    - 별이 3개면 `next`는 `null`이다.
- `src/games/frontier/resultView.ts`
  - `STAR_SHARES`(.5 · .88)를 내보낸다.
- `src/frontier.tsx`
  - 승리하면 `frontierStars(state)`를 넘겨 저장한다.
- `src/games/frontier/FrontierLobby.tsx`
  - 머리를 ‘★ 3/18’로 바꿨다. 화면 읽기는 ‘모은 별 18개 중 3개, 돌파 2/6’이다.
  - 돌파한 카드 배지는 금빛 바탕 안에 ★★☆(`.fl-stars`)를 그린다.
  - 다음 별 알약(`.fl-next`)을 단다. 가로 화면에서는 배지 아래, 세로 화면에서는 배지 위에 붙는다.
  - 안 한 카드 배지는 ‘☆ 돌파하면 ★’이다.
- `src/frontier.css` · "Design loop 180" 블록.
- `progress.test.ts`
  - 기존 테스트 3개의 기대값을 갱신했다(`tally`, `cardStar`, 저장 모양).
  - 테스트 1개를 추가했다. 확인하는 것:
    - ★2를 저장한다.
    - 약한 승리를 해도 내려가지 않는다.
    - 합계가 5/18이다.
    - 저장했다가 다시 읽어도 그대로다.
    - 옛 기록은 ★1로 읽는다.
    - 9는 3으로 잘린다.
    - ★2 카드는 ‘159+’를 말한다.
    - 별이 3개면 `next`가 없다.
    - 수정 원정은 체력 문구를 쓴다.

## 검증
- `npm test` 906개 통과, `npx tsc --noEmit` 통과, `npm run build` 통과.
- 실제 로비를 844×390, 390×844, 1280×800에서 확인했다. 기록은 녹음 협곡 성문 방어 ★2, 서리 협곡 수정 원정은 별 없는 옛 돌파 기록이다.
  - 머리 ★ 3/18
  - 성문 방어: 금빛 ★★☆와 ‘다음 ★ 성문 159+ 지키기’
- 페이지 오류는 0건이다.
- 실제 승리 저장은 WebGL 전투를 끝까지 돌리지 않았다. 테스트로만 확인했다.

## 평가
- 현재 17 → 구현 5·5·5·5 = 20

## 다음
181 · 디자인 · 플레이그라운드.
