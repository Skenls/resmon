import React, {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Chart as ChartJS, Filler, LinearScale, LineElement, PointElement } from 'chart.js';
import type { ChartData, ChartOptions } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Pause, Play } from '@phosphor-icons/react';
import type { Snapshot } from '../types/metrics';
import type { Palette } from '../hooks/useTheme';
import { CHANNELS, WINDOWS, type ChannelDef } from '../lib/channels';
import { withAlpha } from '../lib/color';
import { cn } from '../lib/cn';
import { fmtAgo, fmtClock, MINUS } from '../lib/format';
import {
  nearestIndex,
  relToFrac,
  toPoints,
  typicalInterval,
  xBounds,
} from '../lib/series';
import { createRecorderPlugin, type Paint } from './recorderPlugin';
import { Segmented } from './ui';

ChartJS.register(LinearScale, PointElement, LineElement, Filler);

type Pair = [number[], number[]];

/* ---------------------------------------------------------------- */
/* One strip of paper with its two pen traces                        */
/* ---------------------------------------------------------------- */

interface PlotProps {
  def: ChannelDef;
  xs: number[];
  ys: Pair;
  palette: Palette;
  windowSec: number;
  step: number;
  tol: number;
  live: boolean;
  hoverFrac: number | null;
}

const Plot = memo(function Plot({
  def,
  xs,
  ys,
  palette,
  windowSec,
  step,
  tol,
  live,
  hoverFrac,
}: PlotProps) {
  const pen = palette[def.pen];
  const bounds = useMemo(() => xBounds(windowSec), [windowSec]);

  const peak = useMemo(() => {
    let m = 0;
    for (const arr of ys) for (const v of arr) if (v > m) m = v;
    return m;
  }, [ys]);
  const yMax = def.yMax(peak);
  const axis = def.axis(yMax);

  // The plugin is created once and reads the latest paint settings at draw time.
  const paint = useRef<Paint>(null as unknown as Paint);
  paint.current = {
    palette,
    pen,
    xs,
    series: ys,
    xMin: bounds.min,
    xMax: bounds.max,
    step,
    yMax,
    axis,
    live,
    tol,
    hoverFrac,
  };
  const plugin = useMemo(() => createRecorderPlugin(() => paint.current), []);

  const data = useMemo<ChartData<'line', ReturnType<typeof toPoints>>>(() => {
    const gap = Math.max(3, tol);
    return {
      datasets: [
        {
          label: `${def.id}-first`,
          data: toPoints(xs, ys[0], gap),
          borderColor: pen,
          backgroundColor: withAlpha(pen, 0.14),
          borderWidth: 2,
          fill: 'origin',
          pointRadius: 0,
          cubicInterpolationMode: 'monotone',
          spanGaps: false,
        },
        {
          label: `${def.id}-second`,
          data: toPoints(xs, ys[1], gap),
          borderColor: pen,
          borderWidth: 1.6,
          borderDash: [5, 4],
          pointRadius: 0,
          cubicInterpolationMode: 'monotone',
        },
      ],
    };
  }, [xs, ys, tol, pen]);

  const options = useMemo<ChartOptions<'line'>>(() => ({
    animation: false,
    maintainAspectRatio: false,
    events: [],
    parsing: false,
    layout: { autoPadding: false, padding: { top: 5, bottom: 5 } },
    scales: {
      x: { type: 'linear', display: false, ...bounds },
      y: { type: 'linear', display: false, min: 0, max: yMax },
    },
  }), [bounds, yMax]);
  const chart = useRef<ChartJS<'line', ReturnType<typeof toPoints>>>(null);
  useEffect(() => { chart.current?.draw(); }, [hoverFrac, live]);

  return (
    <div className="strip-edge relative h-24 min-w-0 rounded-[3px] bg-sheet sm:h-28">
      <Line ref={chart} data={data} options={options} plugins={[plugin]} aria-label={def.name} />
    </div>
  );
});

interface RecorderProps {
  history: Snapshot[];
  latest: Snapshot | null;
  windowSeconds: number;
  setWindowSeconds: (seconds: number) => void;
  isPaused: boolean;
  togglePause: () => void;
  isConnected: boolean;
  palette: Palette;
}

export function Recorder({
  history, latest, windowSeconds, setWindowSeconds, isPaused, togglePause, isConnected, palette,
}: RecorderProps) {
  const [cursor, setCursor] = useState<number | null>(null);
  const win = WINDOWS.find((w) => w.sec === windowSeconds) ?? WINDOWS[1];
  const bounds = xBounds(win.sec);
  const end = latest?.timestamp ?? 0;
  const { xs, traces, tol } = useMemo(() => {
    const xs = history.map((s) => s.timestamp - end);
    const traces = CHANNELS.map(({ series }) => series.map((line) => history.map(line.pick)) as Pair);
    return { xs, traces, tol: typicalInterval(xs) * 1.6 };
  }, [history, end]);

  const live = isConnected && !isPaused;
  const rel = cursor === null ? 0 : bounds.min + cursor * (bounds.max - bounds.min);
  const selected = nearestIndex(xs, rel, tol);
  const reading = selected === null ? null : history[selected];
  const status = isPaused ? 'Paused' : isConnected ? 'Live' : 'Disconnected';

  function scrub(e: React.KeyboardEvent) {
    if (e.key === 'Escape') return setCursor(null);
    if (!xs.length || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const i = nearestIndex(xs, rel, Infinity) ?? 0;
    const next = Math.max(0, Math.min(xs.length - 1, i + (e.key === 'ArrowLeft' ? -1 : 1)));
    setCursor(relToFrac(xs[next], bounds));
  }

  return (
    <section aria-labelledby="recorder-title" className="border-y border-grid-major py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-4">
          <h2 id="recorder-title" className="wd-cond text-3xl font-bold">Recorder</h2>
          <p className="tnum text-sm text-ink-2">
            {status} · {reading ? fmtClock(reading.timestamp) : latest ? 'No reading' : 'Waiting for readings…'}
            {cursor !== null && reading && live && ` · ${fmtAgo(reading.timestamp - end)}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Time window" options={WINDOWS.map((w) => ({ value: w.sec, label: w.label }))}
            value={windowSeconds} onChange={(sec) => { setCursor(null); setWindowSeconds(sec); }} />
          <button type="button" aria-pressed={isPaused} disabled={!latest} onClick={togglePause}
            className="strip-edge flex items-center gap-2 rounded-full bg-sheet px-3 py-1.5 text-sm font-semibold hover:bg-grid">
            {isPaused ? <Play weight="fill" /> : <Pause weight="fill" />}
            {isPaused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </div>
      <div role="group" tabIndex={0} aria-label="Use left and right arrows to inspect readings. Escape returns to the latest."
        onKeyDown={scrub} onBlur={() => setCursor(null)} onPointerLeave={() => setCursor(null)}
        onPointerMove={(e) => {
          const canvas = e.currentTarget.querySelector('canvas');
          if (!canvas) return;
          const { left, width } = canvas.getBoundingClientRect();
          const f = (e.clientX - left) / width;
          setCursor(f >= 0 && f <= 1 ? f : null);
        }}
        className="grid gap-4">
        {CHANNELS.map((def, i) => (
          <div key={def.id} className="grid items-center gap-2 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 sm:block" style={{ color: palette[def.pen] }}>
              <h3 className="wd-cond text-xl font-bold">{def.name}</h3>
              {def.series.map((line, j) => {
                const v = reading && line.pick(reading);
                const q = v === null ? null : def.format(v);
                return (
                  <div key={line.label} className="flex items-center gap-1.5 text-sm sm:mt-1">
                    <span className={cn('w-4 border-t-2', j && 'border-dashed')} />
                    <span className="text-ink-2">{line.label}</span>
                    <strong className={cn('tnum ml-auto', v !== null && line.hot?.(v) && 'text-alert')}>
                      {q ? `${q.value} ${q.unit}` : '–'}
                    </strong>
                  </div>
                );
              })}
            </div>
            <div className={cn('min-w-0', latest && 'sweep')}>
              <Plot def={def} xs={xs} ys={traces[i]} palette={palette} windowSec={win.sec}
                step={win.step} tol={tol} live={live} hoverFrac={cursor} />
            </div>
          </div>
        ))}
        <div className="tnum relative h-5 text-xs text-ink-3 sm:ml-[13.5rem]">
          {Array.from({ length: win.sec / (win.step * win.labelEvery) }, (_, k) => {
            const t = win.sec - k * win.step * win.labelEvery;
            return (
              <span key={t} className={cn('absolute', k && '-translate-x-1/2')}
                style={{ left: `${relToFrac(-t, bounds) * 100}%` }}>
                {MINUS}{t % 60 ? `${t}s` : `${t / 60}m`}
              </span>
            );
          })}
          <span className="absolute right-0">{live ? 'Now' : 'Latest'}</span>
        </div>
      </div>
    </section>
  );
}
