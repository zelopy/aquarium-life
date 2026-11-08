# 수질·이끼 게이지 + 물갈이 + 유리 닦기 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 시간이 지나면 수질이 떨어지고 유리에 이끼가 끼며, 아이가 물갈이 버튼과 유리 문지르기로 관리할 수 있게 한다.

**Architecture:** 상태는 `Tank`(수질 숫자, 이끼 칸 배열), 계산은 상태 없는 `WaterSystem`, 조작은 `Game`(`changeWater`, `wipe`)에 둔다. 입력은 `ui/GestureTracker`(순수 판정) + `ui/PointerInput`(DOM 연결)이 클릭과 끌기로 나누고, `render/drawAlgae`가 칸을 얼룩으로 그리며, `Hud`가 게이지·버튼·안내를 HTML로 보여 준다.

**Tech Stack:** TypeScript 7, Vite 8, Vitest 5 (node 환경, DOM 없음), Canvas 2D, HTML 오버레이

**Spec:** `docs/superpowers/specs/2026-11-06-water-and-algae-design.md`

## Global Constraints

- UI 텍스트는 한국어. 문구는 그대로: "💧 수질", "🌿 이끼", "💧 물갈이 {남은}/{3}", "내일 다시", "유리를 문질러 닦아 주세요".
- 밸런스 수치는 모두 `src/game/balance.ts`의 `BALANCE.water`에 둔다. 다른 파일에 숫자를 직접 쓰지 않는다.
- 게임 로직(`game/`, `systems/`)은 `render/`, `ui/`를 가져오지 않는다.
- 이번 작업에서 수질은 물고기에게 아무 영향을 주지 않는다 (건강·"아파요"는 다음 작업).
- 테스트 이름과 주석은 한국어 (기존 테스트와 같은 스타일).
- 각 Task가 끝날 때 `npm test`와 `npx tsc --noEmit`가 통과해야 한다.
- 커밋 메시지 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **유리 밖 좌표로 닦기**: 캔버스 밖이나 수면 위(공기층)까지 끌어도 오류 없이 유리 안 칸만 줄어야 한다 → Task 3 테스트 `유리 밖 좌표도 오류 없이 안쪽 칸만 닦는다`.
2. **멀티 터치**: 한 손가락으로 닦는 중에 다른 손가락이 닿아도 선분이 두 손가락 사이를 잇지 않아야 한다 → Task 4 테스트 `처음 누른 포인터만 따른다`.
3. **자정 직전·직후 물갈이**: 밤 11시에 3번 다 쓰고 자정이 지나면 바로 다시 3번이어야 한다 → Task 3 테스트 `날짜가 바뀌면 다시 3회`.
4. **조금 흔들린 탭**: 아이 손가락이 탭하면서 몇 px 움직여도 먹이가 떨어져야 한다 (10px 이내는 클릭) → Task 4 테스트 `10px 이내에서 떼면 클릭`.
5. **이끼 없는 곳 문지르기**: 반짝임이 생기지 않아야 하고, 안내는 꺼져야 한다 → Task 3 테스트 `이끼가 없으면 빈 배열을 돌려준다`.

---

## 파일 구조

| 파일 | 작업 | 책임 |
|---|---|---|
| `src/game/balance.ts` | 수정 | `BALANCE.water` 추가 |
| `src/game/random.ts` | 생성 | `seeded()` (render/util에서 이동) |
| `src/render/util.ts` | 수정 | `seeded` 제거, `shade`만 남김 |
| `src/render/drawGuppy.ts`, `src/render/Renderer.ts` | 수정 | `seeded`를 `../game/random`에서 가져오기 |
| `src/game/Tank.ts` | 수정 | `algaeGrid`, `algaeGrowth`, `algae` getter, 칸 위치 함수 |
| `src/game/Tank.test.ts` | 생성 | Tank 이끼 테스트 |
| `src/systems/WaterSystem.ts` | 수정 (스텁 대체) | 수질 감소, 이끼 증가, `nextAlgaeHint` |
| `src/systems/WaterSystem.test.ts` | 생성 | |
| `src/game/Game.ts` | 수정 | `water.update`, `changeWater`, `waterChangesLeft`, `wipe`, `algaeHint` |
| `src/game/Game.test.ts` | 수정 | 물갈이·닦기 테스트 추가 |
| `src/ui/GestureTracker.ts` | 생성 | 클릭/끌기 판정 (DOM 없음) |
| `src/ui/GestureTracker.test.ts` | 생성 | |
| `src/ui/PointerInput.ts` | 생성 | 캔버스 포인터 이벤트 → GestureTracker 연결 |
| `src/main.ts` | 수정 | 기존 pointerdown 먹이 처리를 PointerInput으로 교체 |
| `index.html` | 수정 | `touch-action: none`, HUD 게이지·버튼·안내 CSS |
| `src/render/drawAlgae.ts` | 생성 | 이끼 얼룩, 반짝임 그리기 |
| `src/render/Renderer.ts` | 수정 | 그리기 순서에 이끼·반짝임 추가, `addSparkles()` |
| `src/ui/gaugeColor.ts` | 생성 | 게이지 색 순수 함수 |
| `src/ui/gaugeColor.test.ts` | 생성 | |
| `src/ui/Hud.ts` | 수정 | `update(game)`, 게이지·버튼·안내 |
| `docs/design.md`, `docs/progress.md` | 수정 | 4.3 수치, 진행 기록 |

---

### Task 1: 밸런스 값, 공용 난수, Tank 이끼 칸

**Files:**
- Modify: `src/game/balance.ts`, `src/game/Tank.ts`, `src/render/util.ts`, `src/render/drawGuppy.ts:3`, `src/render/Renderer.ts:8`
- Create: `src/game/random.ts`, `src/game/Tank.test.ts`

**Interfaces:**
- Produces:
  - `BALANCE.water` (아래 Step 3의 이름 그대로)
  - `seeded(seed: number): () => number` in `src/game/random.ts`
  - `Tank.algaeCols: number`, `Tank.algaeRows: number`, `Tank.algaeGrid: Float32Array`, `Tank.algaeGrowth: Float32Array`, `get Tank.algae(): number`
  - `Tank.algaeCellCenter(col: number, row: number): { x: number; y: number }`
  - `Tank.algaeCellSize: { w: number; h: number }` (칸 하나의 가로·세로 px)
  - 칸 인덱스는 `row * algaeCols + col`

- [ ] **Step 1: 실패하는 테스트 작성** (`src/game/Tank.test.ts`)

```ts
describe("Tank 이끼 칸", () => {
  it("24×15칸이고 처음에는 모두 0이다", () => {
    const t = new Tank();
    expect(t.algaeGrid.length).toBe(24 * 15);
    expect(t.algae).toBe(0);
  });
  it("algae는 칸 평균이다", () => {
    const t = new Tank();
    t.algaeGrid.fill(0);
    for (let i = 0; i < t.algaeGrid.length / 2; i++) t.algaeGrid[i] = 80;
    expect(t.algae).toBeCloseTo(40);
  });
  it("자라는 속도 배율은 평균 1이고 0.5~1.5 안이며, 항상 같다", () => {
    const a = new Tank(), b = new Tank();
    const mean = a.algaeGrowth.reduce((s, v) => s + v, 0) / a.algaeGrowth.length;
    expect(mean).toBeCloseTo(1, 2);
    for (const v of a.algaeGrowth) { expect(v).toBeGreaterThanOrEqual(0.5); expect(v).toBeLessThanOrEqual(1.5); }
    expect(Array.from(a.algaeGrowth)).toEqual(Array.from(b.algaeGrowth));
  });
  it("칸은 수면부터 바닥 끝까지 덮는다", () => {
    const t = new Tank();
    const first = t.algaeCellCenter(0, 0), last = t.algaeCellCenter(23, 14);
    expect(first.x).toBeCloseTo(t.algaeCellSize.w / 2);
    expect(first.y).toBeCloseTo(t.surfaceY + t.algaeCellSize.h / 2);
    expect(last.y).toBeCloseTo(t.height - t.algaeCellSize.h / 2);
  });
});
```

- [ ] **Step 2: 실패 확인** — `npx vitest run src/game/Tank.test.ts` → FAIL (`algaeGrid` 없음)

- [ ] **Step 3: 구현**
  - `balance.ts`에 추가 (주석은 스펙 2장 표의 설명을 한 줄씩):
    ```ts
    water: {
      qualityDecayPerFishPerGameHour: 0.5,
      qualityDecayPerSettledFoodPerGameHour: 0.5,
      waterChangeAmount: 30,
      waterChangesPerDay: 3,
      algaeGrowthPerGameDay: 40,
      algaeCols: 24,
      algaeRows: 15,
      algaeGrowthMultiplierMin: 0.5,
      algaeGrowthMultiplierMax: 1.5,
      algaeSeed: 20261106,
      wipeRadiusPx: 30,
      wipePerPx: 1.5,
      algaeHintShowAt: 60,
      algaeHintRearmBelow: 40,
      dragThresholdPx: 10,
    },
    ```
  - `seeded`를 `src/game/random.ts`로 옮기고, `drawGuppy.ts`·`Renderer.ts`의 import를 바꾼다. `render/util.ts`에는 `shade`만 남긴다.
  - `Tank`: 기존 `algae = 0` 필드를 getter로 대체. `algaeGrowth`는 `seeded(algaeSeed)`로 min~max 균등 난수를 뽑고 → 평균으로 나눠 정규화 → min/max로 자른다 (잘라낸 뒤 평균이 1에서 0.01 이상 벗어나지 않음을 테스트가 확인).

- [ ] **Step 4: 통과 확인** — `npm test && npx tsc --noEmit` → 모두 PASS

- [ ] **Step 5: 커밋** — `git commit -m "feat: add algae grid to tank and water balance values"`

---

### Task 2: WaterSystem (수질 감소, 이끼 증가, 안내 판단)

**Files:**
- Modify: `src/systems/WaterSystem.ts` (스텁 대체)
- Create: `src/systems/WaterSystem.test.ts`

**Interfaces:**
- Consumes: Task 1의 `Tank`, `BALANCE.water`; 기존 `gameHours(dt)`, `Food.state`
- Produces:
  - `class WaterSystem { update(dt: number, tank: Tank, fishes: readonly Fish[], foods: readonly Food[]): void }`
  - `interface AlgaeHintState { visible: boolean; armed: boolean }`
  - `const INITIAL_ALGAE_HINT: AlgaeHintState = { visible: false, armed: true }`
  - `function nextAlgaeHint(state: AlgaeHintState, algae: number, wipingStarted: boolean): AlgaeHintState` (새 객체를 돌려준다)

- [ ] **Step 1: 실패하는 테스트 작성**

게임 1시간 = `BALANCE.realSecondsPerGameDay / 24`초. 테스트 상단에 `const HOUR = BALANCE.realSecondsPerGameDay / 24;`

```ts
it("수질은 물고기 수 × 0.5만큼 시간당 줄어든다", () => {
  // 물고기 2마리, 먹이 없음, 10시간 → 100 - 10
  water.update(10 * HOUR, tank, [fishA, fishB], []);
  expect(tank.waterQuality).toBeCloseTo(90);
});
it("바닥에 가라앉은 먹이만 수질을 더 낮춘다", () => {
  // settled 2개 + sinking 1개, 물고기 0, 4시간 → 100 - 2*0.5*4 = 96
});
it("수질은 0 아래로 내려가지 않는다", () => { /* waterQuality 1에서 100시간 → 0 */ });
it("이끼는 칸 배율에 비례해 자라고 100에서 멈춘다", () => {
  // 1게임일(24 * HOUR) 후 각 칸 = 40 * algaeGrowth[i], 평균 ≈ 40
  // 이어서 10게임일 후 모든 칸 = 100
});
describe("nextAlgaeHint", () => {
  it("60에서 켜지고, 닦기 시작하면 꺼지며, 40 아래로 내려가야 다시 켜진다", () => {
    let s = INITIAL_ALGAE_HINT;
    s = nextAlgaeHint(s, 59, false); expect(s.visible).toBe(false);
    s = nextAlgaeHint(s, 60, false); expect(s.visible).toBe(true);
    s = nextAlgaeHint(s, 60, true);  expect(s.visible).toBe(false);
    s = nextAlgaeHint(s, 50, false); s = nextAlgaeHint(s, 65, false); expect(s.visible).toBe(false);
    s = nextAlgaeHint(s, 39, false); s = nextAlgaeHint(s, 60, false); expect(s.visible).toBe(true);
  });
  it("닦지 않으면 이끼가 줄어도 계속 보인다", () => {
    // 60에서 켜진 뒤 algae 30, wipingStarted=false → visible true 유지
  });
});
```

마지막 테스트가 정하는 규칙: 안내는 **닦기 시작했을 때만** 꺼진다 (스펙 3.2). 이끼가 다른 이유로 줄어드는 일은 이번 범위에 없지만 규칙을 고정해 둔다.

- [ ] **Step 2: 실패 확인** — `npx vitest run src/systems/WaterSystem.test.ts` → FAIL

- [ ] **Step 3: 구현** — 스펙 3.2의 식 그대로. `FeedingSystem`처럼 상태 없는 클래스.

- [ ] **Step 4: 통과 확인** — `npm test && npx tsc --noEmit` → PASS

- [ ] **Step 5: 커밋** — `git commit -m "feat: add water system for quality decay and algae growth"`

---

### Task 3: Game 조작 (물갈이, 닦기, 안내 상태)

**Files:**
- Modify: `src/game/Game.ts`, `src/game/Game.test.ts`

**Interfaces:**
- Consumes: Task 1 `Tank` 이끼 API, Task 2 `WaterSystem`, `nextAlgaeHint`, `INITIAL_ALGAE_HINT`
- Produces:
  - `Game.changeWater(): boolean`
  - `get Game.waterChangesLeft(): number`
  - `Game.wipe(x0: number, y0: number, x1: number, y1: number): { x: number; y: number }[]` — 실제로 지운 칸의 중심
  - `get Game.algaeHintVisible(): boolean`

- [ ] **Step 1: 실패하는 테스트 작성** (`Game.test.ts`에 추가)

```ts
describe("Game.changeWater", () => {
  it("수질 +30, 최대 100", () => {
    // waterQuality 50 → changeWater() true → 80 → 다시 → 100 (110 아님)
  });
  it("하루 3회 뒤에는 실패하고 수질이 그대로다", () => {
    // 3번 true, waterChangesLeft 0, 4번째 false, 수질 변화 없음
  });
  it("날짜가 바뀌면 다시 3회", () => {
    // 시작 8시. 3회 사용 → game.update를 0.1초씩 반복해 15게임시간 이상 진행(자정 넘김)
    // → waterChangesLeft 3, changeWater() true
  });
});
describe("Game.wipe", () => {
  it("선분 근처 칸만 줄고 먼 칸은 그대로다", () => {
    // algaeGrid.fill(80). 칸 (5, 7) 중심을 지나는 가로 선분 길이 20px
    // → 그 칸 = 80 - 1.5*20 = 50, 칸 (20, 2) = 80
  });
  it("긴 선분 한 번으로도 경로 중간 칸이 모두 줄어든다", () => {
    // row 7 중심 높이에서 x 100 → 800 한 번 → 중심 x가 100~800인 row 7 칸(col 2..19)이 모두 0 (80 - 1.5*700 < 0)
  });
  it("0 아래로 내려가지 않고, 지운 칸 중심을 돌려준다", () => {
    // 반환 배열 길이 > 0, 각 원소는 algaeCellCenter 중 하나, 모든 칸 >= 0
  });
  it("이끼가 없으면 빈 배열을 돌려준다", () => {
    // algaeGrid.fill(0) → wipe(...) → []
  });
  it("길이 0인 선분은 아무것도 지우지 않는다", () => {});
  it("유리 밖 좌표도 오류 없이 안쪽 칸만 닦는다", () => {
    // wipe(-200, 10, 1200, 10)  (수면 위 공기층, 캔버스 밖 양쪽) → 예외 없음
    // 첫 줄(row 0, 중심 y ≈ 66)은 거리 56 > 30이라 그대로
    // wipe(-200, 66, 1200, 66) → row 0 칸들은 모두 줄고 row 1 이하는 그대로 (row 1 중심까지 약 37px)
  });
});
describe("이끼 안내", () => {
  it("이끼 60 이상이면 보이고, 닦으면 사라진다", () => {
    // algaeGrid.fill(70) → update(0.016) → algaeHintVisible true
    // wipe(...) → update(0.016) → false
  });
});
```

- [ ] **Step 2: 실패 확인** — `npx vitest run src/game/Game.test.ts` → FAIL

- [ ] **Step 3: 구현**
  - `update`에서 `feeding.update` 다음에 `water.update(dt, tank, fishes, foods)`, 이어서 `algaeHint = nextAlgaeHint(algaeHint, tank.algae, wipedSinceLastUpdate)` 후 플래그 초기화.
  - 물갈이 기록은 `private waterChangeLog = { day: 1, used: 0 }`. 오늘 날짜와 다르면 0회 사용으로 본다 (스펙 3.3).
  - `wipe`: 선분 길이가 0이면 `[]`. 아니면 선분의 바운딩 박스를 `wipeRadiusPx`만큼 넓힌 범위의 칸만 검사하되 col/row를 `0..cols-1`, `0..rows-1`로 잘라 배열 밖 접근을 막는다. 점-선분 거리 ≤ 반지름인 칸에서 `wipePerPx × 길이`를 빼고 0에서 멈춘다. 실제로 줄어든 칸이 하나라도 있든 없든 `wipedSinceLastUpdate = true` (이끼 없는 곳을 문질러도 안내는 꺼짐).

- [ ] **Step 4: 통과 확인** — `npm test && npx tsc --noEmit` → PASS

- [ ] **Step 5: 커밋** — `git commit -m "feat: add water change and glass wiping to game"`

---

### Task 4: 클릭/끌기 입력

**Files:**
- Create: `src/ui/GestureTracker.ts`, `src/ui/GestureTracker.test.ts`, `src/ui/PointerInput.ts`
- Modify: `src/main.ts:27-36`, `index.html` (canvas `touch-action: none`)

**Interfaces:**
- Consumes: `BALANCE.water.dragThresholdPx`, `Renderer.toLogical(clientX, clientY)`, `Game.dropFood`, `Game.wipe`, `Tank.isFeedingZone`
- Produces:
  - ```ts
    interface GestureHandlers {
      onClick(x: number, y: number): void;
      onDrag(x0: number, y0: number, x1: number, y1: number): void;
    }
    class GestureTracker {
      constructor(handlers: GestureHandlers, thresholdPx?: number);
      down(id: number, x: number, y: number): boolean; // 추적을 시작했으면 true
      move(id: number, x: number, y: number): void;
      up(id: number, x: number, y: number): void;
      cancel(id: number): void;
    }
    ```
  - `class PointerInput { constructor(canvas: HTMLCanvasElement, toLogical: (cx: number, cy: number) => { x: number; y: number }, handlers: GestureHandlers) }`
  - `main.ts`의 `onDrag`가 `wipe` 반환값을 `renderer.addSparkles(points)`에 넘기는 연결은 Task 5에서 한다. 이 Task에서는 `game.wipe(...)`만 부른다.

- [ ] **Step 1: 실패하는 테스트 작성** (`GestureTracker.test.ts`, 콜백 호출 기록용 배열 사용)

```ts
it("10px 이내에서 떼면 클릭", () => {
  // down(1, 100,100) → move(1, 106,107) (거리 ≈ 9.2) → up(1, 106,107)
  // clicks = [[100,100]] (누른 곳), drags = []
  // 정확히 10px(move(1,110,100))도 클릭
});
it("10px 넘게 움직이면 클릭 없이 끌기, 첫 선분은 시작점부터", () => {
  // down(1,100,100) → move(1,115,100) → move(1,130,100) → up(1,130,100)
  // drags = [[100,100,115,100],[115,100,130,100]], clicks = []
});
it("처음 누른 포인터만 따른다", () => {
  // down(1,...) true, down(2,...) false, move(2,500,500)·up(2,...) 무시
  // 포인터 1의 끌기 선분에 500,500이 섞이지 않음
});
it("취소하면 아무 콜백도 부르지 않고 다음 누름을 받는다", () => {});
it("뗀 뒤에는 move를 무시한다", () => {});
```

클릭 위치는 **누른 지점**으로 정한다 (탭하며 손가락이 밀려도 누른 곳에 먹이가 떨어짐).

- [ ] **Step 2: 실패 확인** — `npx vitest run src/ui/GestureTracker.test.ts` → FAIL

- [ ] **Step 3: 구현**
  - `GestureTracker`: 위 인터페이스, 임계 거리 비교는 `>`(10px 정확히는 클릭).
  - `PointerInput`: `pointerdown`(주 버튼만, `tracker.down`이 true면 `setPointerCapture`), `pointermove`, `pointerup`, `pointercancel`을 `toLogical`로 변환해 전달. 기존 커서 모양 처리(`isFeedingZone`이면 `pointer`)는 `main.ts`에 그대로 둔다.
  - `main.ts`: 기존 `pointerdown` 리스너를 지우고 `new PointerInput(canvas, renderer.toLogical.bind(renderer), { onClick: 수면 띠면 dropFood(x), onDrag: game.wipe(...) })`.
  - `index.html` canvas 스타일 `touch-action: manipulation` → `none`.

- [ ] **Step 4: 통과 확인** — `npm test && npx tsc --noEmit` → PASS

- [ ] **Step 5: 커밋** — `git commit -m "feat: distinguish click and drag on the tank canvas"`

---

### Task 5: 이끼와 반짝임 그리기

**Files:**
- Create: `src/render/drawAlgae.ts`
- Modify: `src/render/Renderer.ts:70-80`, `src/main.ts` (onDrag에서 반짝임 연결)

**Interfaces:**
- Consumes: `Tank.algaeGrid`, `algaeCellCenter`, `algaeCellSize`, `seeded`, `Game.wipe` 반환값
- Produces:
  - `drawAlgae(ctx: CanvasRenderingContext2D, tank: Tank): void`
  - `interface Sparkle { x: number; y: number; age: number }`
  - `drawSparkles(ctx: CanvasRenderingContext2D, sparkles: readonly Sparkle[]): void`
  - `Renderer.addSparkles(points: readonly { x: number; y: number }[]): void`

- [ ] **Step 1: 구현** (그리기는 단위 테스트 대신 Step 2에서 눈으로 확인)
  - `drawAlgae`: 칸 값 < 5 건너뜀. 칸마다 `createRadialGradient`, 반지름 = `max(w, h) × 0.9`, 중심은 `seeded(BALANCE.water.algaeSeed + 1)`로 칸마다 ±칸 크기 25% 흔든 고정 오프셋(처음 한 번 계산해 캐시). 색 초록 계열(예: `rgba(70, 140, 60, a)`), `a = 값/100 × 0.55`.
  - 반짝임: `Renderer`가 `Sparkle[]`을 갖고, `render(game)` 시그니처는 그대로 두고, 직전 `game.elapsed`를 기억해 그 차이만큼 `age`를 늘린다. 0.4초 지나면 제거, 최대 60개(넘으면 오래된 것부터). 흰색 작은 원/십자가 커지며 투명해진다.
  - 그리기 순서: 배경 → 빛줄기 → 먹이 → 물고기 → 수면 → **이끼 → 반짝임** → 유리 → 이름표.
  - `main.ts` `onDrag`: `renderer.addSparkles(game.wipe(x0, y0, x1, y1))`.

- [ ] **Step 2: 눈으로 확인** — `npm run dev` 후 Playwright로 열고, 콘솔에서 `game.tank.algaeGrid.fill(80)` → 스크린샷에서 바둑판이 아닌 얼룩 모양의 초록 이끼가 보이고, 캔버스를 드래그하면 지나간 자리만 투명해지고 반짝임이 보이는지 확인. `npm test && npx tsc --noEmit` PASS.

- [ ] **Step 3: 커밋** — `git commit -m "feat: draw algae on the glass with wipe sparkles"`

---

### Task 6: HUD 게이지, 물갈이 버튼, 이끼 안내

**Files:**
- Create: `src/ui/gaugeColor.ts`, `src/ui/gaugeColor.test.ts`
- Modify: `src/ui/Hud.ts`, `src/main.ts` (`hud.update(game)`), `index.html` (CSS)

**Interfaces:**
- Consumes: `Game.clock`, `Game.tank.waterQuality`, `Game.tank.algae`, `Game.waterChangesLeft`, `Game.changeWater()`, `Game.algaeHintVisible`, `BALANCE.water.waterChangesPerDay`
- Produces:
  - `type GaugeLevel = "good" | "warn" | "bad"`
  - `gaugeLevel(goodness: number): GaugeLevel` — 70 이상 good, 40 이상 warn, 그 아래 bad
  - `Hud.update(game: Game): void` (기존 `update(clock)` 대체)

- [ ] **Step 1: 실패하는 테스트 작성** (`gaugeColor.test.ts`)

```ts
it("경계값", () => {
  expect(gaugeLevel(70)).toBe("good");
  expect(gaugeLevel(69.9)).toBe("warn");
  expect(gaugeLevel(40)).toBe("warn");
  expect(gaugeLevel(39.9)).toBe("bad");
});
it("이끼는 100 - 값을 좋음으로 본다", () => {
  expect(gaugeLevel(100 - 20)).toBe("good"); // 이끼 20
  expect(gaugeLevel(100 - 75)).toBe("bad");  // 이끼 75
});
```

- [ ] **Step 2: 실패 확인** — `npx vitest run src/ui/gaugeColor.test.ts` → FAIL

- [ ] **Step 3: 구현**
  - `Hud`: 왼쪽 위 패널(시각 줄 + "💧 수질" 막대 + "🌿 이끼" 막대), 오른쪽 위 `<button>` "💧 물갈이 {left}/3", 가운데 안내(👆 + "유리를 문질러 닦아 주세요"). 막대 폭은 값(%), 색은 `gaugeLevel` 결과로 클래스(`good`/`warn`/`bad`). 값은 정수로 반올림해 바뀔 때만 DOM을 고친다.
  - 버튼: `left === 0`이면 `disabled`, 문구 "💧 내일 다시", 흐리게. 클릭 시 `game.changeWater()`가 true면 물결 클래스(약 0.6초 CSS 애니메이션)를 붙였다 뗀다. 버튼만 `pointer-events: auto`, 나머지 HUD는 `none`.
  - 안내: `algaeHintVisible`에 따라 보이기/숨기기, 👆가 좌우로 왕복하는 CSS 애니메이션.
  - 글자 크기는 기존처럼 `resize(scale)`을 따른다 (모든 요소를 `em` 단위로).
  - `main.ts`: `hud.update(game)`.

- [ ] **Step 4: 통과 확인** — `npm test && npx tsc --noEmit` → PASS

- [ ] **Step 5: 커밋** — `git commit -m "feat: show water and algae gauges, water change button and wipe hint"`

---

### Task 7: 전체 확인과 문서

**Files:**
- Modify: `docs/design.md` (4.3 표, 이끼·유리 닦기 규칙), `docs/progress.md`

- [ ] **Step 1: Playwright로 직접 확인** (`npm run dev`, 데스크톱 1280×800과 모바일 390×844 두 크기)
  - 수면을 클릭하면 손을 뗄 때 먹이 4개가 떨어진다.
  - `game.tank.algaeGrid.fill(80)` → 안내가 뜬다 → 드래그하면 안내가 사라지고 지나간 자리만 닦인다, 반짝임이 보인다.
  - 이끼 게이지가 닦을수록 줄고 색이 바뀐다. `game.tank.waterQuality = 30` → 수질 막대가 빨강.
  - 물갈이 버튼 3번 → "💧 내일 다시"로 흐려짐, 수질이 +30씩 오름.
  - 모바일 폭에서 HUD 요소가 서로 겹치지 않는다. 콘솔 오류 0.
- [ ] **Step 2: `npm run build` 통과 확인**
- [ ] **Step 3: 문서 갱신**
  - `design.md` 4.3: 수질 자연 감소 "물고기 1마리당 -0.5 / 게임 1시간", 남은 먹이 "-0.5 / 게임 1시간 (바닥에 가라앉은 것만)", 이끼 증가 "하루 +40 (칸마다 0.5~1.5배)", 유리 닦기 규칙(반지름 30px, 1px당 1.5) 추가, 안내 규칙(60에서 표시, 닦으면 숨김, 40 아래로 내려가야 다시 표시).
  - `progress.md`: 체크리스트(물갈이 ✅, 수질·이끼 게이지 ✅, HUD 갱신), 2.1 파일 표, 2.2 결정 사항(수질 속도, 이끼 칸, 끌기/클릭 구분과 "먹이는 뗄 때", `touch-action: none`), 3장 다음 할 일에서 1번 제거, 작업 로그.
- [ ] **Step 4: 커밋** — `git commit -m "docs: update balance table and progress for water and algae"`
