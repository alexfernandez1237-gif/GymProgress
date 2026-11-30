// Punto de entrada: router, navegación y delegación de eventos.
import { S, save } from './store.js';
import { $, actions, on, closeModal, toast, forms, inputs, nav, go } from './ui.js';
import { restoreRest } from './rest.js';
import { checkAchievements } from './game.js';
import { applyTheme } from './theme.js';
import { icon } from './icons.js';
import { startAnimations } from './figure.js';
import { getEx } from './data/exercises.js';

import * as home from './views/home.js';
import * as onboarding from './views/onboarding.js';
import * as plans from './views/plans.js';
import * as routines from './views/routines.js';
import * as workout from './views/workout.js';
import * as history from './views/history.js';
import * as progress from './views/progress.js';
import * as body from './views/body.js';
import * as exercises from './views/exercises.js';
import * as tools from './views/tools.js';
import * as achievements from './views/achievements.js';
import * as goals from './views/goals.js';
import * as settings from './views/settings.js';
import * as more from './views/more.js';


const ROUTES = [
  [/^\/?$/, home.render],
  [/^\/home$/, home.render],
  [/^\/onboarding$/, onboarding.render],
  [/^\/plans$/, plans.renderList],
  [/^\/plan\/([\w-]+)$/, plans.renderDetail],
  [/^\/routines$/, routines.renderList],
  [/^\/routine\/([\w-]+)$/, routines.renderEdit],
  [/^\/workout$/, workout.render],
  [/^\/history$/, history.renderList],
  [/^\/session\/([\w-]+)$/, history.renderDetail],
  [/^\/progress$/, progress.render],
  [/^\/body$/, body.render],
  [/^\/exercises$/, exercises.renderList],
  [/^\/exercise\/([\w-]+)$/, exercises.renderDetail],
  [/^\/tools$/, tools.render],
  [/^\/achievements$/, achievements.render],
  [/^\/goals$/, goals.render],
  [/^\/settings$/, settings.render],
  [/^\/more$/, more.render],
];

const NAV = [
  { h: '/home', i: 'home', n: 'Inicio', mobile: true },
  { h: '/routines', i: 'dumbbell', n: 'Entrenar', mobile: true },
  { h: '/plans', i: 'map', n: 'Planes' },
  { h: '/progress', i: 'chart', n: 'Progreso', mobile: true },
  { h: '/body', i: 'scale', n: 'Cuerpo' },
  { h: '/history', i: 'calendar', n: 'Historial', mobile: true },
  { h: '/exercises', i: 'book', n: 'Ejercicios' },
  { h: '/goals', i: 'target', n: 'Metas' },
  { h: '/achievements', i: 'trophy', n: 'Logros' },
  { h: '/tools', i: 'tools', n: 'Herramientas' },
  { h: '/settings', i: 'settings', n: 'Ajustes' },
  { h: '/more', i: 'menu', n: 'Más', mobileOnly: true },
];

let cleanup = null;

export function render() {
  const path = location.hash.slice(1) || '/home';
  if (!S.profile && path !== '/onboarding' && path !== '/settings') { location.hash = '/onboarding'; return; }
  cleanup?.(); cleanup = null;
  closeModal();
  let match = null, fn = home.render;
  for (const [re, f] of ROUTES) { match = path.match(re); if (match) { fn = f; break; } }
  if (!match) fn = home.render;
  const res = fn(...(match ? match.slice(1) : [])) || '';
  const out = typeof res === 'string' ? { html: res } : res;
  const view = $('#view');
  view.innerHTML = out.html;
  view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  document.title = (out.title ? out.title + ' · ' : '') + 'GymProgress';
  if (out.mount) cleanup = out.mount(view) || null;
  startAnimations(view, getEx);
  renderNav(path);
  window.scrollTo(0, 0);
}

nav.render = render;

function renderNav(path) {
  const base = '/' + (path.split('/')[1] || 'home');
  const alias = { '/plan': '/plans', '/routine': '/routines', '/session': '/history', '/exercise': '/exercises', '/workout': '/routines' };
  const cur = alias[base] || base;
  const show = S.profile && path !== '/onboarding';
  document.body.classList.toggle('no-nav', !show);
  $('#nav').innerHTML = show ? `
    <a class="brand" href="#/home"><span class="logo">${icon('dumbbell')}</span><span>Gym<b>Progress</b></span></a>
    ${NAV.map(n => `<a href="#${n.h}" class="nav-i ${cur === n.h ? 'active' : ''} ${n.mobile ? 'm' : ''} ${n.mobileOnly ? 'mo' : ''}"><span class="ni">${icon(n.i)}</span><span class="nl">${n.n}</span></a>`).join('')}
  ` : '';
  const bar = $('#active-bar');
  if (S.active && path !== '/workout') {
    bar.innerHTML = `<a href="#/workout" class="active-bar-in"><span class="pulse"></span> En curso: <b>${S.active.name}</b><span class="ab-go">Volver ${icon('arrowRight')}</span></a>`;
    bar.classList.add('show');
  } else bar.classList.remove('show');
}

// ---------- Delegación global ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = forms[f.dataset.form];
  const data = {};
  for (const [k, v] of new FormData(f)) {
    if (k in data) data[k] = [].concat(data[k], v); else data[k] = v;
  }
  if (fn) fn(f, data);
  else if (f.dataset.form === 'prompt') closeModal(data.v);
});
// Campos decimales (peso, medidas): aceptan coma o punto, hasta 2 decimales (ej. 75,65 → 75.65)
document.addEventListener('input', e => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement) || el.inputMode !== 'decimal') return;
  let v = el.value.replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const i = v.indexOf('.');
  if (i >= 0) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/\./g, '').slice(0, 2);
  if (v !== el.value) {
    const pos = Math.max(0, (el.selectionStart ?? v.length) - (el.value.length - v.length));
    el.value = v;
    try { el.setSelectionRange(pos, pos); } catch (err) { /* */ }
  }
}, true);

for (const ev of ['input', 'change']) {
  document.addEventListener(ev, e => {
    const el = e.target.closest('[data-input]');
    if (el && inputs[el.dataset.input]) inputs[el.dataset.input](el, e);
  });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

on({ go: el => go(el.dataset.to) });

// ---------- Instalación PWA ----------
export let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
on({
  install: async () => {
    if (installPrompt) { installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; }
    else toast('En iPhone: botón Compartir → "Agregar a inicio". En Android/PC: menú del navegador → "Instalar app".');
  },
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

applyTheme();
window.addEventListener('hashchange', render);
render();
restoreRest();
if (S.profile) { const a = checkAchievements(); if (a.length) save(); }
