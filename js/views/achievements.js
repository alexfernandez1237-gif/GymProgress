// Logros y nivel.
import { S } from '../store.js';
import { fmtDate, num } from '../ui.js';
import { ACHIEVEMENTS, levelInfo, xpForLevel } from '../game.js';

export function render() {
  const li = levelInfo();
  const unlocked = ACHIEVEMENTS.filter(a => S.achievements[a.id]).length;
  return {
    title: 'Logros',
    html: `
      <div class="page-head"><h1>🏆 Logros</h1><p class="muted">${unlocked} de ${ACHIEVEMENTS.length} desbloqueados</p></div>
      <div class="card glow level-card">
        <div class="lvl-badge">${li.emoji}<span>${li.level}</span></div>
        <div class="grow"><div class="eyebrow">Nivel ${li.level}</div><h2>${li.title}</h2>
          <div class="pbar xp"><div style="width:${li.pct}%"></div></div>
          <div class="muted small">${num(li.xp - li.cur)} / ${num(li.next - li.cur)} XP para nivel ${li.level + 1} · ${num(li.xp)} XP totales</div></div>
      </div>
      <div class="card"><h3>⚡ ¿Cómo gano XP?</h3><ul class="tips"><li>+50 XP por entrenamiento completado</li><li>+2 XP por serie y +1 XP por cada 250 kg de volumen</li><li>+25 XP por cada récord personal</li><li>+1 XP por minuto de cardio</li><li>XP extra al desbloquear logros</li></ul></div>
      <div class="grid ach">
        ${ACHIEVEMENTS.map(a => { const t = S.achievements[a.id]; return `<div class="ach-card ${t ? 'on' : ''}"><div class="ach-e">${t ? a.e : '🔒'}</div><b>${a.n}</b><div class="muted xs">${a.d}</div><div class="xs ${t ? 'accent' : 'muted'}">${t ? fmtDate(t) : `+${a.xp} XP`}</div></div>`; }).join('')}
      </div>
      <div class="card"><h3>🎖️ Rangos</h3><div class="ranks">${[[1, '🐣', 'Novato'], [3, '🌱', 'Aprendiz'], [5, '💪', 'Constante'], [8, '⚔️', 'Guerrero'], [12, '🦍', 'Bestia'], [16, '🗿', 'Titán'], [20, '👑', 'Leyenda'], [30, '⚡', 'Dios del Olimpo']].map(([l, e, n]) => `<div class="rank ${li.level >= l ? 'on' : ''}"><span>${e}</span><b>${n}</b><small>Nivel ${l} · ${num(xpForLevel(l))} XP</small></div>`).join('')}</div></div>`,
  };
}
