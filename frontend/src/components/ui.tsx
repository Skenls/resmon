import React from 'react';
import { cn } from '../lib/cn';

/* ---------- Segmented control ---------- */

interface SegmentedProps<T extends string | number> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
}

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  size = 'md',
}: SegmentedProps<T>) {
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const i = options.findIndex((o) => o.value === value);
    const next = options[(i + dir + options.length) % options.length];
    onChange(next.value);
    const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons[options.indexOf(next)]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="strip-edge inline-flex rounded-full bg-sheet p-0.5"
    >
      {options.map((o) => {
        const checked = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-full font-semibold transition-colors motion-reduce:transition-none',
              size === 'md' ? 'px-3.5 py-1 text-sm' : 'px-2.5 py-0.5 text-[0.8rem]',
              checked ? 'bg-ink text-sheet' : 'text-ink-2 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Page sections ---------- */

type PenName = 'cpu' | 'mem' | 'disk' | 'net';

interface SectionProps {
  id: string;
  title: string;
  pen: PenName;
  lead?: React.ReactNode;
  facts?: React.ReactNode;
  children: React.ReactNode;
}

/** Heading, a few facts, and the section's visual. The pen-coloured bar matches its recorder strip. */
export function Section({ id, title, pen, lead, facts, children }: SectionProps) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-14 gap-y-7 py-14 lg:grid-cols-[16rem_minmax(0,1fr)]"
    >
      <div className="min-w-0">
        <h2 id={id} className="wd-cond flex items-center gap-3 text-[2rem] font-bold leading-none">
          <span
            aria-hidden="true"
            className="h-[1.05em] w-1.5 rounded-[1px]"
            style={{ background: `var(--pen-${pen})` }}
          />
          {title}
        </h2>
        {lead && <p className="mt-3 max-w-[34ch] text-ink-2">{lead}</p>}
        {facts && <dl className="mt-7 grid gap-5">{facts}</dl>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function Fact({ label, hint, children }: {
  label: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="wd-cond tnum text-2xl font-semibold">{children}</dd>
      <dd className="mt-1 text-sm text-ink-3">{hint}</dd>
    </div>
  );
}

export const tableHead = 'text-left text-sm font-medium text-ink-3 py-2';
export const tableCell = 'border-t border-grid-major py-2 pr-5 last:pr-0 whitespace-nowrap';
