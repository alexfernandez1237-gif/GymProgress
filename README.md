# 💪 GymProgress

### 👉 Abrir la app: **https://alexfernandez1237-gif.github.io/GymProgress/**

**Tu entrenador de bolsillo.** App web para el gimnasio que funciona en **PC y celular**, se instala como una app nativa y anda **sin internet**.

Analiza tu cuerpo (% de grasa, IMC, metabolismo, calorías y macros), te **recomienda un plan según tu objetivo**, te deja **crear rutinas propias**, **registrar cada serie** con temporizador de descanso y **documenta todo tu proceso**: récords, gráficos, medidas, fotos, diario, metas, logros y niveles.

---

## ✨ Funciones

| Área | Qué hace |
|---|---|
| 🧑 **Perfil inteligente** | Asistente de 4 pasos: datos, cuerpo, objetivo, experiencia/días/equipamiento. |
| 🔬 **Análisis corporal** | % de grasa (método **Marina de EE.UU.** con medidas, o **Deurenberg** con IMC+edad), categoría, escala visual, IMC, masa magra/grasa, **FFMI**, metabolismo basal (**Mifflin-St Jeor**), gasto diario, peso saludable, agua diaria. |
| 🍽️ **Nutrición** | Calorías objetivo y macros (proteína/carbos/grasas) según tu objetivo + consejos. |
| 🤖 **Recomendación** | Si elegís "Recomiéndame", decide tu objetivo por tu % de grasa; puntúa los planes por objetivo, equipamiento, nivel y días. |
| 🗺️ **12 planes** | Full Body principiante, Express 2 días, Fuerza 5×5, Torso/Pierna, PPL 3 y 6 días, Split 5 días, Quema grasa, Glúteos & Piernas, En casa con mancuernas, Calistenia, Resistencia. Un clic crea todas las rutinas. |
| 🛠️ **Rutinas personalizadas** | Crear, editar, reordenar, series/reps/descanso/notas, emoji y color, duplicar, compartir. |
| 📚 **102 ejercicios** | Con **fotos reales** del movimiento, mapa corporal de músculos trabajados, técnica, gráfico de progreso y récords. Podés crear los tuyos. |
| 🏋️ **Entrenamiento en vivo** | Registro de series (peso/reps, peso corporal, tiempo, cardio), "anterior" de la última vez, **sugerencia de sobrecarga progresiva**, tipos de serie (calentamiento, drop, fallo), cronómetro, **temporizador de descanso** con sonido y vibración, **detección de récords en vivo** con confeti, reemplazar/mover ejercicios, ánimo y RPE al terminar. Si cerrás la app, la sesión sigue guardada. |
| 📈 **Progreso** | Entrenos/volumen/duración por semana, distribución muscular, series semanales por músculo vs. rango óptimo, días que entrenás, 1RM estimado por ejercicio, nivel de fuerza (principiante → élite), total powerlifting, gráficos de peso, % grasa, masa magra y medidas. |
| ⚖️ **Cuerpo** | Registro de peso y 8 medidas, % de grasa automático, historial con variaciones, **fotos de progreso** y comparador antes/después. |
| 📅 **Historial** | Calendario de constancia, sesiones por mes, detalle completo, repetir sesión, guardar como rutina, compartir. |
| 🧭 **Línea de tiempo** | Todo tu proceso en orden: entrenos, PRs, medidas, logros, metas, planes y diario. |
| 📔 **Diario** | Entradas con estado de ánimo. |
| 🎯 **Metas** | Peso, % grasa, levantamiento (1RM) o cantidad de entrenos, con fecha límite y progreso automático. |
| 🏆 **Gamificación** | XP, 30 niveles con rangos (Novato → Dios del Olimpo), 32 logros, rachas semanales, frase motivacional diaria. |
| 🧰 **Herramientas** | Calculadora de 1RM con tabla de %, calculadora de discos, calentamiento progresivo, temporizador Tabata/HIIT, cronómetro con vueltas. |
| 💧 **Agua** | Contador diario de vasos. |
| ⚙️ **Ajustes** | Tema oscuro/claro/auto, 6 colores de acento, sonido, vibración, descanso por defecto, **respaldo JSON** (con fotos opcionales), **exportar CSV** para Excel, datos demo, borrar todo. |

## 🚀 Usarla desde cualquier lado (GitHub Pages, gratis)

1. Fusioná esta rama en `main`.
2. En GitHub: **Settings → Pages → Build and deployment → Source: "GitHub Actions"**.
3. El workflow `.github/workflows/pages.yml` publica la app en `https://<tu-usuario>.github.io/GymProgress/`.
4. Abrí ese link en el celular y **instalala**:
   - **Android (Chrome):** menú ⋮ → *Instalar app*.
   - **iPhone (Safari):** Compartir → *Agregar a inicio*.
   - **PC (Chrome/Edge):** ícono de instalar en la barra de direcciones.

> GitHub Pages en repos **privados** requiere un plan pago. Si tu repo es privado, podés hacerlo público, o subir la carpeta a **Netlify Drop** / **Vercel** / **Cloudflare Pages** (arrastrar y soltar, gratis).

### Probar en tu compu

```bash
python3 -m http.server 8000
```

Luego abrí <http://localhost:8000>. (Abrir `index.html` con doble clic no funciona: los módulos JS necesitan un servidor.)

## 💾 Tus datos

- Se guardan **en tu dispositivo** (localStorage; fotos en IndexedDB). Nadie más los ve.
- Cada dispositivo tiene sus propios datos. Para pasarlos de uno a otro: **Ajustes → Exportar respaldo** y en el otro **Importar respaldo**.
- Exportá un respaldo de vez en cuando: si borrás los datos del navegador, se pierden.

## 📖 Documentación

- [`docs/MANUAL.md`](docs/MANUAL.md): guía de uso paso a paso.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): cómo está hecha, fórmulas y modelo de datos.
- [`CHANGELOG.md`](CHANGELOG.md): historial de versiones.

## 📸 Créditos

Las fotos de los ejercicios provienen de [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), de dominio público (Unlicense). El mapa corporal, las ilustraciones animadas y los íconos son propios.

## ⚠️ Aviso

Los cálculos son **estimaciones** basadas en fórmulas poblacionales. No reemplazan la evaluación de un médico, nutricionista o entrenador.
