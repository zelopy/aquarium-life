/** 시드 고정 난수 — 같은 시드면 항상 같은 배치가 나온다. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}
