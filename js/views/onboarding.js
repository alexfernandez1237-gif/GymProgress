// Asistente de perfil (primer uso y edición).
import { S, save, addBodyLog } from '../store.js';
import { on, forms, refresh, go, esc, confetti, toast } from '../ui.js';
import { GOALS } from '../data/plans.js';
import { ACTIVITY, analyze, recommendPlans } from '../calc.js';
import { checkAchievements } from '../game.js';
import { icon } from '../icons.js';
const GI = { lose: 'fire', muscle: 'dumbbell', strength: 'bolt', recomp: 'layers', health: 'drop', endurance: 'speed' };
import { analysisHTML, planCard } from './shared.js';

let step = 0;
let draft = null;
let firstRun = false;

const opt = (name, value, cur, inner, cls = '') => `
  <label class="opt ${cls}"><input type="radio" name="${name}" value="${value}" ${String(cur) === String(value) ? 'checked' : ''} required><div>${inner}</div></label>`;

const field = (label, name, val, extra = '', hint = '') => `
  <label class="field"><span>${label}</span><input class="input" name="${name}" value="${esc(val ?? '')}" ${extra}>${hint ? `<small class="muted">${hint}</small>` : ''}</label>`;

export function render() {
  if (!draft) {
    draft = S.profile ? { ...S.profile } : { sex: 'm', goal: 'auto', experience: 1, days: 3, equipment: 'gym', activity: '1.375' };
    firstRun = !S.profile;
    step = 0;
  }
  const editing = !firstRun;
  const steps = ['Vos', 'Cuerpo', 'Objetivo', 'Entreno', 'Resultado'];
  const head = `
    <div class="ob-head">
      ${step === 0 && !editing ? `<div class="hero-logo">${icon('dumbbell')}</div><h1 class="title-xl">Bienvenido a <span class="grad">GymProgress</span></h1><p class="muted">Tu entrenador de bolsillo: analiza tu cuerpo, te recomienda un plan y registra cada repetición de tu progreso.</p>` : `<h1>${editing ? 'Editar perfil' : 'Creá tu perfil'}</h1>`}
      <div class="stepper">${steps.map((s, i) => `<div class="st ${i < step ? 'done' : ''} ${i === step ? 'cur' : ''}"><i>${i < step ? '✓' : i + 1}</i><span>${s}</span></div>`).join('')}</div>
    </div>`;

  let body = '';
  if (step === 0) body = `
    ${field('¿Cómo te llamás?', 'name', draft.name, 'required maxlength="30" placeholder="Tu nombre" autocomplete="given-name"')}
    <div class="field"><span>Sexo biológico <small class="muted">(para las fórmulas)</small></span>
      <div class="opts two">${opt('sex', 'm', draft.sex, '<b>Hombre</b>')}${opt('sex', 'f', draft.sex, '<b>Mujer</b>')}</div></div>
    ${field('Edad', 'age', draft.age, 'type="number" inputmode="numeric" min="12" max="100" required placeholder="años"')}`;

  if (step === 1) body = `
    <div class="grid two">
      ${field('Altura (cm)', 'height', draft.height, 'type="number" inputmode="decimal" min="120" max="230" step="0.1" required placeholder="175"')}
      ${field('Peso (kg)', 'weight', draft.weight, 'type="number" inputmode="decimal" min="30" max="300" step="0.1" required placeholder="75"')}
    </div>
    <details class="card soft" ${draft.neck ? 'open' : ''}>
      <summary><b>Medidas opcionales</b> <span class="muted small">— mejoran mucho la precisión del % de grasa</span></summary>
      <div class="grid ${draft.sex === 'f' ? 'three' : 'two'} mt">
        ${field('Cuello (cm)', 'neck', draft.neck, 'type="number" inputmode="decimal" step="0.1" placeholder="38"', 'Debajo de la nuez')}
        ${field('Cintura (cm)', 'waist', draft.waist, 'type="number" inputmode="decimal" step="0.1" placeholder="85"', draft.sex === 'f' ? 'Parte más estrecha' : 'A la altura del ombligo')}
        ${draft.sex === 'f' ? field('Cadera (cm)', 'hip', draft.hip, 'type="number" inputmode="decimal" step="0.1" placeholder="95"', 'Parte más ancha') : ''}
      </div>
      <p class="muted small">Medí con cinta métrica, relajado, sin apretar, por la mañana.</p>
    </details>`;

  if (step === 2) body = `
    <div class="field"><span>¿Qué querés lograr?</span>
      <div class="opts goals">
        ${opt('goal', 'auto', draft.goal, `<span class="oe">${icon('info')}</span><b>Recomiéndame</b><small>Lo decido según tu % de grasa</small>`, 'featured')}
        ${Object.entries(GOALS).map(([k, g]) => opt('goal', k, draft.goal, `<span class="oe">${icon(GI[k])}</span><b>${g.n}</b><small>${g.d}</small>`)).join('')}
      </div></div>`;

  if (step === 3) body = `
    <div class="field"><span>Experiencia entrenando</span>
      <div class="opts three">
        ${opt('experience', 1, draft.experience, `<span class="oe">${icon('user')}</span><b>Principiante</b><small>Menos de 6 meses</small>`)}
        ${opt('experience', 2, draft.experience, `<span class="oe">${icon('dumbbell')}</span><b>Intermedio</b><small>6 meses – 2 años</small>`)}
        ${opt('experience', 3, draft.experience, `<span class="oe">${icon('trophy')}</span><b>Avanzado</b><small>Más de 2 años</small>`)}
      </div></div>
    <div class="field"><span>Días por semana que podés entrenar</span>
      <div class="opts seg">${[2, 3, 4, 5, 6].map(d => opt('days', d, draft.days, `<b>${d}</b>`)).join('')}</div></div>
    <div class="field"><span>¿Dónde entrenás?</span>
      <div class="opts three">
        ${opt('equipment', 'gym', draft.equipment, `<span class="oe">${icon('dumbbell')}</span><b>Gimnasio</b><small>Equipamiento completo</small>`)}
        ${opt('equipment', 'home', draft.equipment, `<span class="oe">${icon('home')}</span><b>Casa</b><small>Mancuernas / bandas</small>`)}
        ${opt('equipment', 'bodyweight', draft.equipment, `<span class="oe">${icon('user')}</span><b>Sin equipo</b><small>Solo peso corporal</small>`)}
      </div></div>
    <label class="field"><span>Nivel de actividad diaria</span>
      <select class="input" name="activity">${Object.entries(ACTIVITY).map(([k, a]) => `<option value="${k}" ${String(draft.activity) === k ? 'selected' : ''}>${a.n} — ${a.d}</option>`).join('')}</select></label>`;

  if (step === 4) {
    const a = analyze(S.profile);
    const recs = recommendPlans(S.profile, a.bf).slice(0, 3);
    return { title: 'Tu análisis', html: `${head}
      <h2 class="mt">¡Listo, ${esc(S.profile.name)}! Este es tu análisis </h2>
      ${analysisHTML(S.profile)}
      <h2 class="mt">Planes recomendados para vos</h2>
      <div class="grid plans">${recs.map((r, i) => planCard(r.plan, { why: r.why, rank: i + 1, active: S.activePlan?.planId === r.plan.id })).join('')}</div>
      <div class="row gap center mt wrap">
        <a class="btn ghost" href="#/plans">Ver todos los planes</a>
        <a class="btn ghost" href="#/routines">Crear mi propia rutina</a>
        <button class="btn primary" data-action="ob-finish">Ir al inicio →</button>
      </div>` };
  }

  return {
    title: 'Perfil',
    html: `${head}
    <form class="card ob-card" data-form="ob">
      ${body}
      <div class="row between mt">
        ${step > 0 ? '<button type="button" class="btn ghost" data-action="ob-back">← Atrás</button>' : editing ? '<a class="btn ghost" href="#/settings">Cancelar</a>' : '<span></span>'}
        <button class="btn primary big-btn">${step === 3 ? 'Analizar mi cuerpo ' : 'Siguiente →'}</button>
      </div>
    </form>
    ${step === 0 && !editing ? `<p class="center muted small mt">¿Ya tenés datos? <a href="#/settings">Importar respaldo</a></p>` : ''}`,
  };
}

const NUMS = ['age', 'height', 'weight', 'neck', 'waist', 'hip', 'experience', 'days'];

forms.ob = (f, data) => {
  for (const [k, v] of Object.entries(data)) draft[k] = NUMS.includes(k) ? (v === '' ? null : +v) : v;
  if (step < 3) { step++; refresh(); return; }
  const isNew = !S.profile;
  const prevWeight = S.profile?.weight;
  S.profile = { ...draft, createdAt: S.profile?.createdAt || Date.now(), updatedAt: Date.now() };
  if (isNew || prevWeight !== draft.weight) addBodyLog({ weight: draft.weight, neck: draft.neck, waist: draft.waist, hip: draft.hip, notes: isNew ? 'Registro inicial' : 'Actualización de perfil' });
  save(true);
  const ach = checkAchievements();
  if (isNew) confetti();
  ach.forEach(a => toast(`Logro: <b>${a.n}</b> +${a.xp} XP`, 'gold'));
  step = 4;
  refresh();
};

on({
  'ob-back': () => {
    const f = document.querySelector('form[data-form=ob]');
    if (f) for (const [k, v] of new FormData(f)) draft[k] = NUMS.includes(k) ? (v === '' ? null : +v) : v;
    step = Math.max(0, step - 1); refresh();
  },
  'ob-finish': () => { draft = null; step = 0; go('/home'); },
  'edit-profile': () => { draft = null; step = 0; go('/onboarding'); },
});

// Si el usuario sale del asistente a mitad, lo reiniciamos
window.addEventListener('hashchange', () => { if (location.hash !== '#/onboarding') { draft = null; step = 0; } });
