import * as d3 from 'd3';
import { topByVolume } from '../data/feed.js';

const color = d3.scaleLinear().domain([-6, 0, 6]).range(['#ea3943', '#2a3347', '#16c784']).clamp(true);

export function drawHeatmap(svgEl) {
  const w = svgEl.clientWidth, h = svgEl.clientHeight;
  if (!w || !h) return;
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${w} ${h}`);
  const root = d3.hierarchy({ children: topByVolume(80) }).sum((d) => d.volume || 0);
  d3.treemap().size([w, h]).paddingInner(2)(root);

  const g = svg.selectAll('g.tile').data(root.leaves(), (d) => d.data.symbol);
  g.exit().remove();
  const enter = g.enter().append('g').attr('class', 'tile');
  enter.append('clipPath').append('rect');
  enter.append('rect').attr('class', 'bg');
  enter.append('text').attr('class', 'lbl');

  const all = enter.merge(g);
  all.attr('transform', (d) => `translate(${d.x0},${d.y0})`);
  all.select('clipPath').attr('id', (d) => `c-${d.data.symbol}`).select('rect')
    .attr('width', (d) => d.x1 - d.x0).attr('height', (d) => d.y1 - d.y0);
  all.select('rect.bg').attr('width', (d) => d.x1 - d.x0).attr('height', (d) => d.y1 - d.y0)
    .attr('fill', (d) => color(d.data.change));
  all.select('text.lbl')
    .attr('clip-path', (d) => `url(#c-${d.data.symbol})`)
    .attr('x', 4).attr('y', 13).attr('fill', '#fff').style('font-size', '11px')
    .text((d) => `${d.data.symbol.replace('USDT', '')} ${d.data.change.toFixed(1)}%`)
    .each(function (d) {
      const tw = d.x1 - d.x0, th = d.y1 - d.y0;
      if (tw < 34 || th < 18 || this.getComputedTextLength() + 8 > tw) {
        d3.select(this).text('');
      }
    });
}
