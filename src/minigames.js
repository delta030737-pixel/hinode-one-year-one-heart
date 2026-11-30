// Minigames: Beat Sakura DX (rhythm) and Café Orders (memory). Each resolves with {score 0-100, win?}.
// Both offer an "Auto" option (average result) for accessibility.
import { RNG } from './rng.js';

export function runMinigame(host, game, opts, audio) {
  if (game === 'rhythm') return rhythm(host, opts, audio);
  if (game === 'orders') return orders(host, opts, audio);
  return Promise.resolve({ score: 60 });
}

function shell(host, title, help) {
  host.innerHTML = `<div class="mg-box pixel-frame"><div class="mg-title">${title}</div><div class="mg-help">${help}</div><div class="mg-body"></div><div class="mg-foot"><button class="btn small" data-mg="auto">Auto (skip)</button></div></div>`;
  host.hidden = false;
  return host.querySelector('.mg-body');
}

function rhythm(host, opts, audio) {
  return new Promise((resolve) => {
    const body = shell(host, opts.vs ? 'Beat Sakura DX — VS Hinode!' : 'Beat Sakura DX', 'Tap the lanes (or press D F J K) when notes hit the line.');
    body.innerHTML = `<canvas class="mg-canvas" width="160" height="200"></canvas><div class="mg-lanes"><button data-l="0">D</button><button data-l="1">F</button><button data-l="2">J</button><button data-l="3">K</button></div><div class="mg-score">Score: 0</div>`;
    const cv = body.querySelector('canvas'), ctx = cv.getContext('2d'); const scoreEl = body.querySelector('.mg-score');
    const r = new RNG(opts.seed || Date.now());
    const notes = []; let t = 0; for (let i = 0; i < 28; i++) { t += 380 + Math.floor(r.next() * 3) * 190; notes.push({ lane: r.int(0, 3), time: t + 1200, hit: false, missed: false }); }
    const total = notes.length; let hits = 0, perfect = 0, combo = 0, maxCombo = 0; const start = performance.now(); let done = false; const flashes = [0, 0, 0, 0];
    const speed = 0.14; const lineY = 170;
    const press = (lane) => {
      const now = performance.now() - start; flashes[lane] = 6;
      let best = null; for (const n of notes) if (!n.hit && !n.missed && n.lane === lane && Math.abs(n.time - now) < 160) { if (!best || Math.abs(n.time - now) < Math.abs(best.time - now)) best = n; }
      if (best) { best.hit = true; hits++; combo++; maxCombo = Math.max(maxCombo, combo); if (Math.abs(best.time - now) < 60) perfect++; audio?.sfx('hit'); } else { combo = 0; audio?.sfx('miss'); }
    };
    const keys = { d: 0, f: 1, j: 2, k: 3 };
    const onKey = (e) => { const l = keys[e.key.toLowerCase()]; if (l !== undefined) { e.preventDefault(); press(l); } };
    window.addEventListener('keydown', onKey);
    body.querySelectorAll('.mg-lanes button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(+b.dataset.l); }));
    const finish = (auto) => {
      if (done) return; done = true; window.removeEventListener('keydown', onKey);
      const score = auto ? 62 : Math.round(Math.min(100, (hits / total) * 80 + (perfect / total) * 15 + Math.min(5, maxCombo / 4)));
      const rival = opts.vs ? 55 + Math.floor(new RNG((opts.seed || 1) + 7).next() * 35) : null;
      const res = { score, win: opts.vs ? score > rival : undefined, rival };
      host.querySelector('.mg-body').innerHTML = `<div class="mg-result">Score <b>${score}</b>${opts.vs ? `<br>Hinode: <b>${rival}</b><br>${res.win ? 'YOU WIN!' : 'Hinode wins!'}` : ''}</div>`;
      setTimeout(() => { host.hidden = true; host.innerHTML = ''; resolve(res); }, 1300);
    };
    host.querySelector('[data-mg=auto]').onclick = () => finish(true);
    const draw = () => {
      if (done) return;
      const now = performance.now() - start;
      ctx.fillStyle = '#140c22'; ctx.fillRect(0, 0, 160, 200);
      for (let l = 0; l < 4; l++) { ctx.fillStyle = flashes[l] > 0 ? '#5a2a6a' : (l % 2 ? '#1e1430' : '#22163a'); ctx.fillRect(l * 40, 0, 40, 200); if (flashes[l] > 0) flashes[l]--; }
      ctx.fillStyle = '#ff7ab8'; ctx.fillRect(0, lineY, 160, 3);
      for (const n of notes) {
        if (n.hit) continue;
        const y = lineY - (n.time - now) * speed;
        if (!n.missed && now - n.time > 160) { n.missed = true; combo = 0; }
        if (y < -10 || y > 210) continue;
        ctx.fillStyle = n.missed ? '#555' : ['#ff6ab0', '#6ae8ff', '#ffd23f', '#9aff6a'][n.lane];
        ctx.fillRect(n.lane * 40 + 6, Math.round(y) - 5, 28, 8); ctx.fillStyle = '#fff'; ctx.fillRect(n.lane * 40 + 8, Math.round(y) - 4, 24, 2);
      }
      scoreEl.textContent = `Hits ${hits}/${total}  Combo ${combo}`;
      if (now > notes[notes.length - 1].time + 600) return finish(false);
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  });
}

function orders(host, opts, audio) {
  return new Promise((resolve) => {
    const body = shell(host, 'Café Hoshizora — Rush Hour', 'Memorise each order, then serve the items in the right sequence.');
    const MENU = [['☕', 'Coffee'], ['🍰', 'Cake'], ['🍨', 'Parfait'], ['🍵', 'Matcha'], ['🥪', 'Sando'], ['🧃', 'Juice']];
    const r = new RNG(opts.seed || Date.now());
    let round = 0, correct = 0, totalItems = 0; let done = false;
    const finish = (auto) => { if (done) return; done = true; const score = auto ? 60 : Math.round((correct / Math.max(1, totalItems)) * 100); body.innerHTML = `<div class="mg-result">Orders served: <b>${score}%</b> correct</div>`; setTimeout(() => { host.hidden = true; host.innerHTML = ''; resolve({ score }); }, 1100); };
    host.querySelector('[data-mg=auto]').onclick = () => finish(true);
    const next = () => {
      if (round >= 3) return finish(false);
      const len = 3 + round; const order = Array.from({ length: len }, () => r.int(0, MENU.length - 1)); totalItems += len; round++;
      body.innerHTML = `<div class="mg-order">Customer ${round}: <span class="mg-items">${order.map((i) => MENU[i][0]).join(' ')}</span></div><div class="mg-timer"></div>`;
      setTimeout(() => {
        if (done) return;
        let pos = 0;
        body.innerHTML = `<div class="mg-order">Serve the order! (${len} items)</div><div class="mg-served"></div><div class="mg-menu">${MENU.map((m, i) => `<button data-i="${i}">${m[0]}<small>${m[1]}</small></button>`).join('')}</div>`;
        const served = body.querySelector('.mg-served');
        body.querySelectorAll('.mg-menu button').forEach((b) => b.onclick = () => {
          const i = +b.dataset.i; const ok = i === order[pos]; if (ok) { correct++; audio?.sfx('hit'); } else audio?.sfx('miss');
          served.innerHTML += `<span class="${ok ? 'ok' : 'bad'}">${MENU[i][0]}</span>`; pos++;
          if (pos >= len) setTimeout(next, 500);
        });
      }, 1400 + len * 350);
    };
    next();
  });
}
