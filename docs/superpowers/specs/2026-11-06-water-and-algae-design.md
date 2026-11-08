# 수질·이끼 게이지 + 물갈이 + 유리 닦기 설계

> 작성일: 2026-11-06
> 범위: MVP "다음 할 일" 1번 — 수질·이끼 게이지, 물갈이 버튼, 유리 닦기
> 관련 기획서: `docs/design.md` 3장(핵심 조작), 4.1~4.3(게이지·상태 변화·밸런스)

## 1. 목표

시간이 지나면 물이 더러워지고(수질 게이지 하락) 유리에 초록 이끼가 낀다. 아이는 💧 물갈이 버튼으로 수질을 회복하고, 유리를 손가락이나 마우스로 문질러 이끼를 닦는다. 문지른 자리만 바로 깨끗해져서 해 보면 금방 알 수 있고, 이끼가 많아지면 손 모양 안내가 방법을 알려 준다. 먹이를 너무 많이 주면 바닥에 남은 먹이 때문에 수질이 더 빨리 떨어진다.

### 1.1 이번 범위에 넣는 것
- 수질 자연 감소 (물고기 수, 바닥에 남은 먹이 수에 비례)
- 물갈이 버튼 (+30, 하루 3회)
- 유리의 칸별 이끼: 시간에 따라 증가, 얼룩덜룩하게 그리기
- 끌어서 유리 닦기 (클릭과 끌기 구분), 닦을 때 반짝임
- 이끼가 많아지면 문지르기 안내 (손 아이콘 + 문구)
- HUD: 수질·이끼 막대 게이지, 물갈이 버튼

### 1.2 이번 범위에서 빼는 것 (담당 단계)
- 물고기 건강, "아파요" 상태, 느려짐·색 바램 → 다음 작업(물고기 정보 창·감정 아이콘)과 함께. 이번에는 수질이 물고기에게 아무 영향을 주지 않는다. 건강 시스템은 `Tank.waterQuality`를 읽기만 하면 되도록 둔다.
- 수질에 따라 물이 탁해지는 연출 → 건강 작업 때 검토
- 저장 (수질·이끼 칸·물갈이 횟수) → localStorage 작업
- 바닥 청소(사이펀), 수초의 수질 회복, 안시가 이끼 먹기 → 이후 단계

## 2. 밸런스 값

`src/game/balance.ts`의 `BALANCE.water`에 모은다. 값은 플레이해 보며 조정한다. 게임 1시간 = 현실 12.5초.

| 항목 | 이름 | 값 |
|---|---|---|
| 물고기 1마리당 수질 감소 | `qualityDecayPerFishPerGameHour` | 0.5 (구피 2마리면 하루 -24) |
| 바닥에 남은 먹이 1개당 수질 감소 | `qualityDecayPerSettledFoodPerGameHour` | 0.5 (먹이는 6시간 뒤 사라지므로 1개당 최대 -3) |
| 물갈이 1회 회복량 | `waterChangeAmount` | 30 (최대 100) |
| 하루 물갈이 횟수 | `waterChangesPerDay` | 3 |
| 이끼 증가 | `algaeGrowthPerGameDay` | 40 (칸 평균 기준. 시작 후 약 1.5일 = 현실 7~8분 뒤 첫 안내) |
| 이끼 칸 수 | `algaeCols` × `algaeRows` | 24 × 15 (칸 하나 약 40×37px) |
| 칸별 자라는 속도 배율 | `algaeGrowthMultiplierRange` | 0.5 ~ 1.5 (고정 시드, 평균 1) |
| 닦기 반지름 | `wipeRadiusPx` | 30 |
| 닦기 세기 | `wipePerPx` | 1.5 (이동 거리 1px당 줄어드는 양. 한 칸을 한 번 가로지르면 약 -90) |
| 안내 켜기 기준 | `algaeHintShowAt` | 60 |
| 안내를 다시 켤 수 있게 되는 기준 | `algaeHintRearmBelow` | 40 |
| 끌기로 보는 이동 거리 | `dragThresholdPx` | 10 (화면(CSS) px 기준) |

기획서 4.3의 "수질 자연 감소 -2/게임 1시간"과 "남은 먹이 1개 -1/게임 1시간"은 하루 3회 물갈이로도 따라잡을 수 없어 아이와 하기에 너무 빠르므로 위 값으로 바꾼다. 하루 물갈이 1번이면 유지되는 정도다. 기획서 4.3 표를 고치고 이끼 증가·유리 닦기 규칙을 추가한다.

## 3. 구조

판단은 `systems/`, 상태는 `game/Tank`, 그리기는 `render/`, HTML UI와 입력은 `ui/`에 둔다.

```
PointerInput (ui) ── 클릭 ─▶ Game.dropFood(x)        (수면 띠일 때)
                └─ 끌기 ─▶ Game.wipe(x0, y0, x1, y1)
Hud 물갈이 버튼 ───────────▶ Game.changeWater()

Game.update(dt)
  ├─ clock.update
  ├─ food.update / 사라진 먹이 제거
  ├─ feeding.update
  ├─ water.update   ── 수질 감소, 칸별 이끼 증가, 안내 판단
  └─ fish.update
Renderer.render ─ 배경 → 빛줄기 → 먹이 → 물고기 → 수면 → 이끼 → 반짝임 → 유리
Hud.update(game) ─ 시각, 수질·이끼 게이지, 물갈이 버튼, 이끼 안내
```

### 3.1 `game/Tank.ts` (상태)
- `waterQuality: number` — 0~100, 시작 100. 지금 필드를 그대로 쓴다.
- `algaeGrid: Float32Array` — `algaeCols × algaeRows` 칸, 칸마다 0~100, 시작 0. 행 우선(`row * cols + col`).
- `algaeGrowth: Float32Array` — 칸별 자라는 속도 배율. 생성할 때 고정 시드(`render/util.ts`의 `seeded()`와 같은 방식)로 정한다. 시드는 상수로 두어 항상 같은 얼룩 모양이 나온다. 배율 평균이 정확히 1이 되도록 뽑은 뒤 정규화하고, 정규화 후 범위를 넘으면 잘라낸다.
- 칸이 덮는 영역: 가로 0 ~ `width`, 세로 `surfaceY` ~ `height`(수면부터 모래 끝까지, 앞유리 전체).
- `get algae(): number` — 칸 평균. 지금의 `algae` 필드를 대체한다.
- `algaeCellSize` / `algaeCellCenter(col, row)` — 렌더러와 닦기 계산이 같이 쓰는 칸 크기와 중심 위치.

`seeded()`는 지금 `render/util.ts`에 있으므로, 게임 로직에서도 쓸 수 있게 `src/game/random.ts`로 옮기고 렌더러는 그것을 가져다 쓴다.

### 3.2 `systems/WaterSystem.ts` (계산, 상태 없음)
`FeedingSystem`과 같은 방식으로 `update(dt, tank, fishes, foods)`만 가진다.
- 수질: `waterQuality -= (물고기 수 × 0.5 + 바닥에 가라앉은(state === "settled") 먹이 수 × 0.5) × gameHours(dt)`, 0에서 멈춘다. 가라앉는 중인 먹이는 세지 않는다.
- 이끼: 칸마다 `algaeGrid[i] += algaeGrowthPerGameDay / 24 × algaeGrowth[i] × gameHours(dt)`, 100에서 멈춘다.

안내 판단은 순수 함수 `nextAlgaeHint(state, algae, wipingStarted): AlgaeHintState`로 만든다. `AlgaeHintState = { visible: boolean; armed: boolean }`, 시작은 `{ visible: false, armed: true }`.
- `armed`이고 `algae >= 60`이면 `visible = true`, `armed = false`.
- 닦기를 시작하면 `visible = false`.
- `algae < 40`이면 `armed = true`.

상태 값은 `Game`이 가진다.

### 3.3 `game/Game.ts` (조작)
- `water = new WaterSystem()`, `update`에서 `feeding.update` 다음에 호출한다.
- `algaeHint: AlgaeHintState` — 매 프레임 `nextAlgaeHint`로 갱신한다. `get algaeHintVisible()`.
- `changeWater(): boolean` — 남은 횟수가 있으면 `waterQuality = min(100, waterQuality + 30)`, 사용 횟수를 1 늘리고 `true`. 없으면 아무것도 하지 않고 `false`.
- `get waterChangesLeft(): number` — 사용 기록은 `{ day, used }`로 둔다. 기록된 `day`가 `clock.day`와 다르면 오늘은 아직 쓰지 않은 것으로 보고 3을 돌려준다. `changeWater`도 같은 규칙으로 날짜가 바뀌었으면 `used`를 0부터 센다.
- `wipe(x0, y0, x1, y1): { x: number; y: number }[]` — 선분에서 중심까지의 거리가 `wipeRadiusPx` 이하인 칸마다 `algaeGrid[i] -= wipePerPx × 선분 길이`, 0에서 멈춘다. 닦기가 처음 시작될 때 안내를 끄도록 표시한다(다음 `nextAlgaeHint`에 `wipingStarted = true` 전달). 길이가 0인 선분은 점 하나로 보고 줄이지 않는다.
- `wipe`는 실제로 지운 양이 있는 칸의 중심 좌표 배열(`{ x, y }[]`)을 돌려준다. `main.ts`가 이것을 렌더러에 넘겨 반짝임 위치로 쓴다. 이끼가 없는 곳을 문지르면 빈 배열이라 반짝임이 생기지 않는다.
- 선분이 길면 그 선분에 닿은 모든 칸이 선분 길이만큼 줄어든다. 빠르게 문질러도 덜 닦이지 않게 하려는 것이며, 0에서 멈추므로 과하게 줄어드는 문제는 없다.

### 3.4 `ui/PointerInput.ts` (입력)
캔버스의 포인터 이벤트를 받아 클릭과 끌기로 나눈다. 판단은 순수 클래스/함수 `GestureTracker`로 만들어 DOM 없이 테스트한다.
- `down(x, y)`: 시작점 기록. 주 버튼(`button === 0`)만 받는다. `setPointerCapture`로 캔버스 밖으로 나가도 이어서 받는다.
- `move(x, y)`: 시작점에서 `dragThresholdPx` 넘게(화면 CSS px 기준, 폰에서 캔버스가 줄어도 같은 손가락 거리) 움직이면 끌기 시작 → 시작점부터 지금 위치까지 `onDrag(x0, y0, x1, y1)`. 이후에는 직전 위치부터 지금 위치까지 `onDrag`.
- `up(x, y)`: 끌기가 시작되지 않았으면 `onClick(x, y)`. 끌기였으면 끝.
- `cancel()`: 아무것도 하지 않고 초기화.
- `GestureTracker`는 화면(client) 좌표로 임계값을 판단하고, `onClick`/`onDrag`에는 `Renderer.toLogical()`로 바꾼 논리 좌표를 넘긴다.
- 포인터 캡처를 잃고도 up/cancel이 오지 않는 경우를 위해 `lostpointercapture`를 `cancel`로 처리하고, 같은 id의 `down`이 다시 오면 새 제스처로 초기화한다.

`main.ts`의 pointerdown 먹이 처리를 옮긴다. `onClick`에서 수면 띠면 `game.dropFood(x)`, `onDrag`에서 `game.wipe(...)`와 반짝임 추가. 먹이는 이제 **손을 뗄 때** 떨어진다. 수면 위에서 커서가 손가락 모양이 되는 동작은 그대로 둔다.

터치로 끌 때 화면이 스크롤되지 않도록 캔버스 CSS를 `touch-action: none`으로 바꾼다. 더블탭 확대도 함께 막힌다.

### 3.5 `render/drawAlgae.ts` (그리기)
- 순서: 수면 다음, 유리 반사 전. 앞유리에 낀 것처럼 보이게 한다.
- 칸 값이 5 미만이면 건너뛴다.
- 칸마다 초록 원형 그라데이션(가운데 진하고 가장자리 투명)을 칸보다 크게(반지름 약 칸 크기의 0.9배) 그려 이웃 칸과 이어지게 한다. 투명도는 값에 비례(값 100에서 최대 약 0.55). 중심은 칸마다 고정 시드로 조금씩 흔들어 바둑판처럼 보이지 않게 한다.
- 반짝임: 렌더러가 `{ x, y, age }` 목록을 가지고, 닦인 칸 중심에 작은 흰 별/원을 0.4초 동안 커지며 사라지게 그린다. 연출 전용 상태라 렌더러에 두고 최대 개수를 제한한다(예: 60개).

### 3.6 `ui/Hud.ts` (HTML 오버레이)
`update(game)`으로 바꿔 시계·게이지·버튼·안내를 함께 갱신한다. 값이 바뀔 때만 DOM을 고친다.
- 왼쪽 위: "1일차 ☀️ 오전 8시" (지금과 같음) 아래에 막대 게이지 두 개.
  - **💧 수질**: 높을수록 좋음. 막대 길이 = 값.
  - **🌿 이끼**: 낮을수록 좋음. 막대 길이 = 값.
  - 색은 "좋음"의 정도로 정한다. 수질은 값, 이끼는 100 − 값을 좋음으로 보고 70 이상 초록, 40 이상 주황, 그 아래 빨강. 색 계산은 순수 함수로 만들어 테스트한다.
- 오른쪽 위: **"💧 물갈이 2/3"** 버튼. 남은 횟수가 0이면 흐리게 바꾸고 "내일 다시"로 표시하며 `disabled`. 누르면 `game.changeWater()`를 부르고 성공하면 짧은 물결 CSS 효과를 준다. 이 버튼만 `pointer-events: auto`.
- 이끼 안내: `game.algaeHintVisible`이면 유리 가운데에 👆 손 아이콘이 좌우로 문지르는 CSS 애니메이션과 "유리를 문질러 닦아 주세요" 문구를 보여 준다. `pointer-events: none`이라 그 위에서 바로 문지를 수 있다.
- 글자 크기는 지금처럼 캔버스 배율(`resize(scale)`)을 따른다.

## 4. 테스트

### 4.1 단위 테스트 (`npm test`)
- `WaterSystem`
  - 수질이 물고기 수 × 0.5 + 바닥 먹이 수 × 0.5만큼 게임 시간에 비례해 줄어든다.
  - 가라앉는 중인 먹이는 세지 않는다.
  - 수질이 0 아래로 내려가지 않는다.
  - 이끼가 칸 배율에 비례해 자라고 100에서 멈춘다. 칸 평균이 하루에 약 40 오른다.
- `nextAlgaeHint`
  - 60에서 켜짐 → 닦기 시작하면 꺼짐 → 50으로 내려갔다 다시 60이 돼도 켜지지 않음 → 40 아래로 갔다가 60이 되면 다시 켜짐.
- `Tank`
  - `algae`가 칸 평균이다. 칸 배율 평균이 1이고 범위 안에 있다.
- `Game.changeWater`
  - +30, 최대 100. 하루 3회 뒤에는 `false`이고 수질이 그대로다. 다음 날이 되면 다시 3회.
- `Game.wipe`
  - 선분 근처 칸만 줄고 먼 칸은 그대로다.
  - 긴 선분 한 번으로도 경로 중간 칸이 모두 줄어든다.
  - 0 아래로 내려가지 않는다. 지운 칸 중심을 돌려준다.
- `GestureTracker`
  - 10px 이내에서 떼면 클릭, 넘으면 클릭 없이 끌기.
  - 끌기 첫 선분은 시작점부터, 이후는 직전 위치부터.
  - 취소하면 아무 콜백도 부르지 않는다.
- HUD 게이지 색 함수: 경계값(70, 40)과 이끼의 반대 방향.

### 4.2 직접 확인 (Playwright, 개발 서버)
- 수면 클릭으로 먹이가 여전히 떨어진다 (손을 뗄 때).
- 콘솔에서 이끼를 올린 뒤(`game.tank.algaeGrid.fill(80)`) 끌면 지나간 자리만 지워지고 반짝임이 보인다.
- 이끼 60 이상에서 안내가 뜨고, 문지르면 사라진다.
- 수질·이끼 게이지 색, 물갈이 버튼 3회 뒤 흐려짐.
- 좁은 화면(모바일 폭)에서 HUD가 겹치지 않는다.

## 5. 문서
- 기획서 4.3 수치표를 2장 값으로 바꾸고, 이끼 증가·유리 닦기 규칙을 추가한다.
- 작업을 마치면 `docs/progress.md` 체크리스트·결정 사항·작업 로그를 갱신한다.
