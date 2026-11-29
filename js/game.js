// Gamificación: XP, niveles y logros.
import { S, save, totals, weekStreak, workoutStats } from './store.js';

const TITLES = [
  [1, 'Novato', '🐣'], [3, 'Aprendiz', '🌱'], [5, 'Constante', '💪'], [8, 'Guerrero', '⚔️'],
  [12, 'Bestia', '🦍'], [16, 'Titán', '🗿'], [20, 'Leyenda', '👑'], [30, 'Dios del Olimpo', '⚡'],
];

export const xpForLevel = L => 50 * L * (L - 1);
export function levelInfo(xp = S.xp) {
  let L = 1;
  while (xpForLevel(L + 1) <= xp) L++;
  const cur = xpForLevel(L), next = xpForLevel(L + 1);
  const t = [...TITLES].reverse().find(([l]) => L >= l);
  return { level: L, title: t[1], emoji: t[2], xp, cur, next, pct: Math.round(((xp - cur) / (next - cur)) * 100) };
}

export function workoutXP(w) {
  const st = w.stats || workoutStats(w);
  return 50 + Math.floor(st.volume / 250) + st.sets * 2 + (w.prs?.length || 0) * 25 + (st.cardioMin || 0);
}

export function addXP(n) {
  const before = levelInfo().level;
  S.xp = (S.xp || 0) + n;
  save();
  const after = levelInfo().level;
  return after > before ? after : null;
}

const hour = w => new Date(w.start).getHours();
const maxSessionVol = () => Math.max(0, ...S.workouts.map(w => (w.stats || workoutStats(w)).volume));
const liftMax = id => Math.max(0, ...S.workouts.flatMap(w => w.exercises.filter(e => e.exId === id).flatMap(e => e.sets.filter(s => s.done).map(s => +s.w || 0))));

export const ACHIEVEMENTS = [
  { id: 'profile', e: '📝', n: 'Primer paso', d: 'Completa tu perfil', xp: 20, check: () => !!S.profile },
  { id: 'w1', e: '🎉', n: '¡Arrancamos!', d: 'Termina tu primer entrenamiento', xp: 50, check: () => S.workouts.length >= 1 },
  { id: 'w5', e: '🖐️', n: 'Calentando motores', d: '5 entrenamientos', xp: 75, check: () => S.workouts.length >= 5 },
  { id: 'w10', e: '🔟', n: 'Doble dígito', d: '10 entrenamientos', xp: 100, check: () => S.workouts.length >= 10 },
  { id: 'w25', e: '🥉', n: 'Hábito formado', d: '25 entrenamientos', xp: 150, check: () => S.workouts.length >= 25 },
  { id: 'w50', e: '🥈', n: 'Medio centenar', d: '50 entrenamientos', xp: 250, check: () => S.workouts.length >= 50 },
  { id: 'w100', e: '🥇', n: 'Centurión', d: '100 entrenamientos', xp: 500, check: () => S.workouts.length >= 100 },
  { id: 'w250', e: '🏛️', n: 'Monumento', d: '250 entrenamientos', xp: 1000, check: () => S.workouts.length >= 250 },
  { id: 'streak3', e: '🔥', n: 'En racha', d: '3 semanas seguidas entrenando', xp: 80, check: () => weekStreak() >= 3 },
  { id: 'streak8', e: '☄️', n: 'Imparable', d: '8 semanas seguidas', xp: 200, check: () => weekStreak() >= 8 },
  { id: 'streak26', e: '🌋', n: 'Medio año sin fallar', d: '26 semanas seguidas', xp: 600, check: () => weekStreak() >= 26 },
  { id: 'pr1', e: '📈', n: 'Primer récord', d: 'Consigue tu primer PR', xp: 50, check: () => totals().prs >= 1 },
  { id: 'pr25', e: '🚀', n: 'Máquina de récords', d: '25 PRs', xp: 200, check: () => totals().prs >= 25 },
  { id: 'vol5k', e: '🧱', n: '5 toneladas', d: 'Mueve 5.000 kg en una sesión', xp: 80, check: () => maxSessionVol() >= 5000 },
  { id: 'vol10k', e: '🏗️', n: 'Grúa humana', d: 'Mueve 10.000 kg en una sesión', xp: 150, check: () => maxSessionVol() >= 10000 },
  { id: 'tot100k', e: '🐘', n: 'Cien mil', d: '100.000 kg de volumen total', xp: 200, check: () => totals().volume >= 100000 },
  { id: 'tot1m', e: '🌍', n: 'Mueves el mundo', d: '1.000.000 kg de volumen total', xp: 800, check: () => totals().volume >= 1e6 },
  { id: 'bench100', e: '🦍', n: 'Club de los 100', d: 'Press de banca con 100 kg', xp: 300, check: () => liftMax('press_banca') >= 100 },
  { id: 'squat140', e: '🦵', n: 'Piernas de acero', d: 'Sentadilla con 140 kg', xp: 300, check: () => liftMax('sentadilla') >= 140 },
  { id: 'dead180', e: '🐂', n: 'Toro', d: 'Peso muerto con 180 kg', xp: 300, check: () => liftMax('peso_muerto') >= 180 },
  { id: 'early', e: '🌅', n: 'Madrugador', d: 'Entrena antes de las 7 AM', xp: 40, check: () => S.workouts.some(w => hour(w) < 7) },
  { id: 'night', e: '🦉', n: 'Búho nocturno', d: 'Entrena después de las 22 h', xp: 40, check: () => S.workouts.some(w => hour(w) >= 22) },
  { id: 'long', e: '⏳', n: 'Maratón de hierro', d: 'Sesión de más de 90 minutos', xp: 50, check: () => S.workouts.some(w => (w.end - w.start) > 90 * 60e3) },
  { id: 'routine', e: '🛠️', n: 'Arquitecto', d: 'Crea una rutina personalizada', xp: 40, check: () => S.routines.some(r => !r.planId) },
  { id: 'plan', e: '🗺️', n: 'Con un plan', d: 'Adopta un plan recomendado', xp: 30, check: () => !!S.activePlan },
  { id: 'body1', e: '⚖️', n: 'Me mido', d: 'Registra tus medidas corporales', xp: 20, check: () => S.bodyLogs.length >= 1 },
  { id: 'body10', e: '📏', n: 'Científico', d: '10 registros corporales', xp: 100, check: () => S.bodyLogs.length >= 10 },
  { id: 'goal', e: '🎯', n: 'Meta cumplida', d: 'Completa una meta', xp: 150, check: () => S.goals.some(g => g.doneAt) },
  { id: 'water', e: '💧', n: 'Hidratado', d: 'Cumple tu meta de agua un día', xp: 20, check: () => Object.values(S.water).some(v => v >= (S.settings.waterGoal || 8)) },
  { id: 'journal', e: '📔', n: 'Querido diario', d: 'Escribe una entrada en el diario', xp: 20, check: () => S.journal.length >= 1 },
  { id: 'variety', e: '🎨', n: 'Variado', d: 'Usa 30 ejercicios distintos', xp: 100, check: () => new Set(S.workouts.flatMap(w => w.exercises.map(e => e.exId))).size >= 30 },
  { id: 'lvl10', e: '🏅', n: 'Nivel 10', d: 'Alcanza el nivel 10', xp: 0, check: () => levelInfo().level >= 10 },
];

// Devuelve los logros recién desbloqueados (y suma su XP)
export function checkAchievements() {
  const unlocked = [];
  for (const a of ACHIEVEMENTS) {
    if (S.achievements[a.id]) continue;
    try {
      if (a.check()) {
        S.achievements[a.id] = Date.now();
        S.xp = (S.xp || 0) + a.xp;
        unlocked.push(a);
      }
    } catch (e) { /* ignorar */ }
  }
  if (unlocked.length) save();
  return unlocked;
}

export const QUOTES = [
  'El único mal entrenamiento es el que no hiciste.',
  'La disciplina te lleva donde la motivación no llega.',
  'No cuentes los días, haz que los días cuenten.',
  'Tu cuerpo puede aguantar casi todo. Es tu mente la que hay que convencer.',
  'Progreso, no perfección.',
  'Hoy duele, mañana es tu fuerza.',
  'Una rep más. Siempre una rep más.',
  'Los resultados llegan a quienes no se rinden.',
  'El hierro nunca miente.',
  'Entrena como si nadie te viera, compite como si todos lo hicieran.',
  'Pequeños progresos cada día suman grandes resultados.',
  'Sé más fuerte que tus excusas.',
  'Comer, entrenar, dormir, repetir.',
  'Lo difícil se vuelve fácil con constancia.',
  'Si no te desafía, no te cambia.',
];
export const quoteOfDay = () => QUOTES[Math.floor(Date.now() / 864e5) % QUOTES.length];
