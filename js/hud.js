// Painel da corrida: notas, tempos, classificacao, mapa e velocidade.
(() => {
  const { clamp, time } = RALI.U, $ = id => document.getElementById(id);
  RALI.makeHUD = (tr, cfg) => {
    const mc = $('map').getContext('2d'), rc = $('rev').getContext('2d'), mx = x => 190 - x * .235, mz = z => 190 - z * .235, base = document.createElement('canvas'); base.width = base.height = 380;
    { const c = base.getContext('2d'), path = () => { c.beginPath(); for (let i = 0; i <= tr.N; i += 4) c.lineTo(mx(tr.x[i % tr.N]), mz(tr.z[i % tr.N])); c.closePath(); c.stroke(); }; c.lineJoin = 'round'; c.strokeStyle = '#14110e'; c.lineWidth = 14; path(); c.strokeStyle = '#fff4da'; c.lineWidth = 7; path(); c.save(); c.translate(mx(tr.x[0]), mz(tr.z[0])); c.rotate(-Math.atan2(tr.tx[0], tr.tz[0])); c.fillStyle = '#d4301c'; c.fillRect(-10, -3, 20, 6); c.restore(); }
    const set = (id, v) => { const e = $(id); if (e.v !== v) e.textContent = e.v = v; };
    const label = n => n.jump ? 'Salto' : `${n.dir > 0 ? 'Esquerda' : 'Direita'} ${n.sev}${n.long ? ' longa' : ''}`;
    const note = (n, me, nx) => {
      const el = $('note'), s = me.prog < 0 ? me.prog : me.prog % tr.L, d = n ? Math.max(0, n.i * tr.ds - s) : 1e9; if (d > 260) { el.hidden = true; $('next').hidden = true; return; } el.hidden = false;
      if (el.n !== n) {
        el.n = n; el.classList.toggle('hot', !n.jump && n.sev <= 2); $('ntext').textContent = label(n);
        if (n.jump) { $('arrow').setAttribute('d', 'M8 78 L40 78 L58 50 L64 78 L92 78'); $('head').setAttribute('d', 'M58 12 L76 38 L40 38Z'); }
        else { const a = [0, 150, 115, 88, 62, 42, 24][n.sev] * Math.PI / 180, e = -n.dir, x0 = 50 - e * 14, ex = x0 + e * Math.sin(a) * 32, ey = 46 - Math.cos(a) * 26, qx = Math.sin(a) * e, qy = -Math.cos(a), hx = ex + qx * 22, hy = ey + qy * 22; $('arrow').setAttribute('d', `M${x0} 96 L${x0} 62 Q${x0} 40 ${ex} ${ey}`); $('head').setAttribute('d', `M${hx} ${hy} L${ex - qy * 17} ${ey + qx * 17} L${ex + qy * 17} ${ey - qx * 17}Z`); }
        const close = nx && nx.i > n.i && (nx.i - n.end) * tr.ds < 70; $('next').hidden = !close; if (close) $('next').textContent = 'depois ' + label(nx).toLowerCase();
      }
      set('ndist', d > 4 ? Math.round(d / 10) * 10 + ' m' : 'agora');
    };
    let msgT = 0, splT = 0, bt = 0; const flash = (s, t = 2) => { $('msg').textContent = s; msgT = t; };
    const split = d => { const e = $('split'); e.textContent = (d < 0 ? '−' : '+') + Math.abs(d).toFixed(2); e.className = 'on ' + (d < 0 ? 'up' : 'down'); splT = 3; };
    // desenho do carro visto de cima, com a cor do estrago em cada lado
    const zone = { F: 'dF', B: 'dB', L: 'dL', R: 'dR', T: 'dT' }; let dn = -1; const damage = d => { if (dn === d.n) return; dn = d.n; const m = Math.max(d.s.F, d.s.B, d.s.L, d.s.R, d.s.T); $('dano').toggleAttribute('hidden', m < .12); for (const [k, id] of Object.entries(zone)) { const v = d.s[k]; $(id).setAttribute('fill', v > .95 ? '#d8251c' : v > .5 ? '#ee7a1a' : v > .12 ? '#f2c21a' : '#fff4da'); } };
    const update = (dt, s) => { // s: { me, kind, field, order, laps, T, lapT, best, note, next, gap, run }
      damage(s.me.dents); const { me } = s, k = cfg.units ? 2.23694 : 3.6; set('kmh', String(Math.round(me.speed * k))); set('unit', cfg.units ? 'mph' : 'km/h'); set('gear', me.gear ? String(me.gear) : 'R');
      const race = s.kind !== 'trial'; $('pos').hidden = $('posn').hidden = !race; if (race) { set('pos', s.order.indexOf(me) + 1 + 'º'); set('posn', 'de ' + s.field.length); }
      set('lap', race ? `Volta ${clamp(me.lap + 1, 1, s.laps)} de ${s.laps}` : `Volta ${Math.max(1, me.lap + 1)}`); set('t', time(s.T)); set('tl', time(s.lapT)); set('tb', time(s.best)); if (s.run) note(s.note, me, s.next); else $('note').hidden = $('next').hidden = true;
      if ((bt -= dt) < 0) { bt = .25; const b = $('board'); b.hidden = !race || !cfg.board; if (!b.hidden) { while (b.children.length > s.order.length) b.lastChild.remove(); s.order.forEach((c, i) => { let l = b.children[i]; if (!l) { l = document.createElement('li'); l.append(...[0, 1, 2].map(() => document.createElement('span'))); b.append(l); } l.className = c === me ? 'me' : ''; const g = c === me ? '' : s.gap(c), v = [String(i + 1), c.name.split(' ').pop(), g]; v.forEach((q, j) => { if (l.children[j].textContent !== q) l.children[j].textContent = q; }); }); } $('map').hidden = !cfg.map; }
      const r = clamp(me.rpm / 7800, 0, 1); $('gear').classList.toggle('shift', cfg.manual && r > .9); rc.clearRect(0, 0, 660, 66); for (let i = 0; i < 16; i++) { const x = 30 + i * 40, q = 12 + i * .72, on = i / 16 < r, p = (k, f) => { rc.fillStyle = f; rc.beginPath(); rc.moveTo(x, 33 - k); rc.lineTo(x + k, 33); rc.lineTo(x, 33 + k); rc.lineTo(x - k, 33); rc.fill(); }; p(q + 4, '#14110e'); p(q, on ? i > 13 ? '#ff4427' : i > 10 ? '#ffa21c' : '#fff4da' : '#c8340c'); } // conta-giros: fileira de losangos
      if (cfg.map) { mc.clearRect(0, 0, 380, 380); mc.drawImage(base, 0, 0); for (let i = s.field.length - 1; i >= 0; i--) { const c = s.field[i]; mc.beginPath(); mc.arc(mx(c.pos.x), mz(c.pos.z), i ? 8 : 12, 0, 7); mc.fillStyle = i ? '#c8340c' : '#ffa21c'; mc.fill(); mc.lineWidth = 3; mc.strokeStyle = i ? '#fff4da' : '#14110e'; mc.stroke(); } }
      if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').textContent = ''; } if (splT > 0) { splT -= dt; if (splT <= 0) $('split').className = ''; }
    };
    return { damage, update, flash, split, quiet: () => msgT <= 0, clear: () => { flash(''); $('split').className = ''; $('note').n = null; bt = 0; } };
  };
})();
