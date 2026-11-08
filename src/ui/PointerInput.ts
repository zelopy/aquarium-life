import { GestureTracker, type GestureHandlers, type ToLogical } from "./GestureTracker";

/** 캔버스의 포인터 이벤트를 클릭/끌기로 바꿔 논리 좌표로 전달한다. 끌기 판정은 화면(CSS) px 기준. */
export class PointerInput {
  private readonly tracker: GestureTracker;

  constructor(canvas: HTMLCanvasElement, toLogical: ToLogical, handlers: GestureHandlers) {
    this.tracker = new GestureTracker(handlers, toLogical);

    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      if (this.tracker.down(e.pointerId, e.clientX, e.clientY)) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // 캡처에 실패해도 캔버스 안에서는 계속 동작한다
        }
      }
    });
    canvas.addEventListener("pointermove", (e) => {
      this.tracker.move(e.pointerId, e.clientX, e.clientY);
    });
    canvas.addEventListener("pointerup", (e) => {
      this.tracker.up(e.pointerId, e.clientX, e.clientY);
    });
    canvas.addEventListener("pointercancel", (e) => this.tracker.cancel(e.pointerId));
    // 뗌/취소 없이 캡처를 잃어도 입력이 멈추지 않게 한다
    canvas.addEventListener("lostpointercapture", (e) => this.tracker.cancel(e.pointerId));
  }
}
