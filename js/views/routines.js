// Rutinas: listado, editor y arranque de entrenamientos.
import { S, save, uid, sortedWorkouts } from '../store.js';
import { on, inputs, esc, go, toast, confirmDlg, refresh, relDay, empty, modal, closeModal } from '../ui.js';
import { getEx, MUSCLES } from '../data/exercises.js';
import { getPlan } from '../data/plans.js';
import { checkAchievements } from '../game.js';
import { exBadge, muscleChip, unitFor } from './shared.js';
import { pickExercises } from './exercises.js';
import { nextPlanRoutine } from './plans.js';
import { startWorkout } from './workout.js';

const EMOJIS = ['💪', '🦍', '🦵', '🍑', '🔥', '⚡', '🏋️', '🫸', '🫷', '🦅', '🥥', '🎯', '🚀', '🧱', '❤️‍🔥', '🤸', '🏃', '🌟', '👑', '🐉'];
const COLORS = ['#c6ff3d', '#ff5d73', '#4dabf7', '#ffd43b', '#da77f2', '#38d9a9', '#ff922b', '#9775fa'];

function lastDone(rid) {
  const w = sortedWorkouts().find(x => x.routineId === rid);
  return w ? relDay(w.start) : null;
}

function routineCard(r, { next = false } = {}) {
  const muscles = [...new Set(r.exercises.map(e => getEx(e.exId).m))];
  const sets = r.exercises.reduce((a, e) => a + (+e.sets || 0), 0);
  const ld = lastDone(r.id);
  return `<div class="card routine-card ${next ? 'next' : ''}" style="--pc:${r.color || 'var(--accent)'}">
    ${next ? '<span class="ribbon">👉 Te toca hoy</span>' : ''}
    <div class="row gap"><div class="r-emoji">${r.emoji || '💪'}</div><div class="grow"><h3>${esc(r.name)}</h3>
      <div class="muted small">${r.exercises.length} ejercicios · ${sets} series · ~${Math.round(r.exercises.reduce((a, e) => a + (+e.sets || 0) * ((+e.rest || 60) + 40), 0) / 60)} min${ld ? ` · última: ${ld}` : ''}</div></div></div>
    <div class="chips">${muscles.slice(0, 5).map(muscleChip).join('')}</div>
    <div class="row gap mt">
      <button class="btn primary grow" data-action="start-routine" data-id="${r.id}">▶ Empezar</button>
      <a class="btn ghost" href="#/routine/${r.id}" title="Editar">✏️</a>
      <button class="btn ghost" data-action="routine-menu" data-id="${r.id}" title="Más">⋯</button>
    </div>
  </div>`;
}

export function renderList() {
  const ap = S.activePlan;
  const plan = ap ? getPlan(ap.planId) : null;
  const planR = ap ? S.routines.filter(r => r.planId === ap.planId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) : [];
  const custom = S.routines.filter(r => !ap || r.planId !== ap.planId);
  const next = nextPlanRoutine();
  return {
    title: 'Entrenar',
    html: `
      <div class="page-head row between wrap gap"><div><h1>🏋️ Entrenar</h1><p class="muted">Elegí una rutina o arrancá un entrenamiento libre.</p></div>
        <div class="row gap wrap"><button class="btn ghost" data-action="start-empty">⚡ Entreno libre</button><button class="btn primary" data-action="new-routine">＋ Nueva rutina</button></div></div>
      ${S.active ? `<div class="card glow row between wrap gap"><div><b>🔴 Tenés un entrenamiento en curso</b><div class="muted small">${esc(S.active.name)}</div></div><a class="btn primary" href="#/workout">Continuar →</a></div>` : ''}
      ${plan ? `
        <div class="row between mt"><h2>${plan.e} ${esc(plan.n)}</h2><a class="small" href="#/plan/${plan.id}">Ver plan →</a></div>
        <div class="grid routines">${planR.map(r => routineCard(r, { next: next?.id === r.id })).join('')}</div>` : `
        <div class="card cta"><div><h3>🗺️ ¿No sabés qué hacer?</h3><p class="muted">Elegí un plan recomendado según tu objetivo y se crean las rutinas automáticamente.</p></div><a class="btn primary" href="#/plans">Ver planes</a></div>`}
      <h2 class="mt">Mis rutinas</h2>
      ${custom.length ? `<div class="grid routines">${custom.map(r => routineCard(r)).join('')}</div>` : empty('🛠️', 'Todavía no creaste rutinas propias', 'Armá tu rutina ideal con los ejercicios que quieras.', '<button class="btn primary" data-action="new-routine">＋ Crear rutina</button>')}`,
  };
}

export function renderEdit(id) {
  const r = S.routines.find(x => x.id === id);
  if (!r) return empty('🤷', 'Rutina no encontrada', '', '<a class="btn" href="#/routines">Volver</a>');
  return {
    title: 'Editar rutina',
    html: `
      <a class="back" href="#/routines">← Rutinas</a>
      <div class="card">
        <div class="row gap">
          <button class="r-emoji big" data-action="pick-emoji" data-id="${r.id}" title="Cambiar emoji">${r.emoji || '💪'}</button>
          <input class="input title-input grow" value="${esc(r.name)}" data-input="routine-name" data-id="${r.id}" maxlength="40" placeholder="Nombre de la rutina">
        </div>
        <div class="row gap mt colors">${COLORS.map(c => `<button class="color-dot ${r.color === c ? 'on' : ''}" style="background:${c}" data-action="routine-color" data-id="${r.id}" data-c="${c}"></button>`).join('')}</div>
        ${r.planId ? `<p class="muted small mt">Parte del plan ${esc(getPlan(r.planId)?.n || '')}. Podés modificarla libremente.</p>` : ''}
      </div>
      <div class="list" id="rx-list">
        ${r.exercises.map((e, i) => {
          const ex = getEx(e.exId);
          return `<div class="card ex-edit">
            <div class="row gap">${exBadge(e.exId)}<div class="grow"><b>${esc(ex.n)}</b><div class="muted small">${MUSCLES[ex.m]?.n}</div></div>
              <button class="icon-btn" data-action="rx-move" data-i="${i}" data-d="-1" data-id="${r.id}" ${i === 0 ? 'disabled' : ''}>↑</button>
              <button class="icon-btn" data-action="rx-move" data-i="${i}" data-d="1" data-id="${r.id}" ${i === r.exercises.length - 1 ? 'disabled' : ''}>↓</button>
              <button class="icon-btn danger-t" data-action="rx-del" data-i="${i}" data-id="${r.id}">✕</button></div>
            <div class="grid three mt">
              <label class="field sm"><span>Series</span><input class="input" type="number" inputmode="numeric" min="1" max="20" value="${e.sets}" data-input="rx-field" data-k="sets" data-i="${i}" data-id="${r.id}"></label>
              <label class="field sm"><span>${unitFor(ex.kind) === 'reps' ? 'Reps' : unitFor(ex.kind) === 'seg' ? 'Segundos' : 'Minutos'}</span><input class="input" value="${esc(e.reps)}" placeholder="8-12" data-input="rx-field" data-k="reps" data-i="${i}" data-id="${r.id}"></label>
              <label class="field sm"><span>Descanso (s)</span><input class="input" type="number" inputmode="numeric" step="15" min="0" value="${e.rest}" data-input="rx-field" data-k="rest" data-i="${i}" data-id="${r.id}"></label>
            </div>
            <input class="input sm mt" placeholder="📝 Nota (opcional)" value="${esc(e.note || '')}" data-input="rx-field" data-k="note" data-i="${i}" data-id="${r.id}">
          </div>`;
        }).join('') || '<p class="muted center">Agregá ejercicios para armar tu rutina 👇</p>'}
      </div>
      <button class="btn ghost block mt" data-action="rx-add" data-id="${r.id}">＋ Agregar ejercicios</button>
      <div class="row gap mt">
        <button class="btn primary grow" data-action="start-routine" data-id="${r.id}" ${r.exercises.length ? '' : 'disabled'}>▶ Empezar ahora</button>
        <a class="btn ghost" href="#/routines">✓ Listo</a>
      </div>`,
    mount() {
      if (pendingPick === r.id) { pendingPick = null; pickExercises({ title: 'Elegí los ejercicios', onPick: ids => addToRoutine(r.id, ids) }); }
    },
  };
}

let pendingPick = null;
const R = id => S.routines.find(x => x.id === id);

inputs['routine-name'] = el => { R(el.dataset.id).name = el.value; save(); };
inputs['rx-field'] = (el, e) => {
  const ex = R(el.dataset.id).exercises[+el.dataset.i];
  const k = el.dataset.k;
  ex[k] = k === 'sets' || k === 'rest' ? +el.value || 0 : el.value;
  save();
};

on({
  'new-routine': () => {
    const r = { id: uid(), name: 'Mi rutina', emoji: EMOJIS[Math.floor(Math.random() * 8)], color: COLORS[Math.floor(Math.random() * COLORS.length)], exercises: [], createdAt: Date.now() };
    S.routines.push(r); save();
    pendingPick = r.id;
    go(`/routine/${r.id}`);
  },
  'rx-add': el => pickExercises({ onPick: ids => addToRoutine(el.dataset.id, ids) }),
  'rx-del': el => { R(el.dataset.id).exercises.splice(+el.dataset.i, 1); save(); refresh(); },
  'rx-move': el => {
    const list = R(el.dataset.id).exercises, i = +el.dataset.i, j = i + +el.dataset.d;
    [list[i], list[j]] = [list[j], list[i]]; save(); refresh();
  },
  'routine-color': el => { R(el.dataset.id).color = el.dataset.c; save(); refresh(); },
  'pick-emoji': async el => {
    const v = await modal(`<h2>Elegí un emoji</h2><div class="emoji-grid">${EMOJIS.map(e => `<button class="emoji-b" data-action="modal-ok" data-value="${e}">${e}</button>`).join('')}</div>`);
    if (v && v !== true) { R(el.dataset.id).emoji = v; save(); refresh(); }
  },
  'start-routine': el => startWorkout(el.dataset.id),
  'start-empty': () => startWorkout(null),
  'routine-menu': async el => {
    const r = R(el.dataset.id);
    const v = await modal(`<h2>${r.emoji} ${esc(r.name)}</h2><div class="list">
      <button class="btn ghost block" data-action="modal-ok" data-value="edit">✏️ Editar</button>
      <button class="btn ghost block" data-action="modal-ok" data-value="dup">📄 Duplicar</button>
      <button class="btn ghost block" data-action="modal-ok" data-value="share">📤 Copiar como texto</button>
      <button class="btn ghost block danger-t" data-action="modal-ok" data-value="del">🗑️ Eliminar</button></div>`);
    if (v === 'edit') go(`/routine/${r.id}`);
    if (v === 'dup') { S.routines.push({ ...structuredClone(r), id: uid(), name: r.name + ' (copia)', planId: undefined, createdAt: Date.now() }); save(); toast('Rutina duplicada', 'ok'); refresh(); }
    if (v === 'share') {
      const txt = `${r.emoji} ${r.name}\n` + r.exercises.map(e => `• ${getEx(e.exId).n}: ${e.sets}×${e.reps}`).join('\n');
      try { await navigator.clipboard.writeText(txt); toast('Copiada al portapapeles 📋', 'ok'); } catch { toast('No se pudo copiar'); }
    }
    if (v === 'del' && await confirmDlg('¿Eliminar rutina?', 'Tu historial de entrenamientos no se borra.', 'Eliminar', true)) {
      S.routines = S.routines.filter(x => x.id !== r.id);
      if (S.activePlan?.routineIds) S.activePlan.routineIds = S.activePlan.routineIds.filter(x => x !== r.id);
      save(); refresh();
    }
  },
});

function addToRoutine(id, ids) {
  const r = R(id);
  for (const exId of ids) {
    const ex = getEx(exId);
    r.exercises.push({ exId, sets: ex.kind === 'c' ? 1 : 3, reps: { w: '8-12', bw: '10-15', t: '30-45', c: '20' }[ex.kind], rest: ex.kind === 'c' ? 0 : ex.type === 'c' ? 120 : 75 });
  }
  save();
  const ach = checkAchievements();
  ach.forEach(a => toast(`🏆 Logro: <b>${a.n}</b> +${a.xp} XP`, 'gold'));
  refresh();
}
