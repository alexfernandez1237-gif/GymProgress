// Planes recomendados.
// goals: lose (perder grasa), muscle (ganar músculo), strength (fuerza),
//        recomp (recomposición), health (salud general), endurance (resistencia)
// level: 1 principiante, 2 intermedio, 3 avanzado
// eq: gym | home | bodyweight
// Ejercicio: [id, series, reps (texto), descanso en segundos]

export const GOALS = {
  lose:      { n: 'Perder grasa',      e: '🔥', d: 'Bajar % de grasa manteniendo músculo.' },
  muscle:    { n: 'Ganar músculo',     e: '💪', d: 'Hipertrofia: más masa muscular.' },
  strength:  { n: 'Ganar fuerza',      e: '🏋️', d: 'Levantar más peso en los básicos.' },
  recomp:    { n: 'Recomposición',     e: '⚖️', d: 'Perder grasa y ganar músculo a la vez.' },
  health:    { n: 'Salud y bienestar', e: '🌱', d: 'Moverte mejor, sentirte bien.' },
  endurance: { n: 'Resistencia',       e: '🏃', d: 'Mejor capacidad cardiovascular.' },
};

export const LEVELS = { 1: 'Principiante', 2: 'Intermedio', 3: 'Avanzado' };
export const EQ_LABEL = { gym: 'Gimnasio', home: 'Casa (mancuernas)', bodyweight: 'Sin equipo' };

export const PLANS = [
  {
    id: 'fb_principiante', abbr: 'FB', n: 'Full Body Principiante', e: '🌟', color: '#69db7c',
    goals: ['health', 'muscle', 'recomp', 'lose'], level: 1, days: 3, eq: 'gym', weeks: 8,
    d: 'Todo el cuerpo 3 veces por semana. La mejor forma de empezar: aprendes la técnica de los básicos y progresas rápido.',
    prog: 'Cuando completes todas las series en el tope del rango de reps, sube 2,5 kg (tren superior) o 5 kg (tren inferior).',
    cardio: '2-3 caminatas de 30 min por semana.',
    routines: [
      { n: 'Full Body A', e: '🅰️', ex: [['sentadilla_goblet', 3, '10-12', 90], ['press_mancuernas', 3, '10-12', 90], ['jalon_pecho', 3, '10-12', 90], ['peso_muerto_rumano_mancuernas', 3, '10-12', 90], ['elevaciones_laterales', 2, '12-15', 60], ['plancha', 3, '30-45', 45]] },
      { n: 'Full Body B', e: '🅱️', ex: [['prensa', 3, '10-12', 90], ['press_hombro_mancuernas', 3, '10-12', 90], ['remo_polea_baja', 3, '10-12', 90], ['hip_thrust', 3, '10-12', 90], ['curl_mancuernas', 2, '12-15', 60], ['extension_polea', 2, '12-15', 60]] },
      { n: 'Full Body C', e: '©️', ex: [['zancadas', 3, '10-12', 90], ['press_maquina_pecho', 3, '10-12', 90], ['remo_mancuerna', 3, '10-12', 90], ['curl_femoral', 3, '12-15', 60], ['face_pull', 3, '15', 60], ['crunch', 3, '15-20', 45]] },
    ],
  },
  {
    id: 'express_2', abbr: 'EX', n: 'Express 2 días', e: '⚡', color: '#ffd43b',
    goals: ['health', 'recomp', 'lose'], level: 1, days: 2, eq: 'gym', weeks: 8,
    d: 'Para gente con poco tiempo: 2 sesiones de ~50 min que cubren todo el cuerpo con ejercicios compuestos.',
    prog: 'Sube peso cada vez que completes todas las reps con buena técnica.',
    cardio: 'Suma 8.000 pasos diarios.',
    routines: [
      { n: 'Express 1', e: '⚡', ex: [['sentadilla', 3, '8-10', 120], ['press_banca', 3, '8-10', 120], ['remo_barra', 3, '8-10', 90], ['press_hombro_mancuernas', 2, '10-12', 75], ['plancha', 2, '45', 45]] },
      { n: 'Express 2', e: '⚡', ex: [['peso_muerto', 3, '5-6', 150], ['press_inclinado_mancuernas', 3, '10', 90], ['jalon_pecho', 3, '10', 90], ['zancadas', 2, '12', 75], ['curl_martillo', 2, '12', 60]] },
    ],
  },
  {
    id: 'fuerza_5x5', abbr: '5×5', n: 'Fuerza 5×5', e: '🏋️', color: '#ff6b6b',
    goals: ['strength', 'muscle'], level: 1, days: 3, eq: 'gym', weeks: 12,
    d: 'Programa clásico de fuerza con barra: pocos ejercicios, mucho peso, progresión lineal cada sesión. Alterna A y B.',
    prog: 'Sube 2,5 kg cada sesión si completaste 5×5. Si fallas 3 veces seguidas, baja un 10% y vuelve a subir.',
    cardio: '1-2 sesiones de cardio suave para recuperar.',
    routines: [
      { n: '5×5 A', e: '🅰️', ex: [['sentadilla', 5, '5', 180], ['press_banca', 5, '5', 180], ['remo_barra', 5, '5', 150], ['plancha', 3, '45', 60]] },
      { n: '5×5 B', e: '🅱️', ex: [['sentadilla', 5, '5', 180], ['press_militar', 5, '5', 180], ['peso_muerto', 1, '5', 240], ['dominadas', 3, '5-8', 120]] },
    ],
  },
  {
    id: 'ul_4', abbr: 'T/P', n: 'Torso / Pierna 4 días', e: '🔁', color: '#4dabf7',
    goals: ['muscle', 'strength', 'recomp'], level: 2, days: 4, eq: 'gym', weeks: 10,
    d: 'Cada músculo 2 veces por semana combinando un día de fuerza y uno de hipertrofia. Equilibrio ideal para intermedios.',
    prog: 'Días de fuerza: +2,5 kg al lograr todas las reps. Días de hipertrofia: doble progresión (primero reps, luego peso).',
    cardio: '2 sesiones de 20 min de cardio moderado.',
    routines: [
      { n: 'Torso Fuerza', e: '🦍', ex: [['press_banca', 4, '5-6', 180], ['remo_barra', 4, '5-6', 150], ['press_militar', 3, '6-8', 120], ['dominadas', 3, '6-8', 120], ['press_frances', 2, '8-10', 75], ['curl_barra', 2, '8-10', 75]] },
      { n: 'Pierna Fuerza', e: '🦵', ex: [['sentadilla', 4, '5-6', 180], ['peso_muerto_rumano', 3, '6-8', 150], ['prensa', 3, '8-10', 120], ['curl_femoral', 3, '8-10', 90], ['gemelos_pie', 4, '8-12', 60]] },
      { n: 'Torso Hipertrofia', e: '💪', ex: [['press_inclinado_mancuernas', 4, '8-12', 90], ['jalon_pecho', 4, '10-12', 90], ['cruce_poleas', 3, '12-15', 60], ['remo_polea_baja', 3, '10-12', 75], ['elevaciones_laterales', 4, '12-15', 60], ['curl_inclinado', 3, '10-12', 60], ['extension_polea', 3, '12-15', 60]] },
      { n: 'Pierna Hipertrofia', e: '🍑', ex: [['hack_squat', 4, '8-12', 120], ['hip_thrust', 4, '8-12', 90], ['sentadilla_bulgara', 3, '10-12', 90], ['extension_cuadriceps', 3, '12-15', 60], ['curl_femoral_sentado', 3, '12-15', 60], ['gemelos_sentado', 4, '12-15', 45], ['elevacion_piernas', 3, '12-15', 60]] },
    ],
  },
  {
    id: 'ppl_3', abbr: 'PPL', n: 'Push / Pull / Legs 3 días', e: '🔺', color: '#da77f2',
    goals: ['muscle', 'recomp'], level: 2, days: 3, eq: 'gym', weeks: 10,
    d: 'Empuje, tirón y pierna una vez por semana con volumen alto por sesión.',
    prog: 'Doble progresión: llega al tope del rango en todas las series y sube el peso.',
    cardio: '2-3 sesiones de 25 min de cardio.',
    routines: [
      { n: 'Push', e: '🫸', ex: [['press_banca', 4, '6-8', 150], ['press_inclinado_mancuernas', 3, '8-10', 90], ['press_hombro_mancuernas', 3, '8-10', 90], ['elevaciones_laterales', 4, '12-15', 60], ['cruce_poleas', 3, '12-15', 60], ['extension_polea', 3, '10-12', 60], ['extension_overhead', 2, '10-12', 60]] },
      { n: 'Pull', e: '🫷', ex: [['peso_muerto', 3, '5', 180], ['dominadas', 4, '6-10', 120], ['remo_mancuerna', 3, '8-10', 90], ['remo_polea_baja', 3, '10-12', 75], ['face_pull', 3, '15', 60], ['curl_barra', 3, '8-10', 60], ['curl_martillo', 2, '10-12', 60]] },
      { n: 'Legs', e: '🦵', ex: [['sentadilla', 4, '6-8', 180], ['peso_muerto_rumano', 3, '8-10', 120], ['prensa', 3, '10-12', 120], ['curl_femoral', 3, '10-12', 75], ['extension_cuadriceps', 3, '12-15', 60], ['gemelos_pie', 4, '10-15', 60], ['plancha', 3, '45-60', 45]] },
    ],
  },
  {
    id: 'ppl_6', abbr: 'PPL6', n: 'Push / Pull / Legs 6 días', e: '🔥', color: '#f06595',
    goals: ['muscle'], level: 3, days: 6, eq: 'gym', weeks: 12,
    d: 'El clásico de los avanzados: cada grupo dos veces por semana con mucho volumen. Exige buena recuperación, sueño y comida.',
    prog: 'Doble progresión + una semana de descarga (−40% volumen) cada 6-8 semanas.',
    cardio: '10-15 min post-entreno, 3 veces por semana.',
    routines: [
      { n: 'Push A (fuerza)', e: '🫸', ex: [['press_banca', 4, '5-6', 180], ['press_militar', 3, '6-8', 150], ['press_inclinado_mancuernas', 3, '8-10', 90], ['elevaciones_laterales', 4, '12-15', 60], ['press_frances', 3, '8-10', 75]] },
      { n: 'Pull A (fuerza)', e: '🫷', ex: [['peso_muerto', 3, '4-5', 210], ['dominadas', 4, '6-8', 120], ['remo_barra', 3, '6-8', 120], ['face_pull', 3, '15', 60], ['curl_barra', 3, '8-10', 60]] },
      { n: 'Legs A (fuerza)', e: '🦵', ex: [['sentadilla', 4, '5-6', 180], ['peso_muerto_rumano', 3, '6-8', 150], ['prensa', 3, '8-10', 120], ['curl_femoral', 3, '10-12', 75], ['gemelos_pie', 4, '8-12', 60]] },
      { n: 'Push B (volumen)', e: '🫸', ex: [['press_inclinado_barra', 4, '8-10', 120], ['press_mancuernas', 3, '10-12', 90], ['pec_deck', 3, '12-15', 60], ['elevaciones_laterales_polea', 4, '12-15', 45], ['extension_polea', 3, '12-15', 60], ['extension_overhead', 3, '12-15', 60]] },
      { n: 'Pull B (volumen)', e: '🫷', ex: [['jalon_pecho', 4, '10-12', 90], ['remo_polea_baja', 3, '10-12', 90], ['remo_maquina', 3, '10-12', 75], ['pajaros', 3, '15', 60], ['curl_inclinado', 3, '10-12', 60], ['curl_martillo', 3, '10-12', 60]] },
      { n: 'Legs B (volumen)', e: '🍑', ex: [['hack_squat', 4, '10-12', 120], ['hip_thrust', 4, '10-12', 90], ['sentadilla_bulgara', 3, '10-12', 90], ['extension_cuadriceps', 3, '15', 60], ['curl_femoral_sentado', 3, '12-15', 60], ['gemelos_sentado', 4, '15', 45], ['rueda_abdominal', 3, '10-12', 60]] },
    ],
  },
  {
    id: 'split_5', abbr: 'SPL', n: 'Split clásico 5 días', e: '🏆', color: '#ffa94d',
    goals: ['muscle'], level: 3, days: 5, eq: 'gym', weeks: 10,
    d: 'Un grupo muscular por día, estilo culturismo de la vieja escuela. Mucho bombeo y volumen por músculo.',
    prog: 'Sube reps primero, luego peso. Usa técnicas de intensidad (drop sets) en la última serie.',
    cardio: '3 sesiones de 20 min.',
    routines: [
      { n: 'Pecho', e: '🦍', ex: [['press_banca', 4, '6-10', 150], ['press_inclinado_mancuernas', 4, '8-12', 90], ['fondos_pecho', 3, '8-12', 90], ['cruce_poleas', 3, '12-15', 60], ['pec_deck', 3, '15', 60]] },
      { n: 'Espalda', e: '🦅', ex: [['peso_muerto', 3, '5', 180], ['dominadas', 4, '6-10', 120], ['remo_barra', 4, '8-10', 90], ['jalon_pecho', 3, '10-12', 75], ['pullover_polea', 3, '12-15', 60]] },
      { n: 'Hombros', e: '🥥', ex: [['press_militar', 4, '6-8', 150], ['arnold_press', 3, '10-12', 90], ['elevaciones_laterales', 5, '12-15', 60], ['pajaros', 4, '15', 60], ['encogimientos', 4, '10-12', 60]] },
      { n: 'Piernas', e: '🦵', ex: [['sentadilla', 4, '6-10', 180], ['prensa', 4, '10-12', 120], ['peso_muerto_rumano', 3, '8-10', 120], ['extension_cuadriceps', 3, '15', 60], ['curl_femoral', 3, '12', 60], ['gemelos_pie', 5, '12-15', 45]] },
      { n: 'Brazos & Core', e: '💪', ex: [['press_cerrado', 4, '8-10', 90], ['curl_barra', 4, '8-10', 75], ['press_frances', 3, '10-12', 60], ['curl_inclinado', 3, '10-12', 60], ['extension_polea', 3, '12-15', 45], ['curl_martillo', 3, '12', 45], ['elevacion_piernas', 3, '15', 45]] },
    ],
  },
  {
    id: 'quema_grasa', abbr: 'QG', n: 'Quema Grasa Metabólico', e: '🔥', color: '#ff922b',
    goals: ['lose', 'endurance', 'recomp'], level: 1, days: 4, eq: 'gym', weeks: 8,
    d: 'Fuerza para conservar músculo + circuitos con poco descanso y cardio. Combínalo con un déficit calórico moderado.',
    prog: 'Reduce descansos 5-10 s cada semana o suma una ronda. Mantén los pesos de fuerza.',
    cardio: 'Incluido en el plan + 8.000-10.000 pasos diarios.',
    routines: [
      { n: 'Fuerza Superior', e: '💪', ex: [['press_banca', 3, '8-10', 90], ['remo_barra', 3, '8-10', 90], ['press_hombro_mancuernas', 3, '10-12', 75], ['jalon_pecho', 3, '10-12', 75], ['cinta', 1, '15', 0]] },
      { n: 'Fuerza Inferior', e: '🦵', ex: [['sentadilla', 3, '8-10', 120], ['peso_muerto_rumano', 3, '8-10', 90], ['zancadas', 3, '12', 60], ['plancha', 3, '45', 30], ['bici', 1, '15', 0]] },
      { n: 'Circuito Metabólico', e: '⚡', ex: [['kettlebell_swing', 4, '15', 30], ['thruster', 4, '12', 30], ['burpees', 4, '10', 30], ['mountain_climbers', 4, '30', 30], ['remo_ergometro', 1, '10', 0]] },
      { n: 'HIIT + Core', e: '❤️‍🔥', ex: [['hiit_sprints', 1, '20', 0], ['rueda_abdominal', 3, '10', 45], ['russian_twist', 3, '20', 30], ['plancha_lateral', 3, '30', 30], ['dead_bug', 3, '12', 30]] },
    ],
  },
  {
    id: 'gluteos_piernas', abbr: 'GP', n: 'Glúteos & Piernas', e: '🍑', color: '#ff8787',
    goals: ['muscle', 'recomp', 'lose'], level: 2, days: 4, eq: 'gym', weeks: 10,
    d: 'Énfasis en tren inferior y glúteos (3 días) con un día de torso para mantener el equilibrio.',
    prog: 'Hip thrust y sentadilla: +5 kg cuando completes todas las reps. Accesorios: doble progresión.',
    cardio: 'Caminata inclinada 20 min después de 2 sesiones.',
    routines: [
      { n: 'Glúteo Fuerza', e: '🍑', ex: [['hip_thrust', 4, '6-8', 150], ['sentadilla', 4, '6-8', 150], ['peso_muerto_rumano', 3, '8-10', 120], ['abduccion_maquina', 3, '15-20', 60]] },
      { n: 'Torso', e: '💪', ex: [['press_inclinado_mancuernas', 3, '10-12', 90], ['jalon_pecho', 3, '10-12', 90], ['remo_polea_baja', 3, '10-12', 75], ['elevaciones_laterales', 3, '12-15', 60], ['face_pull', 3, '15', 60]] },
      { n: 'Cuádriceps & Glúteo', e: '🦵', ex: [['sentadilla_bulgara', 4, '10-12', 90], ['prensa', 4, '12-15', 90], ['extension_cuadriceps', 3, '15', 60], ['step_up', 3, '12', 60], ['gemelos_pie', 3, '15', 45]] },
      { n: 'Femoral & Glúteo', e: '🦿', ex: [['peso_muerto_sumo', 4, '6-8', 150], ['hip_thrust', 3, '12-15', 90], ['curl_femoral', 4, '10-12', 60], ['patada_gluteo_polea', 3, '15', 45], ['hiperextensiones', 3, '15', 60]] },
    ],
  },
  {
    id: 'casa_mancuernas', abbr: 'CASA', n: 'En Casa con Mancuernas', e: '🏠', color: '#38d9a9',
    goals: ['muscle', 'recomp', 'lose', 'health'], level: 1, days: 3, eq: 'home', weeks: 8,
    d: 'Solo necesitas un par de mancuernas (idealmente ajustables) y un banco o silla firme.',
    prog: 'Cuando superes el tope de reps, haz el movimiento más lento (4 s bajando) o sube de mancuerna.',
    cardio: 'Saltar la soga o caminar 20-30 min, 3 veces por semana.',
    routines: [
      { n: 'Casa Torso', e: '🏠', ex: [['press_mancuernas', 4, '10-15', 75], ['remo_mancuerna', 4, '10-12', 75], ['press_hombro_mancuernas', 3, '10-12', 75], ['flexiones', 3, 'máx', 60], ['curl_mancuernas', 3, '12', 45], ['extension_overhead', 3, '12', 45]] },
      { n: 'Casa Pierna', e: '🦵', ex: [['sentadilla_goblet', 4, '12-15', 75], ['sentadilla_bulgara', 3, '10-12', 75], ['peso_muerto_rumano_mancuernas', 4, '10-12', 75], ['hip_thrust_mancuerna', 3, '12-15', 60], ['gemelos_corporal', 3, '15', 45], ['plancha', 3, '45', 30]] },
      { n: 'Casa Full Body', e: '🔥', ex: [['thruster', 3, '10-12', 75], ['remo_mancuerna', 3, '12', 60], ['zancadas', 3, '12', 60], ['press_inclinado_mancuernas', 3, '12', 60], ['elevaciones_laterales', 3, '15', 45], ['russian_twist', 3, '20', 30]] },
    ],
  },
  {
    id: 'calistenia', abbr: 'CAL', n: 'Calistenia / Sin equipo', e: '🤸', color: '#a9e34b',
    goals: ['health', 'recomp', 'lose', 'endurance', 'muscle'], level: 1, days: 3, eq: 'bodyweight', weeks: 8,
    d: 'Entrena en cualquier lugar solo con tu cuerpo. Una barra de dominadas suma muchísimo.',
    prog: 'Progresa en dificultad: flexiones inclinadas → normales → declinadas → diamante; sentadilla → búlgara → pistol.',
    cardio: 'Burpees y saltar la soga están incluidos. Suma caminatas.',
    routines: [
      { n: 'Calistenia Empuje', e: '🫸', ex: [['flexiones', 4, '8-15', 75], ['pike_pushup', 3, '6-10', 75], ['fondos_banco', 3, '10-15', 60], ['flexiones_diamante', 3, 'máx', 60], ['plancha', 3, '45-60', 45]] },
      { n: 'Calistenia Tirón', e: '🫷', ex: [['dominadas', 4, '4-8', 120], ['remo_invertido', 4, '8-12', 75], ['dominadas_supinas', 3, '4-8', 90], ['superman', 3, '30', 30], ['elevacion_piernas', 3, '8-12', 60]] },
      { n: 'Calistenia Pierna', e: '🦵', ex: [['sentadilla_corporal', 4, '20', 60], ['sentadilla_bulgara', 3, '10-12', 60], ['puente_gluteo', 3, '15-20', 45], ['nordic_curl', 3, '3-6', 90], ['sentadilla_salto', 3, '12', 60], ['burpees', 3, '10', 60]] },
    ],
  },
  {
    id: 'resistencia', abbr: 'RES', n: 'Resistencia & Cardio', e: '🏃', color: '#74c0fc',
    goals: ['endurance', 'health', 'lose'], level: 1, days: 4, eq: 'gym', weeks: 8,
    d: 'Mejora tu capacidad cardiovascular con cardio estructurado y fuerza en circuito de bajo descanso.',
    prog: 'Aumenta la duración del cardio un 10% por semana, máximo.',
    cardio: 'Este plan ES cardio 😄',
    routines: [
      { n: 'Cardio Zona 2', e: '💚', ex: [['bici', 1, '40', 0], ['plancha', 3, '45', 30]] },
      { n: 'Circuito Fuerza-Resistencia', e: '🔄', ex: [['sentadilla_goblet', 3, '15', 30], ['flexiones', 3, '12-15', 30], ['remo_polea_baja', 3, '15', 30], ['zancadas', 3, '12', 30], ['kettlebell_swing', 3, '15', 30], ['saltar_soga', 1, '5', 0]] },
      { n: 'Intervalos', e: '⏱️', ex: [['remo_ergometro', 1, '10', 60], ['hiit_sprints', 1, '15', 60], ['jumping_jacks', 3, '45', 15], ['mountain_climbers', 3, '30', 15]] },
      { n: 'Fondo largo', e: '🛣️', ex: [['cinta', 1, '45', 0]] },
    ],
  },
];

export const getPlan = id => PLANS.find(p => p.id === id);
