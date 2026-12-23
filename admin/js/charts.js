const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export { esc };
const C = '#f58f6d';

export function barChart(items, { w = 520, h = 220, fmt = (v) => v } = {}) {
  if (!items.length) return '<p class="empty">No data yet.</p>';
  const max = Math.max(...items.map((i) => i.value), 1), bw = (w - 20) / items.length;
  const bars = items.map((it, i) => {
    const bh = (it.value / max) * (h - 50), x = 10 + i * bw;
    return `<rect x="${x + 4}" y="${h - 30 - bh}" width="${Math.max(bw - 8, 2)}" height="${bh}" rx="6" fill="${C}"><title>${esc(it.label)}: ${fmt(it.value)}</title></rect>
<text x="${x + bw / 2}" y="${h - 12}" text-anchor="middle" font-size="11" fill="#7a625b">${esc(String(it.label).slice(0, 9))}</text>
<text x="${x + bw / 2}" y="${h - 34 - bh}" text-anchor="middle" font-size="11" fill="#3b2a26">${fmt(it.value)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" class="chart">${bars}</svg>`;
}

export function lineChart(points, { w = 520, h = 200 } = {}) {
  if (points.length < 2) return '<p class="empty">Not enough data yet.</p>';
  const max = Math.max(...points.map((p) => p.value), 1);
  const xy = points.map((p, i) => [10 + (i / (points.length - 1)) * (w - 20), h - 24 - (p.value / max) * (h - 44)]);
  const d = xy.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const dots = xy.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${C}"><title>${esc(points[i].label)}: ${points[i].value}</title></circle>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" class="chart"><path d="${d}" fill="none" stroke="${C}" stroke-width="3" stroke-linecap="round"/>${dots}
<text x="10" y="${h - 4}" font-size="11" fill="#7a625b">${esc(points[0].label)}</text><text x="${w - 10}" y="${h - 4}" text-anchor="end" font-size="11" fill="#7a625b">${esc(points[points.length - 1].label)}</text></svg>`;
}

export function heatmap(grid) {
  const max = Math.max(...grid.flat(), 1), days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  if (max === 1 && grid.flat().every((v) => v === 0)) return '<p class="empty">No data yet.</p>';
  const cw = 18, ch = 22, lx = 34;
  let s = `<svg viewBox="0 0 ${lx + 24 * cw} ${7 * ch + 22}" role="img" class="chart">`;
  grid.forEach((row, d) => {
    s += `<text x="0" y="${d * ch + 15}" font-size="11" fill="#7a625b">${days[d]}</text>`;
    row.forEach((v, h) => { s += `<rect x="${lx + h * cw}" y="${d * ch}" width="${cw - 2}" height="${ch - 2}" rx="4" fill="${C}" fill-opacity="${v ? 0.15 + 0.85 * (v / max) : 0.06}"><title>${days[d]} ${h}:00 — ${v} tasks</title></rect>`; });
  });
  for (let h = 0; h < 24; h += 3) s += `<text x="${lx + h * cw}" y="${7 * ch + 14}" font-size="10" fill="#7a625b">${h}h</text>`;
  return s + '</svg>';
}
