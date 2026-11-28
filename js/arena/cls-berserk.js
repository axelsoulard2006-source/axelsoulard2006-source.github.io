/* ===== arena/cls-berserk.js : la classe BERSERK (Ascension) — docs/PLAN-COLOSSES-100H.md §3.3 =====
   Deux haches, roi du 1 contre 1 : presque pas de zone, dégâts énormes sur UNE cible, se déplace très vite.
   - RAGE : l'énergie remonte en frappant ET en encaissant (régénération passive faible)
   - MARQUE DE DUEL : la première cible frappée est marquée 8 s → +35 % contre elle, -20 % contre les autres
   - attaques CINÉMATIQUES : caméra en orbite (ctx.cine), ralenti, saisie, invulnérable pendant l'animation
   - verrouillée : se débloque en battant la Citadelle (2e carte) ; plus tard : le 1er Sceau de la campagne
   Chargé après asc-combat.js (Q.on) et avant asc-tree.js / asc-menu.js (qui listent Q.CLASSES). */
(function () {
  const BR = window.BR, AR = BR.ARENA, SK = BR.ASkills, Q = BR.Asc;
  if (!Q || !Q.CLASSES || !Q.variant || !SK || !SK._H || !window.THREE) return;
  const V3 = THREE.Vector3, H = SK._H, CLS = 'berserk', COL = '#ff4a3a';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ground = p => new V3(p.x, 0.05, p.z);
  const TR = (f, id) => (Q.treeRank ? Q.treeRank(f, id) : 0);   // rang d'un nœud de l'arbre (asc-tree.js)

  /* ---------------- l'arme : haches jumelles (coups lourds et étroits = mono-cible) ---------------- */
  AR.WEAPONS.axes = {
    name: 'Haches jumelles', tag: 'Duel · dévastateur', stats: [5, 3, 1], desc: 'Coups lourds et étroits : terribles sur une cible, faibles contre une foule. Esquive très courte.', color: COL,
    models: [['char_barbarian', '1H_Axe', 'R'], ['char_barbarian', '1H_Axe_Offhand', 'L']], parry: 0.2, crit: 0.18, dashCd: 0.6,
    combo: [
      { a: 'Dualwield_Melee_Attack_Chop', sp: 1.8, hit: 0.14, dur: 0.32, dmg: 62, range: 2.6, arc: 70, lunge: 4, slash: [1.3, 0] },
      { a: 'Dualwield_Melee_Attack_Slice', sp: 1.8, hit: 0.14, dur: 0.32, dmg: 64, range: 2.6, arc: 80, lunge: 3.5, slash: [0.5, 1] },
      { a: 'Dualwield_Melee_Attack_Chop', sp: 1.9, hit: 0.13, dur: 0.3, dmg: 70, range: 2.7, arc: 60, lunge: 4.5, slash: [-1.2, 0] },
      { a: '2H_Melee_Attack_Spin', sp: 1.5, hit: 0.2, dur: 0.5, dmg: 130, range: 2.9, arc: 90, lunge: 6, slash: [0.2, 1], fin: true },
    ],
    heavy: { a: 'Dualwield_Melee_Attack_Stab', sp: 1.0, hit: 0.22, dur: 0.6, dmg: 95, hits: 4, range: 3.2, arc: 60, lunge: 10 },
    air: { dmg: 140, r: 2.6 },
  };

  /* ---------------- la classe ---------------- */
  const UNLOCK_MAP = 2;   // niveau de carte à battre (2 = la Citadelle)
  Q.CLASSES[CLS] = { id: CLS, n: 'Berserk', weapon: 'axes', col: COL, look: 'Haches jumelles',
    d: 'Le roi du duel. Marque une cible et la met en pièces avec des attaques spectaculaires. Presque aucune attaque de zone : choisis bien ta proie.',
    start: ['fente', 'onde', 'bond', 'tourbillon', 'garde'], kit: ['fente', 'onde', 'bond', 'tourbillon'], ult: 'u_lame',   // que des pouvoirs communs au départ (comme les autres classes)
    lockText: 'Bats la Citadelle (2e carte) pour libérer le Berserk.' };
  // classes verrouillées : null si jouable, sinon la condition à remplir
  const prevLock = Q.classLock;
  Q.classLock = cls => {
    if (cls === CLS) { let mx = 0; try { mx = ((Q.data().st || {}).mapmax) || 0; } catch (e) { /* profil pas prêt */ } return mx >= UNLOCK_MAP ? null : Q.CLASSES[CLS].lockText; }
    return prevLock ? prevLock(cls) : null;
  };

  /* ---------------- noms des pouvoirs pour le Berserk ---------------- */
  const N = (id, n, d) => Q.setName(CLS, id, n, d);
  N('fente', 'Ruée sanguinaire', 'Fonce sur 9 m à travers les ennemis, haches en avant. Invulnérable pendant la ruée.');
  N('onde', 'Brise-Garde', 'CINÉMATIQUE : bondit derrière la cible, l\'accroche, enchaîne 6 coups, la projette en l\'air puis l\'écrase au sol.');
  N('contre', 'Riposte du bourreau', 'Posture de 1,2 s : si tu es frappé, le temps ralentit et tu ripostes avec une volée de coups de hache.');
  N('bond', 'Saut de l\'exécuteur', 'Bondit sur la zone visée et retombe haches les premières.');
  N('tourbillon', 'Moulinet sanglant', 'Ta seule vraie attaque de zone : tu tournoies, haches tendues.');
  N('u_lame', 'Jugement du bourreau', 'CINÉMATIQUE ULTIME : le temps se fige, la caméra tourne autour de ta proie, 12 coups en 2,5 s puis une exécution finale.');

  /* ---------------- statistiques, Rage et marque de duel ---------------- */
  const isB = (S, f) => f && S && S.me === f && Q.classOf(f) === CLS;
  Q.on('stats', (st, M) => { if (M.cls === CLS) { st.maxHp *= 1.08; st.spd *= 1.1; st.en *= 0.55; } });
  const keyOf = t => BR.Arena.groupKey(t);
  Q.on('hit', (S, f, t, dmg, crit, o) => {
    if (!isB(S, f) || !t) return;
    const L = S.ascL || (S.ascL = {});
    if (!L.bMark || L.bMarkT < S.t) { L.bMark = keyOf(t); L.bMarkTgt = t; }
    if (L.bMark === keyOf(t)) L.bMarkT = S.t + 8;
    f.energy = Math.min(100, (f.energy || 0) + (o && o.kind === 'basic' ? 3 : 1.5));   // la rage monte en frappant
  });
  Q.on('hurt', (S, f, dmg) => { if (isB(S, f)) f.energy = Math.min(100, (f.energy || 0) + 60 * dmg / Math.max(1, f.maxHp)); });   // … et en encaissant
  Q.on('out', (S, f, t) => {
    if (!isB(S, f) || !t) return 1;
    const L = S.ascL || {};
    if (!L.bMark || L.bMarkT < S.t) return 1;
    return L.bMark === keyOf(t) ? 1.35 + 0.1 * TR(f, 'bk_p_proie') : 0.8;
  });
  // anneau rouge sous la proie marquée
  Q.on('tick', (S, dt) => {
    const L = S && S.ascL, f = S && S.me; if (!L || !f || Q.classOf(f) !== CLS || !L.bMark || L.bMarkT < S.t || !L.bMarkTgt) return;
    L.bRingT = (L.bRingT || 0) - dt; if (L.bRingT > 0) return; L.bRingT = 0.5;
    const t = L.bMarkTgt; if (t.pos) S.fx.ring(ground(t.pos), { r0: (t.r || 1) + 0.4, r1: (t.r || 1) + 1.2, color: COL, life: 0.45, width: 0.18 });
  });

  /* ---------------- attaques cinématiques ---------------- */
  const cine = (ctx, at, o) => { if (ctx.cine) ctx.cine(Object.assign({ at }, o)); };
  const axeSlash = (ctx, p, yaw, k) => { ctx.fx.slash(p, yaw + rnd(-0.6, 0.6), { r: 2.2 * (k || 1), arc: 2.4, tilt: rnd(-1.2, 1.2), color: COL, life: 0.22 }); ctx.fx.burst(p, { n: 12, color: 0xff2a1a, speed: 8, life: 0.35, grav: 10 }); };

  // hache spectrale (manche + double lame) pour les effets
  function axeMesh(len) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(COL), emissiveIntensity: 2.4, roughness: 0.3, metalness: 0.7, transparent: true });
    const own = x => { x.userData.own = true; return x; };
    const handle = new THREE.Mesh(own(new THREE.CylinderGeometry(0.05 * len, 0.06 * len, len, 6)), m);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.55, 0.05, 0.62, 0.42); sh.quadraticCurveTo(0.35, 0.28, 0, 0.3); sh.lineTo(0, 0);
    const bladeG = own(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false })); bladeG.scale(len, len, len); bladeG.translate(0.04 * len, len * 0.2, -0.02 * len);
    const b1 = new THREE.Mesh(bladeG, m), b2 = new THREE.Mesh(bladeG, m); b2.rotation.y = Math.PI;
    g.add(handle, b1, b2); bladeG.userData.own = false;   // partagée par les deux lames : libérée une fois
    g.userData.bladeG = bladeG; return g;
  }
  // haches spectrales en orbite autour du joueur
  function orbitAxes(ctx, f, n, dur, R) {
    for (let i = 0; i < n; i++) {
      const ax = axeMesh(1.3);
      ctx.fx.add(ax, dur, (k, o, dt, t) => {
        const a = t * 11 + i / n * 6.283, s = Math.min(1, t * 6, (dur - t) * 5);
        o.position.copy(f.pos).add(new V3(Math.cos(a) * R, 1.1 + Math.sin(t * 9 + i) * 0.25, Math.sin(a) * R)); o.rotation.set(Math.PI / 2, -a, t * 20); o.scale.setScalar(s);
        if (Math.random() < 0.5) ctx.fx.spark(o.position.clone(), new V3(-Math.sin(a) * 6, 0.5, Math.cos(a) * 6), { color: COL, life: 0.25, size: 0.35, size1: 0.03 });
      }, false, () => ax.userData.bladeG.dispose());
    }
  }

  // Ruée sanguinaire : la ruée de base, en rouge, avec images rémanentes et sol labouré
  Q.variant(CLS, 'fente', (ctx, orig) => {
    const { f, fx } = ctx; ctx.color = COL; orig(ctx);
    ctx.sfx('roar', { rate: 2.2, g: 0.25 });
    ctx.every(0.36, 0.04, () => { H.afterimage(ctx, f, COL); fx.burst(ground(f.pos), { n: 4, color: 0x5a2a20, kind: 'smoke', speed: 3, up: 0.4, life: 0.6, size: 0.6, size1: 1.4, grav: -0.5, drag: 2, alpha: 0.6 }); fx.spark(ground(f.pos).setY(0.2), new V3(rnd(-3, 3), rnd(2, 5), rnd(-3, 3)), { color: 0xffb070, life: 0.3, size: 0.25, size1: 0.02 }); });
  });

  // Saut de l'exécuteur : bond haches en avant, chute verticale, le sol éclate en étoile
  Q.variant(CLS, 'bond', (ctx, orig) => {
    const { f, fx } = ctx; ctx.color = COL; orig(ctx);
    cine(ctx, f.pos.clone(), { dur: 0.9, r: 7, h: 4.5, spin: 0.5 });
    orbitAxes(ctx, f, 2, 0.55, 0.9);
    ctx.later(0.55, () => {
      const p = ground(f.pos);
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + rnd(-0.2, 0.2), d = new V3(Math.cos(a), 0, Math.sin(a)); fx.beam && fx.beam(p.clone().setY(0.12), p.clone().addScaledVector(d, rnd(4, 7)).setY(0.12), { color: COL, width: 0.22, life: 0.9 }); }
      fx.burst(p, { n: 26, color: 0x6a5e54, kind: 'smoke', speed: 12, up: 1.2, life: 1, size: 0.35, size1: 0.3, grav: 22, drag: 0.3, alpha: 1 });
      fx.ring(p, { r0: 0.3, r1: 7, color: COL, life: 0.4, width: 0.35 }); ctx.shake(0.6); ctx.hitstop(0.06);
    });
  });

  // Moulinet sanglant : le tourbillon de base, entouré de deux haches spectrales qui tournoient
  Q.variant(CLS, 'tourbillon', (ctx, orig) => {
    const { f } = ctx; ctx.color = COL; orig(ctx);
    orbitAxes(ctx, f, ctx.lv >= 3 ? 3 : 2, 1.5, 2.1);
  });

  // Riposte du bourreau : la posture de contre de base, en rouge sang
  Q.variant(CLS, 'contre', (ctx, orig) => { ctx.color = COL; orig(ctx); });

  // Brise-Garde
  Q.variant(CLS, 'onde', ctx => {
    const { f, fx } = ctx, t = ctx.lockTarget(); if (!t) return;
    const lv5 = ctx.lv >= 5, nHits = (ctx.lv >= 3 ? 8 : 6) + 2 * TR(f, 'bk_p_bg');
    f.inv = Math.max(f.inv || 0, 1.6); ctx.slowmo(1.2);
    cine(ctx, t.pos, { dur: 1.5, r: 4.2, h: 1.6, spin: 1.6 });
    const away = f.pos.clone().sub(t.pos).setY(0).normalize(), dst = t.pos.clone().addScaledVector(away, -((t.r || 1) + 1.1)); dst.y = 0;
    fx.burst(f.center(), { n: 26, color: 0x400a06, kind: 'smoke', speed: 4, life: 0.6, size: 1, size1: 1.8, grav: -1 });
    f.pos.copy(dst); ctx.confine(); f.yaw = Math.atan2(t.pos.x - f.pos.x, t.pos.z - f.pos.z);
    ctx.act({ dur: 0.25 + nHits * 0.1 + 0.4, face: f.yaw, vel: new V3() }); ctx.sfx('roar', { rate: 1.6, g: 0.35 });
    ctx.hitTarget(t, ctx.dmg(120), { stun: 1.4 + nHits * 0.1, posture: 1 });
    for (let i = 0; i < nHits; i++) ctx.later(0.15 + i * 0.1, () => {
      ctx.anim(i % 2 ? 'Dualwield_Melee_Attack_Slice' : 'Dualwield_Melee_Attack_Chop', 2.6);
      const p = t.pos.clone().setY((t.pos.y || 0) + 1); axeSlash(ctx, p, f.yaw); ctx.sfx('hit', { g: 0.7, rate: 1 + i * 0.05 }); ctx.hitstop(0.04);
      ctx.hitTarget(t, ctx.dmg(140), { posture: 0.6 });
    });
    const tEnd = 0.15 + nHits * 0.1;
    ctx.later(tEnd, () => { ctx.anim('2H_Melee_Attack_Spin', 2); fx.flash(t.pos, { color: COL, r: 1.6, life: 0.2 }); ctx.hitTarget(t, ctx.dmg(200), { launch: 9 }); f.vel.y = 9; });
    ctx.later(tEnd + 0.1, () => {
      const big = axeMesh(4.2), top = t.pos.clone().setY((t.pos.y || 0) + 9);
      ctx.fx.add(big, 0.5, (k, o) => { const kk = Math.min(1, k / 0.5); o.position.lerpVectors(top, t.pos.clone().setY((t.pos.y || 0) + 1.6), kk * kk); o.rotation.set(0, f.yaw, -1.2 + kk * 2.6); o.children.forEach(ch => { ch.material.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; }); }, false, () => big.userData.bladeG.dispose());
    });
    ctx.later(tEnd + 0.35, () => {
      ctx.anim('Dualwield_Melee_Attack_Chop', 1.4);
      H.impact(ctx, ground(t.pos), COL, lv5 ? 1.5 : 1.1, { pillar: lv5 }); ctx.shake(0.7); ctx.hitstop(0.12);
      ctx.hitTarget(t, ctx.dmg(lv5 ? 900 : 600), { crit: true, posture: 4 });
    });
  });

  // Jugement du bourreau (ultime)
  Q.variant(CLS, 'u_lame', ctx => {
    const { f, fx } = ctx, t = ctx.lockTarget(); if (!t) return;
    const n = (ctx.lv >= 3 ? 16 : 12) + (TR(f, 'bk_u_jug') ? 4 : 0), dur = 0.2 + n * 0.17 + 0.6;
    f.inv = Math.max(f.inv || 0, dur + 0.3); ctx.timeStop(dur); ctx.sfx('ult', { g: 0.8, rate: 0.7 });
    cine(ctx, t.pos, { dur, r: 5.2, h: 2.2, spin: 3.4 });
    orbitAxes(ctx, f, 3, dur, 1.3);
    fx.flash(f.center(), { color: COL, r: 3, life: 0.4, intensity: 8 });
    const start = f.pos.clone();
    for (let i = 0; i < n; i++) ctx.later(0.2 + i * 0.17, () => {
      const a = i * 2.4 + rnd(-0.3, 0.3), R = (t.r || 1) + 1.2, p = t.pos.clone().add(new V3(Math.sin(a) * R, 0, Math.cos(a) * R)); p.y = 0;
      fx.burst(f.center(), { n: 10, color: COL, speed: 6, life: 0.3 }); H.afterimage(ctx, f, COL);
      f.pos.copy(p); f.yaw = Math.atan2(t.pos.x - p.x, t.pos.z - p.z);
      ctx.anim(i % 2 ? 'Dualwield_Melee_Attack_Slice' : 'Dualwield_Melee_Attack_Chop', 2.8);
      axeSlash(ctx, t.pos.clone().setY((t.pos.y || 0) + 1.1), f.yaw, 1.2); ctx.sfx('swing', { rate: 1.3 }); ctx.sfx('hit', { g: 0.8 });
      ctx.hitTarget(t, ctx.dmg(150), { posture: 0.8 });
    });
    ctx.later(0.2 + n * 0.17 + 0.25, () => {
      // exécution : grand saut et double frappe verticale
      f.pos.copy(start).lerp(t.pos, 0.6).setY(0); ctx.confine(); f.yaw = Math.atan2(t.pos.x - f.pos.x, t.pos.z - f.pos.z);
      ctx.anim('2H_Melee_Attack_Chop', 1.4); f.vel.y = 6;
    });
    ctx.later(dur, () => {
      fx.slash(t.pos.clone().setY((t.pos.y || 0) + 1.5), f.yaw, { r: 4.5, arc: 3, tilt: 1.57, color: 0xffffff, life: 0.35 });
      H.impact(ctx, ground(t.pos), COL, 2, { pillar: true }); ctx.shake(1); ctx.hitstop(0.18);
      ctx.hitTarget(t, ctx.dmg(ctx.lv >= 5 ? 2600 : 1800), { crit: true, posture: 6, unblockable: true });
    });
  });
})();
