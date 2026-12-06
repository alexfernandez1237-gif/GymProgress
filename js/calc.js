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

// ---------- Grasa corporal: todos los métodos ----------
// Medidas aceptadas (todas opcionales):
//   perímetros (cm): neck, waist, hip, chest, arm, thigh, calf
//   pliegues cutáneos (mm, con plicómetro): sf_chest, sf_midax, sf_tri, sf_bic, sf_sub, sf_abd, sf_supra, sf_thigh
//   medición directa: bfManual (%) + bfSource ('dexa' | 'bodpod' | 'hidro' | 'bia' | 'scale' | 'other')

export const SKINFOLDS = [
  { k: 'sf_chest', n: 'Pectoral', how: 'Pellizco diagonal, a mitad de camino entre la axila y el pezón (en mujeres, a un tercio desde la axila).' },
  { k: 'sf_midax', n: 'Axilar media', how: 'Pellizco vertical, en la línea media de la axila, a la altura de la punta inferior del esternón.' },
  { k: 'sf_tri', n: 'Tríceps', how: 'Pellizco vertical, parte de atrás del brazo, a mitad de camino entre hombro y codo, con el brazo relajado.' },
  { k: 'sf_bic', n: 'Bíceps', how: 'Pellizco vertical, frente del brazo, a la misma altura que el de tríceps.' },
  { k: 'sf_sub', n: 'Subescapular', how: 'Pellizco diagonal (hacia abajo y afuera), 1–2 cm debajo de la punta inferior del omóplato.' },
  { k: 'sf_abd', n: 'Abdominal', how: 'Pellizco vertical, 2 cm a la derecha del ombligo.' },
  { k: 'sf_supra', n: 'Suprailíaco', how: 'Pellizco diagonal, justo por encima del hueso de la cadera (cresta ilíaca), en línea con la axila.' },
  { k: 'sf_thigh', n: 'Muslo', how: 'Pellizco vertical, frente del muslo, a mitad de camino entre la ingle y la rodilla, con el peso en la otra pierna.' },
];

export const CIRCS = [
  { k: 'neck', n: 'Cuello', how: 'Justo debajo de la nuez, con la cinta levemente inclinada hacia adelante.' },
  { k: 'waist', n: 'Cintura', how: 'Hombres: a la altura del ombligo. Mujeres: en la parte más estrecha. Al final de una exhalación normal, sin meter panza.' },
  { k: 'hip', n: 'Cadera', how: 'En la parte más ancha de los glúteos, con los pies juntos.' },
  { k: 'chest', n: 'Pecho', how: 'A la altura de las tetillas, al final de una exhalación normal.' },
  { k: 'arm', n: 'Brazo', how: 'En el punto medio entre hombro y codo, brazo relajado.' },
  { k: 'thigh', n: 'Muslo', how: 'Justo debajo del pliegue del glúteo.' },
  { k: 'calf', n: 'Pantorrilla', how: 'En la parte más ancha.' },
];

export const BF_SOURCES = {
  dexa: { n: 'DEXA (densitometría)', w: 40, see: 1.5 },
  bodpod: { n: 'Bod Pod (pletismografía)', w: 25, see: 2 },
  hidro: { n: 'Pesaje hidrostático', w: 25, see: 2 },
  bia: { n: 'Bioimpedancia profesional (InBody, Tanita)', w: 2, see: 4 },
  scale: { n: 'Báscula de baño con % de grasa', w: 0.8, see: 5 },
  other: { n: 'Otro', w: 1, see: 5 },
};

const siri = d => 495 / d - 450;
const ok = v => v != null && isFinite(v) && v > 2 && v < 65;
const sum = (m, keys) => keys.every(k => +m[k] > 0) ? keys.reduce((a, k) => a + +m[k], 0) : null;
const label = k => (SKINFOLDS.find(s => s.k === k) || CIRCS.find(s => s.k === k))?.n.toLowerCase() || k;

// Durnin & Womersley (1974): constantes por sexo y edad
function dwConst(sex, age) {
  const t = sex === 'f'
    ? [[17, 1.1369, 0.0598], [20, 1.1549, 0.0678], [30, 1.1599, 0.0717], [40, 1.1423, 0.0632], [50, 1.1333, 0.0612], [999, 1.1339, 0.0645]]
    : [[17, 1.1533, 0.0643], [20, 1.1620, 0.0630], [30, 1.1631, 0.0632], [40, 1.1422, 0.0544], [50, 1.1620, 0.0700], [999, 1.1715, 0.0779]];
  const [, c, m] = t.find(([max]) => age < max);
  return [c, m];
}

// Cada método devuelve { key, n, v, w (peso en el promedio), see (error típico, %), needs: [faltantes], desc }
export function bodyFatMethods(m) {
  const f = m.sex === 'f', age = +m.age, h = +m.height, wt = +m.weight;
  const out = [];
  const add = (key, n, desc, w, see, needKeys, calc) => {
    const missing = needKeys.filter(k => !(+m[k] > 0));
    let v = null;
    if (!missing.length) { const r = calc(); if (ok(r)) v = Math.round(r * 10) / 10; }
    out.push({ key, n, desc, w, see, v, needs: missing.map(label) });
  };

  // Medición directa
  if (+m.bfManual > 0) {
    const src = BF_SOURCES[m.bfSource] || BF_SOURCES.other;
    out.push({ key: 'direct', n: src.n, desc: 'Medición ingresada por vos', w: src.w, see: src.see, v: +m.bfManual, needs: [] });
  }

  // Pliegues cutáneos (densidad corporal → ecuación de Siri)
  const jp7 = ['sf_chest', 'sf_midax', 'sf_tri', 'sf_sub', 'sf_abd', 'sf_supra', 'sf_thigh'];
  add('jp7', 'Jackson-Pollock 7 pliegues', 'Plicómetro · el más completo con pliegues', 4, 3.4, jp7, () => {
    const s = sum(m, jp7);
    const d = f ? 1.097 - 0.00046971 * s + 0.00000056 * s * s - 0.00012828 * age
                : 1.112 - 0.00043499 * s + 0.00000055 * s * s - 0.00028826 * age;
    return siri(d);
  });
  const jp3 = f ? ['sf_tri', 'sf_supra', 'sf_thigh'] : ['sf_chest', 'sf_abd', 'sf_thigh'];
  add('jp3', 'Jackson-Pollock 3 pliegues', 'Plicómetro · ' + jp3.map(label).join(', '), 3, 3.7, jp3, () => {
    const s = sum(m, jp3);
    const d = f ? 1.0994921 - 0.0009929 * s + 0.0000023 * s * s - 0.0001392 * age
                : 1.10938 - 0.0008267 * s + 0.0000016 * s * s - 0.0002574 * age;
    return siri(d);
  });
  const dw = ['sf_bic', 'sf_tri', 'sf_sub', 'sf_supra'];
  add('dw', 'Durnin-Womersley 4 pliegues', 'Plicómetro · bíceps, tríceps, subescapular, suprailíaco', 3, 3.6, dw, () => {
    const [c, k] = dwConst(m.sex, age);
    return siri(c - k * Math.log10(sum(m, dw)));
  });

  // Perímetros
  add('navy', 'Marina de EE.UU.', 'Cinta métrica · cuello, cintura' + (f ? ', cadera' : '') + ' y altura', 2.5, 3.8, f ? ['height', 'neck', 'waist', 'hip'] : ['height', 'neck', 'waist'], () => f
    ? 495 / (1.29579 - 0.35004 * Math.log10(+m.waist + +m.hip - +m.neck) + 0.221 * Math.log10(h)) - 450
    : 495 / (1.0324 - 0.19077 * Math.log10(+m.waist - +m.neck) + 0.15456 * Math.log10(h)) - 450);
  add('rfm', 'RFM (masa grasa relativa)', 'Cinta métrica · altura y cintura (validado contra DEXA)', 2, 4, ['height', 'waist'], () => (f ? 76 : 64) - 20 * (h / +m.waist));
  add('ymca', 'YMCA', 'Cinta métrica · cintura y peso', 1, 4.5, ['waist', 'weight'], () => {
    const wi = +m.waist / 2.54, lb = wt * 2.20462;
    return ((f ? -76.76 : -98.42) + 4.15 * wi - 0.082 * lb) / lb * 100;
  });

  // Solo peso, altura y edad
  add('deur', 'Deurenberg (IMC + edad)', 'Solo peso, altura y edad · el menos preciso', 0.7, 5, ['weight', 'height', 'age'], () => {
    const b = wt / ((h / 100) ** 2);
    return 1.2 * b + 0.23 * age - 10.8 * (f ? 0 : 1) - 5.4;
  });
  return out;
}

// Resultado combinado: promedio ponderado por la precisión de cada método
export function bodyFatCombined(m) {
  const all = bodyFatMethods(m);
  const used = all.filter(x => x.v != null);
  if (!used.length) return null;
  // Si hay métodos más precisos, los menos precisos pesan menos
  const hasSkin = used.some(x => ['jp7', 'jp3', 'dw'].includes(x.key));
  const hasTape = used.some(x => ['navy', 'rfm', 'ymca'].includes(x.key));
  for (const x of used) {
    if (hasSkin && ['navy', 'rfm', 'ymca'].includes(x.key)) x.w *= 0.5;
    if ((hasSkin || hasTape) && x.key === 'deur') x.w *= hasSkin ? 0.2 : 0.4;
  }
  const W = used.reduce((a, x) => a + x.w, 0);
  const v = used.reduce((a, x) => a + x.v * x.w, 0) / W;
  const sd = Math.sqrt(used.reduce((a, x) => a + x.w * (x.v - v) ** 2, 0) / W);
  const best = Math.min(...used.map(x => x.see));
  const n = used.length;
  const margin = Math.max(1, Math.min(6, Math.max(best * (1 - 0.08 * Math.min(4, n - 1)), sd)));
  const best1 = used.reduce((a, x) => (x.w > a.w ? x : a));
  const direct = used.find(x => x.key === 'direct' && x.w >= 25);
  const r = x => Math.round(x * 10) / 10;
  return {
    v: r(direct ? direct.v : v),
    margin: r(direct ? direct.see : margin),
    n,
    methods: all,
    best: best1.n,
    level: direct ? 'lab' : used.some(x => ['jp7', 'jp3', 'dw'].includes(x.key)) ? 'skinfold' : used.some(x => ['navy', 'rfm', 'ymca'].includes(x.key)) ? 'tape' : 'bmi',
    method: direct ? direct.n : n === 1 ? used[0].n : `Combinado de ${n} métodos`,
  };
}

// Compatibilidad con el resto de la app
export function bodyFat(p) {
  const c = bodyFatCombined(p);
  return c ? { v: c.v, method: c.method, margin: c.margin, combined: c } : null;
}
export const bodyFatNavy = p => bodyFatMethods(p).find(x => x.key === 'navy')?.v ?? null;
export const bodyFatBMI = p => bodyFatMethods(p).find(x => x.key === 'deur')?.v ?? null;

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
    bfMargin: bfr?.margin,
    bfDetail: bfr?.combined,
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
