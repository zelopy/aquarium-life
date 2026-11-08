// 게이지 색 단계 (좋을수록 값이 큼)
export type GaugeLevel = 'good' | 'warn' | 'bad';

const GOOD_AT = 70;
const WARN_AT = 40;

export function gaugeLevel(goodness: number): GaugeLevel {
  if (goodness >= GOOD_AT) return 'good';
  if (goodness >= WARN_AT) return 'warn';
  return 'bad';
}
