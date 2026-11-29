// Ajustes: apariencia, entrenamiento, respaldo y datos.
import { S, save, replaceState, resetState, workoutStats } from '../store.js';
import { on, inputs, esc, toast, confirmDlg, refresh, go, fmtDate } from '../ui.js';
import { getEx } from '../data/exercises.js';
import { applyTheme } from '../theme.js';
import { listPhotos, putPhoto, clearPhotos } from '../photos.js';
import { loadDemo } from '../demo.js';
import { checkGoals } from './goals.js';
import { checkAchievements } from '../game.js';

const ACCENTS = { blue: '#4c8dff', lime: '#c6ff3d', fire: '#ff6b35', ocean: '#22b8cf', violet: '#b07bff', pink: '#ff4fa3', gold: '#f2b705' };

export function render() {
  const st = S.settings;
  const sw = (k, label, sub = '') => `<label class="switch-row"><div><b>${label}</b>${sub ? `<div class="muted xs">${sub}</div>` : ''}</div><input type="checkbox" class="switch" data-input="set-bool" data-k="${k}" ${st[k] ? 'checked' : ''}></label>`;
  let used = 0;
  try { used = (localStorage.getItem('gymprogress.v1') || '').length; } catch (e) { /* */ }
  return {
    title: 'Ajustes',
    html: `
      <div class="page-head"><h1>Ajustes</h1></div>
      ${S.profile ? `<div class="card row between wrap gap"><div><b>${esc(S.profile.name)}</b><div class="muted small">${S.profile.age} años · ${S.profile.height} cm · ${S.profile.weight} kg</div></div><button class="btn ghost" data-action="edit-profile">Editar perfil y objetivo</button></div>` : ''}
      <div class="card"><h3>Apariencia</h3>
        <div class="field"><span>Tema</span><div class="seg-ctl">${[['dark', 'Oscuro'], ['light', 'Claro'], ['auto', 'Auto']].map(([k, n]) => `<button class="${st.theme === k ? 'on' : ''}" data-action="set-theme" data-v="${k}">${n}</button>`).join('')}</div></div>
        <div class="field"><span>Color de acento</span><div class="row gap colors">${Object.entries(ACCENTS).map(([k, c]) => `<button class="color-dot ${st.accent === k ? 'on' : ''}" style="background:${c}" data-action="set-accent" data-v="${k}" title="${k}"></button>`).join('')}</div></div>
      </div>
      <div class="card"><h3>Entrenamiento</h3>
        ${sw('autoRest', 'Iniciar descanso automáticamente', 'Al marcar una serie como hecha')}
        ${sw('sound', 'Sonidos', 'Aviso al terminar el descanso y récords')}
        ${sw('vibrate', 'Vibración', 'En celulares compatibles')}
        <label class="switch-row"><div><b>Descanso por defecto</b><div class="muted xs">segundos</div></div><input class="input sm w80" type="number" step="15" min="15" value="${st.restDefault}" data-input="set-num" data-k="restDefault"></label>
        <label class="switch-row"><div><b>Meta diaria de agua</b><div class="muted xs">vasos de 250 ml</div></div><input class="input sm w80" type="number" min="1" max="30" value="${st.waterGoal}" data-input="set-num" data-k="waterGoal"></label>
      </div>
      <div class="card"><h3>Instalar la app</h3>
        <p class="muted small">Instalala en tu celular o PC para usarla como una app nativa, a pantalla completa y sin conexión.</p>
        <button class="btn primary" data-action="install">Instalar GymProgress</button>
      </div>
      <div class="card"><h3>Tus datos</h3>
        <p class="muted small">Todo se guarda en este dispositivo (${(used / 1024).toFixed(0)} KB). Para usarlo en otro dispositivo, exportá un respaldo y abrilo allá con "Importar".</p>
        <div class="row gap wrap">
          <button class="btn primary" data-action="export-json">⬇️ Exportar respaldo</button>
          <label class="btn ghost">Importar respaldo<input type="file" accept=".json,application/json" data-input="import-json" hidden></label>
          <button class="btn ghost" data-action="export-csv">Exportar series (CSV / Excel)</button>
        </div>
        <label class="check small mt"><input type="checkbox" id="exp-photos"> Incluir fotos de progreso en el respaldo</label>
      </div>
      <div class="card"><h3>Probar la app</h3>
        <p class="muted small">Cargá 3 meses de datos de ejemplo para ver cómo se ven los gráficos y el progreso. <b>Reemplaza tus datos actuales.</b></p>
        <button class="btn ghost" data-action="demo">Cargar datos de demostración</button>
      </div>
      <div class="card danger-zone"><h3>Zona peligrosa</h3>
        <button class="btn danger" data-action="reset-all">Borrar todos los datos</button>
      </div>
      <p class="center muted xs">GymProgress v1.2 · Fotos de ejercicios: Free Exercise DB (dominio público) · Hecho con · Los cálculos son estimaciones y no reemplazan el consejo de un profesional de la salud.</p>`,
  };
}

function download(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

inputs['set-bool'] = el => { S.settings[el.dataset.k] = el.checked; save(); };
inputs['set-num'] = el => { if (+el.value > 0) { S.settings[el.dataset.k] = +el.value; save(); } };
inputs['import-json'] = async el => {
  const f = el.files?.[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    const st = data.state || data;
    if (!('workouts' in st) || !('profile' in st)) throw new Error('Formato inválido');
    if (!await confirmDlg('¿Importar respaldo?', `Contiene ${st.workouts.length} entrenamientos${data.photos?.length ? ` y ${data.photos.length} fotos` : ''}. <b>Reemplazará tus datos actuales.</b>`, 'Importar')) return;
    replaceState(st);
    if (data.photos?.length) { await clearPhotos(); for (const p of data.photos) await putPhoto(p); }
    applyTheme();
    toast('Respaldo importado', 'ok');
    go('/home');
  } catch (e) { toast('Archivo inválido: ' + esc(e.message), 'bad'); }
  el.value = '';
};

on({
  'set-theme': el => { S.settings.theme = el.dataset.v; save(); applyTheme(); refresh(); },
  'set-accent': el => { S.settings.accent = el.dataset.v; save(); applyTheme(); refresh(); },
  'export-json': async () => {
    const out = { app: 'GymProgress', version: 1, exportedAt: new Date().toISOString(), state: S };
    if (document.getElementById('exp-photos')?.checked) out.photos = await listPhotos();
    download(`gymprogress-respaldo-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(out), 'application/json');
    toast('⬇️ Respaldo descargado', 'ok');
  },
  'export-csv': () => {
    const rows = [['Fecha', 'Hora', 'Entrenamiento', 'Ejercicio', 'Serie', 'Tipo', 'Peso/Km', 'Reps/Seg/Min', 'Volumen', 'Duración (min)', 'Notas']];
    for (const w of [...S.workouts].sort((a, b) => a.start - b.start)) {
      const st = w.stats || workoutStats(w);
      for (const e of w.exercises) e.sets.forEach((s, i) => rows.push([
        new Date(w.start).toLocaleDateString('es-AR'), new Date(w.start).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }), w.name, getEx(e.exId).n, i + 1, s.t || 'n', s.w, s.r, (+s.w || 0) * (+s.r || 0), Math.round(st.duration / 60000), w.notes || '',
      ]));
    }
    const csv = '﻿' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
    download(`gymprogress-series-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
  },
  demo: async () => {
    if (!await confirmDlg('¿Cargar datos de demostración?', 'Se reemplazarán tus datos actuales. Exportá un respaldo antes si querés conservarlos.', 'Cargar demo', true)) return;
    loadDemo();
    checkGoals();
    checkAchievements();
    applyTheme();
    toast('Datos de demostración cargados', 'ok');
    go('/home');
  },
  'reset-all': async () => {
    if (!await confirmDlg('¿Borrar TODO?', 'Se eliminarán perfil, entrenamientos, medidas, fotos y logros. No se puede deshacer.', 'Borrar todo', true)) return;
    resetState();
    try { await clearPhotos(); } catch (e) { /* */ }
    applyTheme();
    go('/onboarding');
  },
});
