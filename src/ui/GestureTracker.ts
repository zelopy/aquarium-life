import { BALANCE } from "../game/balance";

export interface GestureHandlers {
  onClick(x: number, y: number): void;
  onDrag(x0: number, y0: number, x1: number, y1: number): void;
}

export type ToLogical = (cx: number, cy: number) => { x: number; y: number };

interface Active {
  id: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  dragging: boolean;
}

/**
 * 누름~뗌을 클릭과 끌기로 나눈다. 처음 누른 포인터 하나만 따른다.
 * 입력 좌표는 화면(client, CSS px)이며 임계값도 화면 px 기준이다.
 * 핸들러에는 toLogical로 바꾼 논리 좌표를 넘긴다.
 */
export class GestureTracker {
  private active: Active | null = null;

  constructor(
    private readonly handlers: GestureHandlers,
    private readonly toLogical: ToLogical = (x, y) => ({ x, y }),
    private readonly thresholdPx: number = BALANCE.water.dragThresholdPx,
  ) {}

  /** 추적을 시작했으면 true. 같은 id가 다시 눌리면(뗌을 놓친 경우) 새 제스처로 초기화한다. */
  down(id: number, x: number, y: number): boolean {
    if (this.active && this.active.id !== id) return false;
    this.active = { id, startX: x, startY: y, lastX: x, lastY: y, dragging: false };
    return true;
  }

  move(id: number, x: number, y: number): void {
    const a = this.active;
    if (!a || a.id !== id) return;
    if (!a.dragging) {
      if (Math.hypot(x - a.startX, y - a.startY) <= this.thresholdPx) return;
      a.dragging = true;
    }
    const p0 = this.toLogical(a.lastX, a.lastY);
    const p1 = this.toLogical(x, y);
    this.handlers.onDrag(p0.x, p0.y, p1.x, p1.y);
    a.lastX = x;
    a.lastY = y;
  }

  up(id: number, x: number, y: number): void {
    const a = this.active;
    if (!a || a.id !== id) return;
    if (x !== a.lastX || y !== a.lastY) this.move(id, x, y);
    this.active = null;
    // 클릭 위치는 누른 지점
    if (!a.dragging) {
      const p = this.toLogical(a.startX, a.startY);
      this.handlers.onClick(p.x, p.y);
    }
  }

  cancel(id: number): void {
    if (this.active?.id === id) this.active = null;
  }
}
