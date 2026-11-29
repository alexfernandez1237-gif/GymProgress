// Menú "Más" (móvil).
import { S } from '../store.js';
import { levelInfo } from '../game.js';
import { esc } from '../ui.js';

export function render() {
  const li = levelInfo();
  const items = [
    ['/plans', '🗺️', 'Planes', 'Programas recomendados'],
    ['/body', '⚖️', 'Cuerpo', 'Grasa corporal, medidas y fotos'],
    ['/exercises', '📚', 'Ejercicios', 'Biblioteca y técnica'],
    ['/goals', '🎯', 'Metas', 'Tus objetivos'],
    ['/achievements', '🏆', 'Logros', `Nivel ${li.level} · ${li.title}`],
    ['/tools', '🧰', 'Herramientas', '1RM, discos, timers'],
    ['/settings', '⚙️', 'Ajustes', 'Tema, respaldo, datos'],
  ];
  return {
    title: 'Más',
    html: `<div class="page-head"><h1>Hola, ${esc(S.profile?.name || '')} ${li.emoji}</h1></div>
      <div class="grid more">${items.map(([h, e, n, d]) => `<a class="card more-i" href="#${h}"><span class="more-e">${e}</span><b>${n}</b><span class="muted xs">${d}</span></a>`).join('')}</div>`,
  };
}
