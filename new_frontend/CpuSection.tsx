import React from 'react';
import type { Snapshot, StaticInfo } from '../types/metrics';
import { cn } from '../lib/cn';
import { fmtPct } from '../lib/format';
import { Fact, Section } from './ui';

interface CpuSectionProps {
  latest: Snapshot;
  staticInfo: StaticInfo | null;
}

export const CpuSection: React.FC<CpuSectionProps> = ({ latest }) => {
  const { cores, loadavg, psi_some: psi } = latest.cpu;
  const [l1, l5, l15] = loadavg;

  return (
    <Section
      id="processor"
      title="Processor"
      pen="cpu"
      lead="Usage of each core, right now."
      facts={
        <>
          <Fact label="Load average" hint="Over the last 1, 5 and 15 minutes.">
            <span className="mr-4">{l1.toFixed(2)}</span>
            <span className="mr-4">{l5.toFixed(2)}</span>
            <span>{l15.toFixed(2)}</span>
          </Fact>
          <Fact
            label="CPU pressure"
            hint={
              psi?.avg10 === undefined
                ? 'This kernel does not report pressure stall information.'
                : `Share of the last 10 seconds that a task waited for the CPU. Last minute ${fmtPct(psi.avg60, 2)}, last 5 minutes ${fmtPct(psi.avg300, 2)}.`
            }
          >
            {fmtPct(psi?.avg10, 2)}
          </Fact>
        </>
      }
    >
      <ul
        aria-label="Usage per core"
        className="grid gap-x-1.5 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(1.75rem,2.25rem))]"
      >
        {cores.map((pct, i) => {
          const clamped = Math.min(100, Math.max(0, pct));
          return (
            <li key={i} className="flex flex-col items-center gap-1.5" title={`Core ${i}: ${pct.toFixed(1)}%`}>
              <span className="tnum text-[0.75rem] text-ink-2">{Math.round(clamped)}</span>
              <div className="relative h-28 w-full overflow-hidden rounded-[2px] bg-grid">
                <div
                  className={cn(
                    'absolute inset-x-0 bottom-0 transition-[height] duration-500 motion-reduce:transition-none',
                    clamped >= 90 ? 'bg-alert' : 'bg-pen-cpu',
                  )}
                  style={{ height: `${clamped}%` }}
                />
              </div>
              <span className="tnum text-[0.75rem] text-ink-3">{i}</span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
};
