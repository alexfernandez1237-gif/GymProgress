// Entrenamiento en curso: registro de series, descansos, récords y resumen final.
import { S, save, uid, lastSetsFor, bestsFor, setScore, suggestion, workoutStats, detectPRs, dayKey } from '../store.js';
import { on, inputs, forms, esc, num, go, toast, confirmDlg, refresh, modal, closeModal, confetti, clock, fmtDur, empty, $, $$, vibrate, beep } from '../ui.js';
import { getEx, MUSCLES } from '../data/exercises.js';
import { addXP, workoutXP, checkAchievements, levelInfo } from '../game.js';
import { startRest, stopRest } from '../rest.js';
import { exBadge, setLabel } from './shared.js';
import { pickExercises } from './exercises.js';
import { checkGoals } from './goals.js';

const firstNum = s => parseInt(String(s ?? '').match(/\d+/)?.[0]) || '';
const TYPES = { n: '', w: 'C', d: 'D', f: 'F' };
const TYPE_N = { n: 'Normal', w: 'Calentamiento', d: 'Drop set', f: 'Al fallo' };

function buildExercise(exId, sets = 3, reps = '', rest) {
  const ex = getEx(exId);
  const sug = suggestion(exId, reps);
  const last = lastSetsFor(exId);
  const n = Math.max(1, +sets || 3);
  return {
    exId, target: String(reps || ''), rest: rest ?? (ex.type === 'c' ? 120 : 75),
    sets: Array.from({ length: n }, (_, i) => {
      const ls = last?.sets[i] || last?.sets.at(-1);
      return {
        w: ex.kind === 'w' ? (sug?.w ?? ls?.w ?? '') : ex.kind === 'bw' || ex.kind === 'c' ? (ls?.w || '') : '',
        r: firstNum(reps) || ls?.r || '',
        done: false, t: 'n',
      };
    }),
  };
}

export async function startWorkout(routineId) {
  if (S.active) {
    const ok = await confirmDlg('Ya tenés un entrenamiento en curso', `¿Descartar <b>${esc(S.active.name)}</b> y empezar uno nuevo?`, 'Descartar y empezar', true);
    if (!ok) { go('/workout'); return; }
  }
  const r = routineId ? S.routines.find(x => x.id === routineId) : null;
  S.active = {
    id: uid(), routineId: r?.id || null, planId: r?.planId || null,
    name: r ? r.name : 'Entrenamiento libre', emoji: r?.emoji || '',
    start: Date.now(), notes: '',
    exercises: r ? r.exercises.map(e => buildExercise(e.exId, e.sets, e.reps, e.rest)) : [],
  };
  r?.exercises.forEach((e, i) => { if (e.note) S.active.exercises[i].note = e.note; });
  pendingPick = !r;
  save(true);
  go('/workout');
}
let pendingPick = false;

function addExercises(ids) {
  for (const id of ids) S.active.exercises.push(buildExercise(id, getEx(id).kind === 'c' ? 1 : 3, ''));
  save(); refresh();
}

function liveStats() {
  const st = workoutStats(S.active);
  const total = S.active.exercises.reduce((a, e) => a + e.sets.length, 0);
  return { ...st, total };
}

function setRow(e, ei, s, si, ex, last, best) {
  const prev = last?.sets[si];
  const isPR = s.done && last && setScore(ex.kind, s) > best.score + 0.01;
  const wInput = ex.kind === 'w' || ex.kind === 'bw' || ex.kind === 'c';
  const wPh = ex.kind === 'bw' ? '+kg' : ex.kind === 'c' ? 'km' : 'kg';
  const rPh = { w: 'reps', bw: 'reps', t: 'seg', c: 'min' }[ex.kind];
  return `<div class="set-row ${s.done ? 'done' : ''} t-${s.t}" data-e="${ei}" data-s="${si}">
    <button class="set-n" data-action="wk-type" data-e="${ei}" data-s="${si}" title="${TYPE_N[s.t]}">${TYPES[s.t] || si + 1}</button>
    <span class="set-prev" data-action="wk-copy-prev" data-e="${ei}" data-s="${si}">${prev ? setLabel(ex.kind, prev) : '—'}</span>
    ${wInput ? `<input class="input set-in" type="text" inputmode="decimal" autocomplete="off" placeholder="${wPh}" value="${s.w}" data-input="wk-set" data-k="w" data-e="${ei}" data-s="${si}">` : '<span></span>'}
    <input class="input set-in" type="number" inputmode="numeric" min="0" placeholder="${rPh}" value="${s.r}" data-input="wk-set" data-k="r" data-e="${ei}" data-s="${si}">
    <button class="set-check" data-action="wk-check" data-e="${ei}" data-s="${si}">${isPR ? '' : '✓'}</button>
  </div>`;
}

function exerciseCard(e, ei) {
  const ex = getEx(e.exId);
  const last = lastSetsFor(e.exId, S.active.id);
  const best = bestsFor(e.exId);
  const sug = suggestion(e.exId, e.target);
  const done = e.sets.filter(s => s.done).length;
  const heads = { w: ['kg', 'reps'], bw: ['+kg', 'reps'], t: ['', 'seg'], c: ['km', 'min'] }[ex.kind];
  return `<div class="card wk-ex ${done === e.sets.length && done ? 'complete' : ''}" id="wk-ex-${ei}">
    <div class="row gap">
      ${exBadge(e.exId)}
      <div class="grow"><a href="#" data-action="ex-demo" data-id="${e.exId}" class="ex-title">${esc(ex.n)}</a>
        <div class="muted small">${MUSCLES[ex.m]?.n}${e.target ? ` · objetivo ${esc(e.target)} ${{ t: 's', c: 'min' }[ex.kind] || 'reps'}` : ''} · ${e.rest}s${best.score ? ` · PR ${num(best.score)}${ex.kind === 'w' ? ' kg (1RM)' : ''}` : ''}</div>
      </div>
      <span class="wk-count">${done}/${e.sets.length}</span>
      <button class="icon-btn" data-action="wk-ex-menu" data-e="${ei}">⋯</button>
    </div>
    ${e.note ? `<div class="tip small">${esc(e.note)}</div>` : ''}
    ${sug && !done ? `<div class="sugg">${esc(sug.msg)}</div>` : ''}
    <div class="set-head"><span>Serie</span><span>Anterior</span><span>${heads[0]}</span><span>${heads[1]}</span><span>✓</span></div>
    ${e.sets.map((s, si) => setRow(e, ei, s, si, ex, last, best)).join('')}
    <div class="row gap mt">
      <button class="btn ghost sm grow" data-action="wk-add-set" data-e="${ei}">＋ Serie</button>
      ${e.sets.length > 1 ? `<button class="btn ghost sm" data-action="wk-del-set" data-e="${ei}">− Serie</button>` : ''}
      <button class="btn ghost sm" data-action="wk-rest" data-e="${ei}">Descanso</button>
    </div>
  </div>`;
}

export function render() {
  const a = S.active;
  if (!a) return empty('', 'No hay entrenamiento en curso', '¿Arrancamos uno?', '<a class="btn primary" href="#/routines">Ir a entrenar</a>');
  const st = liveStats();
  return {
    title: 'Entrenando',
    html: `
      <div class="wk-head card glow">
        <div class="row between gap">
          <div class="grow"><div class="eyebrow"><span class="pulse"></span> En curso</div>
            <input class="input title-input" value="${esc(a.name)}" data-input="wk-name" maxlength="40"></div>
          <div class="wk-clock" id="wk-clock">${clock((Date.now() - a.start) / 1000)}</div>
        </div>
        <div class="wk-stats">
          <div><b id="wk-vol">${num(st.volume)}</b><span>kg volumen</span></div>
          <div><b id="wk-sets">${st.sets}/${st.total}</b><span>series</span></div>
          <div><b id="wk-reps">${st.reps}</b><span>reps</span></div>
        </div>
        <div class="pbar"><div id="wk-prog" style="width:${st.total ? (st.sets / st.total) * 100 : 0}%"></div></div>
      </div>
      <div id="wk-list">${a.exercises.map(exerciseCard).join('') || empty('', 'Agregá tu primer ejercicio', '')}</div>
      <button class="btn ghost block mt" data-action="wk-add-ex">＋ Agregar ejercicio</button>
      <label class="field mt"><span>Notas del entrenamiento</span><textarea class="input" rows="2" data-input="wk-notes" placeholder="¿Cómo te sentiste? ¿Alguna molestia?">${esc(a.notes)}</textarea></label>
      <div class="row gap mt wk-actions">
        <button class="btn ghost danger-t" data-action="wk-cancel">Descartar</button>
        <button class="btn primary grow big-btn" data-action="wk-finish">Terminar entrenamiento</button>
      </div>`,
    mount() {
      if (pendingPick) { pendingPick = false; pickExercises({ title: '¿Qué vas a entrenar?', onPick: addExercises }); }
      const iv = setInterval(() => { const c = $('#wk-clock'); if (c && S.active) c.textContent = clock((Date.now() - S.active.start) / 1000); }, 1000);
      return () => clearInterval(iv);
    },
  };
}

function updateHeader() {
  const st = liveStats();
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  set('#wk-vol', num(st.volume)); set('#wk-sets', `${st.sets}/${st.total}`); set('#wk-reps', st.reps);
  const p = $('#wk-prog'); if (p) p.style.width = `${st.total ? (st.sets / st.total) * 100 : 0}%`;
}

const SET = el => S.active.exercises[+el.dataset.e].sets[+el.dataset.s];

inputs['wk-name'] = el => { S.active.name = el.value; save(); };
inputs['wk-notes'] = el => { S.active.notes = el.value; save(); };
inputs['wk-set'] = el => { const v = parseFloat(el.value); SET(el)[el.dataset.k] = el.value === '' || isNaN(v) ? '' : Math.round(v * 100) / 100; save(); updateHeader(); };

function rerenderEx(ei) {
  const card = $(`#wk-ex-${ei}`);
  if (!card) return refresh();
  const tmp = document.createElement('div');
  tmp.innerHTML = exerciseCard(S.active.exercises[ei], ei);
  card.replaceWith(tmp.firstElementChild);
}

on({
  'wk-check': el => {
    const ei = +el.dataset.e, e = S.active.exercises[ei], s = SET(el), ex = getEx(e.exId);
    if (!s.done) {
      // Si los campos están vacíos usamos los placeholders lógicos
      if (s.r === '' || s.r == null) s.r = firstNum(e.target) || 1;
      s.done = true;
      s.at = Date.now();
      const best = bestsFor(e.exId);
      const had = !!lastSetsFor(e.exId, S.active.id);
      if (had && setScore(ex.kind, s) > best.score + 0.01 && s.t !== 'w') {
        toast(`¡Nuevo récord en <b>${esc(ex.n)}</b>! ${setLabel(ex.kind, s)}`, 'gold');
        if (S.settings.sound) beep(1320, 0.12, 2);
        confetti(60);
      }
      if (S.settings.vibrate) vibrate(40);
      if (S.settings.autoRest && e.rest > 0) startRest(e.rest);
    } else {
      s.done = false;
    }
    save();
    rerenderEx(ei);
    updateHeader();
  },
  'wk-type': el => {
    const s = SET(el), order = ['n', 'w', 'd', 'f'];
    s.t = order[(order.indexOf(s.t) + 1) % order.length];
    save(); rerenderEx(+el.dataset.e);
    toast(`Serie: ${TYPE_N[s.t]}`);
  },
  'wk-copy-prev': el => {
    const e = S.active.exercises[+el.dataset.e];
    const prev = lastSetsFor(e.exId, S.active.id)?.sets[+el.dataset.s];
    if (!prev) return;
    Object.assign(SET(el), { w: prev.w, r: prev.r });
    save(); rerenderEx(+el.dataset.e);
  },
  'wk-add-set': el => {
    const e = S.active.exercises[+el.dataset.e];
    const l = e.sets.at(-1) || { w: '', r: '' };
    e.sets.push({ w: l.w, r: l.r, done: false, t: 'n' });
    save(); rerenderEx(+el.dataset.e); updateHeader();
  },
  'wk-del-set': el => {
    const e = S.active.exercises[+el.dataset.e];
    e.sets.pop(); save(); rerenderEx(+el.dataset.e); updateHeader();
  },
  'wk-rest': el => startRest(S.active.exercises[+el.dataset.e].rest),
  'wk-add-ex': () => pickExercises({ onPick: addExercises }),
  'wk-ex-menu': async el => {
    const ei = +el.dataset.e, e = S.active.exercises[ei], ex = getEx(e.exId);
    const v = await modal(`<h2>${esc(ex.n)}</h2>
      <label class="field"><span>Descanso entre series (seg)</span><input class="input" type="number" step="15" min="0" value="${e.rest}" id="wk-rest-in"></label>
      <label class="field"><span>Nota</span><input class="input" value="${esc(e.note || '')}" id="wk-note-in"></label>
      <div class="list mt">
        <button class="btn ghost block" data-action="modal-ok" data-value="save">Guardar cambios</button>
        <button class="btn ghost block" data-action="modal-ok" data-value="swap">Reemplazar ejercicio</button>
        ${ei > 0 ? '<button class="btn ghost block" data-action="modal-ok" data-value="up">↑ Mover arriba</button>' : ''}
        ${ei < S.active.exercises.length - 1 ? '<button class="btn ghost block" data-action="modal-ok" data-value="down">↓ Mover abajo</button>' : ''}
        <button class="btn ghost block danger-t" data-action="modal-ok" data-value="del">Quitar del entrenamiento</button>
      </div>`, {
      onMount: m => m.addEventListener('input', () => {
        e.rest = +m.querySelector('#wk-rest-in').value || 0;
        e.note = m.querySelector('#wk-note-in').value;
        save();
      }),
    });
    const list = S.active.exercises;
    if (v === 'swap') {
      pickExercises({ multi: false, title: 'Reemplazar por…', onPick: ([id]) => { list[ei] = { ...buildExercise(id, e.sets.length, e.target, e.rest) }; save(); refresh(); } });
      return;
    }
    if (v === 'up') [list[ei - 1], list[ei]] = [list[ei], list[ei - 1]];
    if (v === 'down') [list[ei + 1], list[ei]] = [list[ei], list[ei + 1]];
    if (v === 'del') list.splice(ei, 1);
    save(); refresh();
  },
  'wk-cancel': async () => {
    if (!await confirmDlg('¿Descartar entrenamiento?', 'Se perderán las series registradas en esta sesión.', 'Descartar', true)) return;
    S.active = null; stopRest(); save(true); go('/routines');
  },
  'wk-finish': async () => {
    const st = liveStats();
    if (!st.sets) {
      if (await confirmDlg('No marcaste ninguna serie', 'Marcá las series hechas con ✓. ¿Querés descartar el entrenamiento?', 'Descartar', true)) { S.active = null; save(true); go('/routines'); }
      return;
    }
    const pending = st.total - st.sets;
    modal(`
      <h2>¡Buen trabajo!</h2>
      <div class="wk-stats big"><div><b>${fmtDur(Date.now() - S.active.start)}</b><span>duración</span></div><div><b>${num(st.volume)}</b><span>kg</span></div><div><b>${st.sets}</b><span>series</span></div></div>
      ${pending ? `<p class="muted small">${pending} series sin marcar no se guardarán.</p>` : ''}
      <form data-form="wk-finish">
        <div class="field"><span>¿Cómo te sentiste?</span>
          <div class="opts mood">${['😫', '😕', '😐', '🙂', '🤩'].map((m, i) => `<label class="opt"><input type="radio" name="mood" value="${i + 1}" ${i === 3 ? 'checked' : ''}><div>${m}</div></label>`).join('')}</div></div>
        <div class="field"><span>Esfuerzo percibido (RPE): <b id="rpe-v">7</b>/10</span>
          <input type="range" name="rpe" min="1" max="10" value="7" oninput="document.getElementById('rpe-v').textContent=this.value"></div>
        <label class="field"><span>Notas</span><textarea class="input" name="notes" rows="2">${esc(S.active.notes)}</textarea></label>
        <label class="check"><input type="checkbox" name="updateRoutine" ${S.active.routineId ? '' : 'disabled'}> Actualizar la rutina con los cambios de hoy (ejercicios y series)</label>
        <div class="row end gap mt"><button type="button" class="btn ghost" data-action="modal-close">Seguir entrenando</button><button class="btn primary">Guardar</button></div>
      </form>`);
  },
});

forms['wk-finish'] = (f, d) => {
  const a = S.active;
  const w = {
    id: a.id, routineId: a.routineId, planId: a.planId, name: a.name || 'Entrenamiento', emoji: a.emoji,
    start: a.start, end: Date.now(), notes: d.notes || '', mood: +d.mood || null, rpe: +d.rpe || null,
    exercises: a.exercises.map(e => ({ exId: e.exId, target: e.target, rest: e.rest, note: e.note, sets: e.sets.filter(s => s.done).map(s => ({ w: s.w === '' ? 0 : +s.w, r: +s.r || 0, done: true, t: s.t })) })).filter(e => e.sets.length),
  };
  w.prs = detectPRs(w);
  w.stats = workoutStats(w);
  w.xp = workoutXP(w);
  if (d.updateRoutine && a.routineId) {
    const r = S.routines.find(x => x.id === a.routineId);
    if (r) r.exercises = a.exercises.map(e => ({ exId: e.exId, sets: e.sets.length, reps: e.target || String(e.sets[0]?.r || ''), rest: e.rest, note: e.note }));
  }
  S.workouts.push(w);
  if (S.activePlan && a.planId === S.activePlan.planId) {
    const rs = S.routines.filter(r => r.planId === a.planId).sort((x, y) => (x.order ?? 0) - (y.order ?? 0));
    const idx = rs.findIndex(r => r.id === a.routineId);
    if (idx >= 0) S.activePlan.next = idx + 1;
  }
  S.active = null;
  stopRest();
  const lvlUp = addXP(w.xp);
  const goalsDone = checkGoals();
  const ach = checkAchievements();
  save(true);
  closeModal();
  confetti(160);
  go(`/session/${w.id}`);
  setTimeout(() => {
    toast(`+${w.xp} XP `, 'ok');
    if (w.prs.length) toast(`${w.prs.length} récord${w.prs.length > 1 ? 's' : ''} personal${w.prs.length > 1 ? 'es' : ''}!`, 'gold');
    if (lvlUp) { const li = levelInfo(); toast(`¡Subiste a nivel ${lvlUp}! ${li.title}`, 'gold'); }
    goalsDone.forEach(g => toast(`¡Meta cumplida: ${esc(g.label)}!`, 'gold'));
    ach.forEach(x => toast(`Logro: <b>${x.n}</b> +${x.xp} XP`, 'gold'));
  }, 400);
};
