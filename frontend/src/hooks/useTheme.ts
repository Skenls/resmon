import { useCallback, useState } from 'react';

export type Theme = 'light' | 'dark';

/** Colours the canvas charts need, read from the CSS variables in index.css. */
export interface Palette {
  paper: string;
  sheet: string;
  ink: string;
  ink2: string;
  ink3: string;
  grid: string;
  gridMajor: string;
  alert: string;
  penCpu: string;
  penMem: string;
  penDisk: string;
  penNet: string;
}

const VARS: Record<keyof Palette, string> = {
  paper: '--paper',
  sheet: '--sheet',
  ink: '--ink',
  ink2: '--ink-2',
  ink3: '--ink-3',
  grid: '--grid',
  gridMajor: '--grid-major',
  alert: '--alert',
  penCpu: '--pen-cpu',
  penMem: '--pen-mem',
  penDisk: '--pen-disk',
  penNet: '--pen-net',
};

export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const palette = {} as Palette;
  (Object.keys(VARS) as (keyof Palette)[]).forEach((key) => {
    palette[key] = style.getPropertyValue(VARS[key]).trim();
  });
  return palette;
}

export function useTheme() {
  // index.html has already set data-theme before React renders.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );
  const [palette, setPalette] = useState<Palette>(() => readPalette());

  const toggle = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('resmon-theme', next);
    } catch {
      // Storage can be blocked; the choice then lasts for this visit only.
    }
    setTheme(next);
    setPalette(readPalette());
  }, [theme]);

  return { theme, toggle, palette };
}
