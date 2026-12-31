// Bonus de pilotagem: derrapagem controlada, salto, ultrapassagem e largada no tempo certo.
(() => {
  const n1 = v => v.toFixed(1).replace('.', ',');
  RALI.makeSkill = P => {
    const box = document.getElementById('style'), CAP = 600, st = () => P.p.st, K = { cr: 0, on: false };
    let dr = 0, cool = 0, air = 0, peak = 0, pos = 0, posT = 0, bad = 0, passed = {}, got = [];
    const show = (t, cr) => { const e = document.createElement('div'); e.append(t); if (cr) { const b = document.createElement('b'); b.textContent = '+' + cr; e.append(b); } box.append(e); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => e.classList.add('out'), 2300); setTimeout(() => e.remove(), 2800); };
    const give = (t, v) => { const c = Math.min(Math.round(v / 5) * 5, CAP - K.cr); K.cr += Math.max(c, 0); show(t, Math.max(c, 0)); };
    // estatisticas so contam no fim da corrida; assim voltar no tempo ou abandonar nao engorda numero
    const note = (k, v, max) => got.push([k, v, max]);
    K.begin = on => { K.on = on; K.cr = 0; dr = cool = air = peak = posT = bad = 0; pos = 0; passed = {}; got = []; box.replaceChildren(); };
    K.save = () => [K.cr, got.length, { ...passed }]; K.load = a => { K.cr = a[0]; got.length = a[1]; passed = { ...a[2] }; dr = air = cool = 0; pos = 0; box.replaceChildren(); };
    K.launch = () => { note('perfect', 1); give('Largada perfeita', 40); };
    K.commit = () => { const s = st(); for (const [k, v, max] of got) s[k] = max ? Math.max(s[k] || 0, v) : (s[k] || 0) + v; got = []; const c = K.cr; P.p.credits += c; return c; };
    K.step = (dt, me, order, near) => {
      if (!K.on) return; const sp = me.speed, beta = me.vl > 3 ? Math.abs(Math.atan2(me.side, me.vl)) : 0; bad = me.hit > .12 || me.flip > 0 ? 1.2 : bad - dt;
      if (bad > 0) dr = 0; if (me.ground > 1 && sp > 10 && beta > .20 && beta < 1.35 && Math.abs(me.loc.lat) < 8) { dr += dt; peak = Math.max(peak, beta); cool = .35; } else if (dr > 0 && (cool -= dt) < 0) { if (dr > 1) { note('drift', dr); note('driftMax', dr, 1); give(`Derrapagem de ${n1(dr)} s`, dr * 14 + peak * 12); } dr = peak = 0; }
      if (!me.ground) air += dt; else { if (air > .45 && me.flip === 0 && bad <= 0) { note('jump', 1); note('jumpMax', air, 1); give(`Salto de ${n1(air)} s`, air * 32); } air = 0; }
      // so vale passar quem esta por perto, e cada rival uma vez a cada 25 s
      const now = order.indexOf(me); posT += dt; if (pos && now < pos - 0 && near) { for (const c of order.slice(now + 1, pos + 1)) if (c !== me && Math.hypot(c.pos.x - me.pos.x, c.pos.z - me.pos.z) < 22 && !(posT - passed[c.id] < 25)) { passed[c.id] = posT; note('over', 1); give('Passou ' + c.name.split(' ')[0], 25); } } pos = now;
    };
    return K;
  };
})();
