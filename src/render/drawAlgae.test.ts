import { describe, it, expect } from "vitest";
import { makeSparkles } from "./drawAlgae";

describe("makeSparkles", () => {
  it("칸 중심에서 ±1/3 칸 이내로 흔들린다", () => {
    const [s] = makeSparkles([{ x: 100, y: 100 }], [], 30, 30, () => 1);
    expect(s.x).toBeCloseTo(110);
    expect(s.y).toBeCloseTo(110);
  });

  it("같은 칸에 0.15초 안에 만든 반짝임이 있으면 건너뛴다", () => {
    const first = makeSparkles([{ x: 100, y: 100 }], [], 30, 30);
    expect(makeSparkles([{ x: 100, y: 100 }], first, 30, 30)).toEqual([]);
    first[0].age = 0.2;
    expect(makeSparkles([{ x: 100, y: 100 }], first, 30, 30)).toHaveLength(1);
  });
});
