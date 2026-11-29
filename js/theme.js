// Tema claro/oscuro y color de acento.
import { S } from './store.js';

export function applyTheme() {
  const t = S.settings.theme;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.accent = S.settings.accent || 'blue';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0d0f14' : '#f4f5f9');
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
