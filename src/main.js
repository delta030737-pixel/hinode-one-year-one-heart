// Entry point.
import { UI } from './ui.js';

const ui = new UI();
window.__hinode = ui; // debug handle
ui.showTitle();

// PWA: register the service worker for offline play (works on GitHub Pages under any sub-path).
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) ui.toast('An update is ready — reload to play the new version.', 'gold'); });
      });
    }).catch((e) => console.warn('SW registration failed', e));
  });
}
window.addEventListener('online', () => ui.toast('Back online.'));
window.addEventListener('offline', () => ui.toast('Offline — the game keeps working.'));
