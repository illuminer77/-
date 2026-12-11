import { topByVolume } from '../data/feed.js';

const MODES = ['grid', 'ring', 'columns'];
let mode = 0;
export const cycleMode = () => (mode = (mode + 1) % MODES.length, MODES[mode]);

export function startArena(canvas, onFps) {
  const ctx = canvas.getContext('2d');
  const crafts = new Map(); // symbol -> {x,y}
  let w = 0, h = 0, last = performance.now(), frames = 0, acc = 0;
  const frameInterval = 1000 / 60;

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  new ResizeObserver(resize).observe(canvas); resize();

  function target(i, n, change) {
    const m = MODES[mode];
    if (m === 'ring') {
      const a = (i / n) * Math.PI * 2, r = Math.min(w, h) * 0.38;
      return [w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r];
    }
    if (m === 'columns') {
      const x = change >= 0 ? w * 0.75 : w * 0.25;
      return [x + ((i % 6) - 2.5) * (w * 0.05), 30 + Math.floor(i / 6) * ((h - 60) / Math.ceil(n / 6))];
    }
    const cols = Math.ceil(Math.sqrt(n * (w / h)));
    const rows = Math.ceil(n / cols);
    return [((i % cols) + 0.5) * (w / cols), (Math.floor(i / cols) + 0.5) * (h / rows)];
  }

  function frame(now) {
    if (now - last < frameInterval) {
      requestAnimationFrame(frame);
      return;
    }
    const dt = now - last; last = now; frames++; acc += dt;
    if (acc >= 500) { onFps(Math.round((frames * 1000) / acc)); frames = 0; acc = 0; }

    ctx.clearRect(0, 0, w, h);
    const items = topByVolume(60);
    const maxV = Math.log(items[0]?.volume || 1);
    items.forEach((t, i) => {
      const [tx, ty] = target(i, items.length, t.change);
      const c = crafts.get(t.symbol) || { x: tx, y: ty };
      c.x += (tx - c.x) * 0.08; c.y += (ty - c.y) * 0.08;
      crafts.set(t.symbol, c);

      const s = 8 + (Math.log(t.volume) / maxV) * 14;
      const dir = t.change >= 0 ? -1 : 1;
      ctx.fillStyle = t.change >= 0 ? '#16c784' : '#ea3943';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y + dir * s);
      ctx.lineTo(c.x - s * 0.7, c.y - dir * s * 0.6);
      ctx.lineTo(c.x + s * 0.7, c.y - dir * s * 0.6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d8e1f0'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(t.symbol.replace('USDT', ''), c.x, c.y + s + 12);
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
