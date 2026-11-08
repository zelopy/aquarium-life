import { BALANCE, VIEW } from "./balance";
import { seeded } from "./random";
import type { Zone } from "../entities/species/types";

export interface VerticalRange {
  top: number;
  bottom: number;
}

/** 어항: 크기와 수질·수온·이끼 상태 */
export class Tank {
  readonly width = VIEW.width;
  readonly height = VIEW.height;
  readonly surfaceY = VIEW.surfaceY;
  readonly floorY = VIEW.height - VIEW.sandHeight;
  /** 물고기가 유리벽에 붙지 않도록 두는 여백 */
  readonly wallMargin = 30;

  waterQuality = 100;
  temperature = 25;

  /** 유리 이끼 칸 (0~100). 인덱스 = row * algaeCols + col */
  readonly algaeCols = BALANCE.water.algaeCols;
  readonly algaeRows = BALANCE.water.algaeRows;
  readonly algaeGrid = new Float32Array(this.algaeCols * this.algaeRows);
  /** 칸마다 이끼가 자라는 속도 배율 (평균 1, 항상 같은 배치) */
  readonly algaeGrowth = this.makeAlgaeGrowth();
  /** 칸 하나의 크기(px). 칸은 수면부터 어항 아래 끝까지 덮는다 */
  readonly algaeCellSize = {
    w: this.width / this.algaeCols,
    h: (this.height - this.surfaceY) / this.algaeRows,
  };

  /** 이끼 정도: 칸 평균 (0~100) */
  get algae(): number {
    let sum = 0;
    for (const v of this.algaeGrid) sum += v;
    return sum / this.algaeGrid.length;
  }

  /** 칸 중심의 어항 좌표 */
  algaeCellCenter(col: number, row: number): { x: number; y: number } {
    return {
      x: (col + 0.5) * this.algaeCellSize.w,
      y: this.surfaceY + (row + 0.5) * this.algaeCellSize.h,
    };
  }

  private makeAlgaeGrowth(): Float32Array {
    const { algaeSeed, algaeGrowthMultiplierMin: min, algaeGrowthMultiplierMax: max } = BALANCE.water;
    const rnd = seeded(algaeSeed);
    const raw = Float32Array.from({ length: this.algaeGrid.length }, () => min + (max - min) * rnd());
    const mean = raw.reduce((s, v) => s + v, 0) / raw.length;
    return raw.map((v) => Math.min(max, Math.max(min, v / mean)));
  }

  /** 이 높이를 눌렀을 때 먹이를 주는 영역인지 */
  isFeedingZone(y: number): boolean {
    return y < this.surfaceY + BALANCE.feeding.feedingZoneDepthPx;
  }

  /** 서식 위치(zone)에 해당하는 세로 범위 */
  zoneRange(zone: Zone): VerticalRange {
    const water = this.floorY - this.surfaceY;
    const at = (ratio: number) => this.surfaceY + water * ratio;
    switch (zone) {
      case "top":
        return { top: at(0.08), bottom: at(0.35) };
      case "middle":
        return { top: at(0.25), bottom: at(0.7) };
      case "bottom":
        return { top: at(0.82), bottom: at(0.95) };
      case "glass":
        return { top: at(0.1), bottom: at(0.95) };
    }
  }
}
