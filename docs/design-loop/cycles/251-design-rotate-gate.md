# 251 · 디자인 · 아르카나 회전 안내 v4 (싣는 중 자리 · 글꼴 하나)

레인: 디자인(아르카나). 캔버스 v277 · 보드 `RotateGateV4` (변경 전장 줄).

## 고른 화면
아르카나에서 디자인을 가장 오래 안 한 화면: 회전 안내(203 시안 · 204 구현). 타이틀(195)은 247에서 확인만 하고 20점 유지.

## 문제 (실제 캡처 390×844 · 360×740 · 320×568 터치, 오류 0)
- 군단 방어를 세로로 열면 처음 약 2초 동안 관문이 정보 없이 뜸: 문장 · 리본 · 칩 없이 ‘가로로 돌려요’ + ‘넓은 전장은 가로 화면에서’만. `LegionGame`이 늦게 실려(Suspense) `onGate`가 아직 안 불렸기 때문. 5초에는 문장 · 리본 · 칩이 튀어나오며 화면이 통째로 바뀜.
- 같은 관문인데 글꼴이 다름: 군단(index.html)은 Pretendard 굵게, 수정 원정(frontier.html)은 Pretendard가 실리지 않아 Noto Sans KR 얇게(204의 남은 것).
- 겹침 · 넘침 없음(scrollWidth = 화면 폭), 도움 카드 4초 뒤 정상.

## v4
- 싣는 중 상태: 처음부터 방패 문장 + ‘군단 방어’ 리본 + 칩 자리 3개(반짝 막대) + ‘전장 싣는 중… 돌리면 바로 출격 준비’. 정보가 오면 칩만 채워져 위치가 안 흔들림.
- 글꼴 하나: 관문 CSS에 Pretendard @font-face(/fonts 파일 재사용)를 두고 관문 전체에 지정.

## 실험
- 글꼴만 통일(싣는 중 상태 없음): 첫 2초 빈 화면은 남음 → 19.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 지금 4·5·5·4 = 18
- v4 5·5·5·5 = 20
- 실험 4·5·5·5 = 19

## 252 구현 메모
- `gateView.ts`: `loadingGate(title, icon)` → `GateInfo`(loading: true, 빈 칩 3) · `gateHint` 싣는 중 문구 + 테스트.
- `LandscapeGate.tsx`: loading이면 빈 칩 자리(`lg-chip-skel`), reduced-motion이면 반짝임 없음.
- `DefenseGame.tsx`: `legionGate` 초기값을 `loadingGate('군단 방어','shield')`로.
- `landscapeGate.css`: Pretendard @font-face + 관문 font-family.
- 목업 참고: 목업은 DOM을 덧대어 정보가 온 뒤 작은 줄을 숨긴 채 남김(목업 한정).
