# 312 · 로직 · 아르카나 · 변경 지휘 v8 구현 (데스크톱 명령 키)

- 시안: 311 (`FrontierCommandV8`)
- 캔버스: v338, 보드 `FrontierCommandBuilt312` (변경 전장 줄, y 3980)

## 바꾼 것
- `src/games/frontier/commandView.ts`
  - `COMMAND_KEYS = { rally: '1', gate: '2', skill: 'e' }`.
  - `commandKey(s, available, key)`: 키를 눌렀을 때 버튼과 같은 명령을 돌려줌. RALLY·CORE로 `move`, 또는 `skill`.
  - 지휘 모드에서 그 버튼이 켜져 있을 때만 명령을 냄. 대소문자는 구분하지 않음.
- `src/frontier.tsx`
  - keydown에서 먼저 `commandKey`를 확인함(반복 입력은 제외).
  - 버튼에 `aria-keyshortcuts`를 달고, 키캡 `kbd.frontier-order-key`를 넣음.
  - 버튼 줄 위에 안내 줄 `p.frontier-order-hint`를 둠: 1 봉화 · 2 성문 · E 충격파 · 클릭 노포.
- `src/frontier.css`
  - 키캡과 안내 줄은 `(pointer:fine) and (min-width:1000px) and (min-height:640px)`에서만 보임.
  - 예전 `.frontier .frontier-act kbd` 규칙(right/bottom -4px) 때문에 키캡이 91px로 늘어났음. right/bottom을 auto로 풀어 26px로 고침.

## 테스트
- `commandView.test.ts`에 1개 추가.
  - 1·2·E 매핑.
  - 3·w는 null, 일시정지 중 null, 충격파 쿨다운 중 null, 솔로 모드는 null.
  - 1을 누르면 `commandOrder`가 beacon이 됨.
  - tsx와 CSS 연결.
- 전체 964 통과. `tsc --noEmit`, `npm run build` 통과.

## 실제 앱 검증 (1280×800 · 844×390)
- 1을 누르면 봉화 버튼이 pressed, 2를 누르면 성문 버튼이 pressed. 두 화면 크기 모두 같음.
- 데스크톱
  - 키캡은 26px.
  - 안내 줄은 버튼 위 35px에 있어 '지금!' 꼬리표와 겹치지 않음.
- 터치 화면: 키캡과 안내 줄이 display none.
- 페이지 오류 0.

## 평가
- 데스크톱 17 → 20.
- 실험(경보 배너 버튼)은 보류함. '지금!' 성문 버튼 위에 이미 키캡 2가 있음.
