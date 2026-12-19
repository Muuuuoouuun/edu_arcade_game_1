# 407 · 디자인 · 아르카나 · 수정 원정 v10 (작은 폰 행동 버튼)

- 캔버스: v434 · 보드 `FrontierSoloV10` (변경 전장 줄)
- 러시는 별도 루프라 제외했다. 가장 오래된 아르카나 화면인 수정 원정(367/368)을 골랐다.

## 지금 (실제 판 `c407.cjs`: 브리핑 → 시작 → 강타 헛손질, 터치)
- 568 · 640 · 667 · 844 가로: 화면 밖 0, 글자 잘림 0, 오류 0. 브리핑과 시작 버튼은 정상이다.
- 360 세로: 회전 안내가 뜬다(의도된 동작).
- 문제: 행동 버튼 묶음(강타 76 · 기술 60 · 간격 10)이 작은 폰에서 너무 크다.

| 크기 | 묶음 x | 화면 폭 대비 |
|---|---|---|
| 568 | 274–560 | 50% |
| 640 | 346–632 | 45% |
| 667 | 373–659 | 43% |

  - 568에서는 늑대 핀(×2 32m)과 길잡이 말풍선(‘오른쪽 늑대 27m’)이 강타 바로 위에 붙는다.

## v10 (`m407.css`, 목업 주입)
```css
@media (orientation:landscape) and (max-height:380px){
.frontier .frontier-solo .frontier-act{width:50px;height:50px;min-height:50px;border-width:3px}
.frontier .frontier-solo .frontier-act.frontier-act-attack{width:64px;height:64px}
.frontier .frontier-solo .frontier-act svg{width:21px;height:21px}
.frontier[data-menu=false] .frontier-solo .frontier-actions{gap:7px;padding-bottom:10px}
.frontier .frontier-solo .frontier-act .frontier-act-name{bottom:-5px;padding:0 5px;font-size:10px;line-height:14px}
.frontier .frontier-solo .frontier-act-dist{right:calc(100% + 4px);padding:0 6px;font-size:11px;line-height:15px}
}
```
- 결과: 묶음 폭이 51px 줄었다.

| 크기 | 묶음 (전 → v10) |
|---|---|
| 568 | 274–560 · 213–308 → 325–560 · 221–299 |
| 640 | 346 → 397 |
| 667 | 373 → 424 |

- 844×390은 높이가 380을 넘어 그대로다. 화면 밖 0, 잘림 0. 강타 탭 → 헛손질과 거리 칩이 정상이다.

## 실험 (`x407.css`) — 부채꼴 배치
- 강타를 오른쪽 아래 모서리(66)에 두고 기술 3개(46)를 호 모양으로 놓았다.
- 화면 가운데는 넓어진다. 하지만 →27m 거리 칩이 충격파 뒤로 숨고, 기술 이름도 숨겨야 해서 채택하지 않았다.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 568 늑대 단계
| 안 | 점수 |
|---|---|
| 지금 | 4·4·4·5 = 17 |
| v10 | 4·5·5·5 = 19 |
| 실험 | 4·4·3·3 = 14 |

## 다음
- 408 로직: v10 CSS를 `src/frontier.css` 끝에 붙이고 테스트. 568 · 640 · 667에서 실제 판 탭으로 확인.
- 남은 후보:
  - 영웅 화살표가 늑대 핀 거리(32m)를 가린다(3D 라벨).
  - 브리핑의 ‘Q 공격’ 문구가 터치에서도 나온다.
