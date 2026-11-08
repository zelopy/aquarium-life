import { Clock } from "./Clock";
import { Tank } from "./Tank";
import { BALANCE } from "./balance";
import { Fish } from "../entities/Fish";
import { Food } from "../entities/Food";
import { FeedingSystem } from "../systems/FeedingSystem";
import { WaterSystem, INITIAL_ALGAE_HINT, nextAlgaeHint } from "../systems/WaterSystem";
import type { AlgaeHintState } from "../systems/WaterSystem";
import { SPECIES, rollVariant } from "../entities/species";
import type { VariantConfig } from "../entities/species";

/** 수질 게이지의 최댓값 */
const GAUGE_MAX = 100;

export interface GameOptions {
  /** 개발용: 구피의 모든 변이를 한 마리씩 풀어 놓는다. */
  showcase?: boolean;
}

/** 전체 게임 상태와 시간 흐름 */
export class Game {
  readonly clock = new Clock();
  readonly tank = new Tank();
  readonly fishes: Fish[] = [];
  readonly foods: Food[] = [];
  private readonly feeding = new FeedingSystem();
  private readonly water = new WaterSystem();
  private algaeHint: AlgaeHintState = { ...INITIAL_ALGAE_HINT };
  private wipedSinceLastUpdate = false;
  /** 물갈이 기록: 기록된 날짜가 오늘과 다르면 0회 사용으로 본다 */
  private waterChangeLog = { day: 1, used: 0 };
  /** 연출용 누적 현실 시간(초) */
  elapsed = 0;

  constructor(options: GameOptions = {}) {
    const guppy = SPECIES.guppy;
    const variants = options.showcase
      ? guppy.variants
      : Array.from({ length: BALANCE.startGuppyCount }, () => rollVariant(guppy));
    for (const variant of variants) this.addGuppy(variant);
  }

  private addGuppy(variant: VariantConfig): void {
    const t = this.tank;
    const range = t.zoneRange("middle");
    const x = t.wallMargin + 40 + Math.random() * (t.width - t.wallMargin * 2 - 80);
    const y = range.top + Math.random() * (range.bottom - range.top);
    this.fishes.push(new Fish(SPECIES.guppy, variant, variant.name, x, y));
  }

  /** 수면 x 위치에 먹이 한 꼬집을 뿌린다. 최대 개수를 넘으면 오래된 것부터 지운다. */
  dropFood(x: number): void {
    const t = this.tank;
    const { flakesPerPinch, pinchSpreadPx, maxFlakes } = BALANCE.feeding;
    for (let i = 0; i < flakesPerPinch; i++) {
      const fx = x + (Math.random() * 2 - 1) * pinchSpreadPx;
      const clamped = Math.min(t.width - t.wallMargin, Math.max(t.wallMargin, fx));
      this.foods.push(new Food(clamped, t.surfaceY));
    }
    // 바닥에 가라앉은 것부터, 그다음 떠 있는 것 순으로 오래된 것을 지운다
    for (const state of ["settled", "sinking"] as const) {
      for (let i = 0; i < this.foods.length && this.foods.length > maxFlakes; ) {
        if (this.foods[i].state === state) this.foods.splice(i, 1);
        else i++;
      }
    }
  }

  /** 오늘 남은 물갈이 횟수 */
  get waterChangesLeft(): number {
    const used = this.waterChangeLog.day === this.clock.day ? this.waterChangeLog.used : 0;
    return Math.max(0, BALANCE.water.waterChangesPerDay - used);
  }

  /** 닦기 안내가 보이는 중인지 */
  get algaeHintVisible(): boolean {
    return this.algaeHint.visible;
  }

  /** 물갈이. 오늘 횟수가 남았으면 수질을 올리고 true */
  changeWater(): boolean {
    if (this.waterChangesLeft <= 0) return false;
    const used = this.waterChangeLog.day === this.clock.day ? this.waterChangeLog.used : 0;
    this.waterChangeLog = { day: this.clock.day, used: used + 1 };
    this.tank.waterQuality = Math.min(GAUGE_MAX, this.tank.waterQuality + BALANCE.water.waterChangeAmount);
    return true;
  }

  /** 선분(x0,y0)-(x1,y1)을 따라 유리를 닦는다. 실제로 줄어든 칸의 중심을 돌려준다. */
  wipe(x0: number, y0: number, x1: number, y1: number): { x: number; y: number }[] {
    const length = Math.hypot(x1 - x0, y1 - y0);
    if (length === 0) return [];
    this.wipedSinceLastUpdate = true;
    const t = this.tank;
    const { wipeRadiusPx: radius, wipePerPx } = BALANCE.water;
    const { w: cw, h: ch } = t.algaeCellSize;
    const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));
    const colFrom = clamp(Math.floor((Math.min(x0, x1) - radius) / cw), t.algaeCols - 1);
    const colTo = clamp(Math.floor((Math.max(x0, x1) + radius) / cw), t.algaeCols - 1);
    const rowFrom = clamp(Math.floor((Math.min(y0, y1) - radius - t.surfaceY) / ch), t.algaeRows - 1);
    const rowTo = clamp(Math.floor((Math.max(y0, y1) + radius - t.surfaceY) / ch), t.algaeRows - 1);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const wiped: { x: number; y: number }[] = [];
    for (let row = rowFrom; row <= rowTo; row++) {
      for (let col = colFrom; col <= colTo; col++) {
        const i = row * t.algaeCols + col;
        if (t.algaeGrid[i] <= 0) continue;
        const c = t.algaeCellCenter(col, row);
        const u = clamp(((c.x - x0) * dx + (c.y - y0) * dy) / (length * length), 1);
        if (Math.hypot(c.x - (x0 + u * dx), c.y - (y0 + u * dy)) > radius) continue;
        t.algaeGrid[i] = Math.max(0, t.algaeGrid[i] - wipePerPx * length);
        wiped.push(c);
      }
    }
    return wiped;
  }

  update(dt: number): void {
    this.elapsed += dt;
    this.clock.update(dt);
    for (const food of this.foods) food.update(dt, this.tank);
    for (let i = this.foods.length - 1; i >= 0; i--) {
      if (this.foods[i].expired) this.foods.splice(i, 1);
    }
    this.feeding.update(dt, this.fishes, this.foods, this.tank);
    this.water.update(dt, this.tank, this.fishes, this.foods);
    this.algaeHint = nextAlgaeHint(this.algaeHint, this.tank.algae, this.wipedSinceLastUpdate);
    this.wipedSinceLastUpdate = false;
    for (const fish of this.fishes) fish.update(dt, this.tank);
  }
}
