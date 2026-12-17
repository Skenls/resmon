import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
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
import { Segmented, TraceKey } from './ui';

ChartJS.register(LinearScale, PointElement, LineElement, Filler);

type Pair = [number[], number[]];

/* ---------------------------------------------------------------- */
/* One strip of paper with its two pen traces                        */
/* ---------------------------------------------------------------- */

interface PlotProps {
  def: ChannelDef;
  index: number;
  xs: number[];
  ys: Pair;
  palette: Palette;
  windowSec: number;
  step: number;
  tol: number;
  live: boolean;
  hoverFrac: MutableRefObject<number | null>;
  register: (index: number, chart: ChartJS | null) => void;
}

const Plot = memo(function Plot({
  def,
  index,
  xs,
  ys,
  palette,
  windowSec,
  step,
  tol,
  live,
  hoverFrac,
  register,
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

  const data = useMemo(() => {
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
