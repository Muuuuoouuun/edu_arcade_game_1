# 388 · 로직 · 변경 지휘 v9 구현: 568 가로 명령 버튼

- 레인: 로직 (387 목업 구현) · 아르카나 변경 전장
- 캔버스: v414, 보드 `FrontierCommandBuilt388` (변경 전장 줄)

## 바꾼 것
- `src/frontier.css` 끝에 아래 규칙을 넣었습니다.
  ```css
  @media (orientation:landscape) and (max-width:650px){.frontier[data-mode=command] .frontier-controls .frontier-orders{justify-content:flex-end;gap:10px}}
  ```
- `src/games/frontier/commandView.test.ts`에 테스트를 넣었습니다. 확인하는 것:
  - 위 규칙이 파일에 있는지
  - 이 규칙이 `max-width:650`의 `.frontier-actions{justify-content:space-between;gap:5px}`보다 뒤에 오는지
  - 기본 `.frontier .frontier-orders` 규칙보다도 뒤에 오는지

## 검증
- `npm test` 1002 통과 · 0 실패, `tsc --noEmit` OK, `npm run build` OK.
- 실제 흐름으로 확인했습니다(`c387.cjs` + `c388hit.js`). 흐름은 짓기 → 봉화 → 성문 경보 → 성문 → 복귀 → 짓기이고, 세 크기 모두 오류 0입니다.

| 크기 | 봉화 · 성문 · 충격파 위치 | 지휘 패널과의 관계 |
|---|---|---|
| 568×320 | 348 · 416–474 · 484 | 패널(12–305)과 43 떨어짐 |
| 640×360 | 420 · 488 · 556 | 겹침 0 |
| 667×375 | 443 · 513 · 583 | 규칙 밖, 원래대로 |

  - 세 크기 모두 HUD 겹침 0, 화면 밖으로 나간 요소 0입니다.
  - 경보 때 성문 버튼 한가운데를 `elementFromPoint`로 짚으면 성문 버튼 자신이 나옵니다(568 · 640 · 667). 다른 요소에 가려지지 않았다는 뜻입니다.
  - 성문을 누르면 경보가 사라지고 '성문 지키기' 단계로 넘어갑니다.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 387 이전: 3·2·3·3 = 11
- 388 구현: 5·5·5·4 = 19 (목업과 같음)

## 남은 후보
- 지도 위 '봉화 Nm' 표지가 '지금!' 꼬리와 닿음
- 다른 미니게임 상단 바를 568 · 640에서 확인
- 568 가로 결과를 두 칸으로
- 667에서 '오답 모두'
- 퀴즈 아하 카드
