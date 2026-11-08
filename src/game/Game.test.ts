import { describe, expect, it } from "vitest";
import { Game } from "./Game";
import { BALANCE } from "./balance";
import { SPECIES } from "../entities/species";

describe("Game 시작 상태", () => {
  it("구피 2마리로 시작한다", () => {
    const game = new Game();
    expect(BALANCE.startGuppyCount).toBe(2);
    expect(game.fishes).toHaveLength(2);
    for (const fish of game.fishes) expect(fish.species).toBe(SPECIES.guppy);
  });

  it("showcase 모드에서는 변이 수만큼 풀어 놓는다", () => {
    const game = new Game({ showcase: true });
    expect(game.fishes).toHaveLength(SPECIES.guppy.variants.length);
  });

  it("시작 물고기의 포만감은 60이다", () => {
    for (const fish of new Game().fishes) expect(fish.fullness).toBe(60);
  });
});

describe("Game.dropFood", () => {
  it("한 꼬집은 수면에서 4개가 20px 안으로 퍼진다", () => {
    const game = new Game();
    game.dropFood(480);
    expect(game.foods).toHaveLength(4);
    for (const f of game.foods) {
      expect(f.y).toBe(game.tank.surfaceY);
      expect(f.x).toBeGreaterThanOrEqual(460);
      expect(f.x).toBeLessThanOrEqual(500);
    }
  });

  it("벽 여백 안쪽으로 보정한다", () => {
    const game = new Game();
    game.dropFood(0);
    game.dropFood(960);
    const { wallMargin, width } = game.tank;
    expect(game.foods).toHaveLength(8);
    for (const f of game.foods) {
      expect(f.x).toBeGreaterThanOrEqual(wallMargin);
      expect(f.x).toBeLessThanOrEqual(width - wallMargin);
    }
  });

  it("최대 40개를 넘지 않는다", () => {
    const game = new Game();
    for (let i = 0; i < 11; i++) game.dropFood(480);
    expect(game.foods).toHaveLength(BALANCE.feeding.maxFlakes);
  });

  it("가득 차면 가라앉은(settled) 것부터 지운다", () => {
    const game = new Game();
    for (let i = 0; i < 10; i++) game.dropFood(480);
    const oldestSinking = game.foods.slice(0, 4);
    const settled = game.foods.slice(4, 8);
    for (const f of settled) f.state = "settled";
    game.dropFood(480);
    expect(game.foods).toHaveLength(BALANCE.feeding.maxFlakes);
    for (const f of settled) expect(game.foods).not.toContain(f);
    for (const f of oldestSinking) expect(game.foods).toContain(f);
  });

  it("settled가 없으면 오래된 떠 있는 것부터 지운다", () => {
    const game = new Game();
    for (let i = 0; i < 10; i++) game.dropFood(480);
    const oldest = game.foods.slice(0, 4);
    game.dropFood(480);
    const newest = game.foods.slice(-4);
    expect(game.foods).toHaveLength(BALANCE.feeding.maxFlakes);
    for (const f of oldest) expect(game.foods).not.toContain(f);
    for (const f of newest) expect(game.foods).toContain(f);
  });

  it("settled 알갱이는 게임 6시간이 지나면 사라진다", () => {
    const game = new Game();
    game.dropFood(480);
    for (const f of game.foods) {
      f.state = "settled";
      f.settledHoursLeft = 0.001;
    }
    game.update(1);
    expect(game.foods).toHaveLength(0);
  });

  it("멀리 뿌린 먹이도 물고기가 쫓아가 먹는다", () => {
    const game = new Game();
    game.fishes[0].x = 740;
    game.fishes[0].y = 250;
    game.fishes[1].x = 800;
    game.fishes[1].y = 250;
    for (const f of game.fishes) f.fullness = 50;
    game.dropFood(100);
    for (let i = 0; i < 60 * 32; i++) game.update(1 / 60);
    expect(game.foods.length).toBeLessThanOrEqual(2);
  });
});

describe("Game.changeWater", () => {
  it("수질 +30, 최대 100", () => {
    const game = new Game();
    game.tank.waterQuality = 50;
    expect(game.changeWater()).toBe(true);
    expect(game.tank.waterQuality).toBe(80);
    expect(game.changeWater()).toBe(true);
    expect(game.tank.waterQuality).toBe(100);
  });

  it("하루 3회 뒤에는 실패하고 수질이 그대로다", () => {
    const game = new Game();
    game.tank.waterQuality = 10;
    for (let i = 0; i < BALANCE.water.waterChangesPerDay; i++) expect(game.changeWater()).toBe(true);
    expect(game.waterChangesLeft).toBe(0);
    const before = game.tank.waterQuality;
    expect(game.changeWater()).toBe(false);
    expect(game.tank.waterQuality).toBe(before);
  });

  it("날짜가 바뀌면 다시 3회", () => {
    const game = new Game();
    for (let i = 0; i < BALANCE.water.waterChangesPerDay; i++) game.changeWater();
    expect(game.waterChangesLeft).toBe(0);
    // 시작 8시 -> 자정을 넘길 때까지 (게임 시간 15시간 이상) 진행
    const startDay = game.clock.day;
    for (let i = 0; i < 20000 && game.clock.day === startDay; i++) game.update(0.1);
    expect(game.clock.day).toBeGreaterThan(startDay);
    expect(game.waterChangesLeft).toBe(BALANCE.water.waterChangesPerDay);
    expect(game.changeWater()).toBe(true);
  });
});

describe("Game.wipe", () => {
  const { wipePerPx } = BALANCE.water;
  const at = (game: Game, col: number, row: number) =>
    game.tank.algaeGrid[row * game.tank.algaeCols + col];

  it("선분 근처 칸만 줄고 먼 칸은 그대로다", () => {
    const game = new Game();
    game.tank.algaeGrid.fill(80);
    const c = game.tank.algaeCellCenter(5, 7);
    game.wipe(c.x - 10, c.y, c.x + 10, c.y);
    expect(at(game, 5, 7)).toBeCloseTo(80 - wipePerPx * 20);
    expect(at(game, 20, 2)).toBe(80);
  });

  it("긴 선분 한 번으로도 경로 중간 칸이 모두 줄어든다", () => {
    const game = new Game();
    game.tank.algaeGrid.fill(80);
    const y = game.tank.algaeCellCenter(0, 7).y;
    game.wipe(100, y, 800, y);
    for (let col = 2; col <= 19; col++) expect(at(game, col, 7)).toBe(0);
  });

  it("0 아래로 내려가지 않고, 지운 칸 중심을 돌려준다", () => {
    const game = new Game();
    game.tank.algaeGrid.fill(80);
    const y = game.tank.algaeCellCenter(0, 7).y;
    const centers = game.wipe(100, y, 800, y);
    expect(centers.length).toBeGreaterThan(0);
    const all: { x: number; y: number }[] = [];
    for (let r = 0; r < game.tank.algaeRows; r++)
      for (let c = 0; c < game.tank.algaeCols; c++) all.push(game.tank.algaeCellCenter(c, r));
    for (const p of centers) expect(all).toContainEqual(p);
    for (const v of game.tank.algaeGrid) expect(v).toBeGreaterThanOrEqual(0);
  });

  it("이끼가 없으면 빈 배열을 돌려준다", () => {
    const game = new Game();
    game.tank.algaeGrid.fill(0);
    expect(game.wipe(100, 300, 800, 300)).toEqual([]);
  });

  it("길이 0인 선분은 아무것도 지우지 않는다", () => {
    const game = new Game();
    game.tank.algaeGrid.fill(80);
    const c = game.tank.algaeCellCenter(5, 7);
    expect(game.wipe(c.x, c.y, c.x, c.y)).toEqual([]);
    expect(at(game, 5, 7)).toBe(80);
  });

  it("유리 밖 좌표도 오류 없이 안쪽 칸만 닦는다", () => {
    const game = new Game();
    game.tank.algaeGrid.fill(80);
    expect(() => game.wipe(-200, 10, 1200, 10)).not.toThrow();
    for (let c = 0; c < game.tank.algaeCols; c++) expect(at(game, c, 0)).toBe(80);
    game.wipe(-200, 66, 1200, 66);
    for (let c = 0; c < game.tank.algaeCols; c++) {
      expect(at(game, c, 0)).toBeLessThan(80);
      expect(at(game, c, 1)).toBe(80);
    }
  });
});

describe("이끼 안내", () => {
  it("이끼 60 이상이면 보이고, 닦으면 사라진다", () => {
    const game = new Game();
    game.tank.algaeGrid.fill(70);
    game.update(0.016);
    expect(game.algaeHintVisible).toBe(true);
    game.wipe(100, 300, 800, 300);
    game.update(0.016);
    expect(game.algaeHintVisible).toBe(false);
  });
});
