import React from 'react';
import { Moon, Sun } from '@phosphor-icons/react';
import type { Snapshot, StaticInfo } from '../types/metrics';
import type { Theme } from '../hooks/useTheme';
import { collectNotices } from '../lib/notices';
import { fmtBytes, fmtUptime } from '../lib/format';
import { cn } from '../lib/cn';

interface TopBarProps {
  isConnected: boolean;
  latencyMs: number;
  theme: Theme;
  toggleTheme: () => void;
}

export function TopBar({ isConnected, latencyMs, theme, toggleTheme }: TopBarProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-5">
      <div className="flex items-center gap-5">
        <span className="wd-wide text-[1.05rem] font-extrabold tracking-tight">resmon</span>
        <p className="flex items-center gap-2 text-sm text-ink-2">
          <span
            aria-hidden="true"
            className="size-2 rounded-full"
            style={{ background: isConnected ? 'var(--pen-net)' : 'var(--alert)' }}
          />
          {isConnected
            ? latencyMs > 0
              ? `Connected, ${latencyMs} ms`
              : 'Connected'
            : 'Reconnecting'}
        </p>
      </div>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        className="strip-edge grid size-9 place-items-center rounded-full bg-sheet text-ink transition-colors hover:bg-grid motion-reduce:transition-none"
      >
        {theme === 'dark' ? <Sun size={18} weight="bold" /> : <Moon size={18} weight="bold" />}
      </button>
    </div>
  );
}

interface HostBlockProps {
  staticInfo: StaticInfo | null;
  latest: Snapshot | null;
}

export function HostBlock({ staticInfo, latest }: HostBlockProps) {
  const notices = latest ? collectNotices(latest) : [];

  // Uptime keeps counting with the stream instead of freezing at page load.
  let uptime: string | null = null;
  if (staticInfo) {
    const now = latest ? latest.timestamp : Date.now() / 1000;
    const live = now - staticInfo.boot_time;
    uptime = fmtUptime(Number.isFinite(live) && live > 0 ? live : staticInfo.uptime_seconds);
  }

  const physical = staticInfo?.cpu_cores_physical;
  const logical = staticInfo?.cpu_cores_logical;
  const cores =
    physical && logical && physical !== logical
      ? `${physical} cores and ${logical} threads`
      : `${logical ?? physical ?? '?'} cores`;

  return (
    <header className="grid items-end gap-x-12 gap-y-8 pb-12 pt-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0">
        {staticInfo ? (
          <>
            <h1 className="wd-wide [overflow-wrap:anywhere] text-[clamp(2rem,5.6vw,3.75rem)] font-extrabold leading-[0.95] tracking-[-0.03em]">
              {staticInfo.hostname}
            </h1>
            <p className="mt-5 max-w-[52ch] text-ink-2">
              {staticInfo.os} on kernel {staticInfo.kernel}. Up {uptime}.
            </p>
            <p className="max-w-[52ch] text-ink-2">
              {staticInfo.cpu_model}, {cores}, with {fmtBytes(staticInfo.total_memory)} of memory.
            </p>
          </>
        ) : (
          <h1 className="wd-wide text-3xl font-bold">Waiting for host information…</h1>
        )}
      </div>
      {latest && (
        <aside className={cn('border-l-2 pl-4', notices.length ? 'border-alert text-alert' : 'border-pen-net text-ink-2')}>
          {notices.length ? (
            <ul className="grid gap-1 [overflow-wrap:anywhere]">
              {notices.map((notice) => <li key={notice}>{notice}</li>)}
            </ul>
          ) : 'No resource warnings.'}
        </aside>
      )}
    </header>
  );
}
