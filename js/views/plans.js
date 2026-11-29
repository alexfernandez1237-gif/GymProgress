// Planes recomendados: listado, detalle y adopción.
import { S, save, uid } from '../store.js';
import { on, inputs, esc, go, toast, confirmDlg, refresh } from '../ui.js';
import { PLANS, GOALS, LEVELS, EQ_LABEL, getPlan } from '../data/plans.js';
import { getEx } from '../data/exercises.js';
import { analyze, recommendPlans } from '../calc.js';
import { checkAchievements } from '../game.js';
import { planCard, exBadge, muscleChip } from './shared.js';
import { exercisesMap } from './shared.js';

let filter = { goal: '', eq: '', level: '' };

export function renderList() {
  const a = analyze(S.profile);
  const recs = recommendPlans(S.profile, a.bf);
  const top = recs.slice(0, 3);
  const list = PLANS.filter(p => (!filter.goal || p.goals.includes(filter.goal)) && (!filter.eq || p.eq === filter.eq) && (!filter.level || p.level === +filter.level));
  const sel = (name, opts) => `<select class="input sm" data-input="plan-filter" name="${name}"><option value="">${{ goal: 'Todos los objetivos', eq: 'Todo equipamiento', level: 'Todos los niveles' }[name]}</option>${Object.entries(opts).map(([k, v]) => `<option value="${k}" ${String(filter[name]) === k ? 'selected' : ''}>${typeof v === 'string' ? v : v.e + ' ' + v.n}</option>`).join('')}</select>`;
  return {
    title: 'Planes',
    html: `
      <div class="page-head"><h1>Planes de entrenamiento</h1><p class="muted">Programas armados por objetivo. Adoptá uno y se crean tus rutinas automáticamente.</p></div>
      <div class="card glow">
        <div class="eyebrow">Recomendados para vos · ${GOALS[a.goal].n}${a.bf != null ? ` · ${a.bf}% grasa` : ''}</div>
        <div class="grid plans mt">${top.map((r, i) => planCard(r.plan, { why: r.why, rank: i + 1, active: S.activePlan?.planId === r.plan.id })).join('')}</div>
      </div>
      <h2 class="mt">Todos los planes</h2>
      <div class="row gap wrap filters">${sel('goal', GOALS)}${sel('eq', EQ_LABEL)}${sel('level', LEVELS)}</div>
      <div class="grid plans">${list.map(p => planCard(p, { active: S.activePlan?.planId === p.id })).join('') || '<p class="muted">Ningún plan coincide con los filtros.</p>'}</div>`,
  };
}

inputs['plan-filter'] = el => { filter[el.name] = el.value; refresh(); };

export function renderDetail(id) {
  const p = getPlan(id);
  if (!p) return '<p>Plan no encontrado</p>';
  const active = S.activePlan?.planId === id;
  const totalSets = p.routines.reduce((a, r) => a + r.ex.reduce((b, e) => b + e[1], 0), 0);
  return {
    title: p.n,
    html: `
      <a class="back" href="#/plans">← Planes</a>
      <div class="card hero-plan" style="--pc:${p.color}">
        <div class="hero-plan-map">${exercisesMap(p.routines.flatMap(r => r.ex.map(e => e[0])))}</div>
        <h1>${esc(p.n)}</h1>
        <p>${esc(p.d)}</p>
        <div class="chips">
          <span class="chip">${p.days} días/semana</span>
          <span class="chip">${''.repeat(p.level)} ${LEVELS[p.level]}</span>
          <span class="chip">${EQ_LABEL[p.eq]}</span>
          <span class="chip">${p.weeks} semanas</span>
          <span class="chip">${totalSets} series/semana</span>
        </div>
        <div class="chips">${p.goals.map(g => `<span class="chip soft">${GOALS[g].n}</span>`).join('')}</div>
        <div class="row gap mt wrap">
          ${active ? `<span class="btn ok">Plan activo</span><button class="btn ghost" data-action="drop-plan">Dejar plan</button>` : `<button class="btn primary big-btn" data-action="adopt-plan" data-id="${p.id}">Empezar este plan</button>`}
        </div>
      </div>
      <div class="grid two">
        <div class="card"><h3>Progresión</h3><p class="muted">${esc(p.prog)}</p></div>
        <div class="card"><h3>Cardio</h3><p class="muted">${esc(p.cardio)}</p></div>
      </div>
      <h2 class="mt">Rutinas del plan</h2>
      <div class="grid two">
        ${p.routines.map((r, i) => `
          <div class="card">
            <div class="row between"><h3>Día ${i + 1} · ${esc(r.n)}</h3><span class="muted small">${r.ex.length} ejercicios</span></div>
            <div class="ex-list">
              ${r.ex.map(([exId, sets, reps, rest]) => { const ex = getEx(exId); return `
                <a class="ex-row" href="#/exercise/${exId}">${exBadge(exId)}<div class="grow"><b>${esc(ex.n)}</b><div class="muted small">${sets} × ${reps} ${ex.kind === 't' ? 's' : ex.kind === 'c' ? 'min' : 'reps'}${rest ? ` · descanso ${rest}s` : ''}</div></div></a>`; }).join('')}
            </div>
            <div class="chips mt">${[...new Set(r.ex.map(e => getEx(e[0]).m))].map(muscleChip).join('')}</div>
          </div>`).join('')}
      </div>`,
  };
}

export async function adoptPlan(id) {
  const p = getPlan(id);
  if (S.activePlan && S.activePlan.planId !== id) {
    const old = getPlan(S.activePlan.planId);
    const ok = await confirmDlg('¿Cambiar de plan?', `Vas a dejar <b>${esc(old?.n || '')}</b>. Sus rutinas se eliminarán de tu lista (tu historial de entrenamientos se conserva).`, 'Cambiar plan');
    if (!ok) return;
    S.routines = S.routines.filter(r => r.planId !== S.activePlan.planId);
  }
  S.routines = S.routines.filter(r => r.planId !== id);
  const ids = p.routines.map((r, i) => {
    const rid = uid();
    S.routines.push({
      id: rid, name: r.n, emoji: r.e, color: p.color, planId: p.id, order: i, createdAt: Date.now(),
      exercises: r.ex.map(([exId, sets, reps, rest]) => ({ exId, sets, reps: String(reps), rest })),
    });
    return rid;
  });
  S.activePlan = { planId: id, startedAt: Date.now(), next: 0, routineIds: ids };
  save(true);
  const ach = checkAchievements();
  toast(`¡Plan <b>${esc(p.n)}</b> activado! Tus rutinas están listas.`, 'ok');
  ach.forEach(a => toast(`Logro: <b>${a.n}</b> +${a.xp} XP`, 'gold'));
  go('/routines');
}

export function nextPlanRoutine() {
  const ap = S.activePlan;
  if (!ap) return null;
  const rs = S.routines.filter(r => r.planId === ap.planId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (!rs.length) return null;
  return rs[(ap.next || 0) % rs.length];
}

on({
  'adopt-plan': el => adoptPlan(el.dataset.id),
  'drop-plan': async () => {
    if (!await confirmDlg('¿Dejar el plan?', 'Las rutinas del plan se mantienen como rutinas normales.', 'Dejar plan')) return;
    S.routines.forEach(r => { if (r.planId === S.activePlan.planId) delete r.planId; });
    S.activePlan = null;
    save(); refresh();
  },
});
