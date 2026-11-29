// Biblioteca de ejercicios, detalle con historial y selector modal.
import { S, save, uid, exerciseHistory, bestsFor, currentWeight } from '../store.js';
import { on, inputs, forms, esc, num, modal, closeModal, toast, refresh, fmtDate, empty, $ } from '../ui.js';
import { MUSCLES, EQUIPMENT, EQUIP_PROFILES, allExercises, getEx, registerCustom } from '../data/exercises.js';
import { lineChart } from '../charts.js';
import { strengthLevel, STD_LEVELS, pctOf1rm } from '../calc.js';
import { exBadge, muscleChip, setLabel, eqLabel } from './shared.js';

let q = '', mf = '', eqf = '';

function filtered(query, muscle, eq) {
  const n = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const nq = n(query || '');
  return allExercises()
    .filter(e => (!muscle || e.m === muscle || e.sec.includes(muscle)) && (!eq || e.eq === eq) && (!nq || n(e.n).includes(nq) || n(MUSCLES[e.m]?.n || '').includes(nq)))
    .sort((a, b) => (a.m === muscle ? 0 : 1) - (b.m === muscle ? 0 : 1) || a.n.localeCompare(b.n));
}

const muscleTabs = (cur, input) => `<div class="hscroll chips">
  <button class="chip sel ${!cur ? 'on' : ''}" data-action="${input}" data-m="">Todos</button>
  ${Object.entries(MUSCLES).map(([k, m]) => `<button class="chip sel ${cur === k ? 'on' : ''}" style="--c:${m.c}" data-action="${input}" data-m="${k}">${m.e} ${m.n}</button>`).join('')}
</div>`;

function listHTML(list) {
  return list.map(e => {
    const hist = S.workouts.length ? exerciseHistory(e.id) : [];
    return `<a class="ex-row card-row" href="#/exercise/${e.id}">${exBadge(e.id)}
      <div class="grow"><b>${esc(e.n)}</b> ${e.custom ? '<span class="chip soft xs">Personal</span>' : ''}<div class="muted small">${MUSCLES[e.m]?.n} · ${eqLabel(e.eq)}${e.type === 'c' ? ' · Compuesto' : ''}</div></div>
      ${hist.length ? `<span class="chip soft">${hist.length}×</span>` : ''}</a>`;
  }).join('') || '<p class="muted center">Sin resultados</p>';
}

export function renderList() {
  const list = filtered(q, mf, eqf);
  return {
    title: 'Ejercicios',
    html: `
      <div class="page-head row between wrap gap"><div><h1>📚 Ejercicios</h1><p class="muted">${allExercises().length} ejercicios con técnica y tu historial.</p></div>
        <button class="btn primary" data-action="new-exercise">＋ Crear ejercicio</button></div>
      <div class="row gap wrap">
        <input class="input grow" type="search" placeholder="🔍 Buscar ejercicio…" value="${esc(q)}" data-input="ex-search">
        <select class="input sm" data-input="ex-eq"><option value="">Todo equipamiento</option>${Object.entries(EQUIPMENT).map(([k, v]) => `<option value="${k}" ${eqf === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      </div>
      ${muscleTabs(mf, 'ex-muscle')}
      <div class="list" id="ex-list">${listHTML(list)}</div>`,
  };
}

inputs['ex-search'] = el => { q = el.value; $('#ex-list').innerHTML = listHTML(filtered(q, mf, eqf)); };
inputs['ex-eq'] = el => { eqf = el.value; $('#ex-list').innerHTML = listHTML(filtered(q, mf, eqf)); };

export function renderDetail(id) {
  const ex = getEx(id);
  const hist = exerciseHistory(id);
  const bests = bestsFor(id);
  const bw = currentWeight();
  const isW = ex.kind === 'w' || (ex.kind === 'bw' && hist.some(h => h.maxW > 0));
  const std = ex.kind === 'w' ? strengthLevel(id, bests.score, bw, S.profile?.sex) : null;
  const unit = { w: 'kg', bw: isW ? 'kg' : 'reps', t: 's', c: 'min' }[ex.kind];
  const chartLabel = { w: '1RM estimado (kg)', bw: isW ? '1RM estimado (kg)' : 'Máx. reps', t: 'Mejor tiempo (s)', c: 'Minutos' }[ex.kind];
  return {
    title: ex.n,
    html: `
      <a class="back" href="#/exercises">← Ejercicios</a>
      <div class="card hero-ex" style="--pc:${MUSCLES[ex.m]?.c}">
        <div class="row gap">${exBadge(id)}<div><h1>${esc(ex.n)}</h1>
        <div class="chips">${muscleChip(ex.m)}${ex.sec.map(muscleChip).join('')}<span class="chip">🧰 ${eqLabel(ex.eq)}</span><span class="chip">${ex.type === 'c' ? 'Compuesto' : 'Aislamiento'}</span></div></div></div>
        ${ex.tip ? `<p class="tip">🎓 <b>Técnica:</b> ${esc(ex.tip)}</p>` : ''}
        ${ex.custom ? `<button class="btn ghost sm danger-t" data-action="del-exercise" data-id="${id}">Eliminar ejercicio personal</button>` : ''}
      </div>
      ${hist.length ? `
      <div class="grid stats4">
        <div class="stat"><div class="stat-l">${ex.kind === 'w' ? '1RM estimado' : 'Mejor marca'}</div><div class="stat-v accent">${num(bests.score)} ${unit}</div></div>
        ${ex.kind === 'w' ? `<div class="stat"><div class="stat-l">Peso máximo</div><div class="stat-v">${num(bests.w)} kg</div></div>` : ''}
        <div class="stat"><div class="stat-l">Sesiones</div><div class="stat-v">${hist.length}</div></div>
        <div class="stat"><div class="stat-l">Series totales</div><div class="stat-v">${hist.reduce((a, h) => a + h.sets.length, 0)}</div></div>
        ${ex.kind === 'w' ? `<div class="stat"><div class="stat-l">Volumen total</div><div class="stat-v">${num(Math.round(hist.reduce((a, h) => a + h.vol, 0)))} kg</div></div>` : ''}
      </div>
      ${std ? `<div class="card"><h3>🏅 Nivel de fuerza: <span class="accent">${std.level}</span></h3>
        <p class="muted small">Tu 1RM es ${std.ratio}× tu peso corporal.${std.next ? ` Próximo nivel a ${std.next} kg.` : ''}</p>
        <div class="levels">${STD_LEVELS.map((l, i) => `<div class="lv ${i <= std.idx ? 'on' : ''}">${l}</div>`).join('')}</div></div>` : ''}
      <div class="card"><h3>📈 ${chartLabel}</h3>${lineChart(hist.map(h => ({ x: h.date, y: h.best, label: h.bestSet ? setLabel(ex.kind, h.bestSet) : '' })), { unit, id: 'ex' })}</div>
      ${ex.kind === 'w' ? `<div class="card"><h3>🏋️ Peso máximo por sesión</h3>${lineChart(hist.map(h => ({ x: h.date, y: h.maxW })), { unit: 'kg', color: 'var(--info)', id: 'exw' })}</div>
      <div class="card"><h3>🧮 Tabla de porcentajes (según tu 1RM de ${num(bests.score)} kg)</h3>
        <div class="pct-table">${[1, 2, 3, 4, 5, 6, 8, 10, 12, 15].map(r => `<div><b>${r} rep${r > 1 ? 's' : ''}</b><span>${num(Math.round(bests.score * pctOf1rm(r) * 2) / 2)} kg</span></div>`).join('')}</div></div>` : ''}
      <div class="card"><h3>🗂️ Historial</h3>
        ${[...hist].reverse().slice(0, 30).map(h => `<a class="hist-row" href="#/session/${h.workoutId}"><span class="muted small">${fmtDate(h.date)}</span><span class="sets-inline">${h.sets.map(s => `<span class="set-pill">${setLabel(ex.kind, s)}</span>`).join('')}</span></a>`).join('')}
      </div>` : empty('📊', 'Todavía no hiciste este ejercicio', 'Cuando lo registres en un entrenamiento vas a ver aquí tus récords, gráficos e historial.')}`,
  };
}

// ---------- Selector modal ----------
// Uso: pickExercises({ multi, onPick: ids => ... })
let pickState = null;
export function pickExercises({ multi = true, title = 'Agregar ejercicios', onPick, preselect = [] } = {}) {
  const avail = EQUIP_PROFILES[S.profile?.equipment] || [];
  pickState = { sel: [...preselect], q: '', m: '', multi, title, onPick, onlyAvail: !!S.profile?.equipment && S.profile.equipment !== 'gym', avail };
  modal(`
    <div class="row between"><h2>${title}</h2><button class="icon-btn" data-action="modal-close">✕</button></div>
    <input class="input" type="search" placeholder="🔍 Buscar…" data-input="pick-search" autofocus>
    <div id="pick-tabs">${muscleTabs('', 'pick-muscle')}</div>
    ${pickState.onlyAvail ? `<label class="check small"><input type="checkbox" checked data-input="pick-avail"> Solo con mi equipamiento</label>` : ''}
    <div class="list pick-list" id="pick-list"></div>
    <div class="row between mt">
      <button class="btn ghost sm" data-action="new-exercise" data-from-pick="1">＋ Crear nuevo</button>
      ${multi ? '<button class="btn primary" data-action="pick-done" id="pick-done">Agregar (0)</button>' : ''}
    </div>`, { wide: true, onMount: () => renderPick() });
}

function renderPick() {
  const ps = pickState;
  let list = filtered(ps.q, ps.m, '');
  if (ps.onlyAvail) list = list.filter(e => ps.avail.includes(e.eq) || e.custom);
  const el = $('#pick-list');
  if (!el) return;
  el.innerHTML = list.map(e => `<button class="ex-row card-row ${ps.sel.includes(e.id) ? 'picked' : ''}" data-action="pick-toggle" data-id="${e.id}">${exBadge(e.id)}<div class="grow left"><b>${esc(e.n)}</b><div class="muted small">${MUSCLES[e.m]?.n} · ${eqLabel(e.eq)}</div></div><span class="pick-check">${ps.sel.includes(e.id) ? ps.sel.indexOf(e.id) + 1 : '＋'}</span></button>`).join('') || '<p class="muted center">Sin resultados</p>';
  const d = $('#pick-done'); if (d) d.textContent = `Agregar (${ps.sel.length})`;
}

inputs['pick-search'] = el => { pickState.q = el.value; renderPick(); };
inputs['pick-avail'] = el => { pickState.onlyAvail = el.checked; renderPick(); };

function finishPick(ids) {
  const cb = pickState?.onPick;
  closeModal();
  if (ids?.length) cb?.(ids);
}

on({
  'ex-muscle': el => { mf = el.dataset.m; refresh(); },
  'pick-muscle': el => {
    pickState.m = el.dataset.m;
    document.querySelectorAll('#pick-tabs .chip').forEach(c => c.classList.toggle('on', c.dataset.m === pickState.m));
    renderPick();
  },
  'pick-toggle': el => {
    const id = el.dataset.id, ps = pickState;
    if (!ps.multi) { finishPick([id]); return; }
    ps.sel = ps.sel.includes(id) ? ps.sel.filter(x => x !== id) : [...ps.sel, id];
    renderPick();
  },
  'pick-done': () => finishPick(pickState.sel),
  'new-exercise': async el => {
    const prev = el.dataset.fromPick ? pickState : null;
    const id = await modal(`
      <h2>＋ Nuevo ejercicio</h2>
      <form data-form="new-ex">
        <label class="field"><span>Nombre</span><input class="input" name="n" required maxlength="50" placeholder="Ej: Press Landmine"></label>
        <div class="grid two">
          <label class="field"><span>Músculo principal</span><select class="input" name="m">${Object.entries(MUSCLES).map(([k, m]) => `<option value="${k}">${m.e} ${m.n}</option>`).join('')}</select></label>
          <label class="field"><span>Equipamiento</span><select class="input" name="eq">${Object.entries(EQUIPMENT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        </div>
        <label class="field"><span>Tipo de registro</span><select class="input" name="kind">
          <option value="w">Peso + repeticiones</option><option value="bw">Peso corporal (reps)</option><option value="t">Tiempo (segundos)</option><option value="c">Cardio (minutos + km)</option></select></label>
        <label class="field"><span>Notas / técnica (opcional)</span><textarea class="input" name="tip" rows="2"></textarea></label>
        <div class="row end gap"><button type="button" class="btn ghost" data-action="modal-close">Cancelar</button><button class="btn primary">Crear</button></div>
      </form>`);
    if (prev) {
      const sel = id ? (prev.multi ? [...prev.sel, id] : [id]) : prev.sel;
      if (id && !prev.multi) { prev.onPick?.([id]); return; }
      pickExercises({ multi: prev.multi, title: prev.title, onPick: prev.onPick, preselect: sel });
    } else if (id) refresh();
  },
  'del-exercise': el => {
    S.customExercises = S.customExercises.filter(e => e.id !== el.dataset.id);
    save(); toast('Ejercicio eliminado'); location.hash = '/exercises';
  },
});

forms['new-ex'] = (f, d) => {
  const id = 'c_' + uid();
  const ex = { id, n: d.n.trim(), m: d.m, eq: d.eq, kind: d.kind, type: 'c', tip: d.tip || '', sec: [], custom: true };
  S.customExercises.push(ex);
  registerCustom([ex]);
  save();
  toast(`Ejercicio <b>${esc(ex.n)}</b> creado`, 'ok');
  closeModal(id);
};
