// Inicio: resumen del día, próximo entrenamiento, nivel, metas y actividad.
import { S, save, totals, weekStreak, workoutsThisWeek, sortedWorkouts, sortedBodyLogs, workoutStats, dayKey } from '../store.js';
import { on, esc, num, ring, bar, relDay, fmtDur, bigKg, refresh, toast } from '../ui.js';
import { getEx, MUSCLES } from '../data/exercises.js';
import { GOALS, getPlan } from '../data/plans.js';
import { analyze, recommendPlans } from '../calc.js';
import { levelInfo, quoteOfDay, checkAchievements } from '../game.js';
import { sparkline } from '../charts.js';
import { nextPlanRoutine } from './plans.js';
import { goalCard } from './goals.js';
import { planCard } from './shared.js';
import { exercisesMap } from './shared.js';
import { icon } from '../icons.js';

function greeting() {
  const h = new Date().getHours();
  return h < 6 ? 'Buenas noches' : h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
}

export function render() {
  const p = S.profile;
  const li = levelInfo();
  const t = totals();
  const a = analyze(p);
  const wk = workoutsThisWeek();
  const target = +p.days || 3;
  const next = nextPlanRoutine();
  const plan = S.activePlan ? getPlan(S.activePlan.planId) : null;
  const last = sortedWorkouts()[0];
  const logs = sortedBodyLogs();
  const water = S.water[dayKey()] || 0;
  const wGoal = S.settings.waterGoal || 8;
  const goals = S.goals.filter(g => !g.doneAt).slice(0, 2);
  const daysSince = last ? Math.floor((Date.now() - last.start) / 864e5) : null;

  let nextCard;
  if (S.active) {
    nextCard = `<div class="card next-card glow"><div class="eyebrow"><span class="pulse"></span> En curso</div><h2>${esc(S.active.name)}</h2><a class="btn primary big-btn block" href="#/workout">Continuar entrenamiento →</a></div>`;
  } else if (next) {
    const muscles = [...new Set(next.exercises.map(e => getEx(e.exId).m))];
    nextCard = `<div class="card next-card glow" style="--pc:${next.color}">
      <div class="eyebrow">Te toca hoy · ${plan ? esc(plan.n) : ''}</div>
      <div class="row gap"><div class="r-map">${exercisesMap(next.exercises.map(e => e.exId), { labels: false })}</div><div><h2>${esc(next.name)}</h2><div class="muted small">${next.exercises.length} ejercicios · ${muscles.slice(0, 4).map(m => MUSCLES[m]?.n).join(', ')}</div></div></div>
      <button class="btn primary big-btn block mt" data-action="start-routine" data-id="${next.id}">${icon('play')} Empezar entrenamiento</button>
      <div class="row center gap mt small"><a href="#/routines">Elegir otra rutina</a> · <a href="#" data-action="start-empty">Entreno libre</a></div>
    </div>`;
  } else {
    const rec = recommendPlans(p, a.bf)[0];
    nextCard = `<div class="card next-card glow"><div class="eyebrow">Tu plan recomendado</div>${planCard(rec.plan, { why: rec.why, rank: 1 })}
      <div class="row gap mt"><button class="btn primary grow" data-action="adopt-plan" data-id="${rec.plan.id}">Empezar este plan</button><a class="btn ghost" href="#/plans">Ver más</a></div></div>`;
  }

  const recent = sortedWorkouts().slice(0, 4);
  return {
    title: 'Inicio',
    html: `
      <div class="home-head">
        <div><div class="muted">${greeting()},</div><h1 class="title-xl">${esc(p.name)} <span class="wave"></span></h1></div>
        <a class="lvl-mini" href="#/achievements" title="Nivel"><b>${li.level}</b></a>
      </div>
      <div class="quote">“${quoteOfDay()}”</div>
      ${daysSince != null && daysSince >= 4 && !S.active ? `<div class="card warn-card">Hace ${daysSince} días que no entrenás. ¡Hoy es un gran día para volver!</div>` : ''}
      <div class="grid home">
        <div class="col">
          ${nextCard}
          <div class="card">
            <div class="row between"><h3>Esta semana</h3><span class="muted small">Racha: ${weekStreak()} sem.</span></div>
            <div class="row gap center-y">
              ${ring((wk / target) * 100, 92, 10, `${wk}/${target}`)}
              <div class="week-dots">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => {
                const ws = new Date(); ws.setHours(0, 0, 0, 0); ws.setDate(ws.getDate() - ((ws.getDay() + 6) % 7) + i);
                const k = dayKey(ws);
                const did = S.workouts.some(w => dayKey(w.start) === k);
                const today = k === dayKey();
                return `<div class="wd ${did ? 'on' : ''} ${today ? 'today' : ''}"><i>${did ? '✓' : ''}</i><span>${d}</span></div>`;
              }).join('')}</div>
            </div>
            <p class="muted small">${wk >= target ? '¡Cumpliste tu objetivo semanal!' : `Te ${target - wk > 1 ? 'faltan' : 'falta'} ${target - wk} entreno${target - wk > 1 ? 's' : ''} para tu objetivo semanal.`}</p>
          </div>
          <div class="card">
            <div class="row between"><h3>Agua hoy</h3><span class="muted small">${water}/${wGoal} vasos · ${num(water * 0.25)} L</span></div>
            <div class="water">${Array.from({ length: Math.max(wGoal, water) }, (_, i) => `<button class="glass ${i < water ? 'full' : ''}" data-action="water" data-n="${i + 1}" aria-label="Vaso ${i + 1}"></button>`).join('')}</div>
            <div class="row gap"><button class="btn ghost sm" data-action="water-minus">−</button><button class="btn ghost sm grow" data-action="water-plus">＋ Vaso de agua</button></div>
          </div>
        </div>
        <div class="col">
          <a class="card level-card" href="#/achievements">
            <div class="lvl-badge"><span>${li.level}</span></div>
            <div class="grow"><div class="eyebrow">Nivel ${li.level} · ${li.title}</div>
              <div class="pbar xp"><div style="width:${li.pct}%"></div></div>
              <div class="muted xs">${num(li.xp - li.cur)} / ${num(li.next - li.cur)} XP · ${Object.keys(S.achievements).length} logros</div></div>
          </a>
          <div class="grid stats2">
            <div class="stat"><div class="stat-l">Entrenos</div><div class="stat-v">${t.workouts}</div></div>
            <div class="stat"><div class="stat-l">Volumen total</div><div class="stat-v">${bigKg(t.volume)}</div></div>
            <div class="stat"><div class="stat-l">Récords</div><div class="stat-v gold-t">${t.prs}</div></div>
            <div class="stat"><div class="stat-l">Tiempo</div><div class="stat-v">${fmtDur(t.duration)}</div></div>
          </div>
          <a class="card body-mini" href="#/body">
            <div class="row between"><h3>Tu cuerpo</h3><span class="chip soft">${GOALS[a.goal].n}</span></div>
            <div class="row between center-y">
              <div><div class="big">${num(logs.at(-1)?.weight || p.weight)} kg</div><div class="muted xs">peso actual</div></div>
              <div><div class="big" style="color:${a.bfCat?.c}">${a.bf != null ? num(logs.filter(l => l.bf != null).at(-1)?.bf ?? a.bf) + '%' : '—'}</div><div class="muted xs">grasa · ${a.bfCat?.n || ''}</div></div>
              <div><div class="big">${a.nutrition ? num(a.nutrition.kcal) : '—'}</div><div class="muted xs">kcal/día</div></div>
            </div>
            ${logs.length > 1 ? sparkline(logs.map(l => +l.weight)) : '<p class="muted xs">Registrá tu peso semanalmente para ver la tendencia.</p>'}
          </a>
          ${goals.length ? `<div class="row between"><h3>Metas</h3><a class="small" href="#/goals">Ver todas</a></div>${goals.map(goalCard).join('')}` : `<a class="card cta-mini" href="#/goals"><b>Definí una meta</b> <span class="muted small">— peso, fuerza o constancia</span></a>`}
        </div>
      </div>
      ${recent.length ? `<div class="row between mt"><h2>Actividad reciente</h2><a class="small" href="#/history">Ver todo</a></div>
      <div class="list">${recent.map(w => { const st = w.stats || workoutStats(w); return `<a class="card-row sess" href="#/session/${w.id}"><span class="sess-ic">${icon('dumbbell')}</span><div class="grow"><b>${esc(w.name)}</b> ${w.prs?.length ? `<span class="chip gold xs">${w.prs.length}</span>` : ''}<div class="muted small">${relDay(w.start)} · ${fmtDur(st.duration)} · ${num(st.volume)} kg</div></div><span class="muted">›</span></a>`; }).join('')}</div>` : ''}`,
  };
}

function setWater(n) {
  S.water[dayKey()] = Math.max(0, n);
  save();
  if (n === (S.settings.waterGoal || 8)) toast('¡Meta de agua cumplida!', 'ok');
  checkAchievements().forEach(a => toast(`Logro: <b>${a.n}</b> +${a.xp} XP`, 'gold'));
  refresh();
}

on({
  water: el => { const n = +el.dataset.n; setWater((S.water[dayKey()] || 0) === n ? n - 1 : n); },
  'water-plus': () => setWater((S.water[dayKey()] || 0) + 1),
  'water-minus': () => setWater((S.water[dayKey()] || 0) - 1),
});
