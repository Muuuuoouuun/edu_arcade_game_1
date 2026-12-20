# 419 · 디자인 · 아르카나 · 변경 성문 방어 쉬는 시간 띠 v12 — 작은 가로 폰에서 ‘바로 부르기’ 글자 키우기

- 레인: 디자인 (아르카나 차례)
- 캔버스: v446, 보드 `FrontierGateV12` (변경 전장 줄 y 3980)

## 고른 화면
- 아르카나(러시 제외)에서 가장 오래된 화면은 변경 성문 방어(379/380)이다.
- 타이틀은 415/416, 군단은 403/404, 수정 원정은 411/412에서 이미 봤다.

## 캡처
- 스크립트: `c419.cjs`(c379b 작은 폰판). 실제 판에서 노포 4개 → 2웨이브 쉬는 시간 → 업 → 저축 → 다음 웨이브까지 진행했다.
- 크기: 568×320 · 640×360 · 667×375. 오류 0.
- 380 이후 노포와 띠는 겹치지 않는다.
- 문제: 380에서 띠를 오른쪽 아래로 옮기면서 `scale:.72`로 통째로 줄였다. 그래서 글자가 이렇게 작아졌다.

| 부분 | 원래 | ×.72 |
|---|---|---|
| 바로 부르기 | 14px | 10px |
| 보급 칩 (+8) | 12px | 8.6px |
| +50 보급 | 14px | 10px |

- 정작 가장 중요한 버튼의 글자가 화면에서 가장 작다.

## v12 (채택) — 바로 부르기를 가로 알약으로
```css
@media (orientation:landscape) and (max-height:400px){.frontier[data-mode=defense] .frontier-break{scale:1;gap:6px;right:10px;bottom:10px}.frontier[data-mode=defense] .frontier-break>b{padding:3px 10px;font-size:14px;letter-spacing:0;box-shadow:0 2px 0 #6b4a12}.frontier[data-mode=defense] .frontier-break-count{width:34px;height:34px;padding:3px}.frontier[data-mode=defense] .frontier-break-count>span{font-size:15px}.frontier[data-mode=defense] .frontier-break>em{padding:3px 8px;font-size:12px;box-shadow:0 2px 0 #1f6e40}.frontier[data-mode=defense] .frontier-break .frontier-call{flex-direction:row;gap:8px;width:auto;height:48px;padding:0 10px 0 16px;border-radius:24px;border-width:2px;font-size:16px;box-shadow:0 0 0 3px #ffd23f,0 4px 0 3px #8a4b00,0 8px 14px #0006}.frontier[data-mode=defense] .frontier-break .frontier-call b{width:auto;white-space:nowrap}.frontier[data-mode=defense] .frontier-break .frontier-call em{font-size:13px;padding:2px 7px}}
```
- 바로 부르기는 48 높이에 한 줄 16px, 보급 칩은 13px이다.
- 웨이브 판 14px, 남은 초는 34px 동그라미, +50 보급은 12px이다.
- 측정 결과:

| 크기 | 띠 | 바로 부르기 |
|---|---|---|
| 568 | [172–558, 262–310] | [388–558] |
| 667 | [271–657, 317–365] | |

- 노포(4번 [467–505, 205–243], 2번 [183–220, 216–254])와 겹치지 않는다.

## 대안 (보류) — 동그라미 유지, scale 없이 66
```css
@media (orientation:landscape) and (max-height:400px){.frontier[data-mode=defense] .frontier-break{scale:1;gap:8px;right:10px;bottom:10px}.frontier[data-mode=defense] .frontier-break>b{padding:4px 14px;font-size:17px;letter-spacing:0;box-shadow:0 3px 0 #6b4a12}.frontier[data-mode=defense] .frontier-break-count{width:40px;height:40px;padding:4px}.frontier[data-mode=defense] .frontier-break-count>span{font-size:18px}.frontier[data-mode=defense] .frontier-break em{padding:3px 8px;font-size:12px;box-shadow:0 2px 0 #1f6e40}.frontier[data-mode=defense] .frontier-break .frontier-call{width:66px;height:66px;border-width:2px;font-size:12px;box-shadow:0 0 0 4px #ffd23f,0 4px 0 4px #8a4b00,0 8px 14px #0006}.frontier[data-mode=defense] .frontier-break .frontier-call b{width:48px}.frontier[data-mode=defense] .frontier-break .frontier-call em{font-size:12px;padding:0 6px;box-shadow:none}}
```
- 글자는 12px로 커지지만 두 줄이라 여전히 빽빽하다.
- 568에서 띠는 [244–558, 244–310]이고, 4번 노포와 1px 차이로 붙는다.

## 점수 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 568 · 667 쉬는 시간

| 안 | 점수 |
|---|---|
| 지금 | 3·4·3·4 = 14 |
| 대안 | 4·5·4·5 = 18 |
| v12 | 5·5·5·4 = 19 |

- v12는 큰 화면의 동그라미와 모양이 다르다. 다만 빨강 · 금 테 · 보급 칩은 그대로 이어진다.

## 다음
- 420 로직: `frontier.css` 끝에 v12를 넣는다. 380의 scale 규칙보다 뒤에 두고 테스트도 추가한다.
- 실제 판에서 바로 부르기를 탭해 다음 웨이브가 시작되는지 확인한다.
