// Temporizador de descanso flotante.
import { S } from './store.js';
import { $, on, clock, beep, vibrate } from './ui.js';

let end = 0, total = 0, iv = null;

export function startRest(sec) {
  sec = +sec || S.settings.restDefault || 90;
  total = sec;
  end = Date.now() + sec * 1000;
  try { localStorage.setItem('gp.rest', JSON.stringify({ end, total })); } catch (e) { /* */ }
  show();
}

export function stopRest() {
  end = 0;
  clearInterval(iv); iv = null;
  try { localStorage.removeItem('gp.rest'); } catch (e) { /* */ }
  const el = $('#rest-timer');
  el.classList.remove('show');
}

function show() {
  const el = $('#rest-timer');
  el.classList.add('show');
  clearInterval(iv);
  tick();
  iv = setInterval(tick, 250);
}

function tick() {
  const el = $('#rest-timer');
  const left = (end - Date.now()) / 1000;
  if (left <= 0) {
    if (S.settings.sound) beep(990, 0.18, 3);
    if (S.settings.vibrate) vibrate([200, 100, 200, 100, 300]);
    el.querySelector('.rt-time').textContent = '¡A darle!';
    el.classList.add('done');
    clearInterval(iv); iv = null;
    try { localStorage.removeItem('gp.rest'); } catch (e) { /* */ }
    setTimeout(() => { if (!iv) { el.classList.remove('show', 'done'); } }, 2500);
    return;
  }
  el.classList.remove('done');
  el.querySelector('.rt-time').textContent = clock(Math.ceil(left));
  el.querySelector('.rt-fill').style.width = `${(left / total) * 100}%`;
  if (Math.ceil(left) === 3 && S.settings.sound && !el.dataset.b3) { beep(660, 0.08); el.dataset.b3 = 1; }
  if (Math.ceil(left) !== 3) delete el.dataset.b3;
}

export function restoreRest() {
  try {
    const r = JSON.parse(localStorage.getItem('gp.rest') || 'null');
    if (r && r.end > Date.now()) { end = r.end; total = r.total; show(); }
  } catch (e) { /* */ }
}

on({
  'rest-add': el => { end += (+el.dataset.s) * 1000; total = Math.max(total, (end - Date.now()) / 1000); },
  'rest-skip': () => stopRest(),
});
