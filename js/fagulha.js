// Fagulhas que sobem nas telas de menu e no carregamento. Nao rodam durante a corrida nem para quem pede menos movimento.
(() => {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), R = Math.random, L = []; cv.id = 'fagulha'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); let last = 0, was = false;
  const born = (p, any) => Object.assign(p, { x: R() * innerWidth, y: any ? R() * innerHeight : innerHeight + 10, v: 30 + R() * 80, s: .8 + R() * 1.9, k: R() * 7, l: .45 + R() * .55 }); for (let i = 0; i < 34; i++) L.push(born({}, true));
  const step = t => {
    requestAnimationFrame(step); const on = !document.getElementById('menu').hidden || !document.getElementById('load').classList.contains('off'); if (!on) { if (was) { c.clearRect(0, 0, cv.width, cv.height); was = false; } return; } if (t - last < 30) return; const dt = Math.min((t - last) / 1000, .1); last = t; was = true;
    if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; } c.clearRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'lighter';
    for (const p of L) { p.y -= p.v * dt; p.x += Math.sin(t / 900 + p.k) * 22 * dt; const f = Math.max(0, 1 - (innerHeight - p.y) / (innerHeight * p.l)); if (f <= 0) { born(p); continue; } const g = f * (.65 + .35 * Math.sin(t / 90 + p.k * 5)); c.fillStyle = `rgba(255,${90 + 120 * f | 0},30,${g})`; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill(); c.fillStyle = `rgba(255,80,10,${g * .16})`; c.beginPath(); c.arc(p.x, p.y, p.s * 4, 0, 7); c.fill(); }
  }; requestAnimationFrame(step);
})();
