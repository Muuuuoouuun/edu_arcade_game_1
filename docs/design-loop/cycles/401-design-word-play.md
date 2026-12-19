# 401 · 디자인 · 워드 캐치 플레이 v9 (긴 답이 거품 안에)

- 대상: 워드 캐치 플레이 (349 이후 가장 오래된 플레이그라운드 화면). 작은 폰 첫 확인.
- 캔버스: v427, 보드 `WordPlayV9` (플레이 줄)

## 지금
- 화면 밖 요소 0 (568 · 640 · 667 · 320 · 360). 거품 크기: 568 70–73, 640 79, 667 83, 844 86, 세로 108–112.
- 긴 답(8자 이상, `.long-answer`) 글자는 `.82em` 고정 = 16.4px. 가장 긴 낱말 knowledge(9자)가 71px.
  - 안쪽 폭 568 54 · 640 61 · 667 65 · 844 68 → **모든 가로 크기에서 거품 밖으로** 나감. 세로는 92 = 92로 딱 맞음.
- 낱말 목록(`src/games/engine.ts`)의 8자 이상: knowledge · language.

## v9 (채택)
```css
.app-shell main.game-word .answer-bubble.long-answer{container-type:inline-size}
.app-shell main.game-word .answer-bubble.long-answer span{font-size:min(.82em,22cqi);letter-spacing:-.3px}
```
- knowledge 넘침 0: 568 12.0px (54/54), 640 13.5px, 667 14.2px, 844 14.9px, 세로 17.2px(.82em 그대로).
- 거품 크기와 배치는 그대로, 긴 답만 거품 폭에 맞춤. 568에서 12px는 작지만 거품 안에서 온전히 읽힘.

## 실험 (보류)
- 두 줄 줄바꿈(`word-break:break-all`): knowle/dge · langua/ge — 철자가 쪼개져 단어 학습에 나쁨.

## 평가 (상태 가독성 · 조작 · 다음 행동 · 일관성)
| 안 | 점수 |
|---|---|
| 지금 | 3·4·4·4 = 15 |
| v9 | 4·5·5·5 = 19 |
| 실험 | 3·5·4·3 = 15 |

## 다음
- 402 로직: styles.css 끝에 v9 + 테스트, 실제 568 · 844에서 긴 답 거품 탭 → 정답/오답 표시 확인.
- 후보: 568 wonder(6자) 54/54로 거품 가장자리에 닿음.
