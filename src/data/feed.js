const REST = 'https://api.binance.us/api/v3';
const WS_URL = 'wss://stream.binance.us:9443/ws/!miniTicker@arr';

export const store = new Map(); // symbol -> { symbol, price, open, change, volume }
export const state = { latency: null, connected: false };
const listeners = new Set();
export const onStatus = (fn) => listeners.add(fn);
const emitStatus = () => listeners.forEach((f) => f(state));

function upsert(symbol, price, open, volume) {
  const change = open > 0 ? ((price - open) / open) * 100 : 0;
  store.set(symbol, { symbol, price, open, change, volume });
}

async function measureLatency() {
  const t = performance.now();
  try {
    await fetch(`${REST}/ping`, { cache: 'no-store' });
    state.latency = Math.round(performance.now() - t);
  } catch { state.latency = null; }
  emitStatus();
}

export async function startFeed() {
  const res = await fetch(`${REST}/ticker/24hr`);
  const all = await res.json();
  all
    .filter((t) => t.symbol.endsWith('USDT') && +t.quoteVolume > 0)
    .sort((a, b) => b.quoteVolume - a.quoteVolume)
    .slice(0, 150)
    .forEach((t) => upsert(t.symbol, +t.lastPrice, +t.openPrice, +t.quoteVolume));

  const connect = () => {
    const ws = new WebSocket(WS_URL);
    ws.onopen = () => { state.connected = true; emitStatus(); };
    ws.onclose = () => { state.connected = false; emitStatus(); setTimeout(connect, 2000); };
    ws.onerror = () => ws.close();
    ws.onmessage = (e) => {
      for (const t of JSON.parse(e.data)) {
        if (store.has(t.s)) upsert(t.s, +t.c, +t.o, +t.q);
      }
    };
  };
  connect();
  measureLatency();
  setInterval(measureLatency, 5000);
}

export async function fetchKlines(symbol, interval) {
  const r = await fetch(`${REST}/klines?symbol=${symbol}&interval=${interval}&limit=300`);
  const rows = await r.json();
  return rows.map((k) => ({ time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4] }));
}

export const topByVolume = (n) => [...store.values()].sort((a, b) => b.volume - a.volume).slice(0, n);
