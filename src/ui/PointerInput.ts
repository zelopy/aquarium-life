import { GestureTracker, type GestureHandlers } from "./GestureTracker";

/** 캔버스의 포인터 이벤트를 논리 좌표의 클릭/끌기로 바꿔 전달한다. */
export class PointerInput {
  private readonly tracker: GestureTracker;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly toLogical: (cx: number, cy: number) => { x: number; y: number },
    handlers: GestureHandlers,
  ) {
    this.tracker = new GestureTracker(handlers);

    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const { x, y } = this.toLogical(e.clientX, e.clientY);
      if (this.tracker.down(e.pointerId, x, y)) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      const { x, y } = this.toLogical(e.clientX, e.clientY);
      this.tracker.move(e.pointerId, x, y);
    });
    canvas.addEventListener("pointerup", (e) => {
      const { x, y } = this.toLogical(e.clientX, e.clientY);
      this.tracker.up(e.pointerId, x, y);
    });
    canvas.addEventListener("pointercancel", (e) => this.tracker.cancel(e.pointerId));
  }
}
