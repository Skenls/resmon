import React, { useMemo, useState } from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import type { Snapshot } from '../types/metrics';
import { cn } from '../lib/cn';
import { fmtInt, fmtKBs } from '../lib/format';
import { Fact, Section, Segmented, tableCell, tableHead } from './ui';

interface NetworkSectionProps {
  latest: Snapshot;
}

type Proto = 'all' | 'tcp' | 'udp';

const PROTOS: readonly { value: Proto; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'tcp', label: 'TCP' },
  { value: 'udp', label: 'UDP' },
];

const STATE_ORDER = ['ESTABLISHED', 'LISTEN', 'TIME_WAIT', 'CLOSE_WAIT', 'SYN_SENT', 'OTHER'];

const stateName = (s: string) => {
  const words = s.toLowerCase().replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const NetworkSection: React.FC<NetworkSectionProps> = ({ latest }) => {
  const net = latest.network;
  const [query, setQuery] = useState('');
  const [proto, setProto] = useState<Proto>('all');

  const rx = fmtKBs(net.rx_kbs);
  const tx = fmtKBs(net.tx_kbs);

  const states = useMemo(() => {
    const entries = Object.entries(net.connections_count ?? {}).filter(
      (e): e is [string, number] => e[1] !== undefined,
    );
    const rank = (k: string) => {
      const i = STATE_ORDER.indexOf(k);
      return i === -1 ? STATE_ORDER.length : i;
    };
    return entries.sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [net.connections_count]);

  const ports = net.listening_ports ?? [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ports.filter((p) => {
      if (proto !== 'all' && p.proto.toLowerCase() !== proto) return false;
      if (!q) return true;
      return (
        String(p.port).includes(q) ||
        p.process.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        (p.pid !== null && String(p.pid).includes(q))
      );
    });
  }, [ports, proto, query]);

  const ufw = net.ufw;

  return (
    <Section
      id="network"
      title="Network"
      pen="net"
      lead="Traffic, open sockets, and what is listening for connections."
      facts={
        <>
          <Fact label="Receiving" hint={`${fmtInt(net.packets_rx_sec)} packets per second.`}>
            {rx.value} {rx.unit}
          </Fact>
          <Fact label="Sending" hint={`${fmtInt(net.packets_tx_sec)} packets per second.`}>
            {tx.value} {tx.unit}
          </Fact>
        </>
      }
    >
      <div className="grid gap-12">
        {/* Socket states */}
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-x-6 gap-y-5">
          {states.map(([state, count]) => (
            <div key={state}>
              <dt className="text-sm text-ink-3">{stateName(state)}</dt>
              <dd className="wd-cond tnum text-[1.9rem] font-semibold leading-tight">{fmtInt(count)}</dd>
            </div>
          ))}
        </dl>

        {/* Listening ports */}
        <div>
