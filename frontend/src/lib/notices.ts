import type { Snapshot } from '../types/metrics';

const pct = (n: number) => `${n.toFixed(n < 10 ? 1 : 0)}%`;

/**
 * Plain sentences for anything that is out of the ordinary right now.
 * Thresholds are deliberately blunt: this is a glance, not an alerting system.
 */
export function collectNotices(s: Snapshot): string[] {
  const out: string[] = [];

  if (s.cpu.overall >= 90) out.push(`The CPU is at ${pct(s.cpu.overall)}.`);

  const cpuWait = s.cpu.psi_some?.avg10 ?? 0;
  if (cpuWait >= 10) out.push(`Tasks waited for the CPU ${pct(cpuWait)} of the last 10 seconds.`);

  if (s.memory.percent >= 90) out.push(`Memory is ${pct(s.memory.percent)} full.`);

  if (s.memory.swap_total > 0 && s.memory.swap_percent >= 50) {
    out.push(`Swap is ${pct(s.memory.swap_percent)} used.`);
  }

  const memWait = s.memory.psi_some?.avg10 ?? 0;
  if (memWait >= 10) out.push(`Tasks waited for memory ${pct(memWait)} of the last 10 seconds.`);

  const ioWait = s.disk.psi_some?.avg10 ?? 0;
  if (ioWait >= 10) out.push(`Tasks waited for the disk ${pct(ioWait)} of the last 10 seconds.`);

  for (const part of s.disk.partitions ?? []) {
    if (part.percent >= 90) out.push(`${part.mountpoint} is ${pct(part.percent)} full.`);
  }

  return out;
}
