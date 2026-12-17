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
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h3 className="wd-cond mr-auto text-xl font-bold">Listening ports ({filtered.length})</h3>
            <Segmented label="Protocol" size="sm" options={PROTOS} value={proto} onChange={setProto} />
            <label className="strip-edge flex items-center gap-2 rounded-full bg-sheet px-3 py-1">
              <MagnifyingGlass />
              <input type="search" aria-label="Filter listening ports" placeholder="Port, process, IP or PID"
                className="w-40 bg-transparent text-sm placeholder:text-ink-3"
                value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
          </div>
          {filtered.length ? (
            <NetworkTable label="Listening ports" columns={['Port', 'Protocol', 'Address', 'Process', 'PID']}
              rows={filtered.map((p) => [p.port, p.proto.toUpperCase(), p.address, p.process || '–', p.pid ?? '–'])} />
          ) : <p className="text-ink-2">{ports.length ? 'No matching ports.' : 'No listening ports reported.'}</p>}
        </div>
        <div>
          <h3 className="wd-cond mb-4 text-xl font-bold">
            UFW firewall
            <span className={cn('ml-3 text-base font-medium', ufw?.enabled ? 'text-pen-net' : 'text-ink-3')}>
              {!ufw?.available ? 'Unavailable' : ufw.enabled ? 'Enabled' : 'Disabled'}
            </span>
          </h3>
          {ufw?.available && (ufw.rules.length ? (
            <NetworkTable label="UFW rules" columns={['Port', 'Protocol', 'Action', 'From', 'To']}
              rows={ufw.rules.map((r) => [r.port, r.proto.toUpperCase(), r.action, r.from, r.to])} />
          ) : <p className="text-ink-2">No rules reported.</p>)}
        </div>
      </div>
    </Section>
  );
};

function NetworkTable({ label, columns, rows }: {
  label: string;
  columns: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="max-h-96 overflow-auto">
      <table aria-label={label} className="tnum w-full text-sm">
        <thead className="sticky top-0 bg-paper">
          <tr>{columns.map((col) => <th key={col} className={tableHead}>{col}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-sheet">
              {row.map((cell, j) => <td key={columns[j]} className={tableCell}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
