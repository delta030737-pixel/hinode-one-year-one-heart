// Entry point.
import { UI } from './ui.js';
import { loadLang, savedLang, startDomPass, recordMisses, T } from './i18n.js';

// language first, so the title screen is drawn in the player's language
try { await loadLang(savedLang()); } catch (e) { console.warn('Language failed to load, using English', e); await loadLang('en'); }
if (location.search.includes('i18n-record')) recordMisses((window.__i18nMiss = new Set()));   // dev aid: list untranslated text
startDomPass();
const ui = new UI();
window.__hinode = ui; // debug handle
ui.showTitle();

// PWA: register the service worker for offline play (works on GitHub Pages under any sub-path).
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) ui.toast(T('An update is ready — reload to play the new version.'), 'gold'); });
      });
      reg.update().catch(() => {});
    }).catch((e) => console.warn('SW registration failed', e));
    // a new version took over: on the title screen just reload; in a game, ask (saves are never lost)
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded) return;
      const title = document.getElementById('screen-title');
      if (title && !title.hidden) { reloaded = true; location.reload(); } else ui.toast(T('An update is ready — reload to play the new version.'), 'gold');
    });
  });
}
window.addEventListener('online', () => ui.toast(T('Back online.')));
window.addEventListener('offline', () => ui.toast(T('Offline — the game keeps working.')));
