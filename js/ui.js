// Utilidades de interfaz: escape, formato, modales, toasts, confeti, sonido.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Registro global de acciones (delegación de eventos via data-action)
export const actions = {};
export const on = (map) => Object.assign(actions, map);

const nf = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
export const num = n => nf.format(+n || 0);
export const kg = n => `${num(n)} kg`;
export function bigKg(n) {
  n = +n || 0;
  if (n >= 1e6) return `${num(n / 1e6)} M kg`;
  if (n >= 1e4) return `${num(n / 1000)} t`;
  return kg(Math.round(n));
}

export const fmtDate = (t, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(t).toLocaleDateString('es-AR', opts);
export const fmtDay = t => new Date(t).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtTime = t => new Date(t).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
export function fmtDur(ms) {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}
export function clock(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
}
export function relDay(t) {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  const diff = Math.round((d0 - d) / 864e5);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  if (diff < 7) return `Hace ${diff} días`;
  return fmtDate(t);
}

// ---------- Toast ----------
export function toast(msg, type = '') {
  const root = $('#toast-root');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = msg;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3200);
}

// ---------- Modal ----------
let modalResolve = null;
export function modal(html, { wide = false, onMount } = {}) {
  closeModal();
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-backdrop" data-action="modal-close"></div><div class="modal ${wide ? 'wide' : ''}" role="dialog">${html}</div>`;
  root.classList.add('open');
  document.body.style.overflow = 'hidden';
  onMount?.(root.querySelector('.modal'));
  return new Promise(res => { modalResolve = res; });
}
export function closeModal(value) {
  const root = $('#modal-root');
  if (!root.classList.contains('open')) return;
  root.classList.remove('open');
  root.innerHTML = '';
  document.body.style.overflow = '';
  const r = modalResolve; modalResolve = null;
  r?.(value);
}
on({
  'modal-close': () => closeModal(),
  'modal-ok': el => closeModal(el.dataset.value ?? true),
});

export function confirmDlg(title, text = '', okText = 'Confirmar', danger = false) {
  return modal(`
    <h2>${title}</h2>
    ${text ? `<p class="muted">${text}</p>` : ''}
    <div class="row end gap mt">
      <button class="btn ghost" data-action="modal-close">Cancelar</button>
      <button class="btn ${danger ? 'danger' : 'primary'}" data-action="modal-ok">${okText}</button>
    </div>`).then(v => v === true || v === 'true');
}

export function promptDlg(title, value = '', placeholder = '') {
  return modal(`
    <h2>${title}</h2>
    <form data-form="prompt">
      <input class="input" name="v" value="${esc(value)}" placeholder="${esc(placeholder)}" autofocus>
      <div class="row end gap mt">
        <button type="button" class="btn ghost" data-action="modal-close">Cancelar</button>
        <button class="btn primary">Aceptar</button>
      </div>
    </form>`, { onMount: m => m.querySelector('input')?.select() });
}

// ---------- Confeti ----------
export function confetti(n = 120) {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const W = c.width = innerWidth, H = c.height = innerHeight;
  const colors = ['#c6ff3d', '#ff5d73', '#4dabf7', '#ffd43b', '#da77f2', '#38d9a9', '#ff922b'];
  const ps = Array.from({ length: n }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
    s: Math.random() * 7 + 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
  let f = 0;
  (function tick() {
    ctx.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    if (++f < 180) requestAnimationFrame(tick); else c.remove();
  })();
}

// ---------- Sonido / vibración ----------
let actx;
export function beep(freq = 880, dur = 0.15, times = 1) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < times; i++) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq; o.type = 'sine';
      o.connect(g); g.connect(actx.destination);
      const t0 = actx.currentTime + i * (dur + 0.1);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }
  } catch (e) { /* sin audio */ }
}
export const vibrate = p => { try { navigator.vibrate?.(p); } catch (e) { /* */ } };

// ---------- Helpers de formularios ----------
export function formData(form) {
  const o = {};
  for (const [k, v] of new FormData(form)) o[k] = v;
  return o;
}

export function ring(pct, size = 64, stroke = 7, label = '', color = 'var(--accent)') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--surface-3)" stroke-width="${stroke}" fill="none"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${stroke}" fill="none" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p / 100)}" transform="rotate(-90 ${size / 2} ${size / 2})" style="transition:stroke-dashoffset .8s"/>
    <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="ring-label">${label}</text>
  </svg>`;
}

export const bar = (pct, color = 'var(--accent)') => `<div class="pbar"><div style="width:${Math.max(0, Math.min(100, pct))}%;background:${color}"></div></div>`;

export const empty = (emoji, title, text = '', btn = '') => `<div class="empty">${emoji ? `<div class="empty-emoji">${emoji}</div>` : ''}<h3>${title}</h3>${text ? `<p class="muted">${text}</p>` : ''}${btn}</div>`;

// ---------- Registros y navegación (compartidos por las vistas) ----------
export const forms = {};   // data-form="x"  -> fn(form, data)
export const inputs = {};  // data-input="x" -> fn(el, event)
export const nav = { render: () => {} };
export function go(path) {
  if (location.hash === '#' + path) nav.render();
  else location.hash = path;
}
export function refresh() {
  const y = scrollY;
  nav.render();
  window.scrollTo(0, y);
}
