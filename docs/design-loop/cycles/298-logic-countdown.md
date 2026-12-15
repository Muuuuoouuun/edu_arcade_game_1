# 298 · 로직 레인 — 미니게임 카운트다운 v4 구현

- 대상: 297 시안 (카운트다운 v4 + 실험 '정답 버블로 시작')
- 캔버스: v324, 보드 `CountdownBuilt298` (플레이 줄)

## 변경
- `playHud.fitWord(label)` — 8자 이상 `'l'`, 10자 이상 `'xl'`, 그 외 `null`.
- `Game.tsx` — 짝꿍 카드와 완료 라벨에 `data-fit`. 원래 `data-long` + `overflow-wrap:anywhere` 때문에 'knowled/ge'처럼 단어가 중간에서 쪼개졌음.
- `styles.css` — `span[data-fit]`에 nowrap, keep-all 적용. l은 .78em, xl은 .66em.
- 데모 정답 버블은 최고기록이 있을 때 버튼(`.cd-demo-b[data-go]`, tabIndex -1)이 됨. 탭하면 `skip()`으로 바로 시작. 바로! 버튼은 그대로 둠 (키보드와 스크린리더용).
- 세로 화면의 데모 박스를 확대: 폭 `calc(100% - 24px)`(최대 340), 버블 56×46·20px, 캡션 13px, 문제 18px.

## 검증
- `npm test` 958 통과 (`fitWord` 테스트 1개 추가), `tsc --noEmit`, `npm run build` 통과.
- 숫자와 짝꿍을 가로·세로·데스크톱 세 화면에서 캡처. 콘솔 에러 0.
- 숫자: 초록 버블을 탭하면 오버레이가 닫히고 '팡팡!' 스탬프가 나옴 (세 화면 모두).
- 짝꿍: language가 l 크기로 한 줄에 들어감. 쪼개진 단어 없음.

## 점수
가독성 5 · 조작 5 · 다음 행동 5 · 일관성 5 = 20 (지금 18 → 20)

## 남은 것
- 10자 넘는 단어(xl)는 실제 단어 목록에 드물어서 테스트로만 확인함.

## 다음
299 · 디자인 레인 · 아르카나. legion pause 다음으로 가장 오래된 화면(rotate gate, frontier solo 등).
