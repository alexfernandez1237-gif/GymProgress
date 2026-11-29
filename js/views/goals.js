// Metas personales: peso, % grasa, fuerza y constancia.
import { S, save, uid, bestsFor, currentWeight, sortedBodyLogs } from '../store.js';
import { on, forms, inputs, esc, num, modal, closeModal, refresh, toast, fmtDate, bar, empty, confirmDlg, confetti } from '../ui.js';
import { getEx, allExercises } from '../data/exercises.js';
import { analyze } from '../calc.js';
import { checkAchievements } from '../game.js';
import { icon } from '../icons.js';

const TYPES = {
  weight: { n: 'Peso corporal', i: 'scale', u: 'kg' },
  bf: { n: '% de grasa', i: 'fire', u: '%' },
  lift: { n: 'Levantamiento (1RM)', i: 'dumbbell', u: 'kg' },
  count: { n: 'Cantidad de entrenamientos', i: 'calendar', u: 'entrenos' },
};

function currentBF() {
  const l = sortedBodyLogs().filter(x => x.bf != null).at(-1);
  return l?.bf ?? analyze(S.profile)?.bf;
}

export function currentValue(g) {
  if (g.type === 'weight') return currentWeight();
  if (g.type === 'bf') return currentBF();
  if (g.type === 'lift') return bestsFor(g.exId).score;
  if (g.type === 'count') return S.workouts.filter(w => w.start >= g.createdAt).length;
  return 0;
}

export function goalProgress(g) {
  const cur = currentValue(g) ?? 0;
  let pct;
  if (g.type === 'count') pct = (cur / g.target) * 100;
  else if (g.type === 'lift') pct = g.start >= g.target ? 100 : ((cur - g.start) / (g.target - g.start)) * 100;
  else pct = g.start === g.target ? 100 : ((g.start - cur) / (g.start - g.target)) * 100;
  return { cur, pct: Math.max(0, Math.min(100, Math.round(pct || 0))) };
}

export const goalLabel = g => g.type === 'lift' ? `${getEx(g.exId).n}: ${num(g.target)} kg` : `${TYPES[g.type].n}: ${num(g.target)} ${TYPES[g.type].u}`;

export function checkGoals() {
  const done = [];
  for (const g of S.goals) {
    if (g.doneAt) continue;
    if (goalProgress(g).pct >= 100) { g.doneAt = Date.now(); done.push({ ...g, label: goalLabel(g) }); }
  }
  if (done.length) save();
  return done;
}

export function goalCard(g) {
  const t = TYPES[g.type];
  const { cur, pct } = goalProgress(g);
  const daysLeft = g.deadline ? Math.ceil((g.deadline - Date.now()) / 864e5) : null;
  return `<div class="card goal ${g.doneAt ? 'done' : ''}">
    <div class="row between gap"><div class="row gap"><span class="goal-e">${icon(g.doneAt ? 'check' : t.i)}</span><div><b>${esc(goalLabel(g))}</b>
      <div class="muted small">Actual: ${num(cur ?? 0)} ${t.u}${g.type !== 'count' ? ` · inicio ${num(g.start)} ${t.u}` : ''}${daysLeft != null && !g.doneAt ? ` · ${daysLeft >= 0 ? `${daysLeft} días restantes` : 'vencida'}` : ''}${g.doneAt ? ` · cumplida el ${fmtDate(g.doneAt)}` : ''}</div></div></div>
      <b class="accent">${pct}%</b></div>
    ${bar(pct, g.doneAt ? 'var(--ok)' : 'var(--accent)')}
    <div class="row end"><button class="btn ghost xs danger-t" data-action="goal-del" data-id="${g.id}">Eliminar</button></div>
  </div>`;
}

export function render() {
  const active = S.goals.filter(g => !g.doneAt), done = S.goals.filter(g => g.doneAt);
  return {
    title: 'Metas',
    html: `
      <div class="page-head row between wrap gap"><div><h1>Metas</h1><p class="muted">Definí objetivos concretos y medibles. La app sigue tu progreso automáticamente.</p></div>
        <button class="btn primary" data-action="goal-new">＋ Nueva meta</button></div>
      ${active.length ? active.map(goalCard).join('') : empty('', 'Sin metas activas', 'Ej: "Llegar a 75 kg", "Press de banca 100 kg", "30 entrenamientos".', '<button class="btn primary" data-action="goal-new">＋ Crear meta</button>')}
      ${done.length ? `<h2 class="mt">Cumplidas</h2>${done.map(goalCard).join('')}` : ''}`,
  };
}

on({
  'goal-new': () => {
    const lifts = allExercises().filter(e => e.kind === 'w').sort((a, b) => a.n.localeCompare(b.n));
    modal(`<h2>＋ Nueva meta</h2>
      <form data-form="goal">
        <label class="field"><span>Tipo</span><select class="input" name="type" data-input="goal-type">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}">${t.n}</option>`).join('')}</select></label>
        <label class="field hidden" id="goal-ex"><span>Ejercicio</span><select class="input" name="exId">${lifts.map(e => `<option value="${e.id}" ${e.id === 'press_banca' ? 'selected' : ''}>${esc(e.n)}</option>`).join('')}</select></label>
        <label class="field"><span>Valor objetivo</span><input class="input" type="number" step="0.1" name="target" required inputmode="decimal"></label>
        <label class="field"><span>Fecha límite (opcional)</span><input class="input" type="date" name="deadline"></label>
        <div class="row end gap"><button type="button" class="btn ghost" data-action="modal-close">Cancelar</button><button class="btn primary">Crear meta</button></div>
      </form>`);
  },
  'goal-del': async el => {
    if (!await confirmDlg('¿Eliminar meta?', '', 'Eliminar', true)) return;
    S.goals = S.goals.filter(g => g.id !== el.dataset.id); save(); refresh();
  },
});

inputs['goal-type'] = el => document.getElementById('goal-ex').classList.toggle('hidden', el.value !== 'lift');

forms.goal = (f, d) => {
  const g = { id: uid(), type: d.type, target: +d.target, exId: d.type === 'lift' ? d.exId : undefined, createdAt: Date.now(), deadline: d.deadline ? new Date(d.deadline + 'T23:59').getTime() : null };
  g.start = g.type === 'count' ? 0 : currentValue(g) ?? 0;
  S.goals.push(g);
  save();
  closeModal();
  const done = checkGoals();
  if (done.length) { confetti(); checkAchievements(); }
  toast('Meta creada', 'ok');
  refresh();
};
