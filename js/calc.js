// Cálculos de composición corporal, nutrición y fuerza.
import { PLANS, GOALS } from './data/plans.js';

export const ACTIVITY = {
  1.2:   { n: 'Sedentario', d: 'Trabajo de escritorio, poco movimiento' },
  1.375: { n: 'Ligero', d: 'Ejercicio 1-3 días/semana' },
  1.55:  { n: 'Moderado', d: 'Ejercicio 3-5 días/semana' },
  1.725: { n: 'Activo', d: 'Ejercicio intenso 6-7 días/semana' },
  1.9:   { n: 'Muy activo', d: 'Trabajo físico + entrenamiento' },
};

const r1 = n => Math.round(n * 10) / 10;

export function bmi(weight, heightCm) {
  const h = heightCm / 100;
  return weight && h ? r1(weight / (h * h)) : null;
}

export function bmiCategory(v) {
  if (v == null) return null;
  if (v < 18.5) return { n: 'Bajo peso', c: 'var(--info)' };
  if (v < 25) return { n: 'Normal', c: 'var(--ok)' };
  if (v < 30) return { n: 'Sobrepeso', c: 'var(--warn)' };
  return { n: 'Obesidad', c: 'var(--bad)' };
}

// Método de la Marina de EE.UU. (medidas en cm)
export function bodyFatNavy({ sex, height, neck, waist, hip }) {
  if (!height || !neck || !waist) return null;
  let bf;
  if (sex === 'f') {
    if (!hip || waist + hip - neck <= 0) return null;
    bf = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(height)) - 450;
  } else {
    if (waist - neck <= 0) return null;
    bf = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height)) - 450;
  }
  return bf > 2 && bf < 70 ? r1(bf) : null;
}

// Fórmula de Deurenberg (a partir del IMC y la edad)
export function bodyFatBMI({ sex, age, weight, height }) {
  const b = bmi(weight, height);
  if (!b || !age) return null;
  const bf = 1.2 * b + 0.23 * age - 10.8 * (sex === 'f' ? 0 : 1) - 5.4;
  return r1(Math.max(3, bf));
}

// Devuelve la mejor estimación disponible
export function bodyFat(p) {
  const navy = bodyFatNavy(p);
  if (navy != null) return { v: navy, method: 'Marina EE.UU. (medidas)' };
  const b = bodyFatBMI(p);
  if (b != null) return { v: b, method: 'Deurenberg (IMC + edad)' };
  return null;
}

export function bfCategory(bf, sex) {
  if (bf == null) return null;
  const t = sex === 'f'
    ? [[14, 'Esencial', 'var(--info)'], [21, 'Atlético', 'var(--ok)'], [25, 'Fitness', 'var(--ok)'], [32, 'Promedio', 'var(--warn)'], [99, 'Elevado', 'var(--bad)']]
    : [[6, 'Esencial', 'var(--info)'], [14, 'Atlético', 'var(--ok)'], [18, 'Fitness', 'var(--ok)'], [25, 'Promedio', 'var(--warn)'], [99, 'Elevado', 'var(--bad)']];
  const [, n, c] = t.find(([max]) => bf < max);
  return { n, c };
}

// Mifflin-St Jeor
export function bmr({ sex, age, weight, height }) {
  if (!weight || !height || !age) return null;
  return Math.round(10 * weight + 6.25 * height - 5 * age + (sex === 'f' ? -161 : 5));
}

export function tdee(p) {
  const b = bmr(p);
  return b ? Math.round(b * (+p.activity || 1.375)) : null;
}

export function leanMass(weight, bf) {
  return weight && bf != null ? r1(weight * (1 - bf / 100)) : null;
}

export function ffmi(weight, heightCm, bf) {
  const lm = leanMass(weight, bf);
  if (!lm || !heightCm) return null;
  const h = heightCm / 100;
  return r1(lm / (h * h) + 6.1 * (1.8 - h));
}

export function healthyWeightRange(heightCm) {
  const h = heightCm / 100;
  return [r1(18.5 * h * h), r1(24.9 * h * h)];
}

export function waterLiters(weight) {
  return weight ? r1(weight * 0.035) : null;
}

// Objetivo efectivo: si el usuario eligió "auto" lo deducimos de su % de grasa
export function effectiveGoal(p, bf) {
  if (p.goal && p.goal !== 'auto') return p.goal;
  return autoGoal(p, bf);
}

export function autoGoal(p, bf) {
  if (bf == null) return 'health';
  const f = p.sex === 'f';
  if (bf >= (f ? 32 : 25)) return 'lose';
  if (bf >= (f ? 27 : 20)) return 'recomp';
  if (bf < (f ? 20 : 13)) return (p.experience || 1) >= 2 ? 'strength' : 'muscle';
  return 'muscle';
}

export function nutrition(p, goal) {
  const t = tdee(p);
  if (!t) return null;
  const adj = { lose: -0.2, muscle: 0.1, strength: 0.05, recomp: -0.05, health: 0, endurance: 0.05 }[goal] ?? 0;
  const kcal = Math.round((t * (1 + adj)) / 10) * 10;
  const protPerKg = { lose: 2.2, recomp: 2.2, muscle: 2.0, strength: 2.0, health: 1.6, endurance: 1.6 }[goal] ?? 1.8;
  const protein = Math.round(p.weight * protPerKg);
  const fat = Math.round(p.weight * (goal === 'endurance' ? 0.8 : 0.9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { tdee: t, kcal, adj, protein, fat, carbs };
}

// Análisis completo del perfil
export function analyze(p) {
  if (!p) return null;
  const bfr = bodyFat(p);
  const bf = bfr?.v ?? null;
  const b = bmi(p.weight, p.height);
  const goal = effectiveGoal(p, bf);
  return {
    bmi: b,
    bmiCat: bmiCategory(b),
    bf,
    bfMethod: bfr?.method,
    bfCat: bfCategory(bf, p.sex),
    lean: leanMass(p.weight, bf),
    fatMass: bf != null ? r1(p.weight * bf / 100) : null,
    ffmi: ffmi(p.weight, p.height, bf),
    bmr: bmr(p),
    tdee: tdee(p),
    range: p.height ? healthyWeightRange(p.height) : null,
    water: waterLiters(p.weight),
    goal,
    autoGoal: autoGoal(p, bf),
    nutrition: nutrition(p, goal),
  };
}

// Recomendación de planes en base al perfil
export function recommendPlans(p, bf) {
  const goal = effectiveGoal(p, bf);
  const lvl = +p.experience || 1;
  const days = +p.days || 3;
  const eq = p.equipment || 'gym';
  return PLANS.map(plan => {
    let s = 0;
    const why = [];
    const gi = plan.goals.indexOf(goal);
    if (gi === 0) { s += 45; why.push(`Diseñado para ${GOALS[goal].n.toLowerCase()}`); }
    else if (gi > 0) { s += 30; why.push(`Sirve para ${GOALS[goal].n.toLowerCase()}`); }
    if (plan.eq === eq) { s += 30; why.push('Coincide con tu equipamiento'); }
    else if (eq === 'gym') s += 8;
    else if (eq === 'home' && plan.eq === 'bodyweight') s += 18;
    else s -= 60;
    const ld = Math.abs(plan.level - lvl);
    if (ld === 0) { s += 20; why.push('Ideal para tu nivel'); }
    else if (plan.level < lvl) s += 8;
    else s -= 15 * ld;
    const dd = Math.abs(plan.days - days);
    s += 25 - dd * 9;
    if (dd === 0) why.push(`${plan.days} días/semana, como querés`);
    return { plan, score: s, why };
  }).sort((a, b) => b.score - a.score);
}

export function goalAdvice(goal, a, p) {
  const n = a.nutrition;
  const tips = {
    lose: [`Déficit de ~${Math.abs(Math.round(n?.adj * 100))}%: ${n?.kcal} kcal/día.`, 'Prioriza proteína alta para no perder músculo.', 'Mantén pesos pesados; el cardio es un complemento.', '8.000-10.000 pasos diarios.'],
    muscle: [`Ligero superávit: ${n?.kcal} kcal/día.`, 'Progresión de cargas semana a semana.', '10-20 series semanales por grupo muscular.', 'Duerme 7-9 h: ahí creces.'],
    strength: ['Básicos pesados (3-6 reps) con descansos largos.', `Come en mantenimiento o leve superávit: ${n?.kcal} kcal.`, 'Técnica primero, ego después.'],
    recomp: [`Come cerca del mantenimiento: ${n?.kcal} kcal.`, 'Proteína alta (2,2 g/kg).', 'Entrena pesado y sé paciente: el cambio se ve en el espejo más que en la balanza.'],
    health: ['Constancia > intensidad.', 'Combina fuerza 2-3 días con cardio suave.', 'Muévete todos los días.'],
    endurance: ['Mayoría del cardio en zona 2 (puedes conversar).', 'Una sesión de intervalos por semana.', 'Mantén 2 días de fuerza para prevenir lesiones.'],
  };
  return tips[goal] || [];
}

// --- Fuerza ---
export const e1rm = (w, r) => (!w || !r ? 0 : r === 1 ? w : Math.round(w * (1 + r / 30) * 10) / 10);
export const brzycki = (w, r) => (!w || !r || r >= 37 ? 0 : Math.round((w * 36) / (37 - r) * 10) / 10);
export const pctOf1rm = reps => 1 / (1 + reps / 30);

export function plates(target, bar = 20, available = [25, 20, 15, 10, 5, 2.5, 1.25]) {
  let side = (target - bar) / 2;
  if (side < 0) return null;
  const out = [];
  for (const p of available) {
    while (side >= p - 1e-9) { out.push(p); side -= p; }
  }
  return { plates: out, rest: Math.round(side * 2 * 100) / 100 };
}

export function warmup(target, bar = 20) {
  const round = v => Math.max(bar, Math.round(v / 2.5) * 2.5);
  return [
    { w: bar, r: 10, n: 'Barra vacía' },
    { w: round(target * 0.4), r: 8, n: '40%' },
    { w: round(target * 0.6), r: 5, n: '60%' },
    { w: round(target * 0.75), r: 3, n: '75%' },
    { w: round(target * 0.9), r: 1, n: '90%' },
  ].filter((s, i, arr) => i === 0 || s.w > arr[i - 1].w);
}

// Ratios de fuerza respecto al peso corporal (aprox.)
export const STRENGTH_STANDARDS = {
  press_banca: { m: [0.5, 0.75, 1, 1.5, 2], f: [0.25, 0.5, 0.75, 1, 1.25] },
  sentadilla: { m: [0.75, 1.25, 1.5, 2.25, 2.75], f: [0.5, 0.75, 1.25, 1.5, 2] },
  peso_muerto: { m: [1, 1.5, 2, 2.5, 3], f: [0.5, 1, 1.25, 1.75, 2.5] },
  press_militar: { m: [0.35, 0.55, 0.75, 1, 1.25], f: [0.2, 0.35, 0.5, 0.75, 0.9] },
};
export const STD_LEVELS = ['Principiante', 'Novato', 'Intermedio', 'Avanzado', 'Élite'];

export function strengthLevel(exId, oneRM, bodyweight, sex) {
  const s = STRENGTH_STANDARDS[exId];
  if (!s || !oneRM || !bodyweight) return null;
  const ratio = oneRM / bodyweight;
  const t = s[sex === 'f' ? 'f' : 'm'];
  let idx = -1;
  t.forEach((v, i) => { if (ratio >= v) idx = i; });
  return { ratio: r1(ratio), level: idx < 0 ? 'Iniciando' : STD_LEVELS[idx], idx, next: t[idx + 1] ? Math.round(t[idx + 1] * bodyweight) : null };
}
