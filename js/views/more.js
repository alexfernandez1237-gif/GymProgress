// Menú "Más" (móvil).
import { S } from '../store.js';
import { levelInfo } from '../game.js';
import { esc } from '../ui.js';
import { icon } from '../icons.js';

export function render() {
  const li = levelInfo();
  const items = [
    ['/plans', 'map', 'Planes', 'Programas recomendados'],
    ['/body', 'scale', 'Cuerpo', 'Grasa corporal, medidas y fotos'],
    ['/exercises', 'book', 'Ejercicios', 'Biblioteca y técnica'],
    ['/goals', 'target', 'Metas', 'Tus objetivos'],
    ['/achievements', 'trophy', 'Logros', `Nivel ${li.level} · ${li.title}`],
    ['/tools', 'tools', 'Herramientas', '1RM, discos, timers'],
    ['/settings', 'settings', 'Ajustes', 'Tema, respaldo, datos'],
  ];
  return {
    title: 'Más',
    html: `<div class="page-head"><h1>Hola, ${esc(S.profile?.name || '')}</h1></div>
      <div class="grid more">${items.map(([h, e, n, d]) => `<a class="card more-i" href="#${h}"><span class="more-e">${icon(e)}</span><b>${n}</b><span class="muted xs">${d}</span></a>`).join('')}</div>`,
  };
}
