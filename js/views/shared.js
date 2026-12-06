// Componentes compartidos entre vistas.
import { esc, num, bar, on, modal } from '../ui.js';
import { figureSVG, startAnimations, setSpeed, togglePause } from '../figure.js';
import { bodyMap, exerciseRegions, regionList, REGIONS } from '../anatomy.js';
import { icon } from '../icons.js';
import { PHOTOS } from '../data/photos.js';
import { analyze, goalAdvice, ACTIVITY } from '../calc.js';
import { GOALS, LEVELS, EQ_LABEL } from '../data/plans.js';
import { MUSCLES, getEx, EQUIPMENT } from '../data/exercises.js';

export const muscleChip = m => `<span class="chip mchip"><i style="background:${MUSCLES[m]?.c}"></i>${MUSCLES[m]?.n || m}</span>`;

// Miniatura: figura en pose del ejercicio, con los músculos trabajados resaltados.
// Al tocarla se abre la demostración animada.
export function exBadge(exId, { demo = true } = {}) {
  const ex = getEx(exId);
  const inner = PHOTOS.has(exId) ? `<img src="img/ex/${exId}/t.jpg" alt="" loading="lazy">` : figureSVG(ex);
  return `<span class="ex-thumb ${PHOTOS.has(exId) ? 'photo' : ''}" ${demo ? `data-action="ex-demo" data-id="${exId}" role="button" title="Ver cómo se hace"` : ''}>${inner}</span>`;
}

// Demostración del movimiento: fotos reales (inicio ↔ final) o, si no hay, la ilustración animada
export function exMedia(exId, cls = '') {
  const ex = getEx(exId);
  if (PHOTOS.has(exId)) {
    return `<div class="ex-photo ${cls}"><img src="img/ex/${exId}/0.jpg" alt="${esc(ex.n)}: posición inicial"><img class="b" src="img/ex/${exId}/1.jpg" alt="${esc(ex.n)}: posición final"></div>`;
  }
  return figureSVG(ex, { animate: true, cls: 'demo-fig ' + cls });
}

// Bloque de demostración: animación + mapa muscular + técnica
export function demoHTML(exId, { big = false } = {}) {
  const ex = getEx(exId);
  const hi = exerciseRegions(exId);
  return `<div class="demo ${big ? 'big' : ''}">
    <div class="demo-anim">
      ${exMedia(exId)}
      <div class="demo-ctl">
        <button class="icon-btn" data-action="demo-pause" title="Pausa">${icon('pause')}</button>
        <button class="chip sel on" data-action="demo-speed" data-s="1">1×</button>
        <button class="chip sel" data-action="demo-speed" data-s="0.5">0.5×</button>
      </div>
    </div>
    <div class="demo-map">
      ${bodyMap(hi)}
      <div class="demo-legend">
        <div><i class="lg-p"></i><span><b>Principal:</b> ${regionList(hi.p) || '—'}</span></div>
        ${hi.s.size ? `<div><i class="lg-s"></i><span><b>Secundario:</b> ${regionList(hi.s)}</span></div>` : ''}
      </div>
    </div>
  </div>`;
}

on({
  'ex-demo': (el, e) => {
    e.stopPropagation();
    const ex = getEx(el.dataset.id);
    modal(`<div class="row between"><h2>${esc(ex.n)}</h2><button class="icon-btn" data-action="modal-close">${icon('x')}</button></div>
      <div class="muted small">${MUSCLES[ex.m]?.n} · ${EQUIPMENT[ex.eq] || ex.eq}</div>
      ${demoHTML(ex.id)}
      ${ex.tip ? `<div class="tip"><b>Técnica:</b> ${esc(ex.tip)}</div>` : ''}
      <div class="row end mt"><a class="btn ghost sm" href="#/exercise/${ex.id}">Ver historial y récords ${icon('arrowRight')}</a></div>`,
    { wide: true, onMount: m => startAnimations(m, getEx) });
  },
  'demo-pause': el => {
    const box = el.closest('.demo-anim');
    const svg = box.querySelector('svg[data-anim]');
    const ph = box.querySelector('.ex-photo');
    const p = svg ? togglePause(svg) : ph.classList.toggle('paused');
    el.innerHTML = icon(p ? 'play' : 'pause');
  },
  'demo-speed': el => {
    const box = el.closest('.demo-anim');
    const svg = box.querySelector('svg[data-anim]');
    if (svg) setSpeed(svg, +el.dataset.s);
    else box.querySelector('.ex-photo').style.setProperty('--dur', `${3 / +el.dataset.s}s`);
    box.querySelectorAll('[data-action=demo-speed]').forEach(b => b.classList.toggle('on', b === el));
  },
});

// Mapa corporal de un conjunto de ejercicios (rutina / plan / sesión)
export function exercisesMap(exIds, opts = {}) {
  const p = new Set(), s = new Set();
  for (const id of exIds) { const r = exerciseRegions(id); r.p.forEach(x => p.add(x)); r.s.forEach(x => s.add(x)); }
  for (const x of p) s.delete(x);
  return bodyMap({ p, s }, opts);
}

export function unitFor(kind) {
  return { w: 'reps', bw: 'reps', t: 'seg', c: 'min' }[kind] || 'reps';
}

export function setLabel(kind, s) {
  if (kind === 'w') return `${num(s.w)} kg × ${s.r}`;
  if (kind === 'bw') return (+s.w ? `+${num(s.w)} kg × ` : '') + `${s.r} reps`;
  if (kind === 't') return `${s.r} s`;
  if (kind === 'c') return `${s.r} min${+s.w ? ` · ${num(s.w)} km` : ''}`;
  return '';
}

// Escala visual de % grasa
function bfScale(bf, sex) {
  const max = sex === 'f' ? 45 : 40;
  const zones = sex === 'f'
    ? [[14, 'var(--info)'], [21, 'var(--ok)'], [25, '#8ce99a'], [32, 'var(--warn)'], [45, 'var(--bad)']]
    : [[6, 'var(--info)'], [14, 'var(--ok)'], [18, '#8ce99a'], [25, 'var(--warn)'], [40, 'var(--bad)']];
  let prev = 0;
  const segs = zones.map(([z, c]) => { const w = ((z - prev) / max) * 100; prev = z; return `<i style="width:${w}%;background:${c}"></i>`; }).join('');
  const pos = Math.min(98, (bf / max) * 100);
  return `<div class="bfscale"><div class="bfs-bar">${segs}</div><div class="bfs-mark" style="left:${pos}%"><span>${num(bf)}%</span></div>
    <div class="bfs-l"><span>Esencial</span><span>Atlético</span><span>Fitness</span><span>Promedio</span><span>Elevado</span></div></div>`;
}

export function analysisHTML(p, { compact = false } = {}) {
  const a = analyze(p);
  const n = a.nutrition;
  const g = GOALS[a.goal];
  const stat = (label, value, sub = '', color = '') => `<div class="stat"><div class="stat-l">${label}</div><div class="stat-v" ${color ? `style="color:${color}"` : ''}>${value}</div>${sub ? `<div class="stat-s">${sub}</div>` : ''}</div>`;
  return `
    <div class="card glow">
      <div class="row between wrap gap">
        <div>
          <div class="eyebrow">Grasa corporal estimada</div>
          <div class="huge" style="color:${a.bfCat?.c || 'inherit'}">${a.bf != null ? num(a.bf) + '%' : '—'}</div>
          <div class="muted small">${a.bfCat ? `<b style="color:${a.bfCat.c}">${a.bfCat.n}</b> · ` : ''}${a.bfMethod ? `${a.bfMethod}${a.bfMargin ? ` · margen ±${num(a.bfMargin)}%` : ''}` : 'Ingresa edad, peso y altura'}</div>
        </div>
        <div class="goal-pill">${icon('target')}<div><div class="eyebrow">${p.goal === 'auto' || !p.goal ? 'Objetivo recomendado' : 'Tu objetivo'}</div><b>${g.n}</b></div></div>
      </div>
      ${a.bf != null ? bfScale(a.bf, p.sex) : ''}
      ${a.bfDetail && !compact ? precisionTip(a.bfDetail, p) : ''}
    </div>
    <div class="grid stats4">
      ${stat('IMC', a.bmi ?? '—', a.bmiCat ? `<span style="color:${a.bmiCat.c}">${a.bmiCat.n}</span>` : '')}
      ${stat('Masa magra', a.lean ? num(a.lean) + ' kg' : '—', a.fatMass ? `${num(a.fatMass)} kg de grasa` : '')}
      ${stat('Metabolismo basal', a.bmr ? num(a.bmr) + ' kcal' : '—', 'Mifflin-St Jeor')}
      ${stat('Gasto diario', a.tdee ? num(a.tdee) + ' kcal' : '—', ACTIVITY[p.activity]?.n || '')}
      ${stat('FFMI', a.ffmi ?? '—', a.ffmi ? (a.ffmi < 18 ? 'Por debajo del promedio' : a.ffmi < 20 ? 'Promedio' : a.ffmi < 22 ? 'Bueno' : a.ffmi < 24 ? 'Excelente' : 'Superior') : 'Índice de masa libre de grasa')}
      ${stat('Peso saludable', a.range ? `${num(a.range[0])}–${num(a.range[1])} kg` : '—', 'Rango por IMC')}
      ${stat('Agua diaria', a.water ? num(a.water) + ' L' : '—', `≈ ${Math.round((a.water || 0) / 0.25)} vasos`)}
      ${stat('Proteína', n ? n.protein + ' g' : '—', 'por día')}
    </div>
    ${n ? `<div class="card">
      <div class="row between"><h3>Nutrición para ${g.n.toLowerCase()}</h3><span class="big accent">${num(n.kcal)} kcal</span></div>
      <div class="macros">
        ${[['Proteína', n.protein, 4, 'var(--m1)'], ['Carbohidratos', n.carbs, 4, 'var(--m2)'], ['Grasas', n.fat, 9, 'var(--m3)']].map(([l, gr, k, c]) => `
          <div class="macro"><div class="row between"><span>${l}</span><b>${gr} g</b></div>${bar((gr * k / n.kcal) * 100, c)}<div class="muted small">${Math.round(gr * k / n.kcal * 100)}% · ${gr * k} kcal</div></div>`).join('')}
      </div>
      ${!compact ? `<ul class="tips">${goalAdvice(a.goal, a, p).map(t => `<li>${t}</li>`).join('')}</ul>` : ''}
    </div>` : ''}
  `;
}

const LEVEL_TXT = {
  lab: ['Precisión de laboratorio', 'var(--ok)', 4],
  skinfold: ['Precisión alta (pliegues cutáneos)', 'var(--ok)', 3],
  tape: ['Precisión media (cinta métrica)', 'var(--warn)', 2],
  bmi: ['Precisión baja (solo peso y altura)', 'var(--bad)', 1],
};

function precisionTip(d, p) {
  const [t, c, lv] = LEVEL_TXT[d.level];
  const next = d.level === 'bmi' ? `Medí cuello y cintura${p.sex === 'f' ? ' y cadera' : ''} con una cinta métrica para pasar a precisión media.`
    : d.level === 'tape' ? 'Con un plicómetro (cuesta muy poco) y 3 o 7 pliegues pasás a precisión alta.'
    : d.level === 'skinfold' && !d.methods.find(m => m.key === 'jp7')?.v ? 'Completá los 7 pliegues para usar Jackson-Pollock 7, el más completo.'
    : d.level === 'skinfold' ? 'Para el valor de referencia, hacete un DEXA y cargalo como medición directa.' : '';
  return `<div class="prec"><div class="prec-bars">${[1, 2, 3, 4].map(i => `<i style="background:${i <= lv ? c : 'var(--surface-3)'}"></i>`).join('')}</div>
    <div><b style="color:${c}">${t}</b>${next ? `<div class="muted small">${next}</div>` : ''}</div></div>`;
}

// Detalle de todos los métodos de grasa corporal
export function bfBreakdownHTML(p) {
  const a = analyze(p);
  const d = a.bfDetail;
  if (!d) return '';
  const rows = d.methods.map(m => `<div class="bfm ${m.v == null ? 'off' : ''}">
      <div class="grow"><b>${esc(m.n)}</b><div class="muted xs">${esc(m.desc)}${m.v == null && m.needs.length ? ` · <span class="warn-t">Falta: ${esc(m.needs.join(', '))}</span>` : ''}</div></div>
      <div class="bfm-v">${m.v != null ? `<b>${num(m.v)}%</b><small class="muted">±${num(m.see)}</small>` : '<span class="muted">—</span>'}</div>
    </div>`).join('');
  return `<div class="card"><div class="row between wrap gap"><h3>Detalle por método</h3><span class="chip soft">${d.n} de ${d.methods.length} métodos</span></div>
    <p class="muted small">El resultado final (${num(d.v)}% ±${num(d.margin)}) combina todos los métodos disponibles, dando más peso a los más precisos. Cuantas más medidas cargues, más exacto.</p>
    ${rows}</div>`;
}

export function planCard(plan, { why = [], rank = 0, active = false } = {}) {
  return `<a class="card plan-card ${active ? 'is-active' : ''}" href="#/plan/${plan.id}" style="--pc:${plan.color}">
    ${rank === 1 ? '<span class="ribbon">Mejor opción</span>' : ''}
    ${active ? '<span class="ribbon on">Activo</span>' : ''}
    <div class="plan-top"><span class="plan-abbr">${esc(plan.abbr || plan.n.slice(0, 2))}</span><div class="plan-mini">${exercisesMap(plan.routines.flatMap(r => r.ex.map(e => e[0])), { labels: false })}</div></div>
    <h3>${esc(plan.n)}</h3>
    <div class="chips">
      <span class="chip">${plan.days} días</span>
      <span class="chip">${LEVELS[plan.level]}</span>
      <span class="chip">${EQ_LABEL[plan.eq]}</span>
    </div>
    <p class="muted small">${esc(plan.d)}</p>
    ${why.length ? `<ul class="why">${why.slice(0, 3).map(w => `<li>✓ ${w}</li>`).join('')}</ul>` : ''}
    <div class="chips">${plan.goals.slice(0, 3).map(g => `<span class="chip soft">${GOALS[g].n}</span>`).join('')}</div>
  </a>`;
}

export const eqLabel = eq => EQUIPMENT[eq] || eq;
