// Historial: sesiones, línea de tiempo completa y diario personal.
import { S, save, uid, sortedWorkouts, workoutStats, dayKey } from '../store.js';
import { on, forms, inputs, esc, num, go, toast, confirmDlg, refresh, fmtDate, fmtDay, fmtTime, fmtDur, empty, bigKg } from '../ui.js';
import { getEx, MUSCLES } from '../data/exercises.js';
import { getPlan } from '../data/plans.js';
import { heatmap } from '../charts.js';
import { ACHIEVEMENTS, checkAchievements } from '../game.js';
import { exBadge, setLabel } from './shared.js';
import { goalLabel } from './goals.js';
import { startWorkout } from './workout.js';
import { icon } from '../icons.js';
import { exercisesMap } from './shared.js';
import { bodyMap, regionLoad } from '../anatomy.js';
const sessionMap = w => bodyMap({ p: new Set(), s: new Set(), w: regionLoad([w]).w });
const ICONS = ['dumbbell', 'trophy', 'scale', 'target', 'check', 'flag', 'map', 'note', 'user'];

let tab = 'sessions';
const MOODS = ['', '😫', '😕', '😐', '🙂', '🤩'];

function sessionRow(w) {
  const st = w.stats || workoutStats(w);
  const muscles = Object.entries(st.muscles).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => MUSCLES[m]?.n).join(', ');
  return `<a class="card-row sess" href="#/session/${w.id}">
    <div class="sess-date"><b>${new Date(w.start).getDate()}</b><span>${new Date(w.start).toLocaleDateString('es-AR', { weekday: 'short' })}</span></div>
    <div class="grow"><b>${esc(w.name)}</b> ${w.prs?.length ? `<span class="chip gold xs">${w.prs.length} PR</span>` : ''}
      <div class="muted small">${fmtDur(st.duration)} · ${num(st.volume)} kg · ${st.sets} series · ${muscles}</div></div>
    <span class="mood">${MOODS[w.mood] || ''}</span></a>`;
}

function timelineEvents() {
  const ev = [];
  if (S.profile) ev.push({ t: S.profile.createdAt, e: 'user', title: 'Empezaste tu camino en GymProgress', sub: `${S.profile.weight} kg · ${S.profile.height} cm` });
  for (const w of S.workouts) {
    const st = w.stats || workoutStats(w);
    ev.push({ t: w.start, e: 'dumbbell', title: `Entrenamiento: ${esc(w.name)}`, sub: `${fmtDur(st.duration)} · ${num(st.volume)} kg · ${st.sets} series`, href: `#/session/${w.id}` });
    for (const pr of w.prs || []) ev.push({ t: w.end || w.start, e: 'trophy', title: `Récord en ${esc(getEx(pr.exId).n)}`, sub: `${pr.type}: ${num(pr.value)} (antes ${num(pr.prev)})`, cls: 'gold' });
  }
  for (const b of S.bodyLogs) ev.push({ t: b.date, e: 'scale', title: `Registro corporal: ${num(b.weight)} kg`, sub: [b.bf != null ? `${num(b.bf)}% grasa` : '', b.waist ? `cintura ${b.waist} cm` : '', esc(b.notes || '')].filter(Boolean).join(' · '), href: '#/body' });
  for (const [id, t] of Object.entries(S.achievements)) { const a = ACHIEVEMENTS.find(x => x.id === id); if (a) ev.push({ t, e: 'trophy', title: `Logro desbloqueado: ${a.n}`, sub: a.d, cls: 'gold', href: '#/achievements' }); }
  for (const g of S.goals) {
    ev.push({ t: g.createdAt, e: 'target', title: `Nueva meta: ${esc(goalLabel(g))}`, href: '#/goals' });
    if (g.doneAt) ev.push({ t: g.doneAt, e: 'check', title: `¡Meta cumplida! ${esc(goalLabel(g))}`, cls: 'gold', href: '#/goals' });
  }
  if (S.activePlan) { const p = getPlan(S.activePlan.planId); ev.push({ t: S.activePlan.startedAt, e: 'map', title: `Comenzaste el plan ${esc(p?.n || '')}`, href: `#/plan/${p?.id}` }); }
  for (const j of S.journal) ev.push({ t: j.date, e: 'note', title: 'Entrada de diario', sub: esc(j.text).slice(0, 140) });
  return ev.sort((a, b) => b.t - a.t);
}

function groupByMonth(items, getT) {
  const groups = [];
  let cur = null;
  for (const it of items) {
    const k = new Date(getT(it)).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
    if (!cur || cur.k !== k) { cur = { k, items: [] }; groups.push(cur); }
    cur.items.push(it);
  }
  return groups;
}

export function renderList() {
  const ws = sortedWorkouts();
  const counts = new Map();
  ws.forEach(w => { const k = dayKey(w.start); counts.set(k, (counts.get(k) || 0) + 1); });
  let body = '';
  if (tab === 'sessions') {
    body = ws.length ? groupByMonth(ws, w => w.start).map(g => `<h3 class="month">${g.k} <span class="muted small">· ${g.items.length} entrenos · ${bigKg(g.items.reduce((a, w) => a + (w.stats?.volume || 0), 0))}</span></h3><div class="list">${g.items.map(sessionRow).join('')}</div>`).join('')
      : empty('', 'Todavía no hay entrenamientos', 'Cuando termines uno aparecerá aquí con todos sus detalles.', '<a class="btn primary" href="#/routines">Entrenar ahora</a>');
  } else if (tab === 'timeline') {
    const ev = timelineEvents();
    body = `<p class="muted small">Todo tu proceso documentado: entrenamientos, récords, medidas, logros y metas.</p>` + groupByMonth(ev, e => e.t).map(g => `<h3 class="month">${g.k}</h3><div class="timeline">${g.items.map(e => `
      <${e.href ? `a href="${e.href}"` : 'div'} class="tl-item ${e.cls || ''}"><span class="tl-dot">${ICONS.includes(e.e) ? icon(e.e) : e.e}</span><div class="tl-body"><div class="muted xs">${fmtDay(e.t)} · ${fmtTime(e.t)}</div><b>${e.title}</b>${e.sub ? `<div class="muted small">${e.sub}</div>` : ''}</div></${e.href ? 'a' : 'div'}>`).join('')}</div>`).join('');
  } else {
    const js = [...S.journal].sort((a, b) => b.date - a.date);
    body = `
      <form class="card" data-form="journal">
        <h3>¿Cómo va tu proceso hoy?</h3>
        <div class="opts mood">${MOODS.slice(1).map((m, i) => `<label class="opt"><input type="radio" name="mood" value="${i + 1}" ${i === 3 ? 'checked' : ''}><div>${m}</div></label>`).join('')}</div>
        <textarea class="input mt" name="text" rows="3" required placeholder="Sensaciones, sueño, alimentación, motivación, lesiones…"></textarea>
        <div class="row end mt"><button class="btn primary">Guardar entrada</button></div>
      </form>
      ${js.map(j => `<div class="card journal"><div class="row between"><span class="muted small">${fmtDay(j.date)} · ${fmtTime(j.date)}</span><span>${MOODS[j.mood] || ''} <button class="icon-btn xs" data-action="journal-del" data-id="${j.id}">✕</button></span></div><p>${esc(j.text).replace(/\n/g, '<br>')}</p></div>`).join('')}`;
  }
  return {
    title: 'Historial',
    html: `
      <div class="page-head"><h1>Historial</h1></div>
      <div class="card"><div class="row between"><h3>Constancia (últimas 20 semanas)</h3><span class="muted small">${ws.length} entrenos totales</span></div>${heatmap(counts, 20)}</div>
      <div class="tabs">
        ${[['sessions', 'Sesiones'], ['timeline', 'Línea de tiempo'], ['journal', 'Diario']].map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-action="hist-tab" data-t="${k}">${n}</button>`).join('')}
      </div>
      ${body}`,
  };
}

export function renderDetail(id) {
  const w = S.workouts.find(x => x.id === id);
  if (!w) return empty('', 'Sesión no encontrada', '', '<a class="btn" href="#/history">Volver</a>');
  const st = w.stats || workoutStats(w);
  const prIds = new Set((w.prs || []).map(p => p.exId));
  return {
    title: w.name,
    html: `
      <a class="back" href="#/history">← Historial</a>
      <div class="card glow">
        <div class="eyebrow">${fmtDay(w.start)} · ${fmtTime(w.start)}–${fmtTime(w.end)}</div>
        <h1>${esc(w.name)}</h1>
        <div class="wk-stats big">
          <div><b>${fmtDur(st.duration)}</b><span>duración</span></div>
          <div><b>${num(st.volume)}</b><span>kg volumen</span></div>
          <div><b>${st.sets}</b><span>series</span></div>
          <div><b>${st.reps}</b><span>reps</span></div>
          ${w.xp ? `<div><b class="accent">+${w.xp}</b><span>XP</span></div>` : ''}
        </div>
        ${w.mood || w.rpe ? `<div class="chips">${w.mood ? `<span class="chip">Ánimo ${MOODS[w.mood]}</span>` : ''}${w.rpe ? `<span class="chip">RPE ${w.rpe}/10</span>` : ''}</div>` : ''}
      </div>
      <div class="card"><h3>Músculos trabajados</h3><div class="map-wide">${sessionMap(w)}</div></div>
      ${w.prs?.length ? `<div class="card gold-card"><h3>Récords personales</h3>${w.prs.map(p => `<div class="row between"><span>${esc(getEx(p.exId).n)}</span><b>${p.type}: ${num(p.value)} <span class="muted small">(antes ${num(p.prev)})</span></b></div>`).join('')}</div>` : ''}
      ${w.exercises.map(e => { const ex = getEx(e.exId); return `
        <div class="card">
          <a class="row gap" href="#/exercise/${e.exId}">${exBadge(e.exId)}<div class="grow"><b>${esc(ex.n)}</b> ${prIds.has(e.exId) ? '' : ''}<div class="muted small">${MUSCLES[ex.m]?.n}</div></div></a>
          <div class="sets-inline mt">${e.sets.map((s, i) => `<span class="set-pill ${s.t !== 'n' ? 't-' + s.t : ''}"><i>${i + 1}</i> ${setLabel(ex.kind, s)}</span>`).join('')}</div>
        </div>`; }).join('')}
      <label class="field"><span>Notas</span><textarea class="input" rows="3" data-input="sess-notes" data-id="${w.id}">${esc(w.notes || '')}</textarea></label>
      <div class="row gap wrap mt">
        <button class="btn primary" data-action="sess-repeat" data-id="${w.id}">Repetir</button>
        <button class="btn ghost" data-action="sess-to-routine" data-id="${w.id}">Guardar como rutina</button>
        <button class="btn ghost" data-action="sess-share" data-id="${w.id}">Compartir</button>
        <button class="btn ghost danger-t" data-action="sess-del" data-id="${w.id}">Eliminar</button>
      </div>`,
  };
}

const W = id => S.workouts.find(x => x.id === id);
inputs['sess-notes'] = el => { W(el.dataset.id).notes = el.value; save(); };

on({
  'hist-tab': el => { tab = el.dataset.t; refresh(); },
  'sess-del': async el => {
    if (!await confirmDlg('¿Eliminar sesión?', 'Se borrará del historial y de tus estadísticas. No se puede deshacer.', 'Eliminar', true)) return;
    const w = W(el.dataset.id);
    S.xp = Math.max(0, (S.xp || 0) - (w.xp || 0));
    S.workouts = S.workouts.filter(x => x.id !== el.dataset.id);
    save(); go('/history');
  },
  'sess-repeat': el => {
    const w = W(el.dataset.id);
    if (w.routineId && S.routines.some(r => r.id === w.routineId)) return startWorkout(w.routineId);
    const r = sessToRoutine(w, true);
    startWorkout(r.id);
  },
  'sess-to-routine': el => { const r = sessToRoutine(W(el.dataset.id)); toast('Rutina creada ', 'ok'); checkAchievements(); go(`/routine/${r.id}`); },
  'sess-share': async el => {
    const w = W(el.dataset.id), st = w.stats || workoutStats(w);
    const txt = `${w.name} — ${fmtDate(w.start)}\n${fmtDur(st.duration)} · ${num(st.volume)} kg · ${st.sets} series\n` +
      w.exercises.map(e => `• ${getEx(e.exId).n}: ${e.sets.map(s => setLabel(getEx(e.exId).kind, s)).join(', ')}`).join('\n') +
      (w.prs?.length ? `\n${w.prs.length} récord(s) personal(es)` : '') + '\n#GymProgress';
    try {
      if (navigator.share) await navigator.share({ text: txt });
      else { await navigator.clipboard.writeText(txt); toast('Copiado al portapapeles ', 'ok'); }
    } catch { /* cancelado */ }
  },
  'journal-del': async el => {
    if (!await confirmDlg('¿Eliminar entrada?', '', 'Eliminar', true)) return;
    S.journal = S.journal.filter(j => j.id !== el.dataset.id); save(); refresh();
  },
});

function sessToRoutine(w, silent) {
  const r = { id: uid(), name: w.name, color: '#4c8dff', createdAt: Date.now(), exercises: w.exercises.map(e => ({ exId: e.exId, sets: e.sets.length, reps: e.target || String(e.sets[0]?.r || ''), rest: e.rest ?? 90, note: e.note })) };
  S.routines.push(r); save();
  return r;
}

forms.journal = (f, d) => {
  S.journal.push({ id: uid(), date: Date.now(), text: d.text.trim(), mood: +d.mood });
  save();
  checkAchievements().forEach(a => toast(`Logro: <b>${a.n}</b> +${a.xp} XP`, 'gold'));
  toast('Entrada guardada ', 'ok');
  refresh();
};
