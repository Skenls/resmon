import type { Chart, Plugin } from 'chart.js';
import type { Palette } from '../hooks/useTheme';
import { nearestIndex } from '../lib/series';

/**
 * Everything the plugin needs to paint one strip. The strip component rewrites
 * this object on each render; the plugin reads it at draw time, so the chart
 * never has to be rebuilt when the theme, window or hover position changes.
 */
export interface Paint {
  palette: Palette;
  /** Pen colour for this strip (both traces share a hue). */
  pen: string;
  /** Seconds relative to the newest reading, oldest first. */
  xs: number[];
  series: [number[], number[]];
  xMin: number;
  xMax: number;
  /** Seconds between the heavier vertical lines. */
  step: number;
  yMax: number;
  axis: { top: string; mid: string };
  /** False when paused or disconnected: the pen tip is drawn as a ring. */
  live: boolean;
  /** How far, in seconds, the cursor may be from a reading and still snap to it. */
  tol: number;
  hoverFrac: { current: number | null };
}

const FONT = '600 11px "Archivo Variable", system-ui, sans-serif';

function xPx(chart: Chart, p: Paint, t: number): number {
  const { left, right } = chart.chartArea;
  return left + ((t - p.xMin) / (p.xMax - p.xMin)) * (right - left);
}

function yPx(chart: Chart, p: Paint, v: number): number {
  const { top, bottom } = chart.chartArea;
  const f = Math.min(Math.max(v / p.yMax, 0), 1);
  return bottom - f * (bottom - top);
}

/** Chart paper: fine vertical lines between heavier ones, and quarter-height rules. */
function drawPaper(chart: Chart, p: Paint) {
  const { ctx, chartArea: a } = chart;
  const span = p.xMax - p.xMin;
  const stepPx = (p.step / span) * (a.right - a.left);
  const sub = stepPx / 5 >= 6 ? 5 : 1;
  const minor = p.step / sub;

  ctx.save();
  ctx.lineWidth = 1;

  ctx.strokeStyle = p.palette.grid;
  ctx.beginPath();
  if (sub > 1) {
    for (let k = Math.ceil(p.xMin / minor); k <= Math.floor(p.xMax / minor); k++) {
      if (k % sub === 0) continue;
      const x = Math.round(xPx(chart, p, k * minor)) + 0.5;
      ctx.moveTo(x, a.top);
      ctx.lineTo(x, a.bottom);
    }
  }
  for (const f of [0.25, 0.75]) {
    const y = Math.round(a.top + (a.bottom - a.top) * f) + 0.5;
    ctx.moveTo(a.left, y);
    ctx.lineTo(a.right, y);
  }
  ctx.stroke();

  ctx.strokeStyle = p.palette.gridMajor;
  ctx.beginPath();
  for (let k = Math.ceil(p.xMin / p.step); k <= Math.floor(p.xMax / p.step); k++) {
    const x = Math.round(xPx(chart, p, k * p.step)) + 0.5;
    ctx.moveTo(x, a.top);
    ctx.lineTo(x, a.bottom);
  }
  const mid = Math.round(a.top + (a.bottom - a.top) * 0.5) + 0.5;
  ctx.moveTo(a.left, mid);
  ctx.lineTo(a.right, mid);
  ctx.stroke();

  ctx.restore();
}

function drawScaleLabels(chart: Chart, p: Paint) {
  const { ctx, chartArea: a } = chart;
  ctx.save();
  ctx.font = FONT;
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.palette.sheet;
  ctx.fillStyle = p.palette.ink3;

  ctx.textBaseline = 'top';
