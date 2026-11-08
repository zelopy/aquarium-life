import { describe, it, expect } from "vitest";
import { GestureTracker } from "./GestureTracker";

function setup() {
  const clicks: number[][] = [];
  const drags: number[][] = [];
  const tracker = new GestureTracker({
    onClick: (x, y) => clicks.push([x, y]),
    onDrag: (x0, y0, x1, y1) => drags.push([x0, y0, x1, y1]),
  });
  return { clicks, drags, tracker };
}

describe("GestureTracker", () => {
  it("10px 이내에서 떼면 클릭", () => {
    const { clicks, drags, tracker } = setup();
    tracker.down(1, 100, 100);
    tracker.move(1, 106, 107);
    tracker.up(1, 106, 107);
    expect(clicks).toEqual([[100, 100]]);
    expect(drags).toEqual([]);
  });

  it("정확히 10px 움직여도 클릭", () => {
    const { clicks, drags, tracker } = setup();
    tracker.down(1, 100, 100);
    tracker.move(1, 110, 100);
    tracker.up(1, 110, 100);
    expect(clicks).toEqual([[100, 100]]);
    expect(drags).toEqual([]);
  });

  it("10px 넘게 움직이면 클릭 없이 끌기, 첫 선분은 시작점부터", () => {
    const { clicks, drags, tracker } = setup();
    tracker.down(1, 100, 100);
    tracker.move(1, 115, 100);
    tracker.move(1, 130, 100);
    tracker.up(1, 130, 100);
    expect(drags).toEqual([
      [100, 100, 115, 100],
      [115, 100, 130, 100],
    ]);
    expect(clicks).toEqual([]);
  });

  it("처음 누른 포인터만 따른다", () => {
    const { clicks, drags, tracker } = setup();
    expect(tracker.down(1, 100, 100)).toBe(true);
    expect(tracker.down(2, 300, 300)).toBe(false);
    tracker.move(2, 500, 500);
    tracker.up(2, 500, 500);
    tracker.move(1, 120, 100);
    expect(drags).toEqual([[100, 100, 120, 100]]);
    tracker.up(1, 120, 100);
    expect(clicks).toEqual([]);
  });

  it("취소하면 아무 콜백도 부르지 않고 다음 누름을 받는다", () => {
    const { clicks, drags, tracker } = setup();
    tracker.down(1, 100, 100);
    tracker.cancel(1);
    tracker.up(1, 100, 100);
    expect(clicks).toEqual([]);
    expect(drags).toEqual([]);
    expect(tracker.down(2, 50, 50)).toBe(true);
  });

  it("뗀 뒤에는 move를 무시한다", () => {
    const { clicks, drags, tracker } = setup();
    tracker.down(1, 100, 100);
    tracker.up(1, 100, 100);
    tracker.move(1, 200, 200);
    expect(clicks).toEqual([[100, 100]]);
    expect(drags).toEqual([]);
  });

  it("같은 포인터가 다시 누르면 새 제스처로 시작한다", () => {
    const { clicks, drags, tracker } = setup();
    tracker.down(1, 100, 100);
    tracker.move(1, 150, 100);
    expect(tracker.down(1, 300, 300)).toBe(true);
    tracker.up(1, 300, 300);
    expect(clicks).toEqual([[300, 300]]);
    expect(drags).toEqual([[100, 100, 150, 100]]);
  });

  it("화면 px 기준: 축소(0.36)된 캔버스에서도 6px 흔들림은 클릭, 12px 이동은 끌기", () => {
    const scale = 0.36;
    const clicks: number[][] = [];
    const drags: number[][] = [];
    const make = () =>
      new GestureTracker(
        { onClick: (x, y) => clicks.push([x, y]), onDrag: (a, b, c, d) => drags.push([a, b, c, d]) },
        (cx, cy) => ({ x: cx / scale, y: cy / scale }),
      );

    const t1 = make();
    t1.down(1, 36, 36);
    t1.move(1, 42, 36); // 6 CSS px = 논리 약 16.7px
    t1.up(1, 42, 36);
    expect(clicks).toEqual([[100, 100]]);
    expect(drags).toEqual([]);

    const t2 = make();
    t2.down(1, 36, 36);
    t2.move(1, 48, 36); // 12 CSS px
    t2.up(1, 48, 36);
    expect(clicks).toHaveLength(1);
    expect(drags).toHaveLength(1);
    expect(drags[0][0]).toBeCloseTo(100);
    expect(drags[0][2]).toBeCloseTo(48 / scale);
  });
});
