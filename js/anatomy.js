// Mapa corporal (frente y espalda) con músculos resaltables.
// Dibujo propio en SVG. Cada región se define para el lado izquierdo de la
// pantalla y se espeja automáticamente.
import { getEx } from './data/exercises.js';

export const REGIONS = {
  chest: 'Pectorales', delts: 'Deltoides', traps: 'Trapecio', lats: 'Dorsales', lowerback: 'Lumbares',
  biceps: 'Bíceps', triceps: 'Tríceps', forearms: 'Antebrazos', abs: 'Abdominales', obliques: 'Oblicuos',
  quads: 'Cuádriceps', adductors: 'Aductores', hamstrings: 'Isquiotibiales', glutes: 'Glúteos', calves: 'Gemelos',
};

// Siluetas base (no resaltables)
const BASE_FRONT = `
  <circle cx="100" cy="28" r="17"/>
  <path d="M92 44h16v14H92z"/>
  <path d="M100 58 C84 58 70 60 62 66 L58 100 L66 108 L70 150 L74 196 L72 214 L128 214 L126 196 L130 150 L134 108 L142 100 L138 66 C130 60 116 58 100 58Z"/>
  <path d="M58 100 L50 160 L42 228 L50 230 L62 164 L66 108Z"/><path d="M142 100 L150 160 L158 228 L150 230 L138 164 L134 108Z"/>
  <ellipse cx="44" cy="240" rx="7" ry="12"/><ellipse cx="156" cy="240" rx="7" ry="12"/>
  <path d="M72 214 L70 300 L76 330 L74 410 L92 412 L96 330 L100 236Z"/><path d="M128 214 L130 300 L124 330 L126 410 L108 412 L104 330 L100 236Z"/>
  <path d="M72 410 h22 v6 q-12 6 -24 2z"/><path d="M128 410 h-22 v6 q12 6 24 2z"/>`;
const BASE_BACK = BASE_FRONT;

// Regiones del frente (lado izquierdo de pantalla)
const FRONT = {
  traps: ['M92 50 Q80 56 72 62 L92 63Z'],
  delts: ['M74 62 Q58 60 54 78 Q52 92 58 101 Q66 88 72 76Z'],
  chest: ['M99 68 L78 66 Q64 74 66 92 Q72 110 99 110Z'],
  biceps: ['M57 104 Q50 122 53 148 Q58 156 64 148 Q68 124 65 106Z'],
  forearms: ['M51 162 Q43 186 44 224 L52 226 Q61 192 62 164Z'],
  abs: ['M99 114 L89 114 Q86 132 87 154 L99 154Z', 'M99 158 L87 158 Q86 180 89 200 L99 204Z'],
  obliques: ['M86 112 Q76 118 74 140 Q74 170 79 192 L87 198 Q83 156 86 112Z'],
  quads: ['M77 220 Q68 252 72 300 Q80 324 92 320 Q99 282 97 230Z'],
  adductors: ['M98 228 Q101 262 97 296 L99 298 L99 226Z'],
  calves: ['M78 342 Q73 370 79 402 L88 402 Q92 372 90 342Z'],
};
const BACK = {
  traps: ['M99 48 L86 56 Q76 61 73 66 Q88 76 99 112Z'],
  delts: ['M72 63 Q57 61 54 79 Q53 93 58 101 Q66 86 75 72Z'],
  lats: ['M77 78 Q66 104 74 150 Q86 170 99 176 L99 116 Q88 104 77 78Z'],
  lowerback: ['M87 158 Q84 180 86 200 L99 204 L99 172Z'],
  triceps: ['M57 101 Q48 122 52 150 Q60 158 66 148 Q69 122 63 103Z'],
  forearms: ['M51 162 Q43 186 44 224 L52 226 Q61 192 62 164Z'],
  glutes: ['M99 204 Q78 200 72 218 Q71 246 86 254 Q98 252 99 240Z'],
  hamstrings: ['M74 256 Q69 292 76 320 L94 320 Q100 288 98 256Z'],
  adductors: ['M98 258 Q100 280 97 300 L99 300 L99 256Z'],
  calves: ['M76 336 Q70 362 78 390 Q86 398 92 390 Q96 362 92 338Z'],
};

const mirror = d => `<path d="${d}" transform="translate(200 0) scale(-1 1)"/>`;

function view(regions, base, hi, label) {
  const parts = Object.entries(regions).map(([k, ds]) => {
    const cls = hi.p.has(k) ? 'bm-p' : hi.s.has(k) ? 'bm-s' : hi.w?.[k] ? 'bm-w' : 'bm-m';
    const style = hi.w?.[k] && !hi.p.has(k) && !hi.s.has(k) ? ` style="fill-opacity:${(0.25 + 0.75 * hi.w[k]).toFixed(2)}"` : '';
    return `<g class="${cls}"${style} data-r="${k}"><title>${REGIONS[k]}</title>${ds.map(d => `<path d="${d}"/>${mirror(d)}`).join('')}</g>`;
  }).join('');
  return `<g class="bm-base">${base}</g>${parts}${label ? `<text x="100" y="436" text-anchor="middle" class="bm-label">${label}</text>` : ''}`;
}

/**
 * hi = { p: Set(principales), s: Set(secundarios), w?: {region: 0..1} }
 * opts.views: 'both' | 'front' | 'back'
 */
export function bodyMap(hi, { views = 'both', labels = true, size = '' } = {}) {
  const h = { p: hi.p || new Set(), s: hi.s || new Set(), w: hi.w };
  const f = views !== 'back', b = views !== 'front';
  const w = (f && b) ? 420 : 200;
  return `<svg class="bodymap ${size}" viewBox="0 0 ${w} 442" role="img" aria-label="Mapa muscular">
    ${f ? `<g>${view(FRONT, BASE_FRONT, h, labels ? 'Frente' : '')}</g>` : ''}
    ${b ? `<g transform="translate(${f ? 220 : 0} 0)">${view(BACK, BASE_BACK, h, labels ? 'Espalda' : '')}</g>` : ''}
  </svg>`;
}

// Grupo muscular de la app → regiones del mapa
const GROUP = {
  pecho: ['chest'], espalda: ['lats', 'traps'], hombros: ['delts'], biceps: ['biceps'], triceps: ['triceps'],
  cuadriceps: ['quads'], femorales: ['hamstrings'], gluteos: ['glutes'], gemelos: ['calves'], core: ['abs', 'obliques'],
  antebrazo: ['forearms'], cardio: ['quads', 'calves'], full: ['quads', 'glutes', 'delts', 'abs'],
};

// Ajustes finos por ejercicio: [principales, secundarios]
const OVERRIDES = {
  peso_muerto: [['lowerback', 'glutes', 'hamstrings'], ['lats', 'traps', 'quads', 'forearms']],
  peso_muerto_sumo: [['glutes', 'quads', 'adductors'], ['hamstrings', 'lowerback']],
  buenos_dias: [['hamstrings', 'lowerback'], ['glutes']],
  hiperextensiones: [['lowerback'], ['glutes', 'hamstrings']],
  superman: [['lowerback'], ['glutes', 'delts']],
  encogimientos: [['traps'], ['forearms']],
  face_pull: [['delts', 'traps'], []],
  pajaros: [['delts'], ['traps']],
  remo_barra: [['lats', 'traps'], ['biceps', 'lowerback', 'forearms']],
  remo_mancuerna: [['lats'], ['traps', 'biceps']],
  pullover_polea: [['lats'], ['chest', 'triceps']],
  russian_twist: [['obliques'], ['abs']],
  plancha_lateral: [['obliques'], ['abs', 'delts']],
  pallof_press: [['obliques', 'abs'], []],
  plancha: [['abs'], ['obliques', 'delts']],
  farmer_walk: [['forearms', 'traps'], ['abs', 'quads']],
  sentadilla: [['quads', 'glutes'], ['adductors', 'hamstrings', 'lowerback']],
  hip_thrust: [['glutes'], ['hamstrings']],
  abduccion_maquina: [['glutes'], []],
  kettlebell_swing: [['glutes', 'hamstrings'], ['lowerback', 'delts', 'abs']],
  burpees: [['quads', 'chest'], ['delts', 'triceps', 'abs', 'calves']],
  thruster: [['quads', 'delts'], ['glutes', 'triceps']],
  remo_ergometro: [['lats', 'quads'], ['biceps', 'hamstrings', 'glutes']],
  saltar_soga: [['calves'], ['quads', 'delts']],
  bici: [['quads'], ['calves', 'glutes', 'hamstrings']],
  cinta: [['quads', 'hamstrings'], ['calves', 'glutes']],
  caminata: [['quads', 'calves'], ['glutes', 'hamstrings']],
  hiit_sprints: [['quads', 'hamstrings', 'glutes'], ['calves']],
  mountain_climbers: [['abs'], ['quads', 'delts']],
  jumping_jacks: [['calves', 'delts'], ['quads', 'glutes']],
};
const SEC = {
  pecho: ['triceps', 'delts'], espalda: ['lats', 'traps'], hombros: ['triceps', 'delts'], biceps: ['biceps'], triceps: ['triceps'],
  cuadriceps: ['quads'], femorales: ['hamstrings'], gluteos: ['glutes'], gemelos: ['calves'], core: ['abs'], antebrazo: ['forearms'],
  cardio: ['quads'], full: [],
};

export function exerciseRegions(exId) {
  const ex = getEx(exId);
  if (OVERRIDES[exId]) return { p: new Set(OVERRIDES[exId][0]), s: new Set(OVERRIDES[exId][1]) };
  const p = new Set(GROUP[ex.m] || []);
  const s = new Set();
  for (const m of ex.sec) for (const r of (GROUP[m] || [])) if (!p.has(r)) s.add(r);
  if (ex.m === 'cuadriceps' && ex.type === 'c') { s.add('glutes'); s.add('adductors'); }
  if (ex.m === 'gluteos') s.add('hamstrings');
  if (ex.m === 'espalda' && ex.type === 'c') s.add('biceps');
  for (const r of p) s.delete(r);
  return { p, s };
}

// Intensidad por región a partir de un conjunto de entrenamientos (para mapas de calor)
export function regionLoad(workouts) {
  const w = {};
  for (const wk of workouts) {
    for (const e of wk.exercises) {
      const n = e.sets.filter(s => s.done).length;
      const { p, s } = exerciseRegions(e.exId);
      for (const r of p) w[r] = (w[r] || 0) + n;
      for (const r of s) w[r] = (w[r] || 0) + n * 0.5;
    }
  }
  const max = Math.max(1, ...Object.values(w));
  const raw = { ...w };
  for (const k of Object.keys(w)) w[k] = w[k] / max;
  return { w, raw };
}

export const regionList = set => [...set].map(r => REGIONS[r]).join(', ');
