# 252 · 로직 · 아르카나 회전 안내 v4 구현 (싣는 중 자리 · 글꼴 하나)

레인: 로직(251 시안 구현). 캔버스 v278 · 보드 `RotateGateBuilt252` (변경 전장 줄).

## 바꾼 것
- `src/components/gateView.ts`
  - `GateInfo.loading?`, `LOADING_CHIPS = 3`, `loadingGate(title, icon)` → 이름 · 문장은 바로, 칩은 비움.
  - `gateHint`: loading이면 ‘전장 싣는 중… 돌리면 바로 출격 준비’.
- `src/components/LandscapeGate.tsx`: loading이면 빈 칩 자리 3개(`lg-chips-loading > .lg-chip-skel`, aria-hidden) · `data-loading`.
- `src/components/DefenseGame.tsx`: `legionGate` 초기값을 `loadingGate('군단 방어','shield')`로, 마을로 나갈 때도 되돌림(다시 열면 옛 칩이 잠깐 보이지 않게).
- `src/components/landscapeGate.css`
  - `GatePretendard` @font-face(/fonts/Pretendard-Regular · Bold 재사용) → `.landscape-gate, .landscape-gate *`.
  - 빈 칩 반짝 막대(reduced-motion이면 멈춤), 440px 이하 폭 100 · 68 · 68.
- 테스트 1개(`loading gate …`): loadingGate 값 · 문구 · DefenseGame 초기값 · CSS 글꼴 계약.

## 실제 플레이에서 찾은 것
- 처음엔 `.landscape-gate, .landscape-gate button`에만 글꼴을 줘서 군단 제목이 페이지의 h2 Jua 규칙에 져 그대로였음 → 관문 안 모든 요소로 넓힘.
- 320×568에서 빈 칩 3개가 두 줄로 감김 → 좁은 화면 폭을 줄여 한 줄(높이 32).

## 검증 (`c252.cjs`, 세로 390×844 · 360×740 · 320×568 터치)
- 군단 화면 조각(LegionGame)을 3.5초 늦춰 확인: 1초에 `data-loading`, 리본 ‘군단 방어’, 빈 칩 3, 문구 ‘전장 싣는 중…’. 1초와 2.5초의 마지막 줄 위치가 같음(흔들림 0).
- 정보 도착 뒤: 진짜 칩 3, h2 글꼴 GatePretendard(군단 · 원정 같음, `document.fonts.check` 참).
- 가로로 돌리면 관문 사라짐 · 출격 카드 4 · 넘침 0, 오류 0.
- `npm test` 938 통과(+1), `tsc --noEmit`, `npm run build` 통과.
- 참고: 수정 원정 ‘brief-1s’ 측정에서 도움 카드가 이미 보인 경우가 있음. 코드 변경 전인 251 실행(c251base · c251v4)에서도 같은 일이 있었고 실행마다 크기가 달라짐 → 이번 변경 탓이 아니라 6개 창을 동시에 돌린 측정의 시간 차이로 봄(원인은 따로 확인 안 함).

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 204 구현 4·5·5·4 = 18 → 252 구현 5·5·5·5 = 20

## 다음
- 디자인 차례(플레이그라운드). 후보: 숫자 팡팡 플레이(185), 짝꿍 찾기 플레이(189), 상식 팡팡 결과(193).
