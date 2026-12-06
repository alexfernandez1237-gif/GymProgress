// Cuerpo: análisis, registro de medidas y fotos de progreso.
import { S, save, addBodyLog, sortedBodyLogs, uid } from '../store.js';
import { on, forms, inputs, esc, num, refresh, toast, confirmDlg, fmtDate, modal, $ } from '../ui.js';
import { checkAchievements } from '../game.js';
import { analysisHTML, bfBreakdownHTML } from './shared.js';
import { SKINFOLDS, CIRCS, BF_SOURCES } from '../calc.js';
import { currentMeasures, MEASURE_KEYS } from '../store.js';
import { checkGoals } from './goals.js';
import { listPhotos, putPhoto, deletePhoto, resizeImage } from '../photos.js';

const FIELDS = [
  ['weight', 'Peso', 'kg'], ['neck', 'Cuello', 'cm'], ['waist', 'Cintura', 'cm'], ['hip', 'Cadera', 'cm'],
  ['chest', 'Pecho', 'cm'], ['arm', 'Brazo', 'cm'], ['thigh', 'Muslo', 'cm'], ['calf', 'Pantorrilla', 'cm'],
];

// Campo con ayuda de cómo medir
const fld = (k, n, u, how, ph, req = false) => `<label class="field sm"><span>${n} <small class="muted">(${u})</small>${how ? ` <button type="button" class="how" data-action="how" data-t="${esc(n)}" data-h="${esc(how)}">?</button>` : ''}</span>
  <input class="input" type="text" inputmode="decimal" name="${k}" placeholder="${ph ?? ''}" ${req ? 'required' : ''} autocomplete="off"></label>`;

function formHTML(today) {
  const cur = currentMeasures();
  const f = S.profile?.sex === 'f';
  const jp3 = f ? ['sf_tri', 'sf_supra', 'sf_thigh'] : ['sf_chest', 'sf_abd', 'sf_thigh'];
  return `<form class="card" data-form="body-log">
    <h3>Nuevo registro</h3>
    <p class="muted small">Cargá todas las medidas que puedas: cada una habilita más métodos y el resultado se vuelve más preciso. Las que dejes vacías se toman de tu último registro (excepto los pliegues).</p>
    <div class="grid four">
      <label class="field sm"><span>Fecha</span><input class="input" type="date" name="date" value="${today}" max="${today}"></label>
      ${fld('weight', 'Peso', 'kg', 'En ayunas, después de ir al baño, siempre en la misma balanza.', cur.weight, true)}
    </div>
    <details class="msec" open><summary><b>Perímetros</b> <span class="muted small">— cinta métrica · habilitan Marina, RFM e YMCA</span></summary>
      <div class="grid four mt">${CIRCS.map(c => fld(c.k, c.n, 'cm', c.how, cur[c.k])).join('')}</div>
    </details>
    <details class="msec"><summary><b>Pliegues cutáneos</b> <span class="muted small">— plicómetro · la opción casera más precisa</span></summary>
      <div class="tip small">Medí del lado derecho, de pie y relajado, antes de entrenar. Tomá cada pliegue 2–3 veces y anotá el promedio. Atajos: <b>3 pliegues</b> (${jp3.map(k => SKINFOLDS.find(x => x.k === k).n.toLowerCase()).join(', ')}) o <b>7 pliegues</b> (todos menos bíceps) para el método más completo.</div>
      <div class="grid four mt">${SKINFOLDS.map(sf => fld(sf.k, sf.n, 'mm', sf.how, '')).join('')}</div>
    </details>
    <details class="msec"><summary><b>Medición directa</b> <span class="muted small">— DEXA, Bod Pod, bioimpedancia o báscula</span></summary>
      <div class="grid two mt">
        <label class="field sm"><span>% de grasa medido</span><input class="input" type="text" inputmode="decimal" name="bfManual" autocomplete="off"></label>
        <label class="field sm"><span>Tipo de medición</span><select class="input" name="bfSource">${Object.entries(BF_SOURCES).map(([k, v]) => `<option value="${k}" ${k === 'bia' ? 'selected' : ''}>${v.n}</option>`).join('')}</select></label>
      </div>
      <p class="muted xs">Un DEXA, Bod Pod o pesaje hidrostático se toma como valor de referencia. La bioimpedancia y las básculas se combinan con el resto porque varían mucho según la hidratación.</p>
    </details>
    <input class="input mt" name="notes" placeholder="Nota (ej: en ayunas, después de vacaciones…)">
    <div class="row end mt"><button class="btn primary">Guardar registro</button></div>
  </form>`;
}

export function render() {
  const p = S.profile;
  const logs = sortedBodyLogs().reverse();
  const last = logs[0] || {};
  const today = new Date().toISOString().slice(0, 10);
  return {
    title: 'Cuerpo',
    html: `
      <div class="page-head row between wrap gap"><div><h1>Cuerpo</h1><p class="muted">Tu composición corporal, calculada con fórmulas científicas.</p></div>
        <button class="btn ghost" data-action="edit-profile">Editar perfil</button></div>
      ${analysisHTML(p)}
      ${bfBreakdownHTML(p)}
      ${formHTML(today)}
      <div class="card">
        <div class="row between wrap gap"><h3>Fotos de progreso</h3>
          <div class="row gap"><button class="btn ghost sm" data-action="photo-compare">Comparar</button>
          <label class="btn primary sm">＋ Foto<input type="file" accept="image/*" capture="environment" data-input="photo-add" hidden></label></div></div>
        <p class="muted xs">Las fotos se guardan solo en este dispositivo, de forma privada.</p>
        <div class="photo-grid" id="photos"><p class="muted small">Cargando…</p></div>
      </div>
      <div class="card">
        <div class="row between"><h3>Historial de medidas</h3><a class="small" href="#/progress" data-action="go-body-progress">Ver gráficos →</a></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Fecha</th><th>Peso</th><th>% Grasa</th>${FIELDS.slice(1).map(([, n]) => `<th>${n}</th>`).join('')}<th></th></tr></thead>
          <tbody>${logs.map((l, i) => {
            const prev = logs[i + 1];
            const dw = prev && l.weight && prev.weight ? l.weight - prev.weight : 0;
            return `<tr><td>${fmtDate(l.date)}${l.notes ? `<div class="muted xs">${esc(l.notes)}</div>` : ''}</td><td><b>${num(l.weight)}</b>${dw ? ` <span class="xs" style="color:${dw < 0 ? 'var(--ok)' : 'var(--warn)'}">${dw > 0 ? '▲' : '▼'}${num(Math.abs(dw))}</span>` : ''}</td><td>${l.bf != null ? `${num(l.bf)}%${l.bfMargin ? `<div class="muted xs">±${num(l.bfMargin)}</div>` : ''}` : '—'}</td>${FIELDS.slice(1).map(([k]) => `<td>${l[k] ? num(l[k]) : '—'}</td>`).join('')}<td><button class="icon-btn xs" data-action="body-del" data-id="${l.id}">✕</button></td></tr>`;
          }).join('')}</tbody></table></div>
      </div>`,
    mount() { loadPhotos(); },
  };
}

async function loadPhotos() {
  const el = $('#photos');
  if (!el) return;
  try {
    const ps = await listPhotos();
    el.innerHTML = ps.length ? ps.map(p => `<figure class="photo" data-action="photo-view" data-id="${p.id}"><img src="${p.data}" alt="" loading="lazy"><figcaption>${fmtDate(p.date)}${p.weight ? ` · ${num(p.weight)} kg` : ''}</figcaption></figure>`).join('')
      : '<p class="muted small">Sacate una foto cada 2-4 semanas con la misma luz y pose. ¡Es la mejor forma de ver el cambio!</p>';
  } catch (e) { el.innerHTML = '<p class="muted small">Las fotos no están disponibles en este navegador.</p>'; }
}

forms['body-log'] = (f, d) => {
  const entry = { date: d.date ? new Date(d.date + 'T' + new Date().toTimeString().slice(0, 8)).getTime() : Date.now(), notes: d.notes || '' };
  for (const k of MEASURE_KEYS) if (d[k] && +d[k] > 0) entry[k] = Math.round(+d[k] * 100) / 100;
  if (d.bfManual && +d.bfManual > 0) { entry.bfManual = +d.bfManual; entry.bfSource = d.bfSource || 'other'; }
  const bad = Object.keys(entry).filter(k => k.startsWith('sf_') && (entry[k] < 2 || entry[k] > 80));
  if (bad.length) { toast('Revisá los pliegues: deberían estar entre 2 y 80 mm', 'bad'); return; }
  const e = addBodyLog(entry);
  const goals = checkGoals();
  const ach = checkAchievements();
  toast(`Registro guardado${e.bf != null ? ` · ${num(e.bf)}% grasa (±${num(e.bfMargin)})` : ''}`, 'ok');
  goals.forEach(g => toast(`¡Meta cumplida: ${esc(g.label)}!`, 'gold'));
  ach.forEach(a => toast(`Logro: <b>${a.n}</b> +${a.xp} XP`, 'gold'));
  refresh();
};

inputs['photo-add'] = async el => {
  const file = el.files?.[0];
  if (!file) return;
  try {
    const data = await resizeImage(file);
    await putPhoto({ id: uid(), date: Date.now(), data, weight: sortedBodyLogs().at(-1)?.weight });
    toast('Foto guardada', 'ok');
    loadPhotos();
  } catch (e) { toast('No se pudo guardar la foto', 'bad'); }
  el.value = '';
};

on({
  how: el => modal(`<h2>Cómo medir: ${esc(el.dataset.t)}</h2><p>${esc(el.dataset.h)}</p><div class="row end mt"><button class="btn primary" data-action="modal-close">Entendido</button></div>`),
  'body-del': async el => {
    if (!await confirmDlg('¿Eliminar registro?', '', 'Eliminar', true)) return;
    S.bodyLogs = S.bodyLogs.filter(l => l.id !== el.dataset.id); save(); refresh();
  },
  'go-body-progress': () => { location.hash = '/progress'; setTimeout(() => document.querySelector('[data-t=body]')?.click(), 50); },
  'photo-view': async el => {
    const ps = await listPhotos();
    const p = ps.find(x => x.id === el.dataset.id);
    const v = await modal(`<img class="photo-big" src="${p.data}"><div class="row between mt"><span class="muted">${fmtDate(p.date)}${p.weight ? ` · ${num(p.weight)} kg` : ''}</span>
      <div class="row gap"><button class="btn ghost danger-t sm" data-action="modal-ok" data-value="del">Eliminar</button><button class="btn ghost sm" data-action="modal-close">Cerrar</button></div></div>`, { wide: true });
    if (v === 'del') { await deletePhoto(p.id); toast('Foto eliminada'); loadPhotos(); }
  },
  'photo-compare': async () => {
    const ps = await listPhotos();
    if (ps.length < 2) { toast('Necesitás al menos 2 fotos para comparar'); return; }
    const a = ps.at(-1), b = ps[0];
    const days = Math.round((b.date - a.date) / 864e5);
    modal(`<h2>Antes y después</h2><p class="muted small">${days} días de diferencia${a.weight && b.weight ? ` · ${b.weight - a.weight > 0 ? '+' : ''}${num(b.weight - a.weight)} kg` : ''}</p>
      <div class="compare"><figure><img src="${a.data}"><figcaption>${fmtDate(a.date)}</figcaption></figure><figure><img src="${b.data}"><figcaption>${fmtDate(b.date)}</figcaption></figure></div>
      <div class="row end mt"><button class="btn primary" data-action="modal-close">Cerrar</button></div>`, { wide: true });
  },
});
