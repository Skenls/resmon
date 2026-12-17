const KB = 1024;
const MB = KB ** 2;
const GB = KB ** 3;
const TB = KB ** 4;

export const MINUS = '\u2212';

export interface Quantity {
  value: string;
  unit: string;
}

export function fmtBytes(bytes: number, digits = 1): string {
  if (!Number.isFinite(bytes)) return '–';
  if (bytes >= TB) return `${(bytes / TB).toFixed(digits)} TB`;
  if (bytes >= GB) return `${(bytes / GB).toFixed(digits)} GB`;
  if (bytes >= MB) return `${(bytes / MB).toFixed(0)} MB`;
  return `${(bytes / KB).toFixed(0)} KB`;
}

export function fmtPct(value: number | undefined, digits = 1): string {
  if (value === undefined || !Number.isFinite(value)) return '–';
  return `${value.toFixed(digits)}%`;
}

/** Disk throughput, already in MB/s. */
export function fmtMBs(v: number): Quantity {
  const value = v < 1 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0);
  return { value, unit: 'MB/s' };
}

/** Network throughput, in KB/s, switching to MB/s once that reads better. */
export function fmtKBs(v: number): Quantity {
  if (v >= KB) {
    const m = v / KB;
    return { value: m < 100 ? m.toFixed(1) : m.toFixed(0), unit: 'MB/s' };
  }
  return { value: v < 10 ? v.toFixed(1) : v.toFixed(0), unit: 'KB/s' };
}

/** Drop trailing zeros: 2.50 becomes 2.5. */
export function trimNum(n: number): string {
  return String(+n.toFixed(2));
}

export function fmtInt(n: number | undefined): string {
  return n === undefined || !Number.isFinite(n) ? '–' : Math.round(n).toLocaleString();
}

export function fmtUptime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (d > 0) return h > 0 ? `${unit(d, 'day')} ${unit(h, 'hour')}` : unit(d, 'day');
  if (h > 0) return m > 0 ? `${unit(h, 'hour')} ${unit(m, 'minute')}` : unit(h, 'hour');
  if (m > 0) return unit(m, 'minute');
  return unit(sec, 'second');
}

export function fmtClock(timestamp: number): string {
  const d = new Date(timestamp * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** "now", "42 s ago", "3 min 5 s ago" for a negative offset in seconds. */
export function fmtAgo(relSeconds: number): string {
  const s = Math.round(-relSeconds);
  if (s <= 0) return 'now';
  if (s < 60) return `${s} s ago`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r === 0 ? `${m} min ago` : `${m} min ${r} s ago`;
}
