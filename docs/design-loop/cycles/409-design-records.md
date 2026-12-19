# 409 · 디자인 · 플레이그라운드 · 내 기록 v10 (작은 폰 가로)

- 캔버스: v436 · 보드 `RecordsV10` (미니게임 허브 줄)
- 이번에 고른 화면: 가장 오래된 플레이그라운드 화면인 내 기록(357/358).

## 지금 (`c409.cjs`, 6개 크기, 오류 0)
568×320에서 세 가지가 깨진다.
- 선반 카드가 선반보다 크다: `.tr-ped{min-height:180px}`인데 선반 높이는 160이다.
  - 그래서 카드 아래쪽 게임 이름판(217–249)이 '최근' 줄(240~) 밑에 깔린다.
- 메달 도전 목록이 180–333에 놓인다. 판 아래끝은 310이라 세 번째 줄이 잘린다.
  - 목록은 `margin-top:auto`로 판 아래에 붙어 있다.
- '다이아까지 1,707'이 말줄임으로 끊긴다. 글자 폭 90, 칸 82.
  - 568 · 640 · 667 모두 같다.

세로 320 · 360:
- 도전 카드 말줄임이 있다. 320에서는 칸이 69다.
- 그 밖에는 화면 밖 0.

## v10 (`m409.css`, 목업 주입)
```css
@media (orientation:landscape) and (max-height:400px){
main .tr-stage .tr-big{font-size:26px}
main .tr-stage .tr-big span{width:26px;height:26px;font-size:15px}
main .tr-stage .tr-quests ol{gap:3px}
main .tr-stage .tr-quest{height:35px}
main .tr-stage .tr-quest .tr-quest-art{width:26px;height:26px}
main .tr-stage .tr-quest .tr-quest-go{width:28px;height:28px}
main .tr-stage .tr-quest-text b{letter-spacing:-.4px;line-height:1}
main .tr-stage .tr-quest-text small{line-height:1.1}
main .tr-stage .tr-quest-bar{height:4px;margin-top:2px}
}
@media (orientation:landscape) and (max-height:340px){
main .tr-shelf .tr-ped{min-height:0}
}
```

결과:

| 크기 | 도전 목록 | 선반 카드 | 말줄임 |
|---|---|---|---|
| 568 | 174–308 (판 안) | 76–220 (선반 안, 이름판이 보임) | 0 |
| 640 | 204–338 | 그대로 | 0 |
| 667 | 219–353 | 그대로 | 0 |
| 844 | 234–368 | 그대로 | 0 |

- 대가: 568에서 카드 그림이 작아진다. 대신 점수 · 메달 · 이름은 모두 보인다.

## 실험 (`x409.css`) — 리본 · 구슬 숨김
- 판 리본 '플레이어의 트로피'와 카드 메달 구슬을 숨겨 자리를 만들어 봤다.
- 효과 없음. 도전 목록은 아래에 붙어 있어 올라오지 않는다. 카드 min-height도 그대로라 이름판이 계속 가려진다.
- 원인은 장식이 아니라 두 규칙이다(카드 min-height, 목록의 아래 붙임).

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성) — 568
| 안 | 점수 |
|---|---|
| 지금 | 3·3·4·4 = 14 |
| v10 | 4·5·5·4 = 18 |
| 실험 | 3·3·4·3 = 13 |

## 다음
- 410 로직: v10 CSS를 `src/styles.css` 끝에 붙이고 테스트를 단다.
  - 568 · 640 · 667 · 844 실제 화면에서 도전 탭 → 게임 진입을 확인한다.
- 남은 후보: 320 세로 도전 카드 말줄임.
