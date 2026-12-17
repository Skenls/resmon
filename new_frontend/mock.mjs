// Mock resmon backend for visual verification only (not part of the deliverable).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocketServer } from 'ws';

const DIST = process.argv[2];
const PORT = Number(process.argv[3] || 8099);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

const GB = 1024 ** 3;
const boot = Date.now() / 1000 - (41 * 86400 + 3 * 3600 + 12 * 60);
const info = {
  hostname: 'fra1-web-02',
  os: 'Ubuntu 24.04.1 LTS',
  kernel: '6.8.0-45-generic',
  cpu_model: 'AMD EPYC 7543',
  cpu_cores_physical: 6,
  cpu_cores_logical: 12,
  total_memory: 31.3 * GB,
  boot_time: boot,
  uptime_seconds: Math.floor(Date.now() / 1000 - boot),
};

const noise = (t, s) => Math.sin(t * s) * 0.5 + Math.sin(t * s * 2.3 + 1.7) * 0.3 + Math.sin(t * s * 5.1) * 0.2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

const ports = [
  [22, 'tcp', '0.0.0.0', 'sshd', 812], [22, 'tcp', '::', 'sshd', 812], [80, 'tcp', '0.0.0.0', 'caddy', 1203],
  [443, 'tcp', '0.0.0.0', 'caddy', 1203], [443, 'udp', '0.0.0.0', 'caddy', 1203], [5432, 'tcp', '127.0.0.1', 'postgres', 1544],
  [6379, 'tcp', '127.0.0.1', 'redis-server', 1610], [8080, 'tcp', '127.0.0.1', 'uvicorn', 2210], [9100, 'tcp', '0.0.0.0', 'node_exporter', 990],
  [53, 'udp', '127.0.0.53', 'systemd-resolve', 601], [631, 'tcp', '127.0.0.1', 'unknown', null], [3000, 'tcp', '0.0.0.0', 'node', 3302],
  [2375, 'tcp', '127.0.0.1', 'dockerd', 1022], [123, 'udp', '0.0.0.0', 'chronyd', 744],
].map(([port, proto, address, process, pid]) => ({ port, proto, address, process, pid }));

const ufw = {
  available: true,
  enabled: true,
  rules: [
    { action: 'allow', proto: 'tcp', port: '22', from: 'Anywhere', to: 'Anywhere' },
    { action: 'allow', proto: 'tcp', port: '80', from: 'Anywhere', to: 'Anywhere' },
    { action: 'allow', proto: 'tcp', port: '443', from: 'Anywhere', to: 'Anywhere' },
    { action: 'allow', proto: 'tcp', port: '9100', from: '10.0.0.0/24', to: 'Anywhere' },
  ],
};

function snapshot(ts) {
  const t = ts;
  const burst = clamp(Math.sin(t / 47) * 1.4 - 0.2, 0, 1) * (0.6 + 0.4 * Math.sin(t / 9));
  const cores = Array.from({ length: 12 }, (_, i) =>
    round(clamp(14 + i * 1.2 + noise(t + i * 7, 0.3) * 18 + burst * (55 + (i % 4) * 12), 1, 100)),
  );
  const overall = round(cores.reduce((a, b) => a + b, 0) / cores.length);
  const stall = round(clamp(burst * 9 + Math.max(0, noise(t, 0.2)) * 1.5, 0, 40), 2);

  const total = 31.3 * GB;
  const used = (17.5 + (Math.sin(t / 300) + 1) * 2.5 + (t % 600) / 600) * GB;
  const cached = 6.2 * GB;
  const buffers = 0.4 * GB;
  const free = Math.max(total - used - cached - buffers, 0.3 * GB);
  const swapTotal = 4 * GB;
  const swapUsed = (0.4 + (Math.sin(t / 200) + 1) * 0.35) * GB;

  const diskBurst = clamp(Math.sin(t / 31) * 2 - 0.9, 0, 1);
  const read = round(clamp(0.1 + diskBurst * (6 + noise(t, 0.8) * 4), 0, 40), 2);
  const write = round(clamp(0.4 + noise(t, 0.4) * 0.3 + diskBurst * 3.2, 0, 40), 2);

  const netBurst = clamp(Math.sin(t / 53 + 1) * 1.6 - 0.4, 0, 1);
