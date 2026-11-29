// Herramientas: calculadora de 1RM, discos, calentamiento, temporizador de intervalos y cronómetro.
import { S } from '../store.js';
import { on, inputs, num, $, clock, beep, vibrate } from '../ui.js';
import { e1rm, brzycki, pctOf1rm, plates, warmup } from '../calc.js';
import { icon } from '../icons.js';

const PLATE_COLORS = { 25: '#ff5d73', 20: '#4dabf7', 15: '#ffd43b', 10: '#69db7c', 5: '#f8f9fa', 2.5: '#ff922b', 1.25: '#adb5bd' };

function rmHTML(w, r) {
  const a = e1rm(w, r), b = brzycki(w, r), avg = a && b ? Math.round(((a + b) / 2) * 10) / 10 : a;
  if (!avg) return '<p class="muted small">Ingresá peso y repeticiones.</p>';
  return `<div class="huge accent center">${num(avg)} kg</div><p class="muted xs center">Epley ${num(a)} · Brzycki ${num(b)}</p>
    <div class="pct-table">${[100, 95, 90, 85, 80, 75, 70, 65, 60, 50].map(p => `<div><b>${p}%</b><span>${num(Math.round(avg * p / 100 * 2) / 2)} kg</span></div>`).join('')}</div>
    <div class="pct-table mt">${[1, 3, 5, 8, 10, 12].map(r2 => `<div><b>${r2} reps</b><span>${num(Math.round(avg * pctOf1rm(r2) * 2) / 2)} kg</span></div>`).join('')}</div>`;
}

function platesHTML(t, barW) {
  const res = plates(t, barW);
  if (!res) return '<p class="muted small">El peso debe ser mayor que la barra.</p>';
  return `<div class="barbell"><div class="bar-end"></div>${res.plates.slice().reverse().map(p => `<div class="plate" style="--h:${40 + p * 2.6}px;background:${PLATE_COLORS[p]}">${p}</div>`).join('')}<div class="bar-mid">${barW} kg</div>${res.plates.map(p => `<div class="plate" style="--h:${40 + p * 2.6}px;background:${PLATE_COLORS[p]}">${p}</div>`).join('')}<div class="bar-end"></div></div>
    <p class="center">Por lado: <b>${res.plates.length ? res.plates.join(' + ') : 'nada'}</b>${res.rest ? ` <span class="muted small">(faltan ${res.rest} kg que no se pueden armar)</span>` : ''}</p>`;
}

function warmHTML(t, barW) {
  if (!t || t <= barW) return '<p class="muted small">Ingresá tu peso de trabajo.</p>';
  return `<div class="list">${warmup(t, barW).map((s, i) => `<div class="row between card-row"><span>Serie ${i + 1} <span class="muted small">(${s.n})</span></span><b>${num(s.w)} kg × ${s.r}</b></div>`).join('')}
    <div class="row between card-row hl"><span>Series efectivas</span><b>${num(t)} kg</b></div></div>`;
}

export function render() {
  return {
    title: 'Herramientas',
    html: `
      <div class="page-head"><h1>Herramientas</h1></div>
      <div class="grid two">
        <div class="card"><h3>Calculadora de 1RM</h3>
          <div class="grid two"><label class="field sm"><span>Peso (kg)</span><input class="input" type="number" inputmode="decimal" id="rm-w" value="80" data-input="tool-rm"></label>
          <label class="field sm"><span>Repeticiones</span><input class="input" type="number" inputmode="numeric" id="rm-r" value="8" data-input="tool-rm"></label></div>
          <div id="rm-out">${rmHTML(80, 8)}</div></div>
        <div class="card"><h3>Calculadora de discos</h3>
          <div class="grid two"><label class="field sm"><span>Peso total (kg)</span><input class="input" type="number" inputmode="decimal" step="2.5" id="pl-t" value="100" data-input="tool-pl"></label>
          <label class="field sm"><span>Barra</span><select class="input" id="pl-b" data-input="tool-pl"><option value="20">20 kg (olímpica)</option><option value="15">15 kg (mujer)</option><option value="10">10 kg (corta)</option></select></label></div>
          <div id="pl-out">${platesHTML(100, 20)}</div></div>
        <div class="card"><h3>Calentamiento progresivo</h3>
          <label class="field sm"><span>Peso de trabajo (kg)</span><input class="input" type="number" inputmode="decimal" id="wu-t" value="100" data-input="tool-wu"></label>
          <div id="wu-out">${warmHTML(100, 20)}</div></div>
        <div class="card"><h3>Temporizador de intervalos (Tabata / HIIT)</h3>
          <div class="grid three"><label class="field sm"><span>Trabajo (s)</span><input class="input" type="number" id="it-w" value="20"></label>
          <label class="field sm"><span>Descanso (s)</span><input class="input" type="number" id="it-r" value="10"></label>
          <label class="field sm"><span>Rondas</span><input class="input" type="number" id="it-n" value="8"></label></div>
          <div class="interval" id="it-disp"><div class="it-phase">Listo</div><div class="it-time">0:00</div><div class="it-round"></div></div>
          <div class="row gap"><button class="btn primary grow" data-action="it-start">${icon('play')} Iniciar</button><button class="btn ghost" data-action="it-stop">■ Parar</button></div></div>
        <div class="card"><h3>Cronómetro</h3>
          <div class="interval"><div class="it-time" id="sw-t">0:00.0</div></div>
          <div class="row gap"><button class="btn primary grow" data-action="sw-toggle" id="sw-b">${icon('play')} Iniciar</button><button class="btn ghost" data-action="sw-lap">Vuelta</button><button class="btn ghost" data-action="sw-reset">↺</button></div>
          <div id="sw-laps" class="list mt"></div></div>
        <div class="card"><h3>Hidratación</h3><p class="muted">Recomendado según tu peso: <b>${num(Math.round((S.profile?.weight || 70) * 0.035 * 10) / 10)} L/día</b> + 0,5 L por hora de entrenamiento.</p>
          <p class="muted small">Registrá tus vasos desde la pantalla de inicio.</p></div>
      </div>`,
    mount() { return () => { stopInterval(); clearInterval(sw.iv); }; },
  };
}

inputs['tool-rm'] = () => { $('#rm-out').innerHTML = rmHTML(+$('#rm-w').value, +$('#rm-r').value); };
inputs['tool-pl'] = () => { $('#pl-out').innerHTML = platesHTML(+$('#pl-t').value, +$('#pl-b').value); };
inputs['tool-wu'] = () => { $('#wu-out').innerHTML = warmHTML(+$('#wu-t').value, 20); };

// Intervalos
let it = null;
function stopInterval() { if (it) { clearInterval(it.iv); it = null; } }
function itTick() {
  const d = $('#it-disp');
  if (!d || !it) return stopInterval();
  const left = Math.ceil((it.end - Date.now()) / 1000);
  if (left <= 0) {
    if (it.phase === 'work' && it.round < it.n) { it.phase = 'rest'; it.end = Date.now() + it.r * 1000; beep(440, 0.25); vibrate(200); }
    else if (it.phase === 'rest' || it.phase === 'prep') { if (it.phase === 'rest') it.round++; it.phase = 'work'; it.end = Date.now() + it.w * 1000; beep(990, 0.25); vibrate([100, 50, 100]); }
    else { d.className = 'interval done'; d.querySelector('.it-phase').textContent = '¡Terminado! '; d.querySelector('.it-time').textContent = '0:00'; beep(1200, 0.2, 3); stopInterval(); return; }
  }
  d.className = `interval ${it.phase}`;
  d.querySelector('.it-phase').textContent = { prep: 'Preparate', work: '¡TRABAJO!', rest: 'Descanso' }[it.phase];
  d.querySelector('.it-time').textContent = clock(Math.max(0, (it.end - Date.now()) / 1000));
  d.querySelector('.it-round').textContent = `Ronda ${it.round} / ${it.n}`;
}

// Cronómetro
const sw = { start: 0, acc: 0, iv: null, laps: [] };
const swNow = () => sw.acc + (sw.start ? Date.now() - sw.start : 0);
const swFmt = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${Math.floor(ms / 100) % 10}`;

on({
  'it-start': () => {
    stopInterval();
    it = { w: +$('#it-w').value || 20, r: +$('#it-r').value || 10, n: +$('#it-n').value || 8, round: 1, phase: 'prep', end: Date.now() + 5000 };
    it.iv = setInterval(itTick, 200); itTick();
  },
  'it-stop': () => { stopInterval(); const d = $('#it-disp'); d.className = 'interval'; d.querySelector('.it-phase').textContent = 'Listo'; d.querySelector('.it-time').textContent = '0:00'; },
  'sw-toggle': () => {
    if (sw.start) { sw.acc += Date.now() - sw.start; sw.start = 0; clearInterval(sw.iv); $('#sw-b').innerHTML = icon('play') + ' Seguir'; }
    else { sw.start = Date.now(); sw.iv = setInterval(() => { const t = $('#sw-t'); if (t) t.textContent = swFmt(swNow()); }, 100); $('#sw-b').textContent = 'Pausa'; }
  },
  'sw-lap': () => { sw.laps.unshift(swNow()); $('#sw-laps').innerHTML = sw.laps.map((l, i) => `<div class="row between card-row"><span>Vuelta ${sw.laps.length - i}</span><b>${swFmt(l)}</b></div>`).join(''); },
  'sw-reset': () => { clearInterval(sw.iv); Object.assign(sw, { start: 0, acc: 0, laps: [] }); $('#sw-t').textContent = '0:00.0'; $('#sw-laps').innerHTML = ''; $('#sw-b').innerHTML = icon('play') + ' Iniciar'; },
});
