# 411 · 디자인 · 아르카나 · 수정 원정 결과 v10 (568 여백)

- 캔버스: v438 · 보드 `FrontierSoloResultV10` (변경 전장 줄)
- 러시는 별도 루프라 제외. 가장 오래된 아르카나 화면: 수정 원정 결과(371/372).

## 지금 (`c411.cjs`, 실제 판, 패배)
- 568 · 640 · 667 세 크기 모두 화면 밖 0 · 글자 잘림 0 · 오류 0. 371/372의 조작 줄 숨김은 그대로 동작함.
- 640 · 667: 위아래 여백 27 / 29로 충분 → 확인만.
- 568: 내용이 2–318을 차지해 위아래 여백이 2px뿐.
  - 방패 문장이 화면 위끝에, '다시!'가 화면 아래끝에 붙음.
  - 둥근 모서리나 홈 막대가 있는 폰에서는 잘려 보임.

## v10 (`m411.css`, 목업 주입)
```css
@media (orientation:landscape) and (max-height:340px){
.fr-result:not([data-map]) .fr-center{gap:4px}
.fr-result .fr-ribbon{padding-top:19px;padding-bottom:5px}
.fr-result .fr-ribbon h2{font-size:21px}
.fr-result .fr-chain li>span{height:52px}
.fr-result .fr-tactics{margin:0 0 2px}
.fr-result .fr-tactic{padding:4px 12px 4px 6px}
.fr-result .fr-tactic-btn{width:36px;height:36px}
.fr-result .fr-tactic-btn svg{width:19px;height:19px}
}
```
- 결과: 내용 22–299, 위아래 여백 22 / 21.
- 남은 빠듯함: '최고 2/6' 깃발과 전술 칸 사이가 3px.

## 실험 (`x411.css`) — 전술 한 줄
- 전술 설명 줄('고리 안에 들어오면 쾅', '뚫고 빠져서 다시 1:1')을 숨기면 여백은 14 / 14로 확보됨.
- 그러나 패배 화면에서 '어떻게 이기나'를 알려 주는 문장이 사라짐 → 채택 안 함.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 568 패배
| 안 | 점수 |
|---|---|
| 지금 | 4·4·4·5 = 17 |
| v10 | 4·5·5·5 = 19 |
| 실험 | 4·5·4·4 = 17 |

## 다음
- 412 로직: v10 CSS를 `src/frontier.css` 끝에 붙이고 테스트 추가.
  - 568 실제 판 패배 → '다시!' 탭 확인.
  - 640 · 667 · 844는 그대로인지 확인.
