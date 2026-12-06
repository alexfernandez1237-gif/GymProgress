// Estado de la app, persistido en localStorage.
import { getEx, registerCustom } from './data/exercises.js';
import { e1rm, bodyFat } from './calc.js';

const KEY = 'gymprogress.v1';

function defaults() {
  return {
    v: 1,
    profile: null,
    bodyLogs: [],      // {id, date, weight, neck, waist, hip, chest, arm, thigh, calf, bf, notes}
    routines: [],      // {id, name, emoji, color, planId, exercises:[{exId, sets, reps, rest, note}], createdAt}
    workouts: [],      // sesiones terminadas
    active: null,      // sesión en curso
    activePlan: null,  // {planId, startedAt, next}
    customExercises: [],
    achievements: {},  // id -> timestamp
    goals: [],         // {id, type, exId, target, start, deadline, createdAt, doneAt}
    water: {},         // 'YYYY-MM-DD' -> vasos
    journal: [],       // {id, date, text, mood}
    xp: 0,
    settings: { theme: 'light', accent: 'blue', restDefault: 90, autoRest: true, sound: true, vibrate: true, waterGoal: 8 },
    createdAt: Date.now(),
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const base = defaults();
      const st = { ...base, ...d, settings: { ...base.settings, ...(d.settings || {}) } };
      // v1.1: nuevo diseño sobrio, el acento por defecto pasa de lima a azul
      if (!st.settings.v11) { if (st.settings.accent === 'lime') st.settings.accent = 'blue'; if (st.settings.theme === 'dark') st.settings.theme = 'light'; st.settings.v11 = true; }
      return st;
    }
  } catch (e) { console.warn('No se pudo leer el estado', e); }
  return defaults();
}

export const S = load();
registerCustom(S.customExercises);

let t;
export function save(now = false) {
  clearTimeout(t);
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { console.error(e); alert('No se pudo guardar: el almacenamiento está lleno. Exporta un respaldo y borra fotos antiguas.'); }
  };
  if (now) write(); else t = setTimeout(write, 150);
}
window.addEventListener('beforeunload', () => save(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });

export function replaceState(obj) {
  for (const k of Object.keys(S)) delete S[k];
  const base = defaults();
  Object.assign(S, base, obj, { settings: { ...base.settings, ...(obj.settings || {}) } });
  registerCustom(S.customExercises);
  save(true);
}

export function resetState() {
  replaceState(defaults());
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- Fechas ----------
export const dayKey = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export function weekStart(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const day = (x.getDay() + 6) % 7; // lunes = 0
  x.setDate(x.getDate() - day);
  return x.getTime();
}

// ---------- Series / volumen ----------
export function setVolume(kind, s) {
  if (!s.done) return 0;
  if (kind === 'w' || kind === 'bw') return (+s.w || 0) * (+s.r || 0);
  return 0;
}

export function workoutStats(w) {
  let volume = 0, sets = 0, reps = 0, cardioMin = 0;
  const muscles = {};
  for (const e of w.exercises) {
    const ex = getEx(e.exId);
    for (const s of e.sets) {
      if (!s.done) continue;
      sets++;
      volume += setVolume(ex.kind, s);
      if (ex.kind === 'w' || ex.kind === 'bw') reps += +s.r || 0;
      if (ex.kind === 'c') cardioMin += +s.r || 0;
      muscles[ex.m] = (muscles[ex.m] || 0) + 1;
    }
  }
  const duration = w.end && w.start ? w.end - w.start : 0;
  return { volume: Math.round(volume), sets, reps, cardioMin, muscles, duration };
}

export const sortedWorkouts = () => [...S.workouts].sort((a, b) => b.start - a.start);

// Mejor marca de una serie según el tipo de ejercicio
export function setScore(kind, s) {
  if (kind === 'w') return e1rm(+s.w, +s.r);
  if (kind === 'bw') return (+s.w || 0) > 0 ? e1rm(+s.w, +s.r) : +s.r || 0;
  return +s.r || 0; // tiempo / minutos
}

// Historial por ejercicio (cronológico)
export function exerciseHistory(exId) {
  const ex = getEx(exId);
  const out = [];
  for (const w of [...S.workouts].sort((a, b) => a.start - b.start)) {
    for (const e of w.exercises) {
      if (e.exId !== exId) continue;
      const done = e.sets.filter(s => s.done);
      if (!done.length) continue;
      let best = 0, maxW = 0, maxR = 0, vol = 0, bestSet = null;
      for (const s of done) {
        const sc = setScore(ex.kind, s);
        if (sc > best) { best = sc; bestSet = s; }
        maxW = Math.max(maxW, +s.w || 0);
        maxR = Math.max(maxR, +s.r || 0);
        vol += setVolume(ex.kind, s);
      }
      out.push({ date: w.start, workoutId: w.id, sets: done, best, bestSet, maxW, maxR, vol });
    }
  }
  return out;
}

export function lastSetsFor(exId, excludeId) {
  for (const w of sortedWorkouts()) {
    if (w.id === excludeId) continue;
    const e = w.exercises.find(x => x.exId === exId && x.sets.some(s => s.done));
    if (e) return { sets: e.sets.filter(s => s.done), date: w.start, target: e.target };
  }
  return null;
}

export function bestsFor(exId, before = Infinity) {
  const ex = getEx(exId);
  const b = { score: 0, w: 0, r: 0 };
  for (const w of S.workouts) {
    if (w.start >= before) continue;
    for (const e of w.exercises) {
      if (e.exId !== exId) continue;
      for (const s of e.sets) {
        if (!s.done) continue;
        b.score = Math.max(b.score, setScore(ex.kind, s));
        b.w = Math.max(b.w, +s.w || 0);
        b.r = Math.max(b.r, +s.r || 0);
      }
    }
  }
  return b;
}

// Detecta récords personales de una sesión comparando con todo lo anterior
export function detectPRs(w) {
  const prs = [];
  for (const e of w.exercises) {
    const ex = getEx(e.exId);
    const prev = bestsFor(e.exId, w.start);
    const had = S.workouts.some(x => x.start < w.start && x.exercises.some(y => y.exId === e.exId && y.sets.some(s => s.done)));
    if (!had) continue; // primera vez: no cuenta como PR
    let bestScore = 0, bestW = 0, bestSet = null;
    for (const s of e.sets) {
      if (!s.done) continue;
      const sc = setScore(ex.kind, s);
      if (sc > bestScore) { bestScore = sc; bestSet = s; }
      bestW = Math.max(bestW, +s.w || 0);
    }
    if (bestScore > prev.score + 0.01) prs.push({ exId: e.exId, type: ex.kind === 'w' || (ex.kind === 'bw' && bestSet?.w > 0) ? '1RM est.' : ex.kind === 'bw' ? 'reps' : ex.kind === 't' ? 'tiempo' : 'minutos', value: bestScore, prev: prev.score, set: bestSet });
    else if (ex.kind === 'w' && bestW > prev.w) prs.push({ exId: e.exId, type: 'peso máx.', value: bestW, prev: prev.w });
  }
  return prs;
}

// Sugerencia de sobrecarga progresiva
export function suggestion(exId, target) {
  const last = lastSetsFor(exId);
  const ex = getEx(exId);
  if (!last || ex.kind !== 'w') return null;
  const top = parseInt(String(target || last.target || '').split('-').pop()) || null;
  const w = Math.max(...last.sets.map(s => +s.w || 0));
  if (!w) return null;
  const working = last.sets.filter(s => +s.w === w);
  if (top && working.length && working.every(s => +s.r >= top)) {
    const inc = ['cuadriceps', 'femorales', 'gluteos'].includes(ex.m) || exId === 'peso_muerto' ? 5 : 2.5;
    return { w: w + inc, msg: `¡Lograste ${top} reps en todas! Sube a ${w + inc} kg` };
  }
  return { w, msg: `Repite ${w} kg e intenta sumar 1 rep por serie` };
}

// ---------- Estadísticas globales ----------
export function totals() {
  let volume = 0, sets = 0, duration = 0, prs = 0;
  for (const w of S.workouts) {
    const st = w.stats || workoutStats(w);
    volume += st.volume; sets += st.sets; duration += st.duration;
    prs += (w.prs || []).length;
  }
  return { workouts: S.workouts.length, volume, sets, duration, prs };
}

export function weekStreak() {
  const weeks = new Set(S.workouts.map(w => weekStart(w.start)));
  let cur = weekStart();
  if (!weeks.has(cur)) cur -= 7 * 864e5;
  let n = 0;
  while (weeks.has(cur)) { n++; cur = weekStart(cur - 3 * 864e5); }
  return n;
}

export function workoutsThisWeek() {
  const ws = weekStart();
  return S.workouts.filter(w => w.start >= ws).length;
}

// ---------- Cuerpo ----------
export const sortedBodyLogs = () => [...S.bodyLogs].sort((a, b) => a.date - b.date);

// Claves de medidas corporales que se arrastran al perfil y se usan en el cálculo de grasa
export const MEASURE_KEYS = ['weight', 'neck', 'waist', 'hip', 'chest', 'arm', 'thigh', 'calf',
  'sf_chest', 'sf_midax', 'sf_tri', 'sf_bic', 'sf_sub', 'sf_abd', 'sf_supra', 'sf_thigh'];

// Medidas vigentes: las del perfil, actualizadas con el último valor registrado de cada una
export function currentMeasures(upTo = Infinity) {
  const p = S.profile || {};
  const m = { sex: p.sex, age: p.age, height: p.height };
  for (const k of MEASURE_KEYS) if (p[k] != null) m[k] = p[k];
  for (const l of sortedBodyLogs()) {
    if (l.date > upTo) break;
    for (const k of MEASURE_KEYS) if (+l[k] > 0) m[k] = +l[k];
  }
  return m;
}

export function addBodyLog(data) {
  const entry = { id: uid(), date: data.date || Date.now(), ...data };
  // Los pliegues no se arrastran de registros viejos (cambian rápido): solo cuentan los de este registro
  const m = { ...currentMeasures(entry.date) };
  for (const k of MEASURE_KEYS) if (k.startsWith('sf_')) delete m[k];
  for (const k of MEASURE_KEYS) if (+entry[k] > 0) m[k] = +entry[k];
  if (entry.bfManual) { m.bfManual = +entry.bfManual; m.bfSource = entry.bfSource; }
  const r = bodyFat(m);
  if (r) { entry.bf = r.v; entry.bfMargin = r.margin; entry.bfMethod = r.method; }
  S.bodyLogs.push(entry);
  // El último registro actualiza el perfil
  const latest = sortedBodyLogs().at(-1);
  if (S.profile && latest.id === entry.id) {
    for (const k of MEASURE_KEYS) {
      if (+entry[k] > 0) S.profile[k] = +entry[k];
      else if (k.startsWith('sf_')) delete S.profile[k];
    }
    if (entry.bfManual) { S.profile.bfManual = +entry.bfManual; S.profile.bfSource = entry.bfSource; }
    else { delete S.profile.bfManual; delete S.profile.bfSource; }
  }
  save();
  return entry;
}

export function currentWeight() {
  return sortedBodyLogs().at(-1)?.weight || S.profile?.weight;
}
