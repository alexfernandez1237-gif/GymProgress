// Componentes compartidos entre vistas.
import { esc, num, bar } from '../ui.js';
import { analyze, goalAdvice, ACTIVITY } from '../calc.js';
import { GOALS, LEVELS, EQ_LABEL } from '../data/plans.js';
import { MUSCLES, getEx, EQUIPMENT } from '../data/exercises.js';

export const muscleChip = m => `<span class="chip" style="--c:${MUSCLES[m]?.c}">${MUSCLES[m]?.e || ''} ${MUSCLES[m]?.n || m}</span>`;

export function exBadge(exId) {
  const ex = getEx(exId);
  return `<span class="ex-ic" style="--c:${MUSCLES[ex.m]?.c}">${MUSCLES[ex.m]?.e || '🏋️'}</span>`;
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
          <div class="muted small">${a.bfCat ? `<b style="color:${a.bfCat.c}">${a.bfCat.n}</b> · ` : ''}${a.bfMethod || 'Ingresa edad, peso y altura'}</div>
        </div>
        <div class="goal-pill"><span>${g.e}</span><div><div class="eyebrow">${p.goal === 'auto' || !p.goal ? 'Objetivo recomendado' : 'Tu objetivo'}</div><b>${g.n}</b></div></div>
      </div>
      ${a.bf != null ? bfScale(a.bf, p.sex) : ''}
      ${a.bfMethod?.startsWith('Deurenberg') && !compact ? `<p class="tip">💡 Para una estimación más precisa, agrega tus medidas de cuello y cintura${p.sex === 'f' ? ' y cadera' : ''} (método de la Marina).</p>` : ''}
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
      <div class="row between"><h3>🍽️ Nutrición para ${g.n.toLowerCase()}</h3><span class="big accent">${num(n.kcal)} kcal</span></div>
      <div class="macros">
        ${[['Proteína', n.protein, 4, 'var(--m1)'], ['Carbohidratos', n.carbs, 4, 'var(--m2)'], ['Grasas', n.fat, 9, 'var(--m3)']].map(([l, gr, k, c]) => `
          <div class="macro"><div class="row between"><span>${l}</span><b>${gr} g</b></div>${bar((gr * k / n.kcal) * 100, c)}<div class="muted small">${Math.round(gr * k / n.kcal * 100)}% · ${gr * k} kcal</div></div>`).join('')}
      </div>
      ${!compact ? `<ul class="tips">${goalAdvice(a.goal, a, p).map(t => `<li>${t}</li>`).join('')}</ul>` : ''}
    </div>` : ''}
  `;
}

export function planCard(plan, { why = [], rank = 0, active = false } = {}) {
  return `<a class="card plan-card ${active ? 'is-active' : ''}" href="#/plan/${plan.id}" style="--pc:${plan.color}">
    ${rank === 1 ? '<span class="ribbon">⭐ Mejor opción</span>' : ''}
    ${active ? '<span class="ribbon on">✅ Activo</span>' : ''}
    <div class="plan-emoji">${plan.e}</div>
    <h3>${esc(plan.n)}</h3>
    <div class="chips">
      <span class="chip">📆 ${plan.days} días</span>
      <span class="chip">${'⭐'.repeat(plan.level)} ${LEVELS[plan.level]}</span>
      <span class="chip">${plan.eq === 'gym' ? '🏢' : plan.eq === 'home' ? '🏠' : '🤸'} ${EQ_LABEL[plan.eq]}</span>
    </div>
    <p class="muted small">${esc(plan.d)}</p>
    ${why.length ? `<ul class="why">${why.slice(0, 3).map(w => `<li>✓ ${w}</li>`).join('')}</ul>` : ''}
    <div class="chips">${plan.goals.slice(0, 3).map(g => `<span class="chip soft">${GOALS[g].e} ${GOALS[g].n}</span>`).join('')}</div>
  </a>`;
}

export const eqLabel = eq => EQUIPMENT[eq] || eq;
