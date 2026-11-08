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
});
