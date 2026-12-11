import { createChart } from 'lightweight-charts';
import { fetchKlines } from '../data/feed.js';

export function createProChart(el) {
  const chart = createChart(el, {
    layout: { background: { color: 'transparent' }, textColor: '#d8e1f0' },
    grid: { vertLines: { color: '#1f2a3d' }, horzLines: { color: '#1f2a3d' } },
    timeScale: { timeVisible: true },
    autoSize: true,
  });
  const candles = chart.addCandlestickSeries({ upColor: '#16c784', downColor: '#ea3943', borderVisible: false, wickUpColor: '#16c784', wickDownColor: '#ea3943' });
  const sma = chart.addLineSeries({ color: '#6aa6ff', lineWidth: 1 });

  return async (symbol, tf) => {
    const data = await fetchKlines(symbol, tf);
    candles.setData(data);
    const n = 20;
    sma.setData(data.slice(n - 1).map((d, i) => ({
      time: d.time,
      value: data.slice(i, i + n).reduce((s, x) => s + x.close, 0) / n,
    })));
    chart.timeScale().fitContent();
  };
}
