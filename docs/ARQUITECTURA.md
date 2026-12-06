# 🏗️ Arquitectura — GymProgress

## Decisiones

| Decisión | Por qué |
|---|---|
| **PWA (Progressive Web App)** | Una sola base de código para PC, Android e iPhone; se instala desde el navegador; funciona offline. |
| **JavaScript puro (ES modules), sin build** | Cero dependencias, no hay que compilar: se publica copiando la carpeta. |
| **Datos locales** (localStorage + IndexedDB) | Privacidad, funciona sin conexión, sin servidor ni costos. Portabilidad vía respaldo JSON. |
| **Gráficos SVG propios** (`charts.js`) | Livianos, animados, funcionan offline y respetan el tema claro/oscuro. |
| **Router por hash** (`#/ruta`) | Funciona en cualquier hosting estático, incluido GitHub Pages. |

## Estructura

```
index.html              Shell de la app (nav, modal, toasts, temporizador)
manifest.webmanifest    Metadatos de instalación
sw.js                   Service worker (caché offline)
css/styles.css          Estilos, temas y diseño responsive
icons/                  Íconos de la app
js/
  app.js                Router, navegación, delegación de eventos, registro del SW
  store.js              Estado persistente + consultas (historial, récords, volumen, rachas)
  calc.js               Fórmulas: grasa corporal, IMC, BMR, TDEE, macros, 1RM, discos, recomendación
  game.js               XP, niveles, logros, frases
  charts.js             Gráficos de línea, barras, dona, mapa de calor, sparkline
  ui.js                 Helpers: escape, formato, modal, toast, confeti, sonido, registros de eventos
  rest.js               Temporizador de descanso flotante
  photos.js             Fotos en IndexedDB + redimensionado
  theme.js              Tema y color de acento
  demo.js               Generador de datos de demostración
  data/exercises.js     102 ejercicios
  data/plans.js         12 planes + objetivos
  views/*.js            Una vista por pantalla
```

### Patrón de vistas
Cada vista exporta `render(params)` que devuelve `{ title, html, mount? }`. Las interacciones usan **delegación de eventos**:
- `data-action="x"` → `actions.x(el, event)` (registradas con `on({...})`)
- `data-form="x"` → `forms.x(form, data)` al enviar
- `data-input="x"` → `inputs.x(el, event)` en input/change

Durante el entrenamiento solo se re-renderiza la tarjeta del ejercicio modificado para no perder el foco del teclado.

## Modelo de datos (`localStorage['gymprogress.v1']`)

```js
{
  profile: { name, sex, age, height, weight, neck, waist, hip, goal, experience, days, equipment, activity },
  bodyLogs: [{ id, date, weight, neck, waist, hip, chest, arm, thigh, calf, bf, notes }],
  routines: [{ id, name, emoji, color, planId?, order?, exercises: [{ exId, sets, reps, rest, note }] }],
  workouts: [{ id, routineId, planId, name, emoji, start, end, notes, mood, rpe, xp,
               exercises: [{ exId, target, rest, sets: [{ w, r, done, t }] }],
               prs: [{ exId, type, value, prev }], stats: { volume, sets, reps, duration, muscles } }],
  active: { ...sesión en curso },
  activePlan: { planId, startedAt, next },
  customExercises: [], goals: [], journal: [], water: { 'YYYY-MM-DD': vasos },
  achievements: { id: timestamp }, xp, settings: {...}
}
```
Tipos de serie `t`: `n` normal, `w` calentamiento, `d` drop, `f` fallo.
Tipos de ejercicio `kind`: `w` peso+reps, `bw` peso corporal, `t` tiempo (s), `c` cardio (min + km).

## Fórmulas

- **IMC** = peso / altura².
- **% grasa — Marina EE.UU.** (cm):
  - Hombres: `495 / (1.0324 − 0.19077·log10(cintura − cuello) + 0.15456·log10(altura)) − 450`
  - Mujeres: `495 / (1.29579 − 0.35004·log10(cintura + cadera − cuello) + 0.22100·log10(altura)) − 450`
- **% grasa — Deurenberg** (sin medidas): `1.20·IMC + 0.23·edad − 10.8·(hombre?1:0) − 5.4`.
- **Pliegues cutáneos** (mm) → densidad corporal → % grasa con **Siri** (`495/D − 450`):
  - Jackson-Pollock 7 (pectoral, axilar media, tríceps, subescapular, abdominal, suprailíaco, muslo).
  - Jackson-Pollock 3 (hombres: pectoral, abdominal, muslo · mujeres: tríceps, suprailíaco, muslo).
  - Durnin-Womersley 4 (bíceps, tríceps, subescapular, suprailíaco), constantes por sexo y edad.
- **RFM** (Woolcott 2018): hombres `64 − 20·altura/cintura`, mujeres `76 − 20·altura/cintura`.
- **YMCA**: `(−98,42 [h] / −76,76 [m] + 4,15·cintura_pulg − 0,082·peso_lb) / peso_lb · 100`.
- **Resultado combinado**: promedio ponderado por la precisión de cada método (DEXA/Bod Pod/hidrostático pasan a ser el valor de referencia); margen = error típico del mejor método, ajustado por la dispersión entre métodos.
- **Categorías** (ACE): hombres esencial <6, atlético <14, fitness <18, promedio <25, elevado ≥25; mujeres <14, <21, <25, <32, ≥32.
- **BMR — Mifflin-St Jeor:** `10·peso + 6.25·altura − 5·edad + (hombre ? 5 : −161)`.
- **TDEE** = BMR × factor de actividad (1.2 – 1.9).
- **Calorías objetivo:** perder −20 %, recomp −5 %, salud 0 %, fuerza/resistencia +5 %, músculo +10 %.
- **Macros:** proteína 1.6–2.2 g/kg según objetivo, grasa 0.8–0.9 g/kg, el resto carbohidratos.
- **FFMI** = masa magra / altura² + 6.1·(1.8 − altura).
- **1RM:** Epley `w·(1 + r/30)`; Brzycki `w·36/(37 − r)`.
- **Volumen** = Σ peso × reps de las series hechas.

## Recomendación de planes
Puntaje por plan: objetivo principal +45 (secundario +30), equipamiento igual +30 (incompatible −60), nivel igual +20 (superior −15 por nivel), días `25 − 9·|diferencia|`. Se muestran los 3 mejores con sus motivos.

## Pruebas
Se probó con Playwright (Chromium) en 390×844 (celular) y 1366×860 (PC): asistente de perfil, adopción de plan, entrenamiento completo con récords, rutina personalizada, metas, registro corporal, diario, datos demo y todas las pantallas, sin errores de consola.

## Ideas a futuro
- Sincronización en la nube entre dispositivos (Supabase / Firebase) con login.
- Unidades en libras.
- Recordatorios con notificaciones push.
- Supersets / circuitos agrupados.
