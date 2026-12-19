# 399 · 디자인 · 변경 전장 로비 v10 (568 가로 탭 · 카드 리본)

- 대상: 변경 전장 로비 (359 이후 가장 오래된 아르카나 화면). 작은 폰(568 · 640 · 667 가로, 320 · 360 세로) 첫 확인.
- 캔버스: v425, 보드 `FrontierLobbyV10` (변경 전장 줄)

## 지금
- 568×320: 바의 지도 탭 `.fl-maps` 304–670 — 서리 협곡 탭(490–666)이 화면 밖. 바 = 뒤로 44 + 제목 136 + 별 82 + 탭 176×2.
- 568: 카드(174, 안쪽 146)의 리본 = 문장 44 + 이름 108 + ▶ 36 = 188 → ▶(`.fl-pl`)가 카드 밖. 칩 두 개(60 + 92) → 둘째 칩도 밖.
- 640: 탭 끝 666 (26px 밖), 카드 리본 잘림. 667: 탭 3px 밖, 수정 원정 → 화살표 잘림.
- 320 · 360 세로: 세로 목록 스크롤(설계대로), 문제 없음.

## v10 (채택)
```css
@media (orientation:landscape) and (max-height:500px) and (max-width:700px){.fl .fl-bar .fl-maps{gap:4px;padding:3px}.fl .fl-bar .fl-map{width:auto;gap:0;padding:3px 9px}.fl .fl-bar .fl-map img{display:none}.fl .fl-card .fl-id{gap:5px}.fl .fl-card .fl-emb{width:34px;height:34px;border-width:2px}.fl .fl-card .fl-emb svg{width:20px;height:20px}.fl .fl-card .fl-id b{font-size:15px}.fl .fl-card .fl-pl{width:28px;height:28px}.fl .fl-card .fl-obj{gap:4px}.fl .fl-card .fl-obj>span{padding:0 6px 0 4px;font-size:12px}.fl .fl-card .fl-obj>span>small{display:none}}
```
- 탭 568: 389–469 · 473–553. 640 · 667 · 700도 화면 안.
- 카드 안쪽 넘침(오른쪽 −6 기준): 568 최대 3 (테두리 안), 640 · 667 · 700 −8 이하.
- 칩 이름표(웨이브 · 성문 · 적)는 이 크기에서 숨김 — 아이콘과 숫자만. 숫자 의미는 아이콘으로 읽힘.

## 실험 (보류)
- 제목 `.fl-crest` 숨김(탭 썸네일 유지): 탭은 들어오지만 화면 이름이 사라지고 카드 넘침은 그대로.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
| 안 | 점수 |
|---|---|
| 지금 (568) | 3·3·4·3 = 13 |
| v10 | 5·5·5·4 = 19 |
| 실험 | 3·4·4·3 = 14 |

## 다음
- 400 로직: frontier.css 끝에 v10 + 테스트(progress.test.ts), 실제 568 · 667 탭 전환 · 출격 탭 → 게임 진입.
