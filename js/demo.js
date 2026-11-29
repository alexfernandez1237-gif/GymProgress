// Genera ~3 meses de datos de ejemplo realistas.
import { S, replaceState, uid, workoutStats, detectPRs, dayKey } from './store.js';
import { getPlan } from './data/plans.js';
import { bodyFat } from './calc.js';
import { workoutXP, checkAchievements } from './game.js';

const BASE = {
  press_banca: 60, press_inclinado_mancuernas: 22, press_militar: 37.5, dominadas: 0, remo_barra: 55, press_frances: 25,
  curl_barra: 25, sentadilla: 80, peso_muerto_rumano: 70, prensa: 140, curl_femoral: 35, gemelos_pie: 60, jalon_pecho: 50,
  cruce_poleas: 12.5, remo_polea_baja: 50, elevaciones_laterales: 8, curl_inclinado: 10, extension_polea: 20, hack_squat: 80,
  hip_thrust: 80, sentadilla_bulgara: 14, extension_cuadriceps: 40, curl_femoral_sentado: 35, gemelos_sentado: 40, elevacion_piernas: 0,
};

export function loadDemo() {
  const weeks = 13;
  const start = Date.now() - weeks * 7 * 864e5;
  const plan = getPlan('ul_4');
  const st = {
    profile: { name: 'Demo', sex: 'm', age: 28, height: 178, weight: 84, neck: 39, waist: 92, goal: 'recomp', experience: 2, days: 4, equipment: 'gym', activity: '1.55', createdAt: start },
    routines: [], workouts: [], bodyLogs: [], goals: [], journal: [], achievements: {}, water: {}, xp: 0,
    settings: { ...S.settings },
  };
  const rids = plan.routines.map((r, i) => {
    const id = uid() + i;
    st.routines.push({ id, name: r.n, emoji: r.e, color: plan.color, planId: plan.id, order: i, createdAt: start, exercises: r.ex.map(([exId, sets, reps, rest]) => ({ exId, sets, reps: String(reps), rest })) });
    return id;
  });
  st.activePlan = { planId: plan.id, startedAt: start, next: 0, routineIds: rids };
  replaceState(st);

  const dayOffsets = [0, 1, 3, 4]; // lun, mar, jue, vie
  let n = 0;
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 4; d++) {
      if (Math.random() < 0.1) continue; // algún día salteado
      const date = new Date(start + (w * 7 + dayOffsets[d]) * 864e5);
      date.setHours(18 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 60), 0, 0);
      if (date > Date.now()) continue;
      const ri = n % 4; n++;
      const r = S.routines[ri];
      const startT = date.getTime();
      const wk = {
        id: uid() + n, routineId: r.id, planId: plan.id, name: r.name, emoji: r.emoji, start: startT,
        end: startT + (55 + Math.random() * 30) * 60e3, notes: '', mood: 3 + Math.floor(Math.random() * 3), rpe: 6 + Math.floor(Math.random() * 4),
        exercises: r.exercises.map(e => {
          const base = BASE[e.exId] ?? 20;
          const prog = 1 + w * 0.022 + (Math.random() - 0.5) * 0.02;
          const wgt = base ? Math.round((base * prog) / 2.5) * 2.5 : 0;
          const top = parseInt(String(e.reps).split('-').pop()) || 8, low = parseInt(e.reps) || top;
          return { exId: e.exId, target: e.reps, rest: e.rest, sets: Array.from({ length: e.sets }, (_, i) => ({ w: wgt, r: Math.max(low - 1, top - i - Math.floor(Math.random() * 2)), done: true, t: 'n' })) };
        }),
      };
      wk.prs = detectPRs(wk);
      wk.stats = workoutStats(wk);
      wk.xp = workoutXP(wk);
      S.workouts.push(wk);
      S.xp += wk.xp;
    }
    // registro corporal semanal
    const bd = start + (w * 7 + 6) * 864e5;
    if (bd < Date.now()) {
      const weight = +(84 - w * 0.25 + (Math.random() - 0.5) * 0.6).toFixed(1);
      const waist = +(92 - w * 0.45 + (Math.random() - 0.5) * 0.4).toFixed(1);
      const log = { id: uid() + w, date: bd, weight, neck: 39, waist, arm: +(36 + w * 0.08).toFixed(1), chest: 104, thigh: 58, notes: w === 0 ? 'Registro inicial' : '' };
      log.bf = bodyFat({ sex: 'm', height: 178, neck: 39, waist, weight, age: 28 })?.v;
      S.bodyLogs.push(log);
      S.profile.weight = weight; S.profile.waist = waist;
    }
  }
  S.activePlan.next = n % 4;
  S.goals.push({ id: uid(), type: 'lift', exId: 'press_banca', target: 90, start: 60, createdAt: start, deadline: Date.now() + 60 * 864e5 });
  S.goals.push({ id: uid(), type: 'weight', target: 78, start: 84, createdAt: start, deadline: null });
  S.goals.push({ id: uid(), type: 'count', target: 40, start: 0, createdAt: start, deadline: null });
  S.journal.push({ id: uid(), date: start + 864e5, text: 'Arranqué el plan Torso/Pierna. Objetivo: bajar la panza y ganar fuerza en banca.', mood: 4 });
  S.journal.push({ id: uid(), date: start + 40 * 864e5, text: 'Ya noto la ropa más suelta en la cintura. ¡La banca sube cada semana!', mood: 5 });
  for (let i = 0; i < 7; i++) S.water[dayKey(Date.now() - i * 864e5)] = 4 + Math.floor(Math.random() * 6);
  checkAchievements();
  // fechas de logros aproximadas
  for (const k of Object.keys(S.achievements)) S.achievements[k] = Math.min(S.achievements[k], start + Math.random() * weeks * 7 * 864e5);
}
