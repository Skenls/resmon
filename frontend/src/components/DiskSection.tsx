import React from 'react';
import type { Snapshot } from '../types/metrics';
import { cn } from '../lib/cn';
import { fmtBytes, fmtInt, fmtMBs, fmtPct } from '../lib/format';
import { Fact, Section } from './ui';

interface DiskSectionProps {
  latest: Snapshot;
}

export const DiskSection: React.FC<DiskSectionProps> = ({ latest }) => {
  const disk = latest.disk;
  const read = fmtMBs(disk.read_mbs);
  const write = fmtMBs(disk.write_mbs);
  const some = disk.psi_some?.avg10;
  const full = disk.psi_full?.avg10;
  const parts = disk.partitions ?? [];

  return (
    <Section
      id="disk"
      title="Disk"
      pen="disk"
      lead="How busy the disks are, and how full each mounted filesystem is."
      facts={
        <>
          <Fact label="Reading" hint={`${fmtInt(disk.read_iops)} operations per second.`}>
            {read.value} {read.unit}
          </Fact>
          <Fact label="Writing" hint={`${fmtInt(disk.write_iops)} operations per second.`}>
            {write.value} {write.unit}
          </Fact>
          <Fact
            label="I/O pressure"
            hint={
              some === undefined
                ? 'This kernel does not report pressure stall information.'
                : 'Share of the last 10 seconds that tasks waited for the disk.'
            }
          >
            {some === undefined ? '–' : `${fmtPct(some, 2)} some${full === undefined ? '' : `, ${fmtPct(full, 2)} full`}`}
          </Fact>
        </>
      }
    >
      {parts.length === 0 ? (
        <p className="text-ink-2">No mounted filesystems were reported.</p>
      ) : (
        <ul aria-label="Filesystems" className="grid gap-7">
          {parts.map((part) => {
            const pct = Math.min(100, Math.max(0, part.percent));
            const hot = part.percent >= 90;
            return (
              <li key={`${part.device}-${part.mountpoint}`} className="min-w-0">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="wd-cond truncate text-[1.3rem] font-bold" title={part.mountpoint}>
                    {part.mountpoint}
                  </span>
                  <span className={cn('tnum shrink-0 text-[1.1rem] font-semibold', hot && 'text-alert')}>
                    {fmtPct(part.percent, 0)}
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`${part.mountpoint} is ${fmtPct(part.percent, 0)} full`}
                  className="mt-2 h-3 overflow-hidden rounded-[2px] bg-grid"
                >
                  <div
                    className={cn('h-full', hot ? 'bg-alert' : 'bg-pen-disk')}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap justify-between gap-x-6 text-sm text-ink-2">
                  <span className="min-w-0 truncate" title={part.device}>
                    {part.device}, {part.fstype}
                  </span>
                  <span className="tnum">
                    {fmtBytes(part.used)} used of {fmtBytes(part.total)}, {fmtBytes(part.free)} free
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
};
