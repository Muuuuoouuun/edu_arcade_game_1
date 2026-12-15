# 308 · 로직 · 변경 성문 방어 v9 구현 (데스크톱 배율 통일)

레인: 로직(307 시안 구현). 캔버스 v334 · 보드 `FrontierGateBuilt308` (변경 전장 줄).

## 바꾼 것
- `src/games/frontier/waveView.ts`: `GATE_DESK_SCALE`. 성문 방어의 데스크톱 배율 표.
  - status 1.28, pause 1.3, pad 1.3, padGoal 1.55, break 1.3.
- `src/frontier.css` 307·308 블록: 300(수정 원정)과 같은 미디어 `(pointer:fine) and (min-width:1000px) and (min-height:640px)`.
  - 적용 범위는 `.frontier[data-mode=defense]`.
  - 상단 바 zoom 1.28, 일시정지 zoom 1.3.
  - 노포 패드 `scale` 1.3, 금빛 목표(here+coin, 아직 안 누름) 1.55.
  - 쉬는 시간 띠 `scale` 1.3, 기준점은 아래 가운데.
  - `scale`이라 패드 위치(left · top) 계산은 그대로이고, 누르는 영역도 같이 커짐.
- 지휘 모드는 이미 자체 데스크톱 배율(리본 1.4 · 명령 1.45 · 여기 꼬리표 1.25)이 있어 건드리지 않음. 300의 ‘지휘 버튼도 작음’은 이 블록을 보면 이미 해결된 상태.
- 테스트 1개: CSS 블록 숫자가 `GATE_DESK_SCALE`와 같은지, 미디어가 300과 같은지, 상단 바 배율이 수정 원정과 같은지, 목표 패드 비율(1.55/1.3)이 폰의 1.22에 가까운지 확인.

## 검증 (실제 플레이, 목업 없음 · `c307.cjs` + `c308m.js`)
- 데스크톱 1280×800: status zoom 1.28, pause 1.3, 패드 scale 1.3(46 → 60px).
  - 짓기 4개 → ‘여기 업!’ → 업그레이드 클릭 → ‘78 더 → 업’으로 목표가 옮겨 감. 클릭 정상.
- 가로 844×390: zoom 1, scale none(변화 없음).
- 페이지 오류 0.
- `npm test` 962 통과(+1), `tsc --noEmit`, `npm run build` 통과.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 307 시점 4·5·4·4 = 17 → 308 구현 5·5·5·5 = 20

## 다음
309 · 디자인 · 플레이그라운드. 오래된 화면 후보: math-play(253), memory-play(257), quiz-result(261).
