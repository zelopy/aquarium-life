import { describe, expect, it } from "vitest";
import { Tank } from "./Tank";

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

describe("Tank.isFeedingZone", () => {
  it("수면 아래 60px 직전까지만 먹이 영역이다", () => {
    const tank = new Tank();
    expect(tank.isFeedingZone(tank.surfaceY + 59)).toBe(true);
    expect(tank.isFeedingZone(tank.surfaceY + 60)).toBe(false);
  });
});
