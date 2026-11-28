/* ===== arena/boss4.js : LE COLOSSE ORIGINEL — boss final de la campagne des Sceaux (docs/PLAN-COLOSSES-100H.md §3.1) =====
   Accès : victoire sur le Néant avec les 5 sceaux brisés → portail « Le Cœur du Monde » (asc-run.js), arène agrandie (rayon ~48 m).
   Un titan de pierre blanche et d'or qui flotte, deux mains géantes, une couronne de lumière, un cœur qui s'ouvre.
   Phases : I l'Éveil (mains, ondes, rochers, regard) · II les Lumières (rayons tournants, spirales, gravité, mains jumelles)
            III la Fracture (bord de l'arène en fusion, jugement, cœur exposé) · < 15 % : CATACLYSME ORIGINEL.
   Réseau : comme les autres colosses (l'hôte choisit et diffuse, chaque client rejoue et ne teste que son joueur). */
(function () {
  const BR = window.BR, V3 = THREE.Vector3, AB = BR.ABoss, H = AB.H;
  if (!AB || !H) return;
  const rnd = H.rnd, RED = 0xff3020, GOLD = 0xffd76a, WHITE = 0xfff2d8;
  const fwdOf = yaw => new V3(Math.sin(yaw), 0, Math.cos(yaw)), rightOf = yaw => new V3(-Math.cos(yaw), 0, Math.sin(yaw));

  function originel(S, o) {
    const b = AB.base(S, o, 'originel'), A = b.A, accent = GOLD;
    const R = () => A.arenaR || 46;
    const M = H.mats(b, '#e6ddd0', accent, { dark: '#3a3248', metalCol: '#ffe2a0', metal: 0.7, rough: 0.5 });
    const core = new THREE.MeshStandardMaterial({ color: 0x0a0806, emissive: new THREE.Color(WHITE), emissiveIntensity: 3, roughness: 0.3 }); b.ownMats.push(core);
    b.size = 16; b.postureMax = 220; b.pos.set(0, 0, 14); b.vp.copy(b.pos);
    const mk = (geo, mat, opt) => H.mesh(b, geo, mat, opt);
    const root = new THREE.Group(); b.group.add(root);
    const G = new THREE.Group(); root.add(G);            // le buste (flotte)
    // torse, épaules, ceinture de pierre, côtes d'or autour du cœur
    G.add(mk(H.lumpy(1, 1, 0.12, 401, 3.0, 3.4, 2.2), M.rock, { p: [0, 0, 0] }));
    for (const s of [-1, 1]) { G.add(mk(H.lumpy(1, 1, 0.18, 402 + s, 1.9, 1.6, 1.7), M.rock, { p: [s * 3.6, 2.2, 0] })); G.add(mk(new THREE.ConeGeometry(0.5, 2.4, 5), M.metal, { p: [s * 3.9, 3.9, 0], r: [0, 0, -s * 0.35] })); }
    G.add(mk(new THREE.CylinderGeometry(2.4, 1.6, 2.2, 9, 1, true), M.dark, { p: [0, -3.4, 0] }));
    for (let i = 0; i < 5; i++) G.add(mk(new THREE.TorusGeometry(1.5 + i * 0.05, 0.12, 5, 18, Math.PI), M.metal, { p: [0, 0.9 - i * 0.55, 1.4], r: [0, 0, Math.PI] }));
    const heart = mk(new THREE.IcosahedronGeometry(1.0, 1), core, { p: [0, 0.2, 1.6] }); G.add(heart);
    const shell = new THREE.Group(); shell.position.set(0, 0.2, 1.7); G.add(shell);   // plaques qui s'écartent quand le cœur s'ouvre
    const plates = [-1, 1].map(s => { const m = mk(H.lumpy(1, 1, 0.1, 410 + s, 1.0, 1.6, 0.5), M.rock, { p: [s * 0.62, 0, 0.2] }); shell.add(m); return m; });
    // tête, visage, couronne flottante et halo
    const head = new THREE.Group(); head.position.y = 4.9; G.add(head);
    head.add(mk(H.lumpy(1, 1, 0.1, 420, 1.6, 1.9, 1.5), M.rock));
    const face = AB.faceMesh(b.faces[0], 2.3, accent); face.position.set(0, 0, 1.35); head.add(face); b.faceMeshes.push(face);
    const crown = new THREE.Group(); crown.position.y = 2.6; head.add(crown);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; crown.add(mk(new THREE.ConeGeometry(0.28, 1.6 + (i % 2) * 0.8, 4), M.glow, { p: [Math.sin(a) * 1.6, 0, Math.cos(a) * 1.6], r: [Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2] })); }
    const halo = mk(new THREE.TorusGeometry(3.6, 0.16, 6, 48), M.glow2, { p: [0, 0.6, -1.6], noShadow: true }); head.add(halo);
    // anneaux runiques en orbite autour du buste
    const rings = [0, 1, 2].map(i => { const m = mk(new THREE.TorusGeometry(5.4 + i * 1.1, 0.08, 4, 72), M.glow2, { noShadow: true }); G.add(m); return m; });
    const light = new THREE.PointLight(GOLD, 4, 40, 2); light.position.set(0, 1, 3); G.add(light);
    // les mains géantes (paume de pierre, doigts, gemmes d'or)
    const hands = [-1, 1].map(s => {
      const g = new THREE.Group(); b.group.add(g);
      const palm = new THREE.Group(); g.add(palm);
      palm.add(mk(H.lumpy(1, 1, 0.12, 430 + s, 2.0, 0.75, 2.2), M.rock));
      palm.add(mk(new THREE.CylinderGeometry(1.0, 1.3, 1.6, 7), M.dark, { p: [0, 0, -2.5], r: [Math.PI / 2, 0, 0] }));
      palm.add(mk(new THREE.OctahedronGeometry(0.55, 0), M.glow, { p: [0, 0.75, 0] }));
      const fingers = [];
      for (let f = 0; f < 4; f++) { const fg = new THREE.Group(); fg.position.set((f - 1.5) * 0.95, 0, 2.0); palm.add(fg); fg.add(mk(new THREE.BoxGeometry(0.7, 0.6, 1.8), M.rock, { p: [0, 0, 0.8] })); const j2 = new THREE.Group(); j2.position.z = 1.7; fg.add(j2); j2.add(mk(new THREE.BoxGeometry(0.6, 0.5, 1.5), M.rock, { p: [0, 0, 0.7] })); j2.add(mk(new THREE.ConeGeometry(0.22, 0.6, 4), M.metal, { p: [0, 0, 1.6], r: [Math.PI / 2, 0, 0] })); fingers.push({ fg, j2 }); }
      return { s, g, palm, fingers, pos: new V3(s * 7, 6, 14), vel: new V3(), yaw: 0, pitch: 0.4, curl: 0.3, wantCurl: 0.3, wantPitch: 0.4, override: null, fast: 0, stuck: 0 };
    });
    let hover = 7, coreOpen = 0, cataclysm = false;
    // parties touchables (ordre identique chez tous) : tête, buste, cœur (fermé), main G, main D
    b.parts.push({ obj: head, off: new V3(0, 0, 0.6), r: 2.0 });
    b.parts.push({ obj: G, off: new V3(0, 0.5, 0.6), r: 3.2 });
    const CORE = b.parts.length; b.parts.push({ obj: G, off: new V3(0, 0.2, 1.8), r: 1.4, weak: true, nohit: true });
    const HAND0 = b.parts.length; hands.forEach(h => b.parts.push({ obj: h.palm, off: new V3(0, 0, 0.6), r: 2.4 }));
    b.focus = () => b.partPos(1);
    b.blockers = () => [{ x: b.pos.x, z: b.pos.z, r: 3.4 * b.sc, h: 4 }];
    b.attacks._hunt = null;   // pas de « traque » générique : ses attaques visent déjà tout le monde

    // stades : selon les PV seulement (pas de minuterie : le combat est long et doit le rester)
    b.wantStage = function () { const k = b.hp / b.maxHp; return Math.min(b.maxStage, k < 0.42 ? 3 : k < 0.72 ? 2 : 1); };
    b.onStage = function (s) {
      if (s === 2) { M.glow.emissiveIntensity = 3.4; rings.forEach((r, i) => H.grow(b, r, 0.6 + i * 0.2)); A.later(0.8, () => BR.Arena.banner('LES LUMIÈRES', 'Le Colosse Originel s\'embrase', 2.2, 'gold')); }
      if (s === 3) {
        M.rock.emissive.setHex(0x2a1a06); plates.forEach((m, i) => A.later(1.2 + i * 0.2, () => H.breakOff(b, m, 8)));
        A.later(1.0, () => { BR.Arena.banner('LA FRACTURE', 'Le bord du monde s\'effondre — reste au centre !', 2.6, 'stop'); fracture(); });
      }
    };
    // stade III : le bord de l'arène devient un anneau de lumière brûlante jusqu'à la fin du combat (chez tous les clients)
    function fracture() {
      const r0 = R() - 9, r1 = R() + 4, life = 9999;
      S.fx.decal(new V3(0, 0.05, 0), 'ring', { r: r1, inner: r0 / r1, color: 0xff7a2a, dur: 0.6, hold: life, world: true, noWarn: true });
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; S.fx.pillar(new V3(Math.sin(a) * (r0 + 4), 0, Math.cos(a) * (r0 + 4)), { color: 0xff7a2a, r: 1.2, h: 10, life: 1.2, world: true }); }
      A.shake(1); A.sfx('boom', { g: 1, rate: 0.5, len: 1.4 });
      A.ezone({ pos: new V3(), life, iv: 0.5, onTick: zn => {
        if (b.dead) return;
        A.hurtRing(0, 0, r0, r1, 70, { kb: 9, up: 4, kbFrom: new V3(0, 0, 0) }, zn, 'f' + Math.floor(zn.t * 2));
        if (Math.random() < 0.8) { const a = Math.random() * 6.283, rr = r0 + Math.random() * (r1 - r0 - 4); S.fx.spark(new V3(Math.sin(a) * rr, 0.2, Math.cos(a) * rr), new V3(0, rnd(Math.random, 3, 7), 0), { color: 0xff8a3a, life: 0.8, size: 0.6, world: true }); }
      } });
    }

    const idleHand = (h, t) => { const F = fwdOf(b.yaw), Rr = rightOf(b.yaw); return new V3(b.pos.x, 0, b.pos.z).addScaledVector(Rr, h.s * 7.5 * b.sc).addScaledVector(F, 3.5).setY(5.5 + Math.sin(t * 1.1 + h.s) * 0.6); };
    b.animate = function (dt) {
      const wantH = b.dead ? 2 : b.broken > 0 ? 3.2 : 7 + (b.lift || 0);
      hover += (wantH - hover) * (1 - Math.exp(-dt * 2));
      root.position.set(b.vp.x, 0, b.vp.z); root.rotation.y = b.vy; root.scale.setScalar(b.sc * 1.1);
      G.position.y = hover + Math.sin(b.t * 0.9) * 0.4 + (b.airY || 0); G.rotation.x = Math.sin(b.t * 0.6) * 0.04 + (b.evoT >= 0 ? -0.3 : 0) + (coreOpen > 0 ? -0.2 : 0);
      crown.rotation.y = b.t * 0.6; halo.rotation.z = b.t * 0.3; rings.forEach((r, i) => { r.rotation.x = b.t * (0.4 + i * 0.17) + i; r.rotation.y = b.t * (0.3 - i * 0.11); });
      // le cœur s'ouvre : plaques écartées, cœur qui pulse, partie touchable
      coreOpen = Math.max(0, coreOpen - dt); const op = coreOpen > 0 ? 1 : 0;
      plates.forEach((m, i) => { if (m.parent) m.position.x += ((i ? 1 : -1) * (0.62 + op * 1.1) - m.position.x) * Math.min(1, dt * 6); });
      core.emissiveIntensity = 2.5 + op * 4 + Math.sin(b.t * (op ? 12 : 3)) * (op ? 2 : 0.5); heart.scale.setScalar(1 + op * 0.35 + Math.sin(b.t * 6) * 0.05 * (1 + op));
      b.parts[CORE].nohit = !(coreOpen > 0 || b.broken > 0);
      hands.forEach((h, i) => {
        const want = h.override || idleHand(h, b.t);
        if (b.broken > 0 && !h.override) want.setY(1.4);
        H.springVec(h.pos, h.vel, want, dt, h.override ? (h.fast || 9) * 1.15 : 3.8, h.override ? 0.58 : 0.85);
        h.curl += (h.wantCurl - h.curl) * (1 - Math.exp(-dt * 10)); h.pitch += ((h.override ? h.wantPitch : 0.4 + Math.sin(b.t * 1.7 + i) * 0.1) - h.pitch) * (1 - Math.exp(-dt * 8));
        h.yaw += BR.angDiff(h.yaw, h.yawOverride != null ? h.yawOverride : b.vy) * (1 - Math.exp(-dt * 8));
        h.g.position.copy(h.pos); h.g.rotation.set(0, h.yaw, 0); h.palm.rotation.set(h.pitch, 0, h.s * (h.override ? 0 : 0.2)); h.g.scale.setScalar(b.sc * 1.1);
        h.fingers.forEach((f, k) => { f.fg.rotation.x = h.curl + Math.sin(b.t * 3 + k) * 0.05; f.j2.rotation.x = h.curl * 1.2; });
        b.parts[HAND0 + i].weak = h.stuck > 0 || b.broken > 0;
        if (h.stuck > 0) h.stuck -= dt;
      });
      light.intensity = 3.5 + Math.sin(b.t * 2) * 0.8 + (cataclysm ? 2 : 0);
      if (Math.random() < dt * (4 + b.stage * 4)) S.fx.spark(new V3(b.vp.x + rnd(Math.random, -5, 5), G.position.y + rnd(Math.random, -4, 6), b.vp.z + rnd(Math.random, -5, 5)), new V3(0, rnd(Math.random, 0.5, 2), 0), { color: GOLD, life: 1.6, size: 0.4, size1: 0.05, world: true });
    };
    b.move = function (dt) {
      // il reste près du centre et se tourne vers sa cible (c'est l'arène qui vient à lui)
      const tp = b.targetPos(), want = new V3(tp.x * 0.25, 0, tp.z * 0.25), q = H.clampR(want.x, want.z, 12); want.set(q[0], 0, q[1]);
      const d = want.sub(b.pos).setY(0), L = d.length(); if (L > 0.3) b.pos.addScaledVector(d.normalize(), Math.min(L, 2.6 * b.speed * dt));
      b.faceToward(dt, tp, 1.8);
    };
    b.choose = function () {
      const sg = b.stage, n = b.nPlayers(), ids = A.players().map(p => p.id), k = b.hp / b.maxHp;
      // cataclysme : sous 15 % des PV, au stade III, toutes les 16 s
      if (sg >= 3 && k < 0.15 && b.t - (b.lastCata || -99) > 16) { b.lastCata = b.t; return ['cataclysm', 1.2, { pts: b.rainPts(16 + n * 4, 12), a: +(b.rng() * 6.283).toFixed(2) }]; }
      if (sg >= 3 && b.t - (b.lastCore || -99) > 24) { b.lastCore = b.t; return ['coeur', 1.0, {}]; }
      const L = [['smash', 3, 1.0], ['wave', 2, 1.3], ['rain', 1.8, 1.2, { pts: b.rainPts(8 + n * 3, 9) }], ['gaze', 2.2, 1.2]];
      if (sg >= 2) L.push(['lasers', b.t - (b.lastLas || -99) > 12 ? 2.6 : 0, 1.3, { a: +(b.rng() * 6.283).toFixed(2), d: b.rng() < 0.5 ? -1 : 1 }], ['spiral', 2, 1.3, { a: +(b.rng() * 6.283).toFixed(2) }], ['gravity', b.t - (b.lastGrav || -99) > 15 ? 1.8 : 0, 1.5], ['smash', 1.6, 0.9, null, ['wave', null, 0.4, 1]]);
      if (sg >= 3) L.push(['judgement', b.t - (b.lastJud || -99) > 20 ? 3 : 0, 1.4, { safes: safePts(3) }], ['gaze', 1.5, 1.0, null, ['spiral', () => ({ a: +(b.rng() * 6.283).toFixed(2) }), 0.3, 1]]);
      const x = b.weighted(L);
      if (x[0] === 'lasers') b.lastLas = b.t; if (x[0] === 'gravity') b.lastGrav = b.t; if (x[0] === 'judgement') b.lastJud = b.t;
      return [x[0], x[2], x[3], x[4]];
    };
    function safePts(n) { const out = [], a0 = b.rng() * 6.283; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (b.rng() - 0.5) * 0.5, r = 9 + b.rng() * (R() - 22); out.push(H.pt(Math.sin(a) * r, Math.cos(a) * r)); } return out; }
    const tgOf = id => { const p = A.player(id); return p && p.alive ? p.pos : null; };
    const freeHand = h => { h.override = null; h.yawOverride = null; h.wantCurl = 0.3; h.fast = 0; };

    /* ---------------- PHASE I ---------------- */
    // la main se place au-dessus de sa cible, la suit, se fige… et écrase (deux mains au stade II, trois frappes au stade III)
    b.attacks.smash = (P) => {
      const sg = P.sg || 1, n = sg >= 3 ? 3 : sg >= 2 ? 2 : 1, list = [];
      for (let i = 0; i < n; i++) list.push({ hand: hands[(i + (P.s % 2)) % 2], t0: i * 0.7, track: 1.0, lock: 0.4 });
      A.sfx('magic', { rate: 0.35, g: 0.9 });
      const inst = { dur: (n - 1) * 0.7 + 1.4 + 1.4, main: true,
        update(t, dt) {
          list.forEach((s, i) => {
            const tt = t - s.t0; if (tt < 0) return; const h = s.hand;
            if (!s.c) { const tp = tgOf(P.tg) || new V3(P.tx, 0, P.tz); s.c = tp.clone().setY(0); s.dec = S.fx.decal(s.c, 'circle', { r: 5.5, color: RED, dur: s.track + s.lock }); h.wantCurl = 0; h.wantPitch = 1.5; }
            if (tt < s.track) { const tp = tgOf(P.tg); if (tp) { s.c.x += (tp.x - s.c.x) * Math.min(1, dt * 4); s.c.z += (tp.z - s.c.z) * Math.min(1, dt * 4); const q = H.clampR(s.c.x, s.c.z, R() - 2); s.c.x = q[0]; s.c.z = q[1]; s.dec.set(s.c); } }
            if (tt < s.track + s.lock) { h.override = new V3(s.c.x, 10 + Math.sin(tt * 6) * 0.2, s.c.z); h.fast = 9; h.yawOverride = b.yaw; }
            else if (tt < s.track + s.lock + 0.12) { h.override = new V3(s.c.x, 1.2, s.c.z); h.fast = 40; h.wantCurl = 1; }
            if (tt >= s.track + s.lock + 0.1 && !s.h) { s.h = 1; h.stuck = 1.0; H.blast(b, inst, 'sm' + i, s.c.x, s.c.z, 5.5, 210, GOLD, { g: 1, rate: 0.9, shake: 0.9, light: true, smoke: 0xd8d0c0 }); if (sg >= 2) H.wave(b, s.c.x, s.c.z, { r0: 5.5, rMax: 16, dmg: 90, color: GOLD }); }
            if (tt >= s.track + s.lock + 1.1 && !s.r) { s.r = 1; freeHand(h); }
          });
        }, end() { hands.forEach(freeHand); }, cancel() { this.end(); } };
      return inst;
    };
    // les deux mains se lèvent puis frappent le sol : ondes de choc à sauter (deux au stade II, trois au stade III)
    b.attacks.wave = (P) => {
      const sg = P.sg || 1, n = sg >= 3 ? 3 : sg >= 2 ? 2 : 1;
      A.sfx('roar', { rate: 0.45, g: 0.8 });
      const inst = { dur: 1.2 + n * 0.75 + 0.6, main: true,
        update(t) {
          for (let i = 0; i < n; i++) {
            const t0 = 1.0 + i * 0.75;
            if (t < t0) { hands.forEach(h => { h.override = new V3(b.pos.x + h.s * 5, 12, b.pos.z + 3); h.fast = 7; h.wantCurl = 1; }); }
            else if (t < t0 + 0.15) hands.forEach(h => { h.override = new V3(b.pos.x + h.s * 4, 0.8, b.pos.z + 4); h.fast = 40; });
            if (t >= t0 + 0.1 && !inst['w' + i]) { inst['w' + i] = 1; H.wave(b, b.pos.x, b.pos.z + 4, { r0: 3, rMax: R() + 2, dmg: 140, color: GOLD, kb: 7, up: 6 }); A.shake(0.8); A.sfx('boom', { g: 1, rate: 0.7, len: 1 }); }
          }
        }, end() { hands.forEach(freeHand); }, cancel() { this.end(); } };
      return inst;
    };
    // pluie de fragments d'étoiles sur les joueurs
    b.attacks.rain = (P) => b.rain(P, 2.8, GOLD, (P.pts || []).length, 0xd8d0c0);
    // le regard : un rayon part des yeux vers la cible (un seul au stade I, trois en éventail ensuite)
    b.attacks.gaze = (P) => {
      const sg = P.sg || 1, n = sg >= 2 ? 3 : 1, from = new V3(P.x, 0, P.z), tp = tgOf(P.tg) || new V3(P.tx, 0, P.tz);
      const base = Math.atan2(tp.x - from.x, tp.z - from.z), yaws = []; for (let i = 0; i < n; i++) yaws.push(base + (n > 1 ? (i - 1) * 0.42 : 0));
      const len = R() * 2, decs = yaws.map(y => S.fx.decal(from, 'line', { len, width: 3.2, yaw: y, color: RED, dur: 1.1 }));
      A.sfx('charge', { len: 1.1, g: 0.8 });
      const inst = { dur: 1.9, main: true, update(t) {
        if (t >= 1.1 && !inst.h) { inst.h = 1; yaws.forEach((y, i) => H.strike(b, inst, 'g' + i, from.x, from.z, y, len, 3.2, 190, WHITE, { h: 9 })); A.shake(0.6); }
      } };
      return inst;
    };

    /* ---------------- PHASE II ---------------- */
    // quatre rayons de lumière tournent autour de lui pendant 6 s : il faut courir autour (ou sauter par-dessus… non, c'est trop haut)
    b.attacks.lasers = (P) => {
      const a0 = P.a || 0, dir = P.d || 1, nB = (P.sg || 2) >= 3 ? 5 : 4, len = R() + 6, dur = 7;
      const beams = [];
      for (let i = 0; i < nB; i++) { const m = new THREE.Mesh(S.fx.geo.box, new THREE.MeshBasicMaterial({ color: new THREE.Color(GOLD).multiplyScalar(0.9), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.renderOrder = 6; beams.push(m); S.fx.add(m, dur + 0.3, () => {}, true); }
      A.sfx('charge', { len: 1.2, g: 0.9 });
      const inst = { dur: dur + 0.3, main: true, update(t, dt) {
        const warm = Math.min(1, t / 1.2), on = t > 1.2 && t < dur, spin = t > 1.2 ? (t - 1.2) * 0.42 * dir : 0;
        beams.forEach((m, i) => {
          const y = a0 + i / nB * 6.283 + spin, c = new V3(b.pos.x, 0, b.pos.z), mid = c.clone().addScaledVector(fwdOf(y), len / 2);
          m.position.set(mid.x, 1.3, mid.z); m.rotation.set(0, y, 0); m.scale.set(on ? 1.2 : 0.2, on ? 2.2 : 0.1, len); m.material.opacity = on ? 0.5 : warm * 0.35;
          if (on) A.hurtLine(c.x, c.z, y, len, 1.6, 120, { kb: 8, up: 3, h: 3 }, inst, 'l' + i + '_' + Math.floor(t * 2));
        });
        if (on && Math.random() < dt * 20) S.fx.spark(new V3(b.pos.x, 1.3, b.pos.z), new V3(rnd(Math.random, -6, 6), rnd(Math.random, 0, 4), rnd(Math.random, -6, 6)), { color: WHITE, life: 0.4, size: 0.6, world: true });
      }, end() { beams.forEach(m => { m.visible = false; }); }, cancel() { this.end(); } };
      return inst;
    };
    // spirale : trois bras de projectiles qui tournent (danse entre les balles)
    b.attacks.spiral = (P) => {
      const a0 = P.a || 0, arms = (P.sg || 2) >= 3 ? 4 : 3, dur = 3.2;
      A.sfx('magic', { rate: 0.6, g: 0.9 });
      const inst = { dur: dur + 0.2, main: false, update(t) {
        const k = Math.floor(t / 0.16);
        if (k !== inst.k && t < dur) { inst.k = k; const from = new V3(b.pos.x, 1.4, b.pos.z); for (let i = 0; i < arms; i++) { const a = a0 + i / arms * 6.283 + k * 0.23; A.eproj({ pos: from.clone(), vel: new V3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(13), r: 0.6, dmg: 70, color: GOLD, life: 4.5 }); } }
      } };
      return inst;
    };
    // gravité : il aspire tout vers lui pendant 3 s, puis explose (résiste à l'aspiration, sors du cercle)
    b.attacks.gravity = (P) => {
      const c = new V3(b.pos.x, 0, b.pos.z), dec = S.fx.decal(c, 'circle', { r: 11, color: RED, dur: 3.2 });
      A.sfx('ult', { g: 0.8, rate: 0.5 });
      const inst = { dur: 3.9, main: true, update(t, dt) {
        hands.forEach(h => { h.override = new V3(c.x + h.s * 6, 7, c.z + 2); h.fast = 6; h.wantCurl = 0; });
        const me = A.me();
        if (t < 3.2 && me && me.alive) { const d = c.clone().sub(me.pos).setY(0), L = d.length(); if (L > 1 && L < R() + 4) me.pos.addScaledVector(d.normalize(), Math.min(L - 1, (4.2 + t * 1.2) * dt)); }
        if (Math.random() < dt * 30) { const a = Math.random() * 6.283, r = 6 + Math.random() * 18, p = new V3(c.x + Math.sin(a) * r, 0.4, c.z + Math.cos(a) * r); S.fx.spark(p, c.clone().sub(p).setY(0).multiplyScalar(1.4), { color: GOLD, life: 0.7, size: 0.5, world: true }); }
        if (t >= 3.2 && !inst.h) { inst.h = 1; H.blast(b, inst, 'gv', c.x, c.z, 11, 260, WHITE, { g: 1.2, rate: 0.6, shake: 1.2, light: true }); }
      }, end() { hands.forEach(freeHand); }, cancel() { this.end(); } };
      return inst;
    };

    /* ---------------- PHASE III ---------------- */
    // le jugement : toute l'arène s'illumine, sauf trois cercles sûrs — il faut y courir
    b.attacks.judgement = (P) => {
      const safes = P.safes || [], r = 4.6, cols = safes.map(s => { const c = H.safeColumn(b, 0x7dff9a, r, 4.0); c.set(s[0], s[1]); return c; });
      safes.forEach(s => S.fx.decal({ x: s[0], z: s[1] }, 'circle', { r, color: 0x7dff9a, dur: 3.2, noWarn: true }));
      BR.Arena.banner('JUGEMENT', 'Cours dans un cercle vert !', 2.4, 'stop'); A.sfx('charge', { len: 3, g: 1 });
      const inst = { dur: 4.0, main: true, update(t) {
        hands.forEach(h => { h.override = new V3(b.pos.x + h.s * 4, 14, b.pos.z); h.fast = 5; h.wantCurl = 0; });
        if (t >= 3.2 && !inst.h) {
          inst.h = 1; S.fx.flash(new V3(0, 6, 0), { color: WHITE, r: 30, life: 0.6, intensity: 10 }); A.shake(1.4); A.sfx('boom', { g: 1.2, rate: 0.4, len: 1.6 });
          for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; S.fx.pillar(new V3(Math.sin(a) * 20, 0, Math.cos(a) * 20), { color: WHITE, r: 1.5, h: 30, life: 0.5, world: true }); }
          if (!H.inSafe(A, safes, r)) H.hurtMe(A, 420, { up: 8, unblockable: true }, inst, 'j');
        }
      }, end() { hands.forEach(freeHand); }, cancel() { this.end(); } };
      return inst;
    };
    // le cœur s'ouvre 6 s : il ne frappe plus, son cœur est touchable (critique et dégâts ×1,5)
    b.attacks.coeur = (P) => {
      BR.Arena.banner('LE CŒUR S\'OUVRE', 'Frappe le cœur de lumière !', 2.2, 'gold'); A.sfx('reveal', { g: 1, rate: 0.6 });
      const inst = { dur: 6.2, main: true, update(t) {
        coreOpen = 0.3; hands.forEach(h => { h.override = new V3(b.pos.x + h.s * 8, 4, b.pos.z - 2); h.fast = 4; h.wantCurl = 0.8; });
        if (Math.random() < 0.3) S.fx.spark(b.partPos(CORE), new V3(rnd(Math.random, -3, 3), rnd(Math.random, 1, 4), rnd(Math.random, -3, 3)), { color: WHITE, life: 0.5, size: 0.6, world: true });
      }, end() { coreOpen = 0; hands.forEach(freeHand); }, cancel() { this.end(); } };
      return inst;
    };
    // cataclysme originel : pluie d'étoiles + spirale + ondes, tout en même temps
    b.attacks.cataclysm = (P) => {
      cataclysm = true; BR.Arena.banner('CATACLYSME ORIGINEL', 'Tiens bon !', 2.4, 'stop');
      const rain = b.rain(P, 3, WHITE, (P.pts || []).length, 0xffe2a0), spiral = b.attacks.spiral({ a: P.a, sg: 3 });
      const inst = { dur: 4.4, main: true, update(t, dt) {
        rain.update(t, dt); spiral.update(t, dt);
        if (t >= 1.5 && !inst.w1) { inst.w1 = 1; H.wave(b, b.pos.x, b.pos.z, { r0: 3, rMax: R() + 2, dmg: 120, color: WHITE }); }
        if (t >= 3.0 && !inst.w2) { inst.w2 = 1; H.wave(b, b.pos.x, b.pos.z, { r0: 3, rMax: R() + 2, dmg: 120, color: WHITE }); }
      }, end() { cataclysm = false; }, cancel() { cataclysm = false; } };
      return inst;
    };
    return b;
  }
  AB.register('originel', originel);
})();
