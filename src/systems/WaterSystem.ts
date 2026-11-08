// 수질·이끼 변화
import type { Fish } from "../entities/Fish";
import type { Food } from "../entities/Food";
import { BALANCE } from "../game/balance";
import { gameHours } from "../game/Clock";
import type { Tank } from "../game/Tank";

/** 수질·이끼 게이지의 최댓값 */
const GAUGE_MAX = 100;

export class WaterSystem {
  update(dt: number, tank: Tank, fishes: readonly Fish[], foods: readonly Food[]): void {
    const hours = gameHours(dt);
    const w = BALANCE.water;

    // 수질: 물고기 수와 바닥에 가라앉은 먹이 수에 비례해 줄어든다
    const settled = foods.filter((f) => f.state === "settled").length;
    const decay =
      (fishes.length * w.qualityDecayPerFishPerGameHour +
        settled * w.qualityDecayPerSettledFoodPerGameHour) *
      hours;
    tank.waterQuality = Math.max(0, tank.waterQuality - decay);

    // 이끼: 칸마다 배율을 곱해 자라고 100에서 멈춘다
    const growth = (w.algaeGrowthPerGameDay / 24) * hours;
    const { algaeGrid, algaeGrowth } = tank;
    for (let i = 0; i < algaeGrid.length; i++) {
      algaeGrid[i] = Math.min(GAUGE_MAX, algaeGrid[i] + growth * algaeGrowth[i]);
    }
  }
}

/** 닦기 안내 상태. armed는 "다음에 켜질 수 있는 상태"인지 */
export interface AlgaeHintState {
  visible: boolean;
  armed: boolean;
}

export const INITIAL_ALGAE_HINT: AlgaeHintState = { visible: false, armed: true };

/**
 * 닦기 안내의 다음 상태.
 * - 이끼 평균이 켜짐 기준 이상이면 (재무장된 경우에만) 켠다.
 * - 안내는 닦기를 시작했을 때만 꺼지고, 이후 이끼가 재무장 기준 아래로 내려가야 다시 켤 수 있다.
 */
export function nextAlgaeHint(
  state: AlgaeHintState,
  algae: number,
  wipingStarted: boolean,
): AlgaeHintState {
  const { algaeHintShowAt, algaeHintRearmBelow } = BALANCE.water;
  if (state.visible) {
    return wipingStarted ? { visible: false, armed: false } : { visible: true, armed: false };
  }
  if (state.armed) {
    return algae >= algaeHintShowAt ? { visible: true, armed: false } : { visible: false, armed: true };
  }
  return { visible: false, armed: algae < algaeHintRearmBelow };
}
