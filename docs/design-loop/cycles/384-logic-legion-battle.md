# 384 · 로직 · 군단 전투 v11 구현: 작은 가로 폰에서 상단 상태 줄

- 레인: 로직 (383 목업 구현) · 아르카나 군단
- 캔버스: v410, 보드 `LegionBattleBuilt384` (군단 줄)

## 바꾼 것
- `src/legion.css` 끝에 규칙 하나를 더했습니다.
  ```css
  @media (orientation:landscape) and (max-height:600px) and (max-width:700px){
    .legion-game .legion-status{left:12px;transform:none;gap:8px;padding:0 10px}
    .legion-game .legion-ribbon i.legion-hp-bar,.legion-game .legion-ribbon .legion-raid-bar{width:44px}
    .legion-game .legion-ribbon .legion-nodes li+li{margin-left:8px}
    .legion-game .legion-ribbon .legion-nodes li+li:before{width:8px}
  }
  ```
- 테스트는 `src/games/legion/battleView.test.ts`에 추가했습니다. 확인하는 것은 두 가지입니다.
  - 위 규칙이 있는지
  - 규칙이 기본 `.legion-status`, `.legion-ribbon`, `.legion-raid-bar` 규칙보다 뒤에 오는지 (그래야 기본값을 덮어씀)

## 검증
- `npm test` 1000개 통과, 실패 0. `tsc --noEmit` OK. `npm run build` OK.
- 실제 습격 화면에서 측정했습니다(`c384.cjs`: 추천 배치 → 습격 → 상태 줄 측정 → 속도 버튼 가운데를 터치 탭). 모든 크기에서 오류는 0입니다.

| 크기 | 상태 줄 | 속도 버튼 시작 | 간격 | 탭 지점 맨 위 요소 | 탭 결과 |
|---|---|---|---|---|---|
| 568×320 | 12–399 | 459 | 60 | `.legion-speed` | 1배 → 2배 |
| 667×375 | 12–399 | 558 | 159 | `.legion-speed` | 1배 → 2배 |
| 740×360 | 145–595 (가운데 그대로) | 631 | 36 | `.legion-speed` | 1배 → 2배 |
| 844×390 | 197–647 (가운데 그대로) | 735 | 88 | `.legion-speed` | 1배 → 2배 |

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
- 383 이전: 3·3·4·3 = 13
- 384 구현: 5·5·4·4 = 18 (목업과 같음)

## 남은 후보
- 변경 지휘를 작은 폰(568×320)에서 확인하기
- 568 가로에서 결과 화면을 두 칸으로 나누기
- 667에서 '오답 모두'가 눌림
- 퀴즈 아하 카드가 아래 줄을 가림
