import React from 'react';
import type { Snapshot } from '../types/metrics';
import { fmtBytes, fmtInt, fmtPct } from '../lib/format';
import { Fact, Section } from './ui';

interface MemorySectionProps {
  latest: Snapshot;
}

const clampPct = (n: number) => Math.min(100, Math.max(0, Number.isFinite(n) ? n : 0));

export const MemorySection: React.FC<MemorySectionProps> = ({ latest }) => {
  const mem = latest.memory;
  const cache = mem.cached + mem.buffers;

  const usedPct = clampPct((mem.used / mem.total) * 100);
  const cachePct = Math.min(clampPct((cache / mem.total) * 100), 100 - usedPct);
  const freePct = clampPct((mem.free / mem.total) * 100);

  const some = mem.psi_some?.avg10;
  const full = mem.psi_full?.avg10;

  return (
    <Section
      id="memory"
      title="Memory"
      pen="mem"
      lead="Where physical memory is going, and how often the system has to fetch pages."
      facts={
        <>
          <Fact label="Available" hint={`Out of ${fmtBytes(mem.total)} installed.`}>
            {fmtBytes(mem.available)}
          </Fact>
          <Fact
            label="Memory pressure"
            hint={
              some === undefined
                ? 'This kernel does not report pressure stall information.'
                : 'Share of the last 10 seconds that tasks waited for memory. Full means all of them were stuck.'
            }
          >
            {some === undefined ? '–' : `${fmtPct(some, 2)} some${full === undefined ? '' : `, ${fmtPct(full, 2)} full`}`}
          </Fact>
        </>
      }
    >
      <div className="grid gap-10">
        {/* Physical memory */}
        <div>
          <div
            role="img"
            aria-label={`Physical memory: ${fmtBytes(mem.used)} used, ${fmtBytes(cache)} cache and buffers, ${fmtBytes(mem.free)} free`}
            className="flex h-9 overflow-hidden rounded-[3px] bg-grid"
          >
            <div className="bg-pen-mem" style={{ width: `${usedPct}%` }} />
            <div
              style={{
                width: `${cachePct}%`,
                background: 'color-mix(in srgb, var(--pen-mem) 38%, var(--sheet))',
              }}
            />
          </div>
          <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-x-6 gap-y-4">
            <Slice
              swatch={<span className="size-3 rounded-[2px] bg-pen-mem" />}
              name="Used"
              value={fmtBytes(mem.used)}
              pct={usedPct}
            />
            <Slice
              swatch={
                <span
                  className="size-3 rounded-[2px]"
                  style={{ background: 'color-mix(in srgb, var(--pen-mem) 38%, var(--sheet))' }}
                />
              }
              name="Cache and buffers"
              value={fmtBytes(cache)}
              pct={cachePct}
            />
            <Slice
              swatch={<span className="strip-edge size-3 rounded-[2px] bg-grid" />}
              name="Free"
              value={fmtBytes(mem.free)}
              pct={freePct}
            />
          </dl>
        </div>
        <div>
          <h3 className="wd-cond text-xl font-bold">Swap</h3>
          {mem.swap_total > 0 ? (
            <>
              <div className="my-2 h-3 overflow-hidden rounded-sm bg-grid">
                <div className="h-full bg-pen-mem" style={{ width: `${clampPct(mem.swap_percent)}%` }} />
              </div>
              <p className="tnum text-sm text-ink-2">
                {fmtBytes(mem.swap_used)} used of {fmtBytes(mem.swap_total)} ({fmtPct(mem.swap_percent)}), {fmtBytes(mem.swap_free)} free
              </p>
            </>
          ) : <p className="text-ink-2">No swap configured.</p>}
        </div>
        <dl className="grid grid-cols-2 gap-6">
          <Fact label="Minor page faults" hint="Per second, resolved without disk access.">
            {fmtInt(mem.page_faults_minor_sec)}
          </Fact>
          <Fact label="Major page faults" hint="Per second, requiring disk access.">
            {fmtInt(mem.page_faults_major_sec)}
          </Fact>
        </dl>
      </div>
    </Section>
  );
};

function Slice({ swatch, name, value, pct }: {
  swatch: React.ReactNode;
  name: string;
  value: string;
  pct: number;
}) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-sm text-ink-2">{swatch}{name}</dt>
      <dd className="wd-cond tnum text-2xl font-semibold">
        {value} <span className="text-base text-ink-3">{fmtPct(pct)}</span>
      </dd>
    </div>
  );
}
