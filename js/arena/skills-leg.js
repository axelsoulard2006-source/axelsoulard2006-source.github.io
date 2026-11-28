/* ===== arena/skills-leg.js : compétences LÉGENDAIRES et ULTRA (voir docs/PLAN-COLOSSES-100H.md §3.2) =====
   Même contrat que skills.js : chaque sort reçoit le contexte du moteur (ctx.auth = ce client applique les dégâts).
   Les définitions (nom, rareté, cd, coût) sont dans data.js ; les classes peuvent les réhabiller via Q.variant. */
(function () {
  const BR = window.BR, V3 = THREE.Vector3, SK = BR.ASkills;
  if (!SK || !SK._H) return;
  const H = SK._H, UP = new V3(0, 1, 0);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ground = p => new V3(p.x, 0.05, p.z);

  /* =====================================================================
     LÉGENDAIRES
     ===================================================================== */
  // Œil du Cyclone : un cyclone géant tourne autour de toi et broie tout, puis explose
  SK.l_cyclone = { ai: 'close', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, dur = ctx.lv >= 3 ? 5 : 4, R = 5.5;
    ctx.anim('Spellcast_Raise', 1.4); ctx.sfx('magic', { len: dur, g: 0.7 });
    ctx.zone({ pos: f.pos.clone().setY(0), life: dur, iv: 0.2, onTick: z => {
      z.pos.copy(f.pos).setY(0);
      ctx.hitSphere(z.pos.clone().setY(1), R, ctx.dmg(55), { posture: 0.3 });
      for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283, r = rnd(1, R), h = rnd(0, 6); fx.spark(z.pos.clone().add(new V3(Math.cos(a) * r, h, Math.sin(a) * r)), new V3(-Math.sin(a) * 9, rnd(1, 4), Math.cos(a) * 9), { color: k % 3 ? c : 0xffffff, life: 0.4, size: 0.5, size1: 0.05 }); }
    } });
    ctx.later(dur, () => { H.impact(ctx, f.center(), c, 1.3, { pillar: true }); ctx.hitSphere(f.center(), R + 1.5, ctx.dmg(ctx.lv >= 5 ? 900 : 600), { launch: 12, posture: 3 }); });
  } };

  // Retour Temporel : marque l'instant ; 3 s plus tard tu reviens à cet endroit, récupères les PV perdus et libères une onde
  SK.l_retour = { ai: 'self', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, mark = f.pos.clone(), hp0 = f.hp, delay = ctx.lv >= 3 ? 3.5 : 3;
    ctx.anim('Spellcast_Raise', 1.8); ctx.sfx('ult', { g: 0.4, rate: 1.6 });
    fx.decal(ground(mark), 'ring', { r: 2.2, inner: 0.85, color: c, dur: 0.3, hold: delay - 0.3, world: false });
    fx.pillar(ground(mark), { color: c, r: 0.6, h: 6, life: delay });
    ctx.later(delay, () => {
      const from = f.center();
      fx.burst(from, { n: 40, color: c, speed: 9, life: 0.5 }); ctx.hitSphere(from, 3.5, ctx.dmg(300), {});
      f.pos.copy(mark); ctx.confine();
      if (f.alive !== false && f.hp < hp0) ctx.heal(f, (hp0 - f.hp) * (ctx.lv >= 5 ? 1 : 0.7));
      H.impact(ctx, f.center(), c, 1.1); ctx.hitSphere(f.center(), 5, ctx.dmg(520), { stun: 0.6, posture: 2 });
    });
  } };

  // Javelots Solaires : 5 javelots d'or tombent sur la cible, le dernier déclenche un pilier de lumière
  SK.l_javelots = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, n = ctx.lv >= 3 ? 7 : 5;
    ctx.anim('Spellcast_Shoot', 1.5); ctx.act({ dur: 0.35, face: ctx.face() });
    const t0 = ctx.lockTarget();
    for (let i = 0; i < n; i++) ctx.later(0.15 + i * 0.16, () => {
      const t = t0 && t0.alive !== false ? t0 : ctx.nearest(ctx.aim, 30); const p = t ? t.pos.clone() : ctx.aim.clone();
      p.x += rnd(-0.8, 0.8); p.z += rnd(-0.8, 0.8);
      const top = p.clone().setY(18);
      fx.bolt(top, ground(p), { color: c, life: 0.18, jitter: 0.2, segs: 4 });
      const last = i === n - 1;
      H.impact(ctx, ground(p), c, last ? 1.4 : 0.6, { pillar: last, debris: last });
      ctx.hitSphere(ground(p).setY(1), last ? 4.5 : 2.4, ctx.dmg(last ? 700 : 260), { posture: last ? 3 : 0.8 });
    });
  } };

  // Chaînes du Jugement : des chaînes lient la cible (étourdie) et la broient ; niveau 5 : 3 cibles
  SK.l_chaines = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, dur = ctx.lv >= 3 ? 2.2 : 1.6;
    ctx.anim('Spellcast_Shoot', 1.6); ctx.act({ dur: 0.3, face: ctx.face() }); ctx.sfx('zap', { g: 0.9, rate: 0.6 });
    const first = ctx.lockTarget(); if (!first) return;
    const tg = [first]; if (ctx.lv >= 5) for (const e of ctx.enemies().sort((a, b) => a.pos.distanceTo(first.pos) - b.pos.distanceTo(first.pos))) { if (tg.length >= 3) break; if (!tg.includes(e)) tg.push(e); }
    for (const t of tg) {
      ctx.hitTarget(t, ctx.dmg(200), { stun: dur, posture: 2 });
      ctx.every(dur, 0.25, () => {
        for (let k = 0; k < 4; k++) { const a = k * 1.57 + rnd(0, 0.4), anchor = t.pos.clone().add(new V3(Math.cos(a) * 5, 0, Math.sin(a) * 5)); fx.bolt(anchor, t.pos.clone().setY(t.pos.y + 0.8), { color: c, life: 0.2, jitter: 0.25, segs: 8, light: false }); }
        ctx.hitTarget(t, ctx.dmg(70), {});
      });
      ctx.later(dur, () => { fx.flash(t.pos, { color: c, r: 2, life: 0.3 }); ctx.hitTarget(t, ctx.dmg(450), { posture: 2 }); ctx.shake(0.4); });
    }
  } };

  // Éclipse : une sphère noire au-dessus de la zone pulse 6 fois puis s'effondre ; chaque pulsation te soigne un peu
  SK.l_eclipse = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, p = ctx.clampAim(22), n = ctx.lv >= 3 ? 8 : 6, R = 6;
    ctx.anim('Spellcast_Raise', 1.4); ctx.sfx('ult', { g: 0.5, rate: 0.7 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0x050008 })); orb.geometry.userData.own = true;
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16), H.shellMat(c, 2, 1)); halo.geometry.userData.own = true; orb.add(halo);
    const life = n * 0.45 + 0.6;
    fx.add(orb, life, (k, o, dt, t) => { o.position.set(p.x, 4.5, p.z); o.scale.setScalar(Math.min(1, t * 3) * (1.6 + 0.25 * Math.sin(t * 14)) * (t > life - 0.4 ? (life - t) / 0.4 : 1)); halo.material.uniforms.uTime.value = t; });
    ctx.every(n * 0.45, 0.45, () => {
      fx.ring(ground(p), { r0: R, r1: 0.4, color: c, life: 0.35, width: 0.3 });
      const hits = ctx.hitSphere(ground(p).setY(1), R, ctx.dmg(110), { posture: 0.5 });
      if (hits && hits.length) ctx.heal(f, f.maxHp * 0.012 * Math.min(4, hits.length));
    });
    ctx.later(n * 0.45 + 0.4, () => { H.impact(ctx, p.clone().setY(2), c, 1.5); ctx.hitSphere(ground(p).setY(1), R + 1, ctx.dmg(ctx.lv >= 5 ? 1100 : 700), { posture: 3, launch: 8 }); });
  } };

  // Pluie de Comètes : des comètes s'abattent sur les ennemis proches, une par cible
  SK.l_cometes = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, n = ctx.lv >= 3 ? 12 : 8;
    ctx.anim('Spellcast_Raise', 1.5); ctx.sfx('fire', { len: 1.2 });
    const near = ctx.enemies().filter(e => e.pos.distanceTo(f.pos) < 24);
    for (let i = 0; i < n; i++) ctx.later(0.2 + i * 0.12, () => {
      const t = near.length ? near[i % near.length] : null, p = t ? t.pos.clone() : ctx.aim.clone().add(new V3(rnd(-4, 4), 0, rnd(-4, 4)));
      const from = p.clone().add(new V3(rnd(-6, 6), 22, rnd(-6, 6)));
      fx.bolt(from, ground(p), { color: c, life: 0.25, jitter: 0.4, segs: 6 });
      fx.burst(ground(p), { n: 24, color: c, speed: 11, life: 0.5, grav: 12 });
      fx.ring(ground(p), { r0: 0.2, r1: 3, color: c, life: 0.35, width: 0.25 }); ctx.sfx('boom', { len: 0.4, g: 0.5 });
      ctx.hitSphere(ground(p).setY(1), 2.6, ctx.dmg(300), { posture: 1, freeze: ctx.lv >= 5 ? 0.5 : 0 });
    });
  } };

  // Jugement de Foudre : marque tous les ennemis autour de toi, puis un éclair géant frappe chacun
  SK.l_jugement = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, R = ctx.lv >= 3 ? 18 : 14;
    ctx.anim('Spellcast_Raise', 1.6); ctx.act({ dur: 0.5, face: ctx.face(), vel: new V3() });
    fx.ring(ground(f.pos), { r0: 0.5, r1: R, color: c, life: 0.6, width: 0.3 });
    const tg = ctx.enemies().filter(e => e.pos.distanceTo(f.pos) < R);
    for (const t of tg) fx.decal(ground(t.pos), 'ring', { r: 2.2, inner: 0.8, color: c, dur: 0.2, hold: 0.8, world: false });
    ctx.later(1, () => tg.forEach((t, i) => ctx.later(i * 0.06, () => {
      const p = t.pos.clone(); H.strike(ctx, p.clone().setY(30), p, c, { r: 2, g: 1 }); fx.pillar(ground(p), { color: c, r: 1, h: 20, life: 0.4 });
      ctx.hitTarget(t, ctx.dmg(ctx.lv >= 5 ? 800 : 560), { stun: 0.5, posture: 2 });
    })));
  } };

  // Lame du Vide : une entaille géante fend l'arène sur 26 m et laisse une faille qui ronge tout ce qui la traverse
  SK.l_vide = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, dir = ctx.dirToAim(), L = 26, yaw = ctx.face();
    ctx.anim(H.slashAnim(f), 1.4); ctx.act({ dur: 0.4, face: yaw, vel: new V3() });
    ctx.later(0.15, () => {
      const a = f.pos.clone().setY(1), b = a.clone().addScaledVector(dir, L);
      for (let i = 0; i <= 10; i++) { const p = a.clone().lerp(b, i / 10); fx.slash(p, yaw, { r: 3, arc: 1.2, tilt: 1.4, color: c, life: 0.3 }); fx.burst(p, { n: 10, color: 0x1a0030, kind: 'smoke', speed: 3, life: 0.7, size: 0.8, size1: 1.6, grav: -1 }); }
      ctx.sfx('crit'); ctx.shake(0.5); ctx.hitstop(0.08);
      ctx.hitLine(a, b, 2.4, ctx.dmg(ctx.lv >= 5 ? 900 : 650), { posture: 3, unblockable: true });
      const life = ctx.lv >= 3 ? 4 : 3;
      ctx.zone({ pos: a.clone().setY(0), life, iv: 0.3, onTick: () => {
        ctx.hitLine(a, b, 1.6, ctx.dmg(45), {});
        const p = a.clone().lerp(b, Math.random()); fx.spark(p, new V3(rnd(-1, 1), rnd(1, 3), rnd(-1, 1)), { color: c, life: 0.5, size: 0.6, size1: 0.05 });
      } });
    });
  } };

  /* =====================================================================
     ULTRA (un seul équipable à la fois ; vendus par le Marchand d'Arcanes, jamais dans les coffres)
     ===================================================================== */
  // Supernova : tu concentres l'énergie 1 s, puis tout explose autour de toi, suivi de 3 répliques
  SK.x_supernova = { ai: 'close', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, R = 16;
    ctx.anim('Spellcast_Raise', 1.0); ctx.act({ dur: 1.0, face: f.yaw, vel: new V3() }); ctx.sfx('ult', { g: 0.8, rate: 0.8 });
    ctx.every(1, 0.1, i => { fx.ring(ground(f.pos), { r0: R * (1 - i / 10), r1: 0.5, color: c, life: 0.25, width: 0.2 }); fx.flash(f.center(), { color: c, r: 1 + i * 0.3, life: 0.12 }); });
    ctx.later(1, () => {
      ctx.slowmo(0.35); fx.flash(f.center(), { color: 0xffffff, r: 6, life: 0.5, intensity: 10, bright: 6 });
      H.impact(ctx, f.center(), c, 2.6, { pillar: true }); ctx.shake(1.2);
      ctx.hitSphere(f.center(), R, ctx.dmg(ctx.lv >= 5 ? 2200 : 1600), { posture: 5, launch: 14, unblockable: true });
      for (let k = 1; k <= 3; k++) ctx.later(k * 0.45, () => { H.impact(ctx, f.center(), c, 1.2 + k * 0.3); ctx.hitSphere(f.center(), R * (0.5 + k * 0.17), ctx.dmg(ctx.lv >= 3 ? 520 : 380), { posture: 1.5 }); });
    });
  } };

  // Fin des Temps (ultime ultra) : le temps se fige, 12 météores tombent, puis un pilier de lumière anéantit la zone
  SK.ux_findestemps = { ai: 'ult', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, p = ctx.aim.clone(), n = ctx.lv >= 3 ? 16 : 12;
    ctx.anim('Spellcast_Raise', 1.2); ctx.sfx('ult', { g: 0.9, rate: 0.6 });
    ctx.timeStop(2.2);
    for (let i = 0; i < n; i++) ctx.later(0.2 + i * 0.13, () => {
      const q = p.clone().add(new V3(rnd(-9, 9), 0, rnd(-9, 9)));
      fx.bolt(q.clone().add(new V3(rnd(-8, 8), 30, rnd(-8, 8))), ground(q), { color: c, life: 0.3, jitter: 0.5, segs: 6 });
      H.impact(ctx, ground(q), c, 0.9);
      ctx.hitSphere(ground(q).setY(1), 3.5, ctx.dmg(260), { posture: 1 });
    });
    ctx.later(0.4 + n * 0.13, () => {
      fx.pillar(ground(p), { color: c, r: 7, h: 60, life: 1.2 }); fx.flash(p.clone().setY(3), { color: 0xffffff, r: 10, life: 0.6, intensity: 12, bright: 6 });
      H.impact(ctx, ground(p), c, 3, { pillar: true }); ctx.shake(1.4);
      ctx.hitSphere(ground(p).setY(2), 12, ctx.dmg(ctx.lv >= 5 ? 3200 : 2400), { posture: 6, launch: 10, unblockable: true });
    });
  } };
})();
