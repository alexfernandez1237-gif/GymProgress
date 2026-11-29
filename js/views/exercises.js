// Biblioteca de ejercicios, detalle con historial y selector modal.
import { S, save, uid, exerciseHistory, bestsFor, currentWeight } from '../store.js';
import { on, inputs, forms, esc, num, modal, closeModal, toast, refresh, fmtDate, empty, $ } from '../ui.js';
import { MUSCLES, EQUIPMENT, EQUIP_PROFILES, allExercises, getEx, registerCustom } from '../data/exercises.js';
import { lineChart } from '../charts.js';
import { strengthLevel, STD_LEVELS, pctOf1rm } from '../calc.js';
import { exBadge, muscleChip, setLabel, eqLabel, demoHTML, exMedia } from './shared.js';
import { bodyMap } from '../anatomy.js';
import { startAnimations } from '../figure.js';
import { icon } from '../icons.js';
import { figureSVG } from '../figure.js';
import { exerciseRegions, regionList } from '../anatomy.js';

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
  ${Object.entries(MUSCLES).map(([k, m]) => `<button class="chip sel ${cur === k ? 'on' : ''}" style="--c:${m.c}" data-action="${input}" data-m="${k}">${m.n}</button>`).join('')}
</div>`;

function listHTML(list) {
  return list.map(e => {
    const hist = S.workouts.length ? exerciseHistory(e.id) : [];
    return `<a class="ex-row card-row" href="#/exercise/${e.id}">${exBadge(e.id, { demo: false })}
      <div class="grow"><b>${esc(e.n)}</b> ${e.custom ? '<span class="chip soft xs">Personal</span>' : ''}<div class="muted small">${MUSCLES[e.m]?.n} · ${eqLabel(e.eq)}${e.type === 'c' ? ' · Compuesto' : ''}</div></div>
      ${hist.length ? `<span class="chip soft">${hist.length}×</span>` : ''}</a>`;
  }).join('') || '<p class="muted center">Sin resultados</p>';
}

export function renderList() {
  const list = filtered(q, mf, eqf);
  return {
    title: 'Ejercicios',
    html: `
      <div class="page-head row between wrap gap"><div><h1>Ejercicios</h1><p class="muted">${allExercises().length} ejercicios con técnica y tu historial.</p></div>
        <button class="btn primary" data-action="new-exercise">＋ Crear ejercicio</button></div>
      <div class="row gap wrap">
        <input class="input grow" type="search" placeholder="Buscar ejercicio…" value="${esc(q)}" data-input="ex-search">
        <select class="input sm" data-input="ex-eq"><option value="">Todo equipamiento</option>${Object.entries(EQUIPMENT).map(([k, v]) => `<option value="${k}" ${eqf === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      </div>
      ${muscleTabs(mf, 'ex-muscle')}
      <div class="list" id="ex-list">${listHTML(list)}</div>`,
  };
}

inputs['ex-search'] = el => { q = el.value; $('#ex-list').innerHTML = listHTML(filtered(q, mf, eqf)); };
inputs['ex-eq'] = el => { eqf = el.value; $('#ex-list').innerHTML = listHTML(filtered(q, mf, eqf)); };

// ---------- Ficha del ejercicio: Resumen / Historial / Cómo hacerlo ----------
const det = { id: null, tab: 'summary', metric: null, range: 'all' };

const METRICS = {
  w: [['e1rm', '1RM estimado', 'kg'], ['maxw', 'Peso máximo', 'kg'], ['vol', 'Volumen sesión', 'kg'], ['reps', 'Mejor serie (reps)', 'reps']],
  bw: [['reps', 'Más reps (serie)', 'reps'], ['sreps', 'Reps sesión', 'reps'], ['maxw', 'Peso extra máx.', 'kg']],
  t: [['reps', 'Mejor tiempo', 's'], ['sreps', 'Tiempo total', 's']],
  c: [['reps', 'Minutos', 'min'], ['maxw', 'Kilómetros', 'km']],
};

function metricValue(h, key, kind) {
  switch (key) {
    case 'e1rm': return h.best;
    case 'maxw': return h.maxW;
    case 'vol': return Math.round(h.vol);
    case 'reps': return h.maxR;
    case 'sreps': return h.sets.reduce((a, s) => a + (+s.r || 0), 0);
    default: return h.best;
  }
}

function records(ex, hist) {
  const all = hist.flatMap(h => h.sets.map(s => ({ ...s, date: h.date })));
  const best = (f) => all.reduce((b, s) => (f(s) > f(b || s) || !b ? s : b), null);
  const rows = [];
  if (ex.kind === 'w') {
    const mw = best(s => +s.w + (+s.r || 0) / 1000);
    const rm = best(s => e1rmOf(s));
    const sv = best(s => (+s.w || 0) * (+s.r || 0));
    const sess = hist.reduce((b, h) => (h.vol > b.vol ? h : b), hist[0]);
    const mr = best(s => +s.r || 0);
    rows.push(['Peso máximo', `${num(mw.w)} kg × ${mw.r}`, mw.date]);
    rows.push(['Mejor 1RM estimado', `${num(e1rmOf(rm))} kg`, rm.date]);
    rows.push(['Mejor serie (volumen)', `${num(sv.w)} kg × ${sv.r} = ${num(sv.w * sv.r)} kg`, sv.date]);
    rows.push(['Mejor sesión (volumen)', `${num(Math.round(sess.vol))} kg`, sess.date]);
    rows.push(['Más repeticiones', `${mr.r} reps × ${num(mr.w)} kg`, mr.date]);
  } else if (ex.kind === 'bw') {
    const mr = best(s => +s.r || 0);
    const sess = hist.reduce((b, h) => { const t = h.sets.reduce((a, s) => a + (+s.r || 0), 0); return t > b.t ? { t, date: h.date } : b; }, { t: -1, date: hist[0].date });
    rows.push(['Más reps en una serie', `${mr.r} reps${+mr.w ? ` (+${num(mr.w)} kg)` : ''}`, mr.date]);
    rows.push(['Más reps en una sesión', `${sess.t} reps`, sess.date]);
    const mw = best(s => +s.w || 0);
    if (+mw.w) rows.push(['Más peso extra', `+${num(mw.w)} kg × ${mw.r}`, mw.date]);
  } else if (ex.kind === 't') {
    const mr = best(s => +s.r || 0);
    rows.push(['Mejor tiempo', `${mr.r} s`, mr.date]);
  } else {
    const mr = best(s => +s.r || 0), mk = best(s => +s.w || 0);
    rows.push(['Sesión más larga', `${mr.r} min`, mr.date]);
    if (+mk.w) rows.push(['Mayor distancia', `${num(mk.w)} km`, mk.date]);
  }
  rows.push(['Veces realizado', `${hist.length} sesiones · ${all.length} series`, null]);
  return rows;
}
const e1rmOf = s => (+s.r === 1 ? +s.w : Math.round(+s.w * (1 + (+s.r || 0) / 30) * 10) / 10);

export function renderDetail(id) {
  if (det.id !== id) Object.assign(det, { id, tab: 'summary', metric: null, range: 'all' });
  const ex = getEx(id);
  const hist = exerciseHistory(id);
  const hi = exerciseRegions(id);
  const tabs = [['summary', 'Resumen'], ['history', 'Historial'], ['howto', 'Cómo hacerlo']];
  let body = '';

  if (det.tab === 'summary') {
    const mets = METRICS[ex.kind] || METRICS.w;
    if (!det.metric || !mets.some(m => m[0] === det.metric)) det.metric = mets[0][0];
    const [mk, mlabel, unit] = mets.find(m => m[0] === det.metric);
    const since = { '3m': Date.now() - 91 * 864e5, '1y': Date.now() - 365 * 864e5, all: 0 }[det.range];
    const pts = hist.filter(h => h.date >= since).map(h => ({ x: h.date, y: metricValue(h, mk, ex.kind) })).filter(p => p.y);
    const last = pts.at(-1), top = pts.reduce((b, p) => (p.y > (b?.y ?? -1) ? p : b), null);
    body = `
      <div class="ex-hero">${exMedia(id, 'hero')}</div>
      <div class="sum-head">
        <div class="grow">
          <h2>${esc(ex.n)}</h2>
          <div class="muscles-txt">
            <div><span class="muted">Principal:</span> ${regionList(hi.p) || MUSCLES[ex.m]?.n}</div>
            ${hi.s.size ? `<div><span class="muted">Secundario:</span> ${regionList(hi.s)}</div>` : ''}
            <div><span class="muted">Equipamiento:</span> ${eqLabel(ex.eq)}</div>
          </div>
        </div>
        <div class="sum-map">${bodyMap(hi, { labels: false })}</div>
      </div>
      ${hist.length ? `
        <div class="card mt">
          <div class="row between wrap gap">
            <div><span class="metric-big">${top ? `${num(top.y)} ${unit}` : '—'}</span> <span class="accent small">${top ? fmtDate(top.x, { day: 'numeric', month: 'short' }) : ''}</span>
              <div class="muted xs">${mlabel} · mejor del período${last && last !== top ? ` · última: ${num(last.y)} ${unit}` : ''}</div></div>
            <select class="input sm range-sel" data-input="det-range">${[['3m', '3 meses'], ['1y', '1 año'], ['all', 'Todo']].map(([k, n]) => `<option value="${k}" ${det.range === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
          </div>
          ${lineChart(pts, { unit, id: 'det' })}
          <div class="chips metric-chips">${mets.map(([k, n]) => `<button class="chip sel ${det.metric === k ? 'on' : ''}" data-action="det-metric" data-m="${k}">${n}</button>`).join('')}</div>
        </div>
        <div class="card"><h3>${icon('trophy')} Récords personales</h3>
          ${records(ex, hist).map(([n, v, d]) => `<div class="rec-row"><span>${n}</span><span class="rec-v"><b>${v}</b>${d ? `<small class="muted">${fmtDate(d, { day: 'numeric', month: 'short', year: '2-digit' })}</small>` : ''}</span></div>`).join('')}
        </div>` : `<div class="card mt">${empty('', 'Todavía no hiciste este ejercicio', 'Cuando lo registres en un entrenamiento vas a ver acá tu gráfico de progreso y tus récords personales.')}</div>`}`;
  }

  if (det.tab === 'history') {
    body = hist.length ? [...hist].reverse().map(h => `
      <a class="card hist-card" href="#/session/${h.workoutId}">
        <div class="row between"><b>${fmtDate(h.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</b><span class="muted small">${ex.kind === 'w' ? `1RM est. ${num(h.best)} kg` : ''}</span></div>
        <div class="hist-sets">${h.sets.map((s, i) => `<div><span class="muted">${s.t && s.t !== 'n' ? { w: 'C', d: 'D', f: 'F' }[s.t] : i + 1}</span><b>${setLabel(ex.kind, s)}</b></div>`).join('')}</div>
      </a>`).join('') : `<div class="card">${empty('', 'Sin historial', 'Acá vas a ver cada sesión en la que hiciste este ejercicio, serie por serie.')}</div>`;
  }

  if (det.tab === 'howto') {
    const bests = bestsFor(id);
    const std = ex.kind === 'w' ? strengthLevel(id, bests.score, currentWeight(), S.profile?.sex) : null;
    const steps = (ex.tip || '').split(/(?<=[.;])\s+/).filter(Boolean);
    body = `
      ${demoHTML(id, { big: true })}
      <div class="card"><h3>Técnica</h3>
        ${steps.length ? `<ol class="steps">${steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : '<p class="muted">Sin indicaciones.</p>'}
        <div class="chips">${muscleChip(ex.m)}${ex.sec.map(muscleChip).join('')}<span class="chip">${eqLabel(ex.eq)}</span><span class="chip">${ex.type === 'c' ? 'Compuesto' : 'Aislamiento'}</span></div>
      </div>
      ${std ? `<div class="card"><h3>Nivel de fuerza: <span class="accent">${std.level}</span></h3>
        <p class="muted small">Tu 1RM estimado (${num(bests.score)} kg) es ${std.ratio}× tu peso corporal.${std.next ? ` Próximo nivel a ${std.next} kg.` : ''}</p>
        <div class="levels">${STD_LEVELS.map((l, i) => `<div class="lv ${i <= std.idx ? 'on' : ''}">${l}</div>`).join('')}</div></div>` : ''}
      ${ex.kind === 'w' && bests.score ? `<div class="card"><h3>Cargas sugeridas según tu 1RM</h3>
        <div class="pct-table">${[1, 2, 3, 4, 5, 6, 8, 10, 12, 15].map(r => `<div><b>${r} rep${r > 1 ? 's' : ''}</b><span>${num(Math.round(bests.score * pctOf1rm(r) * 2) / 2)} kg</span></div>`).join('')}</div></div>` : ''}
      ${ex.custom ? `<button class="btn ghost sm danger-t" data-action="del-exercise" data-id="${id}">Eliminar ejercicio personal</button>` : ''}`;
  }

  return {
    title: ex.n,
    html: `
      <div class="det-top"><a class="icon-btn" href="#/exercises" title="Volver">${icon('arrowLeft')}</a><b class="det-title">${esc(ex.n)}</b><button class="icon-btn" data-action="det-share" title="Compartir">${icon('share')}</button></div>
      <div class="det-tabs">${tabs.map(([k, n]) => `<button class="${det.tab === k ? 'on' : ''}" data-action="det-tab" data-t="${k}">${n}</button>`).join('')}</div>
      ${body}`,
  };
}

inputs['det-range'] = el => { det.range = el.value; refresh(); };
on({
  'det-tab': el => { det.tab = el.dataset.t; refresh(); },
  'det-metric': el => { det.metric = el.dataset.m; refresh(); },
  'det-share': async () => {
    const ex = getEx(det.id), b = bestsFor(det.id);
    const txt = `${ex.n}${b.score ? ` — mejor marca: ${num(b.score)}${ex.kind === 'w' ? ' kg (1RM est.)' : ''}` : ''} #GymProgress`;
    try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); toast('Copiado al portapapeles', 'ok'); } } catch { /* cancelado */ }
  },
});

// ---------- Selector modal ----------
// Uso: pickExercises({ multi, onPick: ids => ... })
let pickState = null;
export function pickExercises({ multi = true, title = 'Agregar ejercicios', onPick, preselect = [] } = {}) {
  const avail = EQUIP_PROFILES[S.profile?.equipment] || [];
  pickState = { sel: [...preselect], q: '', m: '', multi, title, onPick, onlyAvail: !!S.profile?.equipment && S.profile.equipment !== 'gym', avail };
  modal(`
    <div class="row between"><h2>${title}</h2><button class="icon-btn" data-action="modal-close">✕</button></div>
    <input class="input" type="search" placeholder="Buscar…" data-input="pick-search" autofocus>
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
  el.innerHTML = list.map(e => `<button class="ex-row card-row ${ps.sel.includes(e.id) ? 'picked' : ''}" data-action="pick-toggle" data-id="${e.id}">${exBadge(e.id, { demo: false })}<div class="grow left"><b>${esc(e.n)}</b><div class="muted small">${MUSCLES[e.m]?.n} · ${eqLabel(e.eq)}</div></div><span class="pick-check">${ps.sel.includes(e.id) ? ps.sel.indexOf(e.id) + 1 : '＋'}</span></button>`).join('') || '<p class="muted center">Sin resultados</p>';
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
          <label class="field"><span>Músculo principal</span><select class="input" name="m">${Object.entries(MUSCLES).map(([k, m]) => `<option value="${k}">${m.n}</option>`).join('')}</select></label>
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
