// 밸런스 수치는 모두 여기에서 조정한다. (docs/design.md 4.3)

export const BALANCE = {
  /** 게임 1일에 해당하는 현실 시간(초). 게임 1일 = 현실 5분 */
  realSecondsPerGameDay: 300,
  /** 시작 시각 (게임 시) */
  startHour: 8,
  /** 낮 시작 / 밤 시작 (게임 시) */
  dayStartHour: 6,
  nightStartHour: 19,
  /** 시작할 때 받는 구피 수 (기획서 2장). 변이는 마리마다 따로 뽑는다 */
  startGuppyCount: 2,
  /** 변이 등급별 등장 가중치 (상점·초기 지급 시) */
  variantRarityWeights: { normal: 70, rare: 25, unique: 5 },
  /** 먹이 주기 (수면 플레이크) */
  feeding: {
    /** 포만감이 게임 1시간마다 줄어드는 양 (24게임시에 100 -> 0) */
    fullnessDecayPerGameHour: 100 / 24,
    /** 새로 태어나거나 시작할 때의 포만감 */
    startFullness: 60,
    /** 한 번 뿌릴 때 떨어지는 플레이크 수 */
    flakesPerPinch: 4,
    /** 플레이크가 퍼지는 가로 범위 (px) */
    pinchSpreadPx: 20,
    /** 플레이크 하나를 먹으면 늘어나는 포만감 */
    fullnessPerFlake: 8,
    /** 이 포만감 이상이면 더 먹지 않는다 */
    fullThreshold: 90,
    /** 플레이크가 가라앉는 속도 (cm/초) */
    flakeSinkCm: 1.5,
    /** 바닥에 닿은 플레이크가 사라지기까지 시간 (게임 시) */
    settledLifeGameHours: 6,
    /** 어항 안 플레이크 최대 개수 */
    maxFlakes: 40,
    /** 먹이를 쫓을 때 평소 속도에 곱하는 배율 */
    chaseSpeedFactor: 1.3,
    /** 먹이를 쫓을 때 감속을 시작하는 거리 (px). 평소(60)보다 짧아야 가라앉는 먹이를 따라잡는다 */
    chaseArriveRadiusPx: 20,
    /** 입이 이 거리(px) 안에 들면 먹는다 */
    eatRadiusPx: 8,
    /** 수면 아래 이 깊이(px)까지 누르면 먹이를 준다 */
    feedingZoneDepthPx: 60,
  },
  /** 수질·이끼·물갈이·유리 닦기 */
  water: {
    /** 물고기 한 마리가 게임 1시간마다 깎는 수질 */
    qualityDecayPerFishPerGameHour: 0.5,
    /** 바닥에 가라앉은 먹이 하나가 게임 1시간마다 깎는 수질 */
    qualityDecayPerSettledFoodPerGameHour: 0.5,
    /** 물갈이 한 번에 오르는 수질 */
    waterChangeAmount: 30,
    /** 하루에 할 수 있는 물갈이 횟수 */
    waterChangesPerDay: 3,
    /** 이끼가 게임 1일에 자라는 양 (칸 기준, 0~100) */
    algaeGrowthPerGameDay: 40,
    /** 이끼 칸 개수 (가로 x 세로) */
    algaeCols: 24,
    algaeRows: 15,
    /** 칸마다 다른 이끼 자라는 속도 배율의 범위 (평균 1) */
    algaeGrowthMultiplierMin: 0.5,
    algaeGrowthMultiplierMax: 1.5,
    /** 자라는 속도 배율을 뽑는 난수 시드 (항상 같은 배치) */
    algaeSeed: 20261106,
    /** 유리를 닦는 반경 (px) */
    wipeRadiusPx: 30,
    /** 닦는 길이 1px 당 지워지는 이끼 양 */
    wipePerPx: 1.5,
    /** 이끼 평균이 이 값 이상이면 닦기 안내를 보여준다 */
    algaeHintShowAt: 60,
    /** 이끼 평균이 이 값 아래로 내려가면 안내를 다시 보여줄 수 있다 */
    algaeHintRearmBelow: 40,
    /** 누른 채 이 거리 이상 움직이면 드래그(닦기)로 본다. 화면(CSS) px 기준 */
    dragThresholdPx: 10,
  },
} as const;

/** 화면 표현 관련 수치 */
export const VIEW = {
  /** 논리 해상도 (캔버스는 이 비율을 유지하며 화면에 맞춰 확대) */
  width: 960,
  height: 600,
  /** 1cm 당 픽셀 수. 물고기 크기 계산에 사용 */
  pxPerCm: 11,
  /** 수면 위치 (위쪽 공기층 높이) */
  surfaceY: 48,
  /** 바닥 모래 두께 */
  sandHeight: 70,
} as const;
