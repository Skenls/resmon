/** A point on a trace. A null y breaks the line (pause, dropped connection). */
export interface Pt {
  x: number;
  y: number | null;
}

/** Share of the window left free to the right of the newest reading, so the pen tip is not clipped. */
const RIGHT_MARGIN = 0.012;

export function xBounds(windowSec: number): { min: number; max: number } {
  return { min: -windowSec, max: windowSec * RIGHT_MARGIN };
}

export function relToFrac(rel: number, b: { min: number; max: number }): number {
  return (rel - b.min) / (b.max - b.min);
}

/** Median gap between readings, in seconds. */
export function typicalInterval(xs: number[]): number {
  if (xs.length < 2) return 1;
  const gaps: number[] = [];
  for (let i = 1; i < xs.length; i++) gaps.push(xs[i] - xs[i - 1]);
  gaps.sort((a, b) => a - b);
  return Math.max(gaps[Math.floor(gaps.length / 2)], 0.1);
}

/** Pair times with values and insert a break wherever readings are missing. */
export function toPoints(xs: number[], ys: number[], gap: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < xs.length; i++) {
    if (i > 0 && xs[i] - xs[i - 1] > gap) {
      out.push({ x: (xs[i] + xs[i - 1]) / 2, y: null });
    }
    out.push({ x: xs[i], y: ys[i] });
  }
  return out;
}

/** Index of the reading closest to `rel`, or null if none is within `tol` seconds. */
export function nearestIndex(xs: number[], rel: number, tol: number): number | null {
  if (xs.length === 0) return null;
  let lo = 0;
  let hi = xs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] < rel) lo = mid + 1;
    else hi = mid;
  }
  let best = lo;
  if (lo > 0 && Math.abs(xs[lo - 1] - rel) <= Math.abs(xs[lo] - rel)) best = lo - 1;
  return Math.abs(xs[best] - rel) <= tol ? best : null;
}

/** Round up to 1, 2 or 5 times a power of ten, with 15% headroom and a minimum. */
export function niceCeil(value: number, floor: number): number {
  const x = Math.max(value * 1.15, floor);
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  const n = x / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return m * p;
}
