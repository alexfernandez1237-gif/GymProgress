// Gráficos SVG livianos y sin dependencias (funcionan offline).
import { esc, num } from './ui.js';

const W = 600, H = 220, P = { l: 44, r: 14, t: 16, b: 28 };

function niceRange(min, max) {
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.12;
  return [min - pad, max + pad];
}

// points: [{x: timestamp, y: number, label?}]
export function lineChart(points, { color = 'var(--accent)', unit = '', height = H, fill = true, goal = null, id = 'lc' } = {}) {
  if (!points.length) return `<div class="chart-empty">Sin datos todavía</div>`;
  const pts = [...points].sort((a, b) => a.x - b.x);
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y).concat(goal != null ? [goal] : []);
  const [y0, y1] = niceRange(Math.min(...ys), Math.max(...ys));
  const x0 = Math.min(...xs), x1 = Math.max(...xs) === x0 ? x0 + 1 : Math.max(...xs);
  const iw = W - P.l - P.r, ih = height - P.t - P.b;
  const X = x => P.l + (pts.length === 1 ? iw / 2 : ((x - x0) / (x1 - x0)) * iw);
  const Y = y => P.t + ih - ((y - y0) / (y1 - y0)) * ih;
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const area = `${path} L${X(pts.at(-1).x).toFixed(1)},${P.t + ih} L${X(pts[0].x).toFixed(1)},${P.t + ih} Z`;
  const grid = [0, 0.25, 0.5, 0.75, 1].map(f => {
    const v = y0 + (y1 - y0) * f, y = Y(v), big = (y1 - y0) > 50;
    return `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" class="grid"/><text x="${P.l - 6}" y="${y + 4}" text-anchor="end" class="axis">${num(big ? Math.round(v) : Math.round(v * 10) / 10)}</text>`;
  }).join('');
  const nLabels = Math.min(pts.length, 5);
  const xl = Array.from({ length: nLabels }, (_, i) => {
    const p = pts[Math.round((i * (pts.length - 1)) / Math.max(1, nLabels - 1))];
    return `<text x="${X(p.x)}" y="${height - 8}" text-anchor="middle" class="axis">${new Date(p.x).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}</text>`;
  }).join('');
  const dots = pts.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${pts.length > 40 ? 2 : 4}" fill="${color}" class="dot"><title>${new Date(p.x).toLocaleDateString('es-AR')}: ${num(p.y)} ${esc(unit)}${p.label ? ' · ' + esc(p.label) : ''}</title></circle>`).join('');
  const goalLine = goal != null ? `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(goal)}" y2="${Y(goal)}" class="goal-line"/><text x="${W - P.r}" y="${Y(goal) - 5}" text-anchor="end" class="axis goal-t">Meta ${num(goal)}</text>` : '';
  return `<svg class="chart" viewBox="0 0 ${W} ${height}" preserveAspectRatio="xMidYMid meet">
    <defs><linearGradient id="g-${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${grid}${xl}${goalLine}
    ${fill ? `<path d="${area}" fill="url(#g-${id})"/>` : ''}
    <path d="${path}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" class="line"/>
    ${dots}
  </svg>`;
}

// data: [{label, value, color?}]
export function barChart(data, { color = 'var(--accent)', unit = '', height = H } = {}) {
  if (!data.length || data.every(d => !d.value)) return `<div class="chart-empty">Sin datos todavía</div>`;
  const max = Math.max(...data.map(d => d.value)) || 1;
  const iw = W - P.l - P.r, ih = height - P.t - P.b;
  const bw = iw / data.length;
  const bars = data.map((d, i) => {
    const h = (d.value / max) * ih;
    const x = P.l + i * bw + bw * 0.15, y = P.t + ih - h;
    return `<rect x="${x}" y="${y}" width="${bw * 0.7}" height="${Math.max(h, d.value ? 2 : 0)}" rx="5" fill="${d.color || color}" class="barr"><title>${esc(d.label)}: ${num(d.value)} ${esc(unit)}</title></rect>
      ${data.length <= 16 ? `<text x="${x + bw * 0.35}" y="${height - 8}" text-anchor="middle" class="axis">${esc(d.label)}</text>` : ''}
      ${d.value && data.length <= 12 ? `<text x="${x + bw * 0.35}" y="${y - 5}" text-anchor="middle" class="axis val">${num(d.value)}</text>` : ''}`;
  }).join('');
  const grid = [0, 0.5, 1].map(f => { const y = P.t + ih - f * ih; return `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" class="grid"/><text x="${P.l - 6}" y="${y + 4}" text-anchor="end" class="axis">${num(Math.round(max * f))}</text>`; }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${height}">${grid}${bars}</svg>`;
}

// segments: [{label, value, color}]
export function donut(segments, { size = 180, stroke = 26, center = '' } = {}) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  if (!total) return `<div class="chart-empty">Sin datos todavía</div>`;
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  let off = 0;
  const arcs = segments.filter(s => s.value).map(s => {
    const len = (s.value / total) * c;
    const el = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${stroke}" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${size / 2} ${size / 2})"><title>${esc(s.label)}: ${Math.round((s.value / total) * 100)}%</title></circle>`;
    off += len;
    return el;
  }).join('');
  const legend = segments.filter(s => s.value).sort((a, b) => b.value - a.value).map(s => `<div class="lg"><i style="background:${s.color}"></i>${esc(s.label)} <b>${Math.round((s.value / total) * 100)}%</b></div>`).join('');
  return `<div class="donut-wrap"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${arcs}<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="donut-c">${center}</text></svg><div class="legend">${legend}</div></div>`;
}

// Calendario estilo "contribuciones": counts = Map(dayKey -> n)
export function heatmap(counts, weeks = 20) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - ((today.getDay() + 6) % 7) - (weeks - 1) * 7);
  const cells = [];
  const months = [];
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const day = new Date(start); day.setDate(start.getDate() + w * 7 + d);
      if (d === 0 && day.getDate() <= 7) months.push(`<text x="${w * 15 + 22}" y="9" class="axis">${day.toLocaleDateString('es-AR', { month: 'short' })}</text>`);
      if (day > today) continue;
      const k = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
      const n = counts.get(k) || 0;
      cells.push(`<rect x="${w * 15 + 22}" y="${d * 15 + 14}" width="12" height="12" rx="3" class="hm l${Math.min(n, 3)}"><title>${day.toLocaleDateString('es-AR')}: ${n} entreno${n === 1 ? '' : 's'}</title></rect>`);
    }
  }
  const dl = ['L', '', 'M', '', 'V', '', 'D'].map((t, i) => `<text x="8" y="${i * 15 + 24}" class="axis" text-anchor="middle">${t}</text>`).join('');
  return `<svg class="heatmap" viewBox="0 0 ${weeks * 15 + 24} ${7 * 15 + 16}">${months.join('')}${dl}${cells.join('')}</svg>`;
}

export function sparkline(values, color = 'var(--accent)') {
  if (values.length < 2) return '';
  const w = 100, h = 28, min = Math.min(...values), max = Math.max(...values), rng = max - min || 1;
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${(i / (values.length - 1)) * w},${h - 3 - ((v - min) / rng) * (h - 6)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/></svg>`;
}
