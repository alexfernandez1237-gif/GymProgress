# Changelog

## [1.3.0] — 2026-12-06

### Agregado
- Cálculo de grasa corporal con **todos los métodos disponibles** y resultado combinado con **margen de error**:
  - Pliegues cutáneos (plicómetro): Jackson-Pollock 7 y 3 pliegues, Durnin-Womersley 4 pliegues (ecuación de Siri).
  - Perímetros: Marina de EE.UU., RFM (masa grasa relativa) e YMCA.
  - Deurenberg (IMC + edad).
  - Medición directa: DEXA, Bod Pod, pesaje hidrostático (se toman como referencia), bioimpedancia o báscula.
- Detalle por método con el resultado de cada uno y qué medida falta para habilitar los demás.
- Indicador de nivel de precisión y sugerencia de cómo mejorarlo.
- Formulario de registro con 7 perímetros, 8 pliegues y ayuda de cómo medir cada uno.

## [1.2.1] — 2026-11-30

### Corregido
- Los campos de peso y medidas aceptan decimales con **coma o punto** (ej. 75,65 kg), hasta 2 decimales. Antes el peso del entrenamiento subía de a 0,5 kg y la coma no se aceptaba en algunos celulares.
- Los pesos se muestran con hasta 2 decimales.

## [1.2.0] — 2026-11-29

### Cambiado
- **Fotos reales** de una persona haciendo cada ejercicio (101 de 102), alternando posición inicial y final para mostrar el movimiento. Fuente: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), dominio público (Unlicense).
- Nueva ficha de ejercicio con pestañas **Resumen / Historial / Cómo hacerlo**: foto grande, músculos principales y secundarios, mapa corporal, gráfico con selector de métrica (1RM, peso máximo, volumen, reps) y récords personales.
- Diseño más sobrio: tipografía Inter, tema claro por defecto, azul como color principal, íconos de línea en lugar de emojis.

### Agregado
- **Mapa corporal** (frente y espalda) con los músculos trabajados en rojo, en cada ejercicio, sesión y en Progreso (mapa de calor de 7/30/90 días).
- Ilustraciones animadas propias como respaldo para ejercicios sin foto y ejercicios personalizados.

## [1.0.0] — 2026-11-29

Primera versión.

### Agregado
- PWA instalable en PC, Android e iPhone, con uso offline (service worker) y despliegue a GitHub Pages.
- Asistente de perfil con análisis corporal: % de grasa (Marina EE.UU. / Deurenberg), IMC, masa magra, FFMI, BMR, TDEE, peso saludable, agua, calorías y macros por objetivo.
- Objetivo automático según % de grasa y recomendación de los 3 mejores planes.
- 12 planes de entrenamiento y 102 ejercicios con técnica; ejercicios personalizados.
- Editor de rutinas personalizadas.
- Entrenamiento en vivo: registro de series, valores anteriores, sugerencia de sobrecarga progresiva, tipos de serie, temporizador de descanso, récords en vivo, ánimo y RPE.
- Progreso: estadísticas y gráficos de entrenamiento, fuerza (1RM, niveles de fuerza) y cuerpo.
- Registro corporal con 8 medidas, fotos de progreso y comparador.
- Historial, línea de tiempo de todo el proceso y diario.
- Metas, 32 logros, XP, niveles y rachas.
- Herramientas: 1RM, discos, calentamiento, Tabata/HIIT, cronómetro.
- Contador de agua, tema claro/oscuro, colores de acento, respaldo JSON, exportación CSV, datos demo.
