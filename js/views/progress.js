// Progreso: estadísticas y gráficos de entrenamiento, fuerza y cuerpo.
import { S, sortedWorkouts, workoutStats, weekStart, exerciseHistory, totals, weekStreak, sortedBodyLogs, currentWeight } from '../store.js';
import { on, inputs, esc, num, refresh, fmtDur, bigKg, empty, bar } from '../ui.js';
import { getEx, MUSCLES } from '../data/exercises.js';
import { lineChart, barChart, donut, sparkline } from '../charts.js';
import { strengthLevel } from '../calc.js';
import { setLabel } from './shared.js';
import { bodyMap, regionLoad, REGIONS } from '../anatomy.js';

let tab = 'overview', exSel = null, mapDays = 7;

function weeklySeries(n = 12) {
  const now = weekStart();
  const weeks = Array.from({ length: n }, (_, i) => now - (n - 1 - i) * 7 * 864e5);
  const map = new Map(weeks.map(w => [w, { count: 0, volume: 0, sets: 0, dur: 0 }]));
  for (const w of S.workouts) {
    const k = weekStart(w.start);
    const m = map.get(k);
    if (!m) continue;
    const st = w.stats || workoutStats(w);
    m.count++; m.volume += st.volume; m.sets += st.sets; m.dur += st.duration;
  }
  return weeks.map(w => ({ w, ...map.get(w), label: new Date(w).toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric' }) }));
}

function muscleSets(days = 30) {
  const since = Date.now() - days * 864e5;
  const m = {};
  for (const w of S.workouts) {
    if (w.start < since) continue;
    for (const e of w.exercises) {
      const ex = getEx(e.exId);
      const n = e.sets.filter(s => s.done).length;
      m[ex.m] = (m[ex.m] || 0) + n;
      for (const s of ex.sec) m[s] = (m[s] || 0) + n * 0.5;
    }
  }
  return m;
}

function muscleHeat() {
  const since = Date.now() - mapDays * 864e5;
  const { w, raw } = regionLoad(S.workouts.filter(x => x.start >= since));
  const top = Object.entries(raw).sort((a, b) => b[1] - a[1]);
  const untouched = Object.keys(REGIONS).filter(r => !raw[r]);
  return `<div class="card">
    <div class="row between wrap gap"><h3>Mapa muscular</h3>
      <div class="seg-ctl sm">${[[7, '7 días'], [30, '30 días'], [90, '90 días']].map(([d, n]) => `<button class="${mapDays === d ? 'on' : ''}" data-action="map-days" data-d="${d}">${n}</button>`).join('')}</div></div>
    <div class="heat-wrap">
      <div class="map-wide">${bodyMap({ p: new Set(), s: new Set(), w })}</div>
      <div class="heat-list">
        ${top.length ? top.slice(0, 8).map(([r, v]) => `<div class="mrow"><span>${REGIONS[r]}</span>${bar((v / top[0][1]) * 100)}<b>${Math.round(v)}</b></div>`).join('') : '<p class="muted small">Sin entrenamientos en este período.</p>'}
        ${untouched.length && top.length ? `<p class="muted xs mt">Sin trabajar: ${untouched.map(r => REGIONS[r]).join(', ')}.</p>` : ''}
        <p class="muted xs">Series por músculo (las secundarias cuentan 0,5).</p>
      </div>
    </div>
  </div>`;
}

function overview() {
  const t = totals();
  const ws = weeklySeries(12);
  const ms = muscleSets(30);
  const msWeek = muscleSets(7);
  const avgDur = t.workouts ? t.duration / t.workouts : 0;
  const dow = Array(7).fill(0);
  S.workouts.forEach(w => dow[(new Date(w.start).getDay() + 6) % 7]++);
  const performed = [...new Set(S.workouts.flatMap(w => w.exercises.map(e => e.exId)))];
  const top = performed.map(id => ({ id, h: exerciseHistory(id) })).filter(x => x.h.length && getEx(x.id).kind === 'w')
    .sort((a, b) => b.h.length - a.h.length).slice(0, 8);
  const groups = ['pecho', 'espalda', 'hombros', 'biceps', 'triceps', 'cuadriceps', 'femorales', 'gluteos', 'gemelos', 'core'];
  return `
    <div class="grid stats4">
      <div class="stat"><div class="stat-l">Entrenamientos</div><div class="stat-v">${t.workouts}</div></div>
      <div class="stat"><div class="stat-l">Volumen total</div><div class="stat-v">${bigKg(t.volume)}</div></div>
      <div class="stat"><div class="stat-l">Series totales</div><div class="stat-v">${num(t.sets)}</div></div>
      <div class="stat"><div class="stat-l">Tiempo entrenado</div><div class="stat-v">${fmtDur(t.duration)}</div></div>
      <div class="stat"><div class="stat-l">Récords (PRs)</div><div class="stat-v gold-t">${t.prs}</div></div>
      <div class="stat"><div class="stat-l">Racha semanal</div><div class="stat-v">${weekStreak()}</div></div>
      <div class="stat"><div class="stat-l">Duración media</div><div class="stat-v">${fmtDur(avgDur)}</div></div>
      <div class="stat"><div class="stat-l">Ejercicios distintos</div><div class="stat-v">${performed.length}</div></div>
    </div>
    ${muscleHeat()}
    <div class="grid two">
      <div class="card"><h3>Entrenamientos por semana</h3>${barChart(ws.map(w => ({ label: w.label, value: w.count })), { unit: 'entrenos' })}</div>
      <div class="card"><h3>Volumen semanal (kg)</h3>${lineChart(ws.map(w => ({ x: w.w, y: w.volume })), { unit: 'kg', color: 'var(--info)', id: 'vol' })}</div>
    </div>
    <div class="grid two">
      <div class="card"><h3>Distribución muscular (30 días)</h3>${donut(Object.entries(ms).filter(([k]) => MUSCLES[k]).map(([k, v]) => ({ label: MUSCLES[k].n, value: Math.round(v), color: MUSCLES[k].c })), { center: Math.round(Object.values(ms).reduce((a, b) => a + b, 0)) + '<tspan x="50%" dy="16" class="donut-s">series</tspan>' })}</div>
      <div class="card"><h3>Series por músculo esta semana</h3><p class="muted xs">Rango recomendado para crecer: 10–20 series semanales.</p>
        ${groups.map(g => { const v = Math.round(msWeek[g] || 0); const c = v < 6 ? 'var(--bad)' : v < 10 ? 'var(--warn)' : v <= 20 ? 'var(--ok)' : 'var(--info)'; return `<div class="mrow"><span>${MUSCLES[g].n}</span>${bar((v / 20) * 100, c)}<b>${v}</b></div>`; }).join('')}
      </div>
    </div>
    <div class="grid two">
      <div class="card"><h3>¿Qué días entrenás?</h3>${barChart(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((l, i) => ({ label: l, value: dow[i] })), { color: 'var(--m2)' })}</div>
      <div class="card"><h3>Duración por semana (min)</h3>${barChart(ws.map(w => ({ label: w.label, value: Math.round(w.dur / 60000) })), { color: 'var(--m3)', unit: 'min' })}</div>
    </div>
    ${top.length ? `<div class="card"><h3>Tus ejercicios principales</h3><div class="list">
      ${top.map(({ id, h }) => { const first = h[0].best, last = h.at(-1).best, diff = last - first; return `<a class="ex-row card-row" href="#/exercise/${id}"><div class="grow"><b>${esc(getEx(id).n)}</b><div class="muted small">${h.length} sesiones · 1RM est. ${num(last)} kg</div></div>${sparkline(h.map(x => x.best))}<span class="chip ${diff > 0 ? 'ok' : ''}">${diff >= 0 ? '+' : ''}${num(diff)} kg</span></a>`; }).join('')}
    </div></div>` : ''}`;
}

function strength() {
  const performed = [...new Set(S.workouts.flatMap(w => w.exercises.map(e => e.exId)))];
  if (!performed.length) return empty('', 'Sin datos de fuerza', 'Entrená y registrá tus pesos para ver la evolución.');
  if (!exSel || !performed.includes(exSel)) exSel = ['press_banca', 'sentadilla', 'peso_muerto'].find(x => performed.includes(x)) || performed[0];
  const ex = getEx(exSel);
  const h = exerciseHistory(exSel);
  const bw = currentWeight();
  const big = ['press_banca', 'sentadilla', 'peso_muerto', 'press_militar'];
  return `
    <div class="grid stats4">${big.map(id => {
      const hh = exerciseHistory(id);
      const best = hh.length ? Math.max(...hh.map(x => x.best)) : 0;
      const lvl = strengthLevel(id, best, bw, S.profile?.sex);
      return `<a class="stat" href="#/exercise/${id}"><div class="stat-l">${getEx(id).n}</div><div class="stat-v">${best ? num(best) + ' kg' : '—'}</div><div class="stat-s">${lvl ? lvl.level + ` · ${lvl.ratio}× PC` : 'Sin registros'}</div>${sparkline(hh.map(x => x.best))}</a>`;
    }).join('')}</div>
    ${(() => { const tot = big.map(id => { const hh = exerciseHistory(id); return hh.length ? Math.max(...hh.map(x => x.best)) : 0; }); const sum = tot[0] + tot[1] + tot[2]; return sum ? `<div class="card row between"><div><h3>Total powerlifting (1RM est.)</h3><p class="muted small">Banca + Sentadilla + Peso muerto</p></div><div class="huge accent">${num(sum)} kg</div></div>` : ''; })()}
    <div class="card">
      <label class="field"><span>Ejercicio</span><select class="input" data-input="prog-ex">${performed.map(id => `<option value="${id}" ${id === exSel ? 'selected' : ''}>${esc(getEx(id).n)}</option>`).join('')}</select></label>
      <h3>${ex.kind === 'w' ? '1RM estimado' : 'Mejor marca'} — ${esc(ex.n)}</h3>
      ${lineChart(h.map(x => ({ x: x.date, y: x.best, label: x.bestSet ? setLabel(ex.kind, x.bestSet) : '' })), { id: 'st' })}
      ${ex.kind === 'w' ? `<h3 class="mt">Volumen por sesión (kg)</h3>${barChart(h.slice(-16).map(x => ({ label: new Date(x.date).toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric' }), value: Math.round(x.vol) })), { color: 'var(--info)' })}` : ''}
      <a class="btn ghost sm mt" href="#/exercise/${exSel}">Ver detalle completo →</a>
    </div>`;
}

function bodyTab() {
  const logs = sortedBodyLogs();
  if (!logs.length) return empty('', 'Sin registros corporales', '', '<a class="btn primary" href="#/body">Registrar medidas</a>');
  const wGoal = S.goals.find(g => g.type === 'weight' && !g.doneAt)?.target ?? null;
  const bfGoal = S.goals.find(g => g.type === 'bf' && !g.doneAt)?.target ?? null;
  const first = logs[0], last = logs.at(-1);
  const d = (k) => last[k] != null && first[k] != null ? +(last[k] - first[k]).toFixed(1) : null;
  const delta = (v, u, invert = true) => v == null ? '—' : `<span style="color:${(invert ? v <= 0 : v >= 0) ? 'var(--ok)' : 'var(--bad)'}">${v > 0 ? '+' : ''}${num(v)} ${u}</span>`;
  const lean = l => l.bf != null && l.weight ? l.weight * (1 - l.bf / 100) : null;
  const leanD = lean(last) != null && lean(first) != null ? +(lean(last) - lean(first)).toFixed(1) : null;
  const charts = [['waist', 'Cintura (cm)', 'var(--m3)'], ['arm', 'Brazo (cm)', 'var(--m1)'], ['chest', 'Pecho (cm)', 'var(--m2)'], ['thigh', 'Muslo (cm)', '#38d9a9']]
    .filter(([k]) => logs.filter(l => l[k]).length >= 1);
  return `
    <div class="grid stats4">
      <div class="stat"><div class="stat-l">Cambio de peso</div><div class="stat-v">${delta(d('weight'), 'kg', S.profile?.goal !== 'muscle')}</div><div class="stat-s">desde ${new Date(first.date).toLocaleDateString('es-AR')}</div></div>
      <div class="stat"><div class="stat-l">Cambio % grasa</div><div class="stat-v">${delta(d('bf'), '%')}</div></div>
      <div class="stat"><div class="stat-l">Cambio masa magra</div><div class="stat-v">${delta(leanD, 'kg', false)}</div></div>
      <div class="stat"><div class="stat-l">Cambio cintura</div><div class="stat-v">${delta(d('waist'), 'cm')}</div></div>
    </div>
    <div class="card"><h3>Peso corporal</h3>${lineChart(logs.filter(l => l.weight).map(l => ({ x: l.date, y: +l.weight })), { unit: 'kg', goal: wGoal, id: 'bw' })}</div>
    <div class="card"><h3>% de grasa corporal</h3>${lineChart(logs.filter(l => l.bf != null).map(l => ({ x: l.date, y: +l.bf })), { unit: '%', color: 'var(--m3)', goal: bfGoal, id: 'bf' })}</div>
    <div class="card"><h3>Masa magra (kg)</h3>${lineChart(logs.filter(l => lean(l)).map(l => ({ x: l.date, y: Math.round(lean(l) * 10) / 10 })), { unit: 'kg', color: 'var(--ok)', id: 'lean' })}</div>
    <div class="grid two">${charts.map(([k, n, c]) => `<div class="card"><h3>${n}</h3>${lineChart(logs.filter(l => l[k]).map(l => ({ x: l.date, y: +l[k] })), { unit: 'cm', color: c, id: 'b' + k })}</div>`).join('')}</div>`;
}

export function render() {
  return {
    title: 'Progreso',
    html: `
      <div class="page-head"><h1>Progreso</h1><p class="muted">Todo lo que lograste, en números y gráficos.</p></div>
      <div class="tabs">${[['overview', 'Resumen'], ['strength', 'Fuerza'], ['body', 'Cuerpo']].map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-action="prog-tab" data-t="${k}">${n}</button>`).join('')}</div>
      ${S.workouts.length || tab === 'body' ? { overview, strength, body: bodyTab }[tab]() : empty('', 'Tu progreso aparecerá aquí', 'Completá tu primer entrenamiento para empezar a ver estadísticas.', '<a class="btn primary" href="#/routines">Entrenar</a>')}`,
  };
}

on({ 'prog-tab': el => { tab = el.dataset.t; refresh(); }, 'map-days': el => { mapDays = +el.dataset.d; refresh(); } });
inputs['prog-ex'] = el => { exSel = el.value; refresh(); };
