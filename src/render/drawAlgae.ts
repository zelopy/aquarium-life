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

/** 같은 칸에 이 시간(초) 안에 또 반짝임을 만들지 않는다 */
export const SPARKLE_DEDUPE_AGE = 0.15;
/** 반짝임 위치 흔들림: 칸 크기의 ±이 비율 */
const SPARKLE_OFFSET = 1 / 3;

export interface Sparkle {
  /** 그려지는 위치 (칸 중심에서 흔들린 값) */
  x: number;
  y: number;
  /** 흔들리기 전 칸 중심 (중복 판단용) */
  cx: number;
  cy: number;
  /** 크기 배율 (0.7~1.3) */
  size: number;
  /** 회전 (라디안) */
  rot: number;
  /** 생긴 뒤 지난 시간 (초) */
  age: number;
}

/** 칸 중심 목록에서 반짝임을 만든다. 최근에 같은 칸에 생긴 것이 있으면 건너뛴다. */
export function makeSparkles(
  points: readonly { x: number; y: number }[],
  existing: readonly Sparkle[],
  cellW: number,
  cellH: number,
  rnd: () => number = Math.random,
): Sparkle[] {
  const out: Sparkle[] = [];
  for (const p of points) {
    const dup = existing.some(
      (s) => s.age < SPARKLE_DEDUPE_AGE && Math.abs(s.cx - p.x) < 1 && Math.abs(s.cy - p.y) < 1,
    );
    if (dup) continue;
    out.push({
      x: p.x + (rnd() * 2 - 1) * SPARKLE_OFFSET * cellW,
      y: p.y + (rnd() * 2 - 1) * SPARKLE_OFFSET * cellH,
      cx: p.x,
      cy: p.y,
      size: 0.7 + rnd() * 0.6,
      rot: rnd() * Math.PI,
      age: 0,
    });
  }
  return out;
}

// 부드러운 초록 방울 하나를 한 번만 미리 그려 두고, 칸마다 알파만 바꿔 찍는다.
let stampCache: { radius: number; canvas: HTMLCanvasElement } | null = null;

function getStamp(radius: number): HTMLCanvasElement {
  const r = Math.max(1, Math.ceil(radius));
  if (stampCache?.radius === r) return stampCache.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = r * 2;
  const c = canvas.getContext("2d");
  if (c) {
    const grad = c.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, `rgba(${ALGAE_RGB}, 1)`);
    grad.addColorStop(1, `rgba(${ALGAE_RGB}, 0)`);
    c.fillStyle = grad;
    c.fillRect(0, 0, r * 2, r * 2);
  }
  stampCache = { radius: r, canvas };
  return canvas;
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
  const stamp = getStamp(radius);
  const prevAlpha = ctx.globalAlpha;
  for (let row = 0; row < tank.algaeRows; row++) {
    for (let col = 0; col < tank.algaeCols; col++) {
      const i = row * tank.algaeCols + col;
      const value = tank.algaeGrid[i];
      if (value < ALGAE_MIN_VALUE) continue;
      const c = tank.algaeCellCenter(col, row);
      const x = c.x + jitter[i * 2];
      const y = c.y + jitter[i * 2 + 1];
      ctx.globalAlpha = (value / 100) * ALGAE_MAX_ALPHA;
      ctx.drawImage(stamp, x - radius, y - radius, radius * 2, radius * 2);
    }
  }
  ctx.globalAlpha = prevAlpha;
}

/** 닦은 자리의 반짝임: 흰 4갈래 별이 커지며 투명해진다. */
export function drawSparkles(ctx: CanvasRenderingContext2D, sparkles: readonly Sparkle[]): void {
  if (sparkles.length === 0) return;
  ctx.save();
  ctx.fillStyle = "#ffffff";
  for (const s of sparkles) {
    const t = Math.min(1, s.age / SPARKLE_LIFE);
    const r = (SPARKLE_MIN_RADIUS + SPARKLE_GROW * t) * s.size;
    const inner = r * 0.3;
    ctx.globalAlpha = 1 - t;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const rr = k % 2 === 0 ? r : inner;
      const ang = s.rot + (k * Math.PI) / 4;
      const px = s.x + Math.cos(ang) * rr;
      const py = s.y + Math.sin(ang) * rr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
