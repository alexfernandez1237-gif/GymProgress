// Biblioteca de ejercicios.
// kind: 'w'  = peso + repeticiones
//       'bw' = peso corporal (reps, peso extra opcional)
//       't'  = tiempo en segundos (isométricos)
//       'c'  = cardio (minutos + km opcional)
// type: 'c' compuesto, 'i' aislamiento

export const MUSCLES = {
  pecho:      { n: 'Pecho',      e: '🦍', c: '#ff5d73' },
  espalda:    { n: 'Espalda',    e: '🦅', c: '#4dabf7' },
  hombros:    { n: 'Hombros',    e: '🥥', c: '#ffa94d' },
  biceps:     { n: 'Bíceps',     e: '💪', c: '#da77f2' },
  triceps:    { n: 'Tríceps',    e: '🔱', c: '#9775fa' },
  cuadriceps: { n: 'Cuádriceps', e: '🦵', c: '#69db7c' },
  femorales:  { n: 'Femorales',  e: '🦿', c: '#38d9a9' },
  gluteos:    { n: 'Glúteos',    e: '🍑', c: '#ff8787' },
  gemelos:    { n: 'Gemelos',    e: '🐐', c: '#a9e34b' },
  core:       { n: 'Core',       e: '🧱', c: '#ffd43b' },
  antebrazo:  { n: 'Antebrazo',  e: '✊', c: '#e599f7' },
  cardio:     { n: 'Cardio',     e: '❤️‍🔥', c: '#f06595' },
  full:       { n: 'Cuerpo completo', e: '🔥', c: '#ff922b' },
};

export const EQUIPMENT = {
  barra: 'Barra',
  mancuernas: 'Mancuernas',
  maquina: 'Máquina',
  polea: 'Polea',
  corporal: 'Peso corporal',
  kettlebell: 'Kettlebell',
  banda: 'Banda elástica',
};

// Qué equipamiento tiene cada perfil
export const EQUIP_PROFILES = {
  gym: Object.keys(EQUIPMENT),
  home: ['mancuernas', 'corporal', 'kettlebell', 'banda'],
  bodyweight: ['corporal', 'banda'],
};

// [id, nombre, músculo, equipo, kind, type, consejo, secundarios]
const RAW = [
  // PECHO
  ['press_banca', 'Press de banca', 'pecho', 'barra', 'w', 'c', 'Escápulas retraídas, pies firmes, baja la barra a la línea del pezón y empuja explosivo.', ['triceps', 'hombros']],
  ['press_inclinado_barra', 'Press inclinado con barra', 'pecho', 'barra', 'w', 'c', 'Banco a 30-45°. Enfatiza la parte superior del pecho.', ['hombros', 'triceps']],
  ['press_mancuernas', 'Press con mancuernas', 'pecho', 'mancuernas', 'w', 'c', 'Mayor rango de movimiento que la barra; baja controlado hasta estirar el pecho.', ['triceps', 'hombros']],
  ['press_inclinado_mancuernas', 'Press inclinado con mancuernas', 'pecho', 'mancuernas', 'w', 'c', 'Codos a ~45° del torso, junta las mancuernas arriba sin chocarlas.', ['hombros', 'triceps']],
  ['aperturas_mancuernas', 'Aperturas con mancuernas', 'pecho', 'mancuernas', 'w', 'i', 'Codos ligeramente flexionados, abre como abrazando un árbol.', []],
  ['cruce_poleas', 'Cruce de poleas', 'pecho', 'polea', 'w', 'i', 'Aprieta el pecho al juntar las manos; controla la vuelta.', []],
  ['press_maquina_pecho', 'Press de pecho en máquina', 'pecho', 'maquina', 'w', 'c', 'Ideal para llegar al fallo con seguridad.', ['triceps']],
  ['pec_deck', 'Pec deck (contractora)', 'pecho', 'maquina', 'w', 'i', 'Pausa de 1 s en la contracción.', []],
  ['fondos_pecho', 'Fondos en paralelas', 'pecho', 'corporal', 'bw', 'c', 'Inclina el torso adelante para más pecho; vertical para más tríceps.', ['triceps', 'hombros']],
  ['flexiones', 'Flexiones de brazos', 'pecho', 'corporal', 'bw', 'c', 'Cuerpo en línea recta, core apretado, pecho casi al suelo.', ['triceps', 'hombros', 'core']],
  ['flexiones_inclinadas', 'Flexiones inclinadas', 'pecho', 'corporal', 'bw', 'c', 'Manos elevadas: versión más fácil para principiantes.', ['triceps']],
  ['flexiones_declinadas', 'Flexiones declinadas', 'pecho', 'corporal', 'bw', 'c', 'Pies elevados: más difícil, enfatiza pecho superior.', ['hombros', 'triceps']],

  // ESPALDA
  ['dominadas', 'Dominadas', 'espalda', 'corporal', 'bw', 'c', 'Desde brazos extendidos hasta la barbilla sobre la barra. Lleva los codos al bolsillo.', ['biceps', 'antebrazo']],
  ['dominadas_supinas', 'Dominadas supinas (chin-ups)', 'espalda', 'corporal', 'bw', 'c', 'Palmas hacia ti: más bíceps.', ['biceps']],
  ['jalon_pecho', 'Jalón al pecho', 'espalda', 'polea', 'w', 'c', 'Saca pecho y lleva la barra a la clavícula sin balancearte.', ['biceps']],
  ['remo_barra', 'Remo con barra', 'espalda', 'barra', 'w', 'c', 'Torso a ~45°, espalda neutra, tira hacia el ombligo.', ['biceps', 'femorales']],
  ['remo_mancuerna', 'Remo con mancuerna a una mano', 'espalda', 'mancuernas', 'w', 'c', 'Apoya rodilla y mano en el banco, tira el codo hacia la cadera.', ['biceps']],
  ['remo_polea_baja', 'Remo en polea baja', 'espalda', 'polea', 'w', 'c', 'Pecho alto, junta escápulas al final.', ['biceps']],
  ['remo_maquina', 'Remo en máquina', 'espalda', 'maquina', 'w', 'c', 'Controla la fase excéntrica.', ['biceps']],
  ['peso_muerto', 'Peso muerto', 'espalda', 'barra', 'w', 'c', 'Barra pegada a las piernas, espalda neutra, empuja el suelo con los pies.', ['femorales', 'gluteos', 'core', 'antebrazo']],
  ['pullover_polea', 'Pullover en polea', 'espalda', 'polea', 'w', 'i', 'Brazos casi rectos, siente el dorsal.', []],
  ['remo_invertido', 'Remo invertido', 'espalda', 'corporal', 'bw', 'c', 'Bajo una barra o mesa firme, cuerpo recto, lleva el pecho a la barra.', ['biceps']],
  ['hiperextensiones', 'Hiperextensiones', 'espalda', 'corporal', 'bw', 'i', 'Fortalece lumbares; sube hasta alinear el cuerpo, no más.', ['gluteos', 'femorales']],
  ['remo_banda', 'Remo con banda', 'espalda', 'banda', 'w', 'c', 'Ata la banda a un punto fijo y tira juntando escápulas.', ['biceps']],
  ['superman', 'Superman', 'espalda', 'corporal', 't', 'i', 'Boca abajo, eleva brazos y piernas y mantén.', ['gluteos']],

  // HOMBROS
  ['press_militar', 'Press militar', 'hombros', 'barra', 'w', 'c', 'De pie, glúteos y core apretados, empuja la barra sobre la cabeza.', ['triceps', 'core']],
  ['press_hombro_mancuernas', 'Press de hombro con mancuernas', 'hombros', 'mancuernas', 'w', 'c', 'Sentado o de pie, no arquees la espalda baja.', ['triceps']],
  ['arnold_press', 'Press Arnold', 'hombros', 'mancuernas', 'w', 'c', 'Rota las palmas mientras subes.', ['triceps']],
  ['elevaciones_laterales', 'Elevaciones laterales', 'hombros', 'mancuernas', 'w', 'i', 'Sube hasta la altura del hombro, codos guían el movimiento.', []],
  ['elevaciones_laterales_polea', 'Elevaciones laterales en polea', 'hombros', 'polea', 'w', 'i', 'Tensión constante, ideal para el deltoides medio.', []],
  ['elevaciones_frontales', 'Elevaciones frontales', 'hombros', 'mancuernas', 'w', 'i', 'Sin balanceo, hasta la altura de los ojos.', []],
  ['pajaros', 'Pájaros (vuelos posteriores)', 'hombros', 'mancuernas', 'w', 'i', 'Torso inclinado, abre los brazos apretando la parte trasera del hombro.', ['espalda']],
  ['face_pull', 'Face pull', 'hombros', 'polea', 'w', 'i', 'Cuerda a la cara, codos altos, rota hacia afuera. Salud del hombro.', ['espalda']],
  ['encogimientos', 'Encogimientos (trapecio)', 'hombros', 'mancuernas', 'w', 'i', 'Sube los hombros a las orejas y pausa.', ['antebrazo']],
  ['pike_pushup', 'Flexiones pike', 'hombros', 'corporal', 'bw', 'c', 'Cadera alta en V invertida, baja la cabeza entre las manos.', ['triceps']],
  ['press_hombro_maquina', 'Press de hombro en máquina', 'hombros', 'maquina', 'w', 'c', 'Seguro para trabajar cerca del fallo.', ['triceps']],
  ['elevaciones_laterales_banda', 'Elevaciones laterales con banda', 'hombros', 'banda', 'w', 'i', 'Pisa la banda y eleva lateralmente.', []],

  // BÍCEPS
  ['curl_barra', 'Curl con barra', 'biceps', 'barra', 'w', 'i', 'Codos pegados al cuerpo, sin balanceo.', ['antebrazo']],
  ['curl_mancuernas', 'Curl con mancuernas', 'biceps', 'mancuernas', 'w', 'i', 'Supina (gira la palma) al subir.', ['antebrazo']],
  ['curl_martillo', 'Curl martillo', 'biceps', 'mancuernas', 'w', 'i', 'Agarre neutro, trabaja braquial y antebrazo.', ['antebrazo']],
  ['curl_predicador', 'Curl predicador', 'biceps', 'maquina', 'w', 'i', 'Extiende casi por completo abajo.', []],
  ['curl_polea', 'Curl en polea', 'biceps', 'polea', 'w', 'i', 'Tensión constante en todo el recorrido.', []],
  ['curl_inclinado', 'Curl inclinado', 'biceps', 'mancuernas', 'w', 'i', 'Banco a 45°, estira la cabeza larga del bíceps.', []],
  ['curl_banda', 'Curl con banda', 'biceps', 'banda', 'w', 'i', 'Pisa la banda, sube controlado.', []],

  // TRÍCEPS
  ['press_frances', 'Press francés', 'triceps', 'barra', 'w', 'i', 'Codos fijos apuntando al techo, baja a la frente.', []],
  ['extension_polea', 'Extensión de tríceps en polea', 'triceps', 'polea', 'w', 'i', 'Codos pegados, extiende por completo.', []],
  ['extension_overhead', 'Extensión sobre la cabeza', 'triceps', 'mancuernas', 'w', 'i', 'Estira la cabeza larga del tríceps.', []],
  ['fondos_banco', 'Fondos en banco', 'triceps', 'corporal', 'bw', 'c', 'Manos en el banco detrás, baja hasta 90° de codo.', ['pecho', 'hombros']],
  ['press_cerrado', 'Press de banca agarre cerrado', 'triceps', 'barra', 'w', 'c', 'Manos al ancho de hombros, codos pegados.', ['pecho']],
  ['patada_triceps', 'Patada de tríceps', 'triceps', 'mancuernas', 'w', 'i', 'Brazo paralelo al suelo, extiende atrás.', []],
  ['flexiones_diamante', 'Flexiones diamante', 'triceps', 'corporal', 'bw', 'c', 'Manos juntas formando un diamante bajo el pecho.', ['pecho']],

  // CUÁDRICEPS
  ['sentadilla', 'Sentadilla con barra', 'cuadriceps', 'barra', 'w', 'c', 'Pies al ancho de hombros, rodillas siguen la punta de los pies, baja al menos a paralelo.', ['gluteos', 'femorales', 'core']],
  ['sentadilla_frontal', 'Sentadilla frontal', 'cuadriceps', 'barra', 'w', 'c', 'Barra sobre deltoides frontales, torso muy vertical.', ['gluteos', 'core']],
  ['prensa', 'Prensa de piernas', 'cuadriceps', 'maquina', 'w', 'c', 'No despegues la zona lumbar del respaldo, no bloquees rodillas.', ['gluteos']],
  ['extension_cuadriceps', 'Extensión de cuádriceps', 'cuadriceps', 'maquina', 'w', 'i', 'Pausa arriba 1 s.', []],
  ['zancadas', 'Zancadas', 'cuadriceps', 'mancuernas', 'w', 'c', 'Paso largo, rodilla trasera casi al suelo.', ['gluteos']],
  ['sentadilla_bulgara', 'Sentadilla búlgara', 'cuadriceps', 'mancuernas', 'w', 'c', 'Pie trasero en el banco; la reina de las piernas en casa.', ['gluteos']],
  ['sentadilla_goblet', 'Sentadilla goblet', 'cuadriceps', 'mancuernas', 'w', 'c', 'Mancuerna o kettlebell pegada al pecho, codos entre rodillas.', ['gluteos', 'core']],
  ['hack_squat', 'Hack squat', 'cuadriceps', 'maquina', 'w', 'c', 'Profundidad completa, controla la bajada.', ['gluteos']],
  ['sentadilla_corporal', 'Sentadilla sin peso', 'cuadriceps', 'corporal', 'bw', 'c', 'Brazos al frente para equilibrar; profundidad completa.', ['gluteos']],
  ['step_up', 'Step-up (subidas al cajón)', 'cuadriceps', 'mancuernas', 'w', 'c', 'Empuja con la pierna de arriba, no te impulses con la de abajo.', ['gluteos']],
  ['sentadilla_salto', 'Sentadilla con salto', 'cuadriceps', 'corporal', 'bw', 'c', 'Explosivo arriba, aterriza suave.', ['gluteos', 'gemelos', 'cardio']],
  ['pistol_squat', 'Sentadilla a una pierna (pistol)', 'cuadriceps', 'corporal', 'bw', 'c', 'Avanzado. Usa un soporte para progresar.', ['gluteos', 'core']],

  // FEMORALES
  ['peso_muerto_rumano', 'Peso muerto rumano', 'femorales', 'barra', 'w', 'c', 'Rodillas semiflexionadas, lleva la cadera atrás hasta sentir el estiramiento.', ['gluteos', 'espalda']],
  ['peso_muerto_rumano_mancuernas', 'Peso muerto rumano con mancuernas', 'femorales', 'mancuernas', 'w', 'c', 'Mancuernas pegadas a las piernas, espalda neutra.', ['gluteos', 'espalda']],
  ['curl_femoral', 'Curl femoral tumbado', 'femorales', 'maquina', 'w', 'i', 'Cadera pegada al banco.', []],
  ['curl_femoral_sentado', 'Curl femoral sentado', 'femorales', 'maquina', 'w', 'i', 'Mayor estiramiento que el tumbado.', []],
  ['buenos_dias', 'Buenos días', 'femorales', 'barra', 'w', 'c', 'Peso ligero, técnica impecable.', ['espalda', 'gluteos']],
  ['nordic_curl', 'Curl nórdico', 'femorales', 'corporal', 'bw', 'i', 'Pies anclados, baja lo más lento posible.', []],

  // GLÚTEOS
  ['hip_thrust', 'Hip thrust', 'gluteos', 'barra', 'w', 'c', 'Espalda alta en el banco, barbilla al pecho, aprieta glúteos arriba.', ['femorales']],
  ['puente_gluteo', 'Puente de glúteo', 'gluteos', 'corporal', 'bw', 'i', 'Tumbado, eleva la cadera apretando glúteos 2 s.', ['femorales']],
  ['patada_gluteo_polea', 'Patada de glúteo en polea', 'gluteos', 'polea', 'w', 'i', 'Extiende la cadera sin arquear la espalda.', []],
  ['abduccion_maquina', 'Abducción de cadera en máquina', 'gluteos', 'maquina', 'w', 'i', 'Inclínate levemente adelante para más glúteo medio.', []],
  ['peso_muerto_sumo', 'Peso muerto sumo', 'gluteos', 'barra', 'w', 'c', 'Postura ancha, puntas afuera, torso más vertical.', ['cuadriceps', 'femorales', 'espalda']],
  ['hip_thrust_mancuerna', 'Hip thrust con mancuerna', 'gluteos', 'mancuernas', 'w', 'c', 'Versión casera del hip thrust.', ['femorales']],
  ['caminata_banda', 'Caminata lateral con banda', 'gluteos', 'banda', 'bw', 'i', 'Banda en rodillas o tobillos, pasos laterales en semisentadilla.', []],

  // GEMELOS
  ['gemelos_pie', 'Elevación de talones de pie', 'gemelos', 'maquina', 'w', 'i', 'Rango completo, pausa abajo y arriba.', []],
  ['gemelos_sentado', 'Elevación de talones sentado', 'gemelos', 'maquina', 'w', 'i', 'Trabaja el sóleo.', []],
  ['gemelos_corporal', 'Elevación de talones a una pierna', 'gemelos', 'corporal', 'bw', 'i', 'En un escalón para más rango.', []],

  // CORE
  ['plancha', 'Plancha', 'core', 'corporal', 't', 'i', 'Línea recta de cabeza a talones, aprieta glúteos.', []],
  ['plancha_lateral', 'Plancha lateral', 'core', 'corporal', 't', 'i', 'Cadera alta, cuerpo alineado.', []],
  ['crunch', 'Crunch abdominal', 'core', 'corporal', 'bw', 'i', 'Despega solo los hombros, exhala al subir.', []],
  ['elevacion_piernas', 'Elevación de piernas colgado', 'core', 'corporal', 'bw', 'i', 'Sin balanceo; lleva la pelvis hacia arriba.', []],
  ['rueda_abdominal', 'Rueda abdominal', 'core', 'corporal', 'bw', 'i', 'No dejes caer la cadera.', []],
  ['russian_twist', 'Russian twist', 'core', 'corporal', 'bw', 'i', 'Gira el torso, no solo los brazos.', []],
  ['mountain_climbers', 'Mountain climbers', 'core', 'corporal', 't', 'i', 'Rápido y con cadera baja.', ['cardio']],
  ['crunch_polea', 'Crunch en polea', 'core', 'polea', 'w', 'i', 'Flexiona la columna, no la cadera.', []],
  ['dead_bug', 'Dead bug', 'core', 'corporal', 'bw', 'i', 'Espalda baja pegada al suelo.', []],
  ['pallof_press', 'Pallof press', 'core', 'polea', 'w', 'i', 'Antirrotación: resiste el giro.', []],

  // ANTEBRAZO
  ['farmer_walk', 'Paseo del granjero', 'antebrazo', 'mancuernas', 't', 'c', 'Camina erguido con peso pesado en cada mano.', ['core', 'hombros']],
  ['curl_muneca', 'Curl de muñeca', 'antebrazo', 'mancuernas', 'w', 'i', 'Antebrazos apoyados, solo mueve la muñeca.', []],

  // CARDIO / FULL BODY
  ['cinta', 'Cinta (correr/caminar)', 'cardio', 'maquina', 'c', 'c', 'Caminata inclinada = cardio de bajo impacto muy efectivo.', []],
  ['bici', 'Bicicleta fija', 'cardio', 'maquina', 'c', 'c', 'Ideal para cardio sin impacto en rodillas.', []],
  ['eliptica', 'Elíptica', 'cardio', 'maquina', 'c', 'c', 'Usa los brazos también.', []],
  ['remo_ergometro', 'Remo ergómetro', 'cardio', 'maquina', 'c', 'c', 'Piernas → espalda → brazos.', ['espalda']],
  ['saltar_soga', 'Saltar la soga', 'cardio', 'corporal', 'c', 'c', 'Salta con los gemelos, codos pegados.', ['gemelos']],
  ['burpees', 'Burpees', 'full', 'corporal', 'bw', 'c', 'Flexión + salto. El ejercicio que todos odian (y funciona).', ['cardio', 'pecho', 'cuadriceps']],
  ['hiit_sprints', 'Sprints HIIT', 'cardio', 'corporal', 'c', 'c', '30 s a tope / 60 s suave. Repite.', ['cuadriceps']],
  ['kettlebell_swing', 'Kettlebell swing', 'full', 'kettlebell', 'w', 'c', 'Bisagra de cadera explosiva, no es una sentadilla.', ['gluteos', 'femorales', 'core']],
  ['thruster', 'Thruster', 'full', 'mancuernas', 'w', 'c', 'Sentadilla frontal + press de hombros en un solo movimiento.', ['cuadriceps', 'hombros']],
  ['caminata', 'Caminata al aire libre', 'cardio', 'corporal', 'c', 'c', '8.000-10.000 pasos diarios ayudan muchísimo a perder grasa.', []],
  ['jumping_jacks', 'Jumping jacks', 'cardio', 'corporal', 't', 'c', 'Calentamiento perfecto.', []],
];

export const EXERCISES = RAW.map(([id, n, m, eq, kind, type, tip, sec]) => ({ id, n, m, eq, kind, type, tip, sec: sec || [] }));

const MAP = new Map(EXERCISES.map(e => [e.id, e]));

export function registerCustom(list) {
  for (const e of list) MAP.set(e.id, e);
}

export function getEx(id) {
  return MAP.get(id) || { id, n: id, m: 'full', eq: 'corporal', kind: 'w', type: 'c', tip: '', sec: [] };
}

export function allExercises() {
  return [...MAP.values()];
}
