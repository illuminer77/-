import './style.css';
import { startFeed, onStatus, topByVolume } from './data/feed.js';
import { startArena, cycleMode } from './modules/arena.js';
import { drawHeatmap } from './modules/heatmap.js';
import { createProChart } from './modules/chart.js';
import { initAI } from './modules/ai.js';

const $ = (id) => document.getElementById(id);

async function initialize() {
  onStatus((s) => {
    $('lat').textContent = `Latency ${s.latency ?? '--'}ms`;
    $('conn').classList.toggle('on', s.connected);
  });

  await startFeed();

  startArena($('arena'), (fps) => ($('fps').textContent = `FPS ${fps}`));
  $('mode').onclick = () => ($('mode').textContent = `Layout: ${cycleMode()}`);

  drawHeatmap($('heatmap'));
  setInterval(() => drawHeatmap($('heatmap')), 2000);
  new ResizeObserver(() => drawHeatmap($('heatmap'))).observe($('heatmap'));

  const loadChart = createProChart($('chart'));
  $('sym').innerHTML = topByVolume(30).map((t) => `<option>${t.symbol}</option>`).join('');
  const refresh = () => loadChart($('sym').value, $('tf').value);
  $('sym').onchange = refresh; $('tf').onchange = refresh; refresh();

  initAI({ log: $('log'), input: $('q'), button: $('send') });
}

initialize().catch((error) => console.error('PAYDEN startup failed:', error));
