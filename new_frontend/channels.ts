import type { Snapshot } from '../types/metrics';
import { fmtKBs, fmtMBs, trimNum, type Quantity } from './format';
import { niceCeil } from './series';

export type PenKey = 'penCpu' | 'penMem' | 'penDisk' | 'penNet';

export interface SeriesDef {
  /** Short word shown beside the value. */
  label: string;
  pick: (s: Snapshot) => number;
  /** True when the value deserves the alert colour. */
  hot?: (v: number) => boolean;
}

export interface ChannelDef {
  id: 'cpu' | 'mem' | 'disk' | 'net';
  name: string;
  pen: PenKey;
  /** The first series is drawn solid and filled, the second dashed. */
  series: [SeriesDef, SeriesDef];
  format: (v: number) => Quantity;
  /** Top of the vertical scale for the peak value in the window. */
  yMax: (peak: number) => number;
  /** Scale labels printed inside the strip. */
  axis: (yMax: number) => { top: string; mid: string };
}

const percentAxis = () => ({ top: '100%', mid: '50%' });

export const CHANNELS: ChannelDef[] = [
  {
    id: 'cpu',
    name: 'Processor',
    pen: 'penCpu',
    series: [
      { label: 'usage', pick: (s) => s.cpu.overall, hot: (v) => v >= 90 },
      { label: 'stall', pick: (s) => s.cpu.psi_some?.avg10 ?? 0, hot: (v) => v >= 10 },
    ],
    format: (v) => ({ value: v.toFixed(1), unit: '%' }),
    yMax: () => 100,
    axis: percentAxis,
  },
  {
    id: 'mem',
    name: 'Memory',
    pen: 'penMem',
    series: [
      { label: 'RAM', pick: (s) => s.memory.percent, hot: (v) => v >= 90 },
      { label: 'swap', pick: (s) => s.memory.swap_percent, hot: (v) => v >= 50 },
    ],
    format: (v) => ({ value: v.toFixed(1), unit: '%' }),
    yMax: () => 100,
    axis: percentAxis,
  },
  {
    id: 'disk',
    name: 'Disk',
    pen: 'penDisk',
    series: [
      { label: 'read', pick: (s) => s.disk.read_mbs },
      { label: 'write', pick: (s) => s.disk.write_mbs },
    ],
    format: fmtMBs,
    yMax: (peak) => niceCeil(peak, 1),
    axis: (y) => ({ top: `${trimNum(y)} MB/s`, mid: trimNum(y / 2) }),
  },
  {
    id: 'net',
    name: 'Network',
    pen: 'penNet',
    series: [
      { label: 'in', pick: (s) => s.network.rx_kbs },
      { label: 'out', pick: (s) => s.network.tx_kbs },
    ],
    format: fmtKBs,
    yMax: (peak) => (peak >= 800 ? niceCeil(peak / 1024, 1) * 1024 : niceCeil(peak, 16)),
    axis: (y) =>
      y >= 1024
        ? { top: `${trimNum(y / 1024)} MB/s`, mid: trimNum(y / 2048) }
        : { top: `${trimNum(y)} KB/s`, mid: trimNum(y / 2) },
  },
];

/** Time windows. `step` is the spacing of the paper's heavier vertical lines. */
export const WINDOWS = [
  { sec: 60, label: '1 min', long: 'minute', step: 10, labelEvery: 2 },
  { sec: 300, label: '5 min', long: '5 minutes', step: 30, labelEvery: 2 },
  { sec: 900, label: '15 min', long: '15 minutes', step: 60, labelEvery: 3 },
] as const;
