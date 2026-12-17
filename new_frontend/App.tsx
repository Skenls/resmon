import React, { useEffect } from 'react';
import { useTelemetry } from './hooks/useTelemetry';
import { useTheme } from './hooks/useTheme';
import { HostBlock, TopBar } from './components/Masthead';
import { Recorder } from './components/Recorder';
import { CpuSection } from './components/CpuSection';
import { MemorySection } from './components/MemorySection';
import { DiskSection } from './components/DiskSection';
import { NetworkSection } from './components/NetworkSection';

export default function App() {
  const {
    staticInfo,
    latest,
    history,
    isConnected,
    isPaused,
    togglePause,
    latencyMs,
    windowSeconds,
    setWindowSeconds,
  } = useTelemetry();
  const { theme, toggle, palette } = useTheme();

  useEffect(() => {
    document.title = staticInfo ? `${staticInfo.hostname} - resmon` : 'resmon';
  }, [staticInfo]);

  return (
    <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
      <TopBar isConnected={isConnected} latencyMs={latencyMs} theme={theme} toggleTheme={toggle} />

      <HostBlock staticInfo={staticInfo} latest={latest} />

      <main>
        <Recorder
          history={history}
          latest={latest}
          windowSeconds={windowSeconds}
          setWindowSeconds={setWindowSeconds}
          isPaused={isPaused}
          togglePause={togglePause}
          isConnected={isConnected}
          palette={palette}
        />

        {latest && (
          <>
            <CpuSection latest={latest} staticInfo={staticInfo} />
            <MemorySection latest={latest} />
            <DiskSection latest={latest} />
            <NetworkSection latest={latest} />
          </>
        )}
      </main>

      <footer className="pb-12 pt-4 text-sm text-ink-3">
        Readings are kept in the server's memory and never written to disk.
      </footer>
    </div>
  );
}
