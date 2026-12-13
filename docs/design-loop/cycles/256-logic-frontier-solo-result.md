# 256 · 로직 · 수정 원정 결과 v6 구현 (패배에도 최고 깃발)

레인: 로직(아르카나 · 변경 전장). 255 시안 구현. 캔버스 v282 · 보드 `FrontierSoloResultBuilt256` (변경 전장 줄).

## 바꾼 것
- `progress.ts`: `FrontierEntry.reach?` — 원정에서 가장 멀리 간 정도. `parseProgress`는 solo에만 읽고 0–10으로 자름(옛 저장값 호환).
  `entryReach`(reach가 없는데 clears가 있으면 승리=10), `recordReach`(더 멀리 간 판만 갱신, 같거나 짧으면 같은 객체를 돌려줌).
- `resultView.ts`: `REACH_MAX=10`, `soloReach`(사슬 순서의 한 줄 척도: 늑대 0–6 → 늑대를 다 잡은 뒤 +수정 0–3 → 9 출구만 남음 → 10 승리. 늑대 전에 주운 수정은 사슬처럼 아직 안 셈).
  `reachFlag` · `SoloChainResult.best` — ‘새 최고!’ / ‘최고 4/6’ / 같은 단계면 ‘최고 2/3’ / 뒤 단계면 ‘최고 ◆ 2/3’ · ‘최고 출구까지’ · ‘최고 돌파!’. 기록이 없거나 출구 단계 동점이면 깃발 없음.
  `frontierResult`에 4번째 인자 `reachBefore`.
- `frontier.tsx`: 원정 판이 시작될 때 이 지도의 최고를 `reachBefore`로 읽어 두고, 판이 끝나면(승 · 패) `recordReach`로 저장. 처음엔 끝날 때 읽게 짰다가, 기록이 그대로면 `setProgress`가 같은 객체라 다시 그리지 않아 결과 화면이 지난 판의 값을 볼 수 있어서 시작 시점으로 옮김.
- `FrontierLobby.tsx`: 막힌 칸 안 아래에 `i.fr-chain-best`(새 최고면 `data-new`), 사슬 aria에 ‘최고 4/6’ · ‘새 최고 기록’.
- `frontier.css`: 금빛 깃발, 새 최고는 더 밝게 + 등장 애니메이션(동작 줄이기 설정이면 끔), 깃발이 있으면 사슬 아래 여백 10px.

## 테스트
- `progress.test.ts`: recordReach · entryReach · parseProgress(reach는 solo만, 99→10, 문자열 버림, 옛 clears는 승리로).
- `resultView.test.ts`: soloReach 척도, 깃발 문구 6가지, 동점은 새 최고 아님, frontierResult가 넘겨줌.
- `npm test` 941 통과 · `tsc` 오류 0 · `npm run build` 성공.

## 검증 (실제 판, 자동 조작으로 패배까지, localStorage에 지난 최고를 심음)
- 844×390 · 최고 4 → 늑대 2/6에서 쓰러짐: ‘최고 4/6’, 저장값 그대로 4.
- 740×360 · 최고 0 → 1/6: ‘새 최고!’(data-new), 저장값 frost reach 0 → 1.
- 844×390 · 최고 8 → 2/6: ‘최고 ◆ 2/3’, aria ‘최고 수정 2/3’.
- 셋 다 오류 0 · 가로 넘침 0 · 깃발 아래와 전술 카드 사이 9px, 다시! 버튼 화면 안.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 255 지금 4·5·5·4 = 18 → 구현 5·5·5·5 = 20.

## 남은 것
- 승리 결과엔 원정 최고 비교 없음(별 칩이 대신함).
- 10px 깃발은 740×360까지 확인, 그보다 작은 가로 화면은 미확인.
- 세로 화면은 회전 관문이 막아 결과까지 못 감(설계대로).

## 다음 (257)
디자인 레인 · 플레이그라운드. 후보: 짝꿍 찾기 플레이(189), 상식 결과(193).
