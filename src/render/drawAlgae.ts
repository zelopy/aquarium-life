import type { Tank } from "../game/Tank";
import { BALANCE } from "../game/balance";
import { seeded } from "../game/random";

/** 유리에 낀 이끼와 닦을 때 나오는 반짝임 (순수 시각 상수, 게임 밸런스 아님) */
const ALGAE_RGB = "70, 140, 60";
const ALGAE_MAX_ALPHA = 0.55;
/** 이 값 미만인 칸은 그리지 않는다 */
const ALGAE_MIN_VALUE = 5;
/** 번짐 반지름 = max(칸 너비, 칸 높이) × 이 값 */
const ALGAE_RADIUS_FACTOR = 0.9;
/** 칸 중심 흔들림: 칸 크기의 ±이 비율 */
const ALGAE_JITTER = 0.25;

export const SPARKLE_LIFE = 0.4;
export const MAX_SPARKLES = 60;
const SPARKLE_MIN_RADIUS = 2;
const SPARKLE_GROW = 7;

export interface Sparkle {
  x: number;
  y: number;
  /** 생긴 뒤 지난 시간 (초) */
  age: number;
}

// 칸마다 고정된 중심 흔들림 (격자 무늬가 티 나지 않도록). 그리드 크기가 같으면 재사용한다.
let jitterCache: { key: string; offsets: Float32Array } | null = null;

function getJitter(cols: number, rows: number, w: number, h: number): Float32Array {
  const key = `${cols}x${rows}:${w}x${h}`;
  if (jitterCache?.key === key) return jitterCache.offsets;
  const rnd = seeded(BALANCE.water.algaeSeed + 1);
  const offsets = new Float32Array(cols * rows * 2);
  for (let i = 0; i < cols * rows; i++) {
    offsets[i * 2] = (rnd() * 2 - 1) * ALGAE_JITTER * w;
    offsets[i * 2 + 1] = (rnd() * 2 - 1) * ALGAE_JITTER * h;
  }
  jitterCache = { key, offsets };
  return offsets;
}

export function drawAlgae(ctx: CanvasRenderingContext2D, tank: Tank): void {
  const { w, h } = tank.algaeCellSize;
  const radius = Math.max(w, h) * ALGAE_RADIUS_FACTOR;
  const jitter = getJitter(tank.algaeCols, tank.algaeRows, w, h);
  ctx.save();
  for (let row = 0; row < tank.algaeRows; row++) {
    for (let col = 0; col < tank.algaeCols; col++) {
      const i = row * tank.algaeCols + col;
      const value = tank.algaeGrid[i];
      if (value < ALGAE_MIN_VALUE) continue;
      const c = tank.algaeCellCenter(col, row);
      const x = c.x + jitter[i * 2];
      const y = c.y + jitter[i * 2 + 1];
      const a = (value / 100) * ALGAE_MAX_ALPHA;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
      grad.addColorStop(0, `rgba(${ALGAE_RGB}, ${a})`);
      grad.addColorStop(1, `rgba(${ALGAE_RGB}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  }
  ctx.restore();
}

/** 닦은 자리의 반짝임: 흰 점과 십자가 커지며 투명해진다. */
export function drawSparkles(ctx: CanvasRenderingContext2D, sparkles: readonly Sparkle[]): void {
  if (sparkles.length === 0) return;
  ctx.save();
  ctx.lineCap = "round";
  for (const s of sparkles) {
    const t = Math.min(1, s.age / SPARKLE_LIFE);
    const r = SPARKLE_MIN_RADIUS + SPARKLE_GROW * t;
    const alpha = 1 - t;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x - r, s.y);
    ctx.lineTo(s.x + r, s.y);
    ctx.moveTo(s.x, s.y - r);
    ctx.lineTo(s.x, s.y + r);
    ctx.stroke();
  }
  ctx.restore();
}
