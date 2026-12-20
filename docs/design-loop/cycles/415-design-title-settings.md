# 415 · 디자인 · 아르카나 · 타이틀 설정 창 v2 — 작은 가로 폰에서 돌아가기가 잘리지 않게

- 레인: 디자인 (아르카나 차례)
- 캔버스: v442, 보드 `TitleSettingsV2` (타이틀 줄 y 980)

## 고른 화면
- 아르카나(러시 제외)에서 가장 오래된 화면은 타이틀(375/376).
- 375에서 모드 카드는 작은 폰까지 고쳤음.
- 그래서 루프에서 한 번도 안 본 톱니 → **게임 설정 창**을 골랐다.

## 캡처 (`c415.cjs`, 실제 판, 톱니 탭)

| 크기 | 창 | 창 안 스크롤 | 돌아가기 |
|---|---|---|---|
| 568×320 | [20–300] | 330/278 | 272–329, 반쯤 잘림 |
| 640×360 | [20–340] | 330/318 | 아래 12px 잘림 |
| 667×375 · 844×390 | | 0 | 들어감 (여백 22–29) |
| 320×568 · 360×640 세로 | | 0 | 세계관 카드 포함 525 |

- 원인: 가로 높이 ≤540 규칙이 세계관 카드만 숨기고, 나머지(패딩 22 · 제목 38 · 줄 여백 13 · 버튼 57)는 그대로 쌓는다.

## v1 (예비) — 한 줄 쌓기 압축
- 제목 26, 줄 여백 10, 안내문 여백 8/12, 돌아가기 높이 48.
- 568에서 269/269로 스크롤이 없어진다.
- 돌아가기는 여전히 창 폭 전체 띠다.

## v2 (채택) — 2단, 돌아가기를 소리 토글 아래 오른쪽에
```css
@media (orientation:landscape) and (max-height:400px){.arcana-settings-dialog{width:min(560px,100%);padding:16px 22px 18px;display:grid;grid-template-columns:minmax(0,1fr) 150px;column-gap:18px;grid-template-areas:"eye eye" "h h" "row row" "note done"}.arcana-settings-dialog .arcana-dialog-close{top:12px;right:12px}.dialog .arcana-eyebrow{grid-area:eye;margin-bottom:4px}.arcana-settings-dialog h2{grid-area:h;font-size:26px}.arcana-setting-row{grid-area:row;margin-top:12px;padding:10px 0}.dialog .arcana-settings-note{grid-area:note;margin:12px 0 0;word-break:keep-all}.arcana-settings-done{grid-area:done;align-self:end;margin-top:0;min-height:52px;font-size:20px}}
```

| 크기 | 창 높이 | 안내문 | 돌아가기 |
|---|---|---|---|
| 568 | 231 (43–277) | [43–357] | [375–525, 201–258] |
| 640 | 220 | | [427–577, 215–272] |
| 844 | 220 | | 위아래 여백 84 |

- 모든 크기에서 스크롤 0, 오류 0.
- 탭 확인: 토글 → 꺼짐, 돌아가기 → 창 닫힘 (6크기 모두).
- 세로는 규칙 밖이라 그대로.
- 행동 버튼(토글 · 돌아가기)이 오른쪽 한 줄로 서서 엄지가 닿는 자리가 일정하다. 414 결과 창(행동은 오른쪽 아래)과도 같은 짜임이다.

## 점수 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 568 · 640 가로

| 안 | 점수 |
|---|---|
| 지금 | 4·3·2·3 = 12 |
| v1 | 5·5·4·4 = 18 |
| v2 | 5·5·5·5 = 20 |

## 다음
- 416 로직: `arcana-shell.css` 끝에 v2 + 테스트(규칙이 가로 높이 ≤540 규칙 뒤에 오는지).
- 568 · 640 · 667 · 844에서 토글과 돌아가기를 실제로 탭해 확인.
