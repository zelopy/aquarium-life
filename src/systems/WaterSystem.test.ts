import { describe, expect, it } from "vitest";
import { Fish } from "../entities/Fish";
import { Food } from "../entities/Food";
import { SPECIES } from "../entities/species";
import { BALANCE } from "../game/balance";
import { Tank } from "../game/Tank";
import { INITIAL_ALGAE_HINT, nextAlgaeHint, WaterSystem } from "./WaterSystem";

const HOUR = BALANCE.realSecondsPerGameDay / 24;

const makeFish = () => new Fish(SPECIES.guppy, SPECIES.guppy.variants[0], "테스트", 400, 300);

const makeFood = (state: "sinking" | "settled") => {
  const f = new Food(400, 300);
  f.state = state;
  return f;
};

describe("WaterSystem", () => {
  it("수질은 물고기 수 × 0.5만큼 시간당 줄어든다", () => {
    const tank = new Tank();
    new WaterSystem().update(10 * HOUR, tank, [makeFish(), makeFish()], []);
    expect(tank.waterQuality).toBeCloseTo(90);
  });

  it("바닥에 가라앉은 먹이만 수질을 더 낮춘다", () => {
    const tank = new Tank();
    const foods = [makeFood("settled"), makeFood("settled"), makeFood("sinking")];
    new WaterSystem().update(4 * HOUR, tank, [], foods);
    expect(tank.waterQuality).toBeCloseTo(96);
  });

  it("수질은 0 아래로 내려가지 않는다", () => {
    const tank = new Tank();
    tank.waterQuality = 1;
    new WaterSystem().update(100 * HOUR, tank, [makeFish(), makeFish()], []);
    expect(tank.waterQuality).toBe(0);
  });

  it("이끼는 칸 배율에 비례해 자라고 100에서 멈춘다", () => {
    const tank = new Tank();
    const water = new WaterSystem();
    water.update(24 * HOUR, tank, [], []);
    for (let i = 0; i < tank.algaeGrid.length; i++) {
      expect(tank.algaeGrid[i]).toBeCloseTo(40 * tank.algaeGrowth[i], 3);
    }
    expect(tank.algae).toBeCloseTo(40, 0);
    water.update(240 * HOUR, tank, [], []);
    for (const v of tank.algaeGrid) expect(v).toBe(100);
  });
});

describe("nextAlgaeHint", () => {
  it("60에서 켜지고, 닦기 시작하면 꺼지며, 40 아래로 내려가야 다시 켜진다", () => {
    let s = INITIAL_ALGAE_HINT;
    s = nextAlgaeHint(s, 59, false);
    expect(s.visible).toBe(false);
    s = nextAlgaeHint(s, 60, false);
    expect(s.visible).toBe(true);
    s = nextAlgaeHint(s, 60, true);
    expect(s.visible).toBe(false);
    s = nextAlgaeHint(s, 50, false);
    s = nextAlgaeHint(s, 65, false);
    expect(s.visible).toBe(false);
    s = nextAlgaeHint(s, 39, false);
    s = nextAlgaeHint(s, 60, false);
    expect(s.visible).toBe(true);
  });

  it("닦지 않으면 이끼가 줄어도 계속 보인다", () => {
    let s = nextAlgaeHint(INITIAL_ALGAE_HINT, 60, false);
    expect(s.visible).toBe(true);
    s = nextAlgaeHint(s, 30, false);
    expect(s.visible).toBe(true);
  });

  it("새 객체를 돌려주고 입력을 바꾸지 않는다", () => {
    const next = nextAlgaeHint(INITIAL_ALGAE_HINT, 70, false);
    expect(next).not.toBe(INITIAL_ALGAE_HINT);
    expect(INITIAL_ALGAE_HINT).toEqual({ visible: false, armed: true });
  });
});
