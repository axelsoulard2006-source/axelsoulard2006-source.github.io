/* ===== arena/cls-mutant.js : la classe MUTANT (Ascension) — docs/PLAN-COLOSSES-100H.md §3.3 =====
   Il transforme son corps avec l'ADN des colosses vaincus (bestiaire : D.bes['b_<boss>'] ≥ 1) :
   - BRAS (attaque de base) : poing de pierre, poing de magma (Titan), lames de mante (Chevalier déchu), bras-hydre (Hydre), pattes d'araignée (Arachnide)
   - PEAU (passif) : chair mutante, carapace (Béhémoth), écailles de givre (Sorcière), peau d'orage (Oiseau-tonnerre)
   - ULTRA « Dragon Primordial » (ux_dragon) : réservé au Mutant, éveillé avec 5 ADN de colosses
   Choix sauvegardés dans D.st.mut_arm / D.st.mut_skin (index). Écran « Laboratoire » : asc-lab.
   Verrouillé : briser le sceau du Néant (5e carte). Chargé après cls-berserk.js. */
(function () {
  const BR = window.BR, AR = BR.ARENA, SK = BR.ASkills, Q = BR.Asc, UI = BR.UI, Au = BR.Audio, esc = BR.esc || (s => String(s));
  if (!Q || !Q.CLASSES || !Q.variant || !SK || !SK._H || !window.THREE) return;
  const V3 = THREE.Vector3, H = SK._H, CLS = 'mutant', COL = '#8aff5a';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ground = p => new V3(p.x, 0.05, p.z);
  const T = () => BR.Arena.ascTools();

  /* ---------------- l'arme : à mains nues (les bras mutés font le travail) ---------------- */
  AR.WEAPONS.claws = {
    name: 'Corps muté', tag: 'Mutations · ADN', stats: [4, 3, 3], desc: 'Frappe avec des membres mutés : leur forme dépend de l\'ADN de colosse que tu as greffé.', color: COL,
    models: [], parry: 0.2, crit: 0.08, dashCd: 0.75,
    combo: [
      { a: 'Unarmed_Melee_Attack_Punch_A', sp: 1.6, hit: 0.13, dur: 0.32, dmg: 58, range: 2.6, arc: 110, lunge: 3.5, slash: [0.6, 1] },
      { a: 'Unarmed_Melee_Attack_Punch_B', sp: 1.6, hit: 0.13, dur: 0.32, dmg: 60, range: 2.6, arc: 110, lunge: 3.5, slash: [-0.6, 1] },
      { a: 'Unarmed_Melee_Attack_Kick', sp: 1.4, hit: 0.18, dur: 0.42, dmg: 110, range: 2.9, arc: 100, lunge: 5, slash: [0.2, 1], fin: true },
    ],
    heavy: { a: 'Unarmed_Melee_Attack_Punch_A', sp: 0.9, hit: 0.25, dur: 0.65, dmg: 150, hits: 1, range: 3.4, arc: 120, lunge: 8 },
    air: { dmg: 130, r: 3.2 },
  };

  /* ---------------- mutations ---------------- */
  const ARMS = [
    { id: 'pierre', n: 'Poings de pierre', dna: null, col: '#9a8c7a', d: 'D\'énormes poings de roche : +30 % de dégâts au corps à corps.' },
    { id: 'magma', n: 'Poings de magma', dna: 'titan', col: '#ff5a1a', d: 'Chaque coup brûle la cible : +15 % de dégâts et 2 brûlures de 30.' },
    { id: 'mante', n: 'Lames de mante', dna: 'knight', col: '#f0e6c8', d: 'Des lames d\'os : +10 % de dégâts et 20 % de chances de critique en plus.' },
    { id: 'hydre', n: 'Bras-hydre', dna: 'hydra', col: '#5aff8a', d: 'Toutes les 3 frappes, deux têtes de serpent mordent la cible (2 × 70).' },
    { id: 'arachne', n: 'Pattes d\'araignée', dna: 'spider', col: '#b07aff', d: 'Des pattes dans ton dos frappent avec toi : un coup de 40 en plus à chaque attaque.' },
  ];
  const SKINS = [
    { id: 'chair', n: 'Chair mutante', dna: null, col: '#ff8a9a', d: 'Ta chair se répare : 0,6 % de tes PV par seconde.' },
    { id: 'carapace', n: 'Carapace de béhémoth', dna: 'beast', col: '#c8a070', d: '−20 % de dégâts subis.' },
    { id: 'givre', n: 'Écailles de givre', dna: 'frost', col: '#9adfff', d: '+20 % de PV max.' },
    { id: 'orage', n: 'Peau d\'orage', dna: 'storm', col: '#ffe36b', d: 'Chaque esquive libère un anneau d\'éclairs (140).' },
  ];
  Q.MUT = { ARMS, SKINS };
  const hasDna = (D, b) => !b || (D.bes && (D.bes['b_' + b] || 0) >= 1);
  Q.dnaCount = D => (AR.BOSSES || []).filter(b => (D.bes && D.bes['b_' + b.id] || 0) >= 1).length;
  Q.mutPick = (D, list, key) => { const i = (D.st && D.st[key]) | 0, m = list[i] || list[0]; return hasDna(D, m.dna) ? m : list[0]; };

  /* ---------------- la classe ---------------- */
  Q.CLASSES[CLS] = { id: CLS, n: 'Mutant', weapon: 'claws', col: COL, look: 'Corps muté',
    d: 'Greffe-toi l\'ADN des colosses vaincus : bras de magma, lames de mante, carapace… Avec assez d\'ADN, deviens un dragon.',
    start: ['fente', 'onde', 'bond', 'tourbillon', 'garde'], kit: ['fente', 'onde', 'bond', 'tourbillon'], ult: 'u_lame',
    lockText: 'Brise le sceau du Néant (bats son Seigneur) pour libérer le Mutant.' };
  const prevLock = Q.classLock;
  Q.classLock = cls => {
    if (cls === CLS) { let ok = false; try { ok = !!((Q.data().st || {}).sc_neant); } catch (e) { /* profil pas prêt */ } return ok ? null : Q.CLASSES[CLS].lockText; }
    return prevLock ? prevLock(cls) : null;
  };
  const N = (id, n, d) => Q.setName(CLS, id, n, d);
  N('fente', 'Bond de sauterelle', 'Des pattes de sauterelle te propulsent sur 9 m à travers les ennemis. Invulnérable pendant le saut.');
  N('onde', 'Cri mutant', 'Un hurlement qui déforme l\'air : onde de 6 m qui projette et brise la posture.');
  N('tourbillon', 'Fouets de chair', 'Tes bras s\'allongent en fouets et tournoient autour de toi.');
  N('bond', 'Chute de la bête', 'Tu bondis comme une bête et t\'écrases sur la zone visée.');
  N('u_lame', 'Mue explosive', 'Ta peau se fend et libère une énorme explosion de chair et d\'énergie.');

  /* ---------------- l'ultra du Mutant : Dragon Primordial ---------------- */
  AR.SKILLS.push({ id: 'ux_dragon', name: 'Dragon Primordial', rarity: 'ultra', type: 'ult', only: CLS, icon: 'dragon', color: COL, base: 2600,
    desc: 'Tu te transformes en dragon géant, tu t\'envoles et tu balaies l\'arène d\'un souffle-laser dévastateur qui finit en explosion colossale. Réservé au Mutant : s\'éveille avec 5 ADN de colosses.',
    aw: ['Souffle plus long.', 'Explosion finale ×1,4.'] });
  // déblocage : 5 ADN de colosses (aucun achat possible) ; jamais pour les autres classes
  const isU0 = Q.isUnlocked;
  Q.isUnlocked = (cls, id) => { if (id === 'ux_dragon') { if (cls !== CLS) return false; try { return Q.dnaCount(Q.data()) >= 5; } catch (e) { return false; } } return isU0(cls, id); };
  Q.canUse = (cls, id) => { const s = AR.skill(id); return !s || !s.only || s.only === cls; };

  /* ---------------- effets en course (joueur local) ---------------- */
  const isM = (S, f) => f && S && S.me === f && Q.classOf(f) === CLS;
  let cur = { arm: ARMS[0], skin: SKINS[0] };
  Q.on('stats', (st, M) => {
    if (M.cls !== CLS) return;
    const D = Q.data(); cur = { arm: Q.mutPick(D, ARMS, 'mut_arm'), skin: Q.mutPick(D, SKINS, 'mut_skin') };
    st.maxHp *= 1.05;
    if (cur.skin.id === 'carapace') st.taken *= 0.8;
    if (cur.skin.id === 'givre') st.maxHp *= 1.2;
  });
  const basic = o => o && o.kind === 'basic';
  Q.on('out', (S, f, t, o) => {
    if (!isM(S, f) || !basic(o)) return 1;
    const a = cur.arm.id;
    if (a === 'mante' && Math.random() < 0.2) o.crit = true;
    return a === 'pierre' ? 1.3 : a === 'magma' ? 1.15 : a === 'mante' ? 1.1 : 1;
  });
  Q.on('hit', (S, f, t, dmg, crit, o) => {
    if (!isM(S, f) || !t || !basic(o)) return;
    const L = S.ascL || (S.ascL = {}), a = cur.arm.id, tools = T();
    if (a === 'magma') for (let k = 1; k <= 2; k++) tools.later(k * 0.5, () => { if (S.ended || t.dead) return; tools.applyHit(f, t, 30, { kind: 'boon', color: '#ff7a2a' }, t.pos); S.fx.burst(t.pos.clone().setY((t.pos.y || 0) + 1), { n: 10, color: 0xff6a1a, speed: 4, up: 2, life: 0.5, grav: -2 }); });
    if (a === 'hydre') { L.mHyd = (L.mHyd || 0) + 1; if (L.mHyd >= 3) { L.mHyd = 0; for (let k = 0; k < 2; k++) tools.later(0.12 + k * 0.14, () => { if (S.ended) return; tools.applyHit(f, t, 70, { kind: 'boon', color: '#5aff8a' }, t.pos); S.fx.slash(t.pos.clone().setY((t.pos.y || 0) + 1), Math.random() * 6.28, { r: 1.4, arc: 2.2, color: 0x5aff8a, life: 0.2 }); }); } }
  });
  Q.on('swing', (S, f, st, k) => {
    if (!isM(S, f) || k || cur.arm.id !== 'arachne') return;
    T().later(0.12, () => { if (S.ended) return; T().hitSphere(f, f.pos.clone().add(f.fwd().multiplyScalar(1.6)).setY(1), 2.2, 40, { kind: 'boon', color: '#b07aff' }); });
  });
  Q.on('tick', (S, dt) => { const f = S && S.me; if (!isM(S, f) || !f.alive || cur.skin.id !== 'chair') return; f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.006 * dt); });
  Q.on('dash', (S, f) => {
    if (!isM(S, f) || cur.skin.id !== 'orage') return;
    const c = f.pos.clone().setY(1); S.fx.ring(ground(f.pos), { r0: 0.5, r1: 5, color: 0xffe36b, life: 0.35, width: 0.3 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; S.fx.bolt(c, c.clone().add(new V3(Math.cos(a) * 4, rnd(-0.5, 0.5), Math.sin(a) * 4)), { color: 0xffe36b, life: 0.18, jitter: 0.6, segs: 6, light: false }); }
    T().hitSphere(f, c, 4.5, 140, { kind: 'boon', stun: 0.3, color: '#ffe36b' });
  });

  /* ---------------- les membres mutés, visibles sur le personnage ---------------- */
  const own = g => { g.userData.own = true; return g; };
  function armMesh(id) {
    const g = new THREE.Group(), A = ARMS.find(x => x.id === id) || ARMS[0];
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(A.col), roughness: 0.75, metalness: 0.1, flatShading: true, emissive: new THREE.Color(id === 'magma' ? '#ff3a0a' : id === 'hydre' ? '#0a3a14' : '#000000'), emissiveIntensity: id === 'magma' ? 1.2 : 0.4 });
    if (id === 'pierre' || id === 'magma') { const fist = new THREE.Mesh(own(new THREE.IcosahedronGeometry(0.26, 0)), m); fist.scale.set(1.15, 1, 1.25); g.add(fist); for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(own(new THREE.ConeGeometry(0.06, 0.16, 4)), m); const a = i / 4 * 6.283; k.position.set(Math.cos(a) * 0.2, 0.18, Math.sin(a) * 0.2); g.add(k); } }
    if (id === 'mante') { const b = new THREE.Mesh(own(new THREE.ConeGeometry(0.06, 0.95, 4)), m); b.rotation.x = Math.PI / 2; b.position.z = 0.45; b.scale.set(1, 1, 0.35); g.add(b); }
    if (id === 'hydre') { const hd = new THREE.Mesh(own(new THREE.SphereGeometry(0.17, 10, 8)), m); hd.scale.set(0.9, 0.8, 1.4); hd.position.z = 0.12; g.add(hd); const ey = new THREE.MeshBasicMaterial({ color: 0xffe36b }); for (const s of [-1, 1]) { const e = new THREE.Mesh(own(new THREE.SphereGeometry(0.03, 6, 4)), ey); e.position.set(s * 0.08, 0.07, 0.24); g.add(e); } }
    if (id === 'arachne') { const f2 = new THREE.Mesh(own(new THREE.IcosahedronGeometry(0.14, 0)), m); g.add(f2); }
    g.userData.mut = true; return g;
  }
  function backLegs() {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: new THREE.Color('#3a2a4a'), roughness: 0.6, emissive: new THREE.Color('#2a0a4a'), emissiveIntensity: 0.6, flatShading: true });
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const leg = new THREE.Group(); const a = new THREE.Mesh(own(new THREE.CylinderGeometry(0.035, 0.05, 0.8, 5)), m); a.position.y = 0.4; a.rotation.z = s * 0.4; leg.add(a); const b = new THREE.Mesh(own(new THREE.ConeGeometry(0.04, 0.7, 5)), m); b.position.set(s * 0.32, 0.85, 0); b.rotation.z = -s * 0.9; leg.add(b); leg.position.set(s * 0.12, 1.15 + i * 0.18, -0.18); leg.rotation.y = s * (0.5 + i * 0.5); g.add(leg); }
    g.userData.mut = true; return g;
  }
  function dressMutant(f) {
    if (!f || !f.av) return;
    const av = f.av, clear = o => { if (!o) return; o.children.filter(c => c.userData.mut).forEach(c => { o.remove(c); c.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }); };
    clear(av.handR); clear(av.handL); clear(av.group);
    const id = cur.arm.id, ws = new V3();
    for (const hand of [av.handR, av.handL]) { if (!hand) continue; const m = armMesh(id); hand.getWorldScale(ws); m.scale.multiplyScalar(1 / Math.max(0.001, ws.x)); hand.add(m); }
    if (id === 'arachne') av.group.add(backLegs());
  }
  Q.on('start', (S, f, M) => { if (M && M.cls === CLS && f) { cur = { arm: Q.mutPick(Q.data(), ARMS, 'mut_arm'), skin: Q.mutPick(Q.data(), SKINS, 'mut_skin') }; try { dressMutant(f); } catch (e) { console.warn('mutant', e); } } });

  /* ---------------- Dragon Primordial ---------------- */
  function dragonMesh() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const scale = new THREE.MeshStandardMaterial({ color: new THREE.Color('#1f5a2a'), roughness: 0.55, metalness: 0.2, flatShading: true, emissive: new THREE.Color('#0a2a10'), emissiveIntensity: 0.5 });
    const belly = new THREE.MeshStandardMaterial({ color: new THREE.Color('#c8d870'), roughness: 0.7, flatShading: true });
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(COL).multiplyScalar(2.5) });
    const memb = new THREE.MeshStandardMaterial({ color: new THREE.Color('#2a7a3a'), roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.92, emissive: new THREE.Color('#1a4a10'), emissiveIntensity: 0.4 });
    const mk = (geo, mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(own(geo), mat); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); body.add(m); return m; };
    mk(new THREE.SphereGeometry(1, 16, 12), scale, 0, 0, 0, 1.4, 1.2, 2.6);           // torse
    mk(new THREE.SphereGeometry(1, 12, 10), belly, 0, -0.45, 0.2, 1.05, 0.8, 2.1);      // ventre
    const neck = mk(new THREE.CylinderGeometry(0.45, 0.7, 2.4, 10), scale, 0, 0.9, 2.4); neck.rotation.x = 0.9;
    const head = new THREE.Group(); head.position.set(0, 1.9, 3.5); body.add(head);
    const skull = new THREE.Mesh(own(new THREE.BoxGeometry(1, 0.8, 1.6)), scale); head.add(skull);
    const snout = new THREE.Mesh(own(new THREE.BoxGeometry(0.75, 0.45, 1)), scale); snout.position.set(0, -0.12, 1.1); head.add(snout);
    const jaw = new THREE.Mesh(own(new THREE.BoxGeometry(0.7, 0.18, 1.3)), belly); jaw.position.set(0, -0.48, 0.75); head.add(jaw);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(own(new THREE.ConeGeometry(0.13, 1, 6)), belly); h.position.set(s * 0.35, 0.55, -0.6); h.rotation.x = -1; h.rotation.z = s * 0.3; head.add(h); const e = new THREE.Mesh(own(new THREE.SphereGeometry(0.1, 8, 6)), glow); e.position.set(s * 0.38, 0.15, 0.45); head.add(e); }
    const mouth = new THREE.Object3D(); mouth.position.set(0, -0.25, 1.7); head.add(mouth);
    for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(own(new THREE.ConeGeometry(0.16, 0.6, 5)), glow); sp.position.set(0, 1.1 - i * 0.05, 1.2 - i * 0.75); sp.rotation.x = -0.3; body.add(sp); }
    let tail = body; const segs = [];
    for (let i = 0; i < 6; i++) { const t = new THREE.Group(); t.position.set(0, i ? 0 : -0.1, i ? -0.75 : -2.4); const m = new THREE.Mesh(own(new THREE.ConeGeometry(0.6 - i * 0.08, 1.1, 8)), scale); m.rotation.x = -Math.PI / 2; m.position.z = -0.4; t.add(m); tail.add(t); tail = t; segs.push(t); }
    const wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(s * 1.1, 0.8, 0.6); body.add(w);
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s * 5.5, 1.2); sh.lineTo(s * 4.8, -0.6); sh.lineTo(s * 3.4, -1.6); sh.lineTo(s * 1.8, -1.8); sh.lineTo(0, -0.9); sh.lineTo(0, 0);
      const mm = new THREE.Mesh(own(new THREE.ShapeGeometry(sh)), memb); mm.rotation.x = -Math.PI / 2; w.add(mm);
      const bone = new THREE.Mesh(own(new THREE.CylinderGeometry(0.08, 0.12, 5.6, 6)), scale); bone.rotation.z = Math.PI / 2 - s * 0.22; bone.position.set(s * 2.75, 0.05, -0.55); w.add(bone);
      wings.push({ w, s });
    }
    g.userData = { body, head, mouth, segs, wings, mats: [scale, belly, glow, memb] };
    return g;
  }
  const beamMatD = () => new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color(COL) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uT, uA; uniform vec3 uC; varying vec2 vUv; void main(){ float s = 0.5 + 0.5 * sin(vUv.y * 40.0 - uT * 30.0); float core = pow(1.0 - abs(vUv.x - 0.5) * 2.0, 3.0); vec3 c = mix(uC * 2.0, vec3(2.6), core); gl_FragColor = vec4(c, (0.35 + 0.65 * core) * (0.7 + 0.3 * s) * uA); }' });

  SK.ux_dragon = { ai: 'ult', cast(ctx) {
    const { f, fx } = ctx, c = COL, aim = ctx.aim.clone(), D0 = 0.7, FLY = 1.0, BR0 = D0 + FLY, BREATH = ctx.lv >= 3 ? 3.0 : 2.4, END = BR0 + BREATH, TOT = END + 1.0;
    ctx.anim('Spellcast_Raise', 1.2); ctx.act({ dur: TOT, face: ctx.face(), vel: new V3() }); f.inv = Math.max(f.inv || 0, TOT + 0.3);
    ctx.sfx('roar', { rate: 0.6, g: 0.9 }); ctx.sfx('ult', { g: 0.8, rate: 0.7 });
    if (ctx.cine) ctx.cine({ at: f.pos.clone().setY(3), dur: TOT, r: 13, h: 3, spin: 1.3 });
    // la mue : chair qui éclate, fumée verte
    fx.burst(f.center(), { n: 60, color: 0x2a5a1a, kind: 'smoke', speed: 6, up: 1, life: 1.2, size: 1.2, size1: 3, grav: -1, drag: 1.5, alpha: 0.8 });
    fx.flash(f.center(), { color: c, r: 4, life: 0.4, intensity: 8 });
    const dragon = dragonMesh(), U = dragon.userData, yaw0 = Math.atan2(aim.x - f.pos.x, aim.z - f.pos.z);
    const hideAv = on => { try { if (f.av && f.av.group) f.av.group.visible = !on; } catch (e) { /* rien */ } };
    hideAv(true);
    const beam = new THREE.Mesh(own(new THREE.PlaneGeometry(1.6, 1, 1, 1)), beamMatD()); beam.visible = false; fx.add(beam, TOT, () => {});
    const beamBall = new THREE.Mesh(own(new THREE.SphereGeometry(0.9, 16, 12)), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3) })); beamBall.visible = false; fx.add(beamBall, TOT, () => {});
    const mouthW = new V3(), hitP = new V3();
    fx.add(dragon, TOT, (k, o, dt, t) => {
      // apparition, envol, souffle, puis disparition
      const s = Math.min(1, t / D0) * (t > TOT - 0.5 ? Math.max(0.01, (TOT - t) / 0.5) : 1);
      const fly = Math.min(1, Math.max(0, (t - D0) / FLY));
      o.position.set(f.pos.x, 0.5 + fly * 5 + Math.sin(t * 3) * 0.3, f.pos.z); o.scale.setScalar(s * 1.15);
      const sweep = t > BR0 && t < END ? ((t - BR0) / BREATH - 0.5) * 1.4 : 0;
      o.rotation.y = yaw0 + sweep * 0.6;
      U.body.rotation.x = -0.15 * fly + (t > BR0 && t < END ? 0.35 : 0);
      U.wings.forEach(({ w, s: sd }) => { w.rotation.z = sd * (0.25 + Math.sin(t * (fly < 1 ? 10 : 6)) * 0.55); });
      U.segs.forEach((sg, i) => { sg.rotation.y = Math.sin(t * 3 - i * 0.6) * 0.25; });
      U.head.rotation.x = t > BR0 && t < END ? 0.55 : 0;
      // le souffle-laser : de la gueule jusqu'au sol, balayé de gauche à droite
      const breathing = t > BR0 && t < END;
      beam.visible = beamBall.visible = breathing;
      if (breathing) {
        U.mouth.getWorldPosition(mouthW);
        const dist = 12 + Math.sin(t * 2) * 2, dir = new V3(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y));
        hitP.copy(f.pos).addScaledVector(dir, dist).setY(0.1);
        const mid = mouthW.clone().lerp(hitP, 0.5), len = mouthW.distanceTo(hitP);
        beam.position.copy(mid); beam.scale.set(1.3 + Math.random() * 0.3, len, 1);
        // plan orienté le long du rayon (axe Y = gueule → sol) et tourné face à la caméra
        const up = hitP.clone().sub(mouthW).normalize(), camP = ctx.S && ctx.S.cam ? ctx.S.cam.position : mid.clone().add(new V3(0, 5, 5));
        const zA = camP.clone().sub(mid); zA.addScaledVector(up, -zA.dot(up)).normalize(); const xA = new V3().crossVectors(up, zA);
        beam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, up, zA));
        beam.material.uniforms.uT.value = t; beamBall.position.copy(mouthW); beamBall.scale.setScalar(0.8 + Math.random() * 0.3);
        if (Math.random() < dt * 30) { fx.burst(hitP, { n: 8, color: c, speed: 9, up: 1.5, life: 0.45, grav: 10 }); fx.spark(hitP, new V3(rnd(-3, 3), rnd(3, 7), rnd(-3, 3)), { color: 0xffffff, life: 0.3, size: 0.6 }); }
        if (Math.random() < dt * 12) fx.decal(ground(hitP), 'ring', { r: 2.2, inner: 0.2, color: c, dur: 0.1, hold: 1.5, world: false });
      }
    }, false, () => hideAv(false));
    // apparition : rugissement et onde
    ctx.later(D0, () => { fx.ring(ground(f.pos), { r0: 1, r1: 14, color: c, life: 0.6, width: 0.4 }); ctx.shake(0.6); ctx.sfx('roar', { rate: 0.5, g: 1 }); });
    // dégâts du souffle (le long de la trace au sol)
    ctx.every(BREATH, 0.12, () => { ctx.hitSphere(hitP.clone().setY(1), 3.2, ctx.dmg(130), { posture: 0.8 }); ctx.shake(0.15); });
    ctx.later(BR0, () => ctx.sfx('fire', { len: BREATH, g: 1 }));
    // l'explosion finale là où le souffle s'arrête
    ctx.later(END, () => {
      const p = hitP.clone();
      fx.flash(p.clone().setY(3), { color: 0xffffff, r: 10, life: 0.6, intensity: 14, bright: 7 });
      H.impact(ctx, ground(p), c, 3, { pillar: true }); ctx.shake(1.4); ctx.slowmo(0.35);
      const dome = new THREE.Mesh(own(new THREE.SphereGeometry(1, 40, 20)), H.shellMat(c, 2.2, 1)); dome.position.copy(p);
      fx.add(dome, 0.8, (k, o, dt, t) => { o.scale.setScalar(0.5 + 13 * (1 - Math.pow(1 - k, 3))); o.material.uniforms.uTime.value = t; o.material.uniforms.uA.value = (1 - k) * 1.2; });
      ctx.hitSphere(ground(p).setY(2), 11, ctx.dmg(ctx.lv >= 5 ? 3600 : 2600), { posture: 6, launch: 10, unblockable: true });
    });
  } };

  /* ---------------- LABORATOIRE : choisir ses mutations ---------------- */
  UI.screen('asc-lab', {
    enter(n) {
      BR.curGame = 'arena'; BR.ascMode = true;
      const ICO = (a, b, cc) => BR.Icons.svg(a, b, cc);
      const paint = () => {
        const D = Q.data(), lock = Q.classLock(CLS), dna = Q.dnaCount(D), arm = Q.mutPick(D, ARMS, 'mut_arm'), skin = Q.mutPick(D, SKINS, 'mut_skin');
        const bossN = b => ((AR.BOSSES || []).find(x => x.id === b) || {}).name || b;
        const card = (m, key, i, on) => { const ok = hasDna(D, m.dna); return `<button class="lab-c ${on ? 'on' : ''} ${ok ? '' : 'lock'}" data-k="${key}" data-i="${i}" ${ok ? '' : 'disabled'} style="--mc:${m.col}"><b>${esc(m.n)}</b><p>${esc(m.d)}</p><small>${m.dna ? (ok ? 'ADN : ' + esc(bossN(m.dna)) : ICO('lock', 12) + ' Bats ' + esc(bossN(m.dna))) : 'De base'}</small></button>`; };
        n.innerHTML = `<div class="asc-wheel asc-lab">
          <div class="wh-top"><button class="btn ghost back" data-a="back">${ICO('back', 18)}</button><h2>Laboratoire du Mutant</h2><div class="pts"><b>${dna}</b> / ${(AR.BOSSES || []).length} ADN</div></div>
          ${lock ? `<p class="shp-pitch">${ICO('lock', 14)} ${esc(lock)} Tu peux déjà préparer tes mutations.</p>` : ''}
          <p class="shp-pitch">Chaque colosse vaincu (une fois suffit) te donne son ADN. Greffe-le : tes bras changent ta façon de frapper, ta peau te protège. <b>Avec 5 ADN, le Dragon Primordial s'éveille</b> ${dna >= 5 ? '— <b style="color:#8aff5a">éveillé ! Équipe-le comme ultime chez le Maître d\'armes.</b>' : '(' + dna + '/5).'}</p>
          <div class="shp-sec"><h3>Bras <small>ton attaque de base</small></h3><div class="shp-grid">${ARMS.map((m, i) => card(m, 'mut_arm', i, m === arm)).join('')}</div></div>
          <div class="shp-sec"><h3>Peau <small>ton passif</small></h3><div class="shp-grid">${SKINS.map((m, i) => card(m, 'mut_skin', i, m === skin)).join('')}</div></div>
        </div>`;
      };
      paint();
      n.onclick = e => {
        if (e.target.closest('[data-a=back]')) { Au.ui('back'); UI.show('asc'); return; }
        const b = e.target.closest('[data-k]'); if (!b || b.disabled) return;
        const D = Q.data(); D.st = D.st || {}; D.st[b.dataset.k] = +b.dataset.i; Q.saveData();
        Au.fx('magic', { rate: 1.2, g: 0.6 }); paint();
      };
    },
  });
})();
