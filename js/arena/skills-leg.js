/* ===== arena/skills-leg.js : compétences LÉGENDAIRES et ULTRA (voir docs/PLAN-COLOSSES-100H.md §3.2) =====
   Même contrat que skills.js : chaque sort reçoit le contexte du moteur (ctx.auth = ce client applique les dégâts).
   Les définitions (nom, rareté, cd, coût) sont dans data.js ; les classes peuvent les réhabiller via Q.variant.
   Visuels faits sur mesure : maillages dédiés (lances, comètes, chaînes, entonnoir, faille…) + shaders animés (bloom du moteur). */
(function () {
  const BR = window.BR, V3 = THREE.Vector3, SK = BR.ASkills;
  if (!SK || !SK._H) return;
  const H = SK._H, UP = new V3(0, 1, 0);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ground = p => new V3(p.x, 0.05, p.z);
  const C = c => new THREE.Color(c);
  const own = g => { g.userData.own = true; return g; };
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

  /* =====================================================================
     BRIQUES VISUELLES
     ===================================================================== */
  const NOISE = `float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ return n2(p) * 0.55 + n2(p * 2.07) * 0.3 + n2(p * 4.31) * 0.15; }`;
  const VS = 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
  const addMat = (fs, u) => new THREE.ShaderMaterial({ uniforms: Object.assign({ uT: { value: 0 }, uA: { value: 1 } }, u), vertexShader: VS, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  // tourbillon : bandes de vent qui tournent (u autour, v en hauteur)
  const swirlMat = (col, speed) => addMat(NOISE + `uniform vec3 uC; uniform float uT, uA, uS; varying vec2 vUv;
    void main(){ float u = vUv.x, v = vUv.y; float sw = fbm(vec2(u * 7.0 + v * 4.0 - uT * uS, v * 5.0 - uT * 1.7));
      float bands = smoothstep(0.42, 0.88, sw), edge = smoothstep(0.0, 0.12, v) * (1.0 - smoothstep(0.7, 1.0, v));
      vec3 c = mix(uC, vec3(1.0), bands * 0.35) * (0.3 + bands * 1.05); gl_FragColor = vec4(c, (0.02 + bands * 0.5) * edge * uA); }`, { uC: { value: C(col) }, uS: { value: speed || 3 } });
  // couronne de flammes (billboard) : anneau bruité autour d'un disque
  const coronaMat = col => addMat(NOISE + `uniform vec3 uC; uniform float uT, uA; varying vec2 vUv;
    void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.0, a = atan(p.y, p.x);
      float fl = fbm(vec2(a * 3.0 + uT * 0.8, r * 3.0 - uT * 2.5)), rim = smoothstep(0.42, 0.5, r) * (1.0 - smoothstep(0.5, 0.62 + fl * 0.45, r));
      float glow = exp(-abs(r - 0.5) * 9.0) * 0.8; vec3 c = uC * (rim * (1.4 + fl * 2.0) + glow) + vec3(1.0) * pow(rim, 3.0);
      gl_FragColor = vec4(c, (rim + glow * 0.6) * uA); }`, { uC: { value: C(col) } });
  // faille du vide (bande au sol) : cœur noir, bords lumineux qui crépitent ; mélange normal (le noir doit se voir)
  const riftMat = col => new THREE.ShaderMaterial({ uniforms: { uC: { value: C(col) }, uT: { value: 0 }, uA: { value: 0 } }, vertexShader: VS, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6,
    fragmentShader: NOISE + `uniform vec3 uC; uniform float uT, uA; varying vec2 vUv;
      void main(){ float u = vUv.x, d = abs(vUv.y - 0.5) * 2.0; float w = (0.35 + fbm(vec2(u * 18.0, uT * 2.0)) * 0.65) * uA * smoothstep(0.0, 0.06, u) * smoothstep(1.0, 0.94, u);
        float core = smoothstep(w, w * 0.45, d), edge = smoothstep(w + 0.25, w, d) - core;
        vec3 c = mix(uC * 3.0 * (0.7 + fbm(vec2(u * 40.0 - uT * 6.0, d * 9.0))), vec3(0.01, 0.0, 0.03), core); gl_FragColor = vec4(c, max(core, edge * 0.9)); }` });
  // rayon de lumière vertical (cylindre ouvert) : stries qui montent
  const beamMat = col => addMat(NOISE + `uniform vec3 uC; uniform float uT, uA; varying vec2 vUv; varying vec3 vN, vV;
    void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6), st = fbm(vec2(vUv.x * 10.0, vUv.y * 3.0 - uT * 6.0));
      float fade = smoothstep(0.0, 0.05, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y)); vec3 c = mix(uC * 2.0, vec3(2.5), 0.35 + st * 0.5);
      gl_FragColor = vec4(c, (0.25 + f * 0.6 + st * 0.4) * fade * uA); }`, { uC: { value: C(col) } });
  // métal émissif (lances, haches, chaînes)
  const glowMetal = (col, k) => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: C(col), emissiveIntensity: k || 2.4, roughness: 0.25, metalness: 0.7, transparent: true });

  // dôme d'onde de choc : sphère fresnel qui gonfle puis s'efface
  function shockDome(ctx, p, col, R, life) {
    const m = new THREE.Mesh(own(new THREE.SphereGeometry(1, 40, 20)), H.shellMat(col, 2.2, 1));
    m.position.copy(p);
    ctx.fx.add(m, life, (k, o, dt, t) => { o.scale.setScalar(0.3 + R * ease(k)); o.material.uniforms.uTime.value = t; o.material.uniforms.uA.value = (1 - k) * 1.2; });
  }
  // gerbe qui converge vers un point (charge)
  function converge(ctx, p, col, R, n, life) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, e = rnd(-0.4, 1.2), from = p.clone().add(new V3(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R * 0.6 + 0.3, Math.sin(a) * Math.cos(e) * R));
      const v = p.clone().sub(from).multiplyScalar(1 / life);
      ctx.fx.spark(from, v, { color: i % 4 ? col : 0xffffff, life, size: rnd(0.25, 0.6), size1: 0.05 });
    }
  }
  // cercle runique au sol (anneaux + glyphes) qui tourne
  function sigil(ctx, p, col, r, life, spin) {
    const g = new THREE.Group(); g.position.copy(ground(p)).setY(0.13); g.renderOrder = 4;
    const mat = new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(2.2), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const r1 = new THREE.Mesh(own(new THREE.RingGeometry(r * 0.94, r, 64)), mat), r2 = new THREE.Mesh(own(new THREE.RingGeometry(r * 0.6, r * 0.64, 48)), mat);
    r1.rotation.x = r2.rotation.x = -Math.PI / 2; g.add(r1, r2);
    for (let i = 0; i < 8; i++) { const gl = new THREE.Mesh(own(new THREE.PlaneGeometry(r * 0.16, r * 0.28)), mat); const a = i / 8 * 6.283; gl.rotation.x = -Math.PI / 2; gl.rotation.z = -a; gl.position.set(Math.sin(a) * r * 0.79, 0, Math.cos(a) * r * 0.79); g.add(gl); }
    const tri = new THREE.Mesh(own(new THREE.RingGeometry(r * 0.5, r * 0.55, 3)), mat); tri.rotation.x = -Math.PI / 2; g.add(tri);
    ctx.fx.add(g, life, (k, o, dt, t) => { o.rotation.y = t * (spin || 1); const s = Math.min(1, t * 5); o.scale.setScalar(0.4 + 0.6 * s); mat.opacity = Math.min(1, (life - t) * 3) * 0.9; });
    return g;
  }
  // lance d'or (fût + garde + pointe)
  function spearMesh(col, len) {
    const g = new THREE.Group(), m = glowMetal(col, 2.6);
    const shaft = new THREE.Mesh(own(new THREE.CylinderGeometry(0.05 * len, 0.05 * len, len, 6)), m);
    const tip = new THREE.Mesh(own(new THREE.ConeGeometry(0.14 * len, 0.32 * len, 4)), m); tip.position.y = -len * 0.66; tip.rotation.x = Math.PI;
    const guard = new THREE.Mesh(own(new THREE.TorusGeometry(0.12 * len, 0.025 * len, 4, 12)), m); guard.position.y = -len * 0.45; guard.rotation.x = Math.PI / 2;
    const wing = new THREE.Mesh(own(new THREE.ConeGeometry(0.1 * len, 0.25 * len, 3)), m); wing.position.y = len * 0.52;
    g.add(shaft, tip, guard, wing); return g;
  }
  // comète : noyau éblouissant + queue étirée
  function cometMesh(col, s) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(own(new THREE.SphereGeometry(0.45 * s, 16, 12)), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(3) }));
    const tail = new THREE.Mesh(own(new THREE.ConeGeometry(0.42 * s, 4.5 * s, 12, 1, true)), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(1.6), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    tail.position.y = 2.25 * s; g.add(core, tail); return g;
  }
  // chaîne de maillons entre deux points (orientée vers b)
  function chainMesh(col, len) {
    const g = new THREE.Group(), m = glowMetal(col, 1.8), link = own(new THREE.TorusGeometry(0.16, 0.045, 5, 10));
    const n = Math.max(2, Math.round(len / 0.26));
    for (let i = 0; i < n; i++) { const l = new THREE.Mesh(link, m); l.position.z = i * 0.26; l.rotation.z = i % 2 ? Math.PI / 2 : 0; l.scale.set(1, 1.5, 1); g.add(l); }
    link.userData.own = false;   // partagé : libéré une seule fois à la fin (voir onEnd)
    return { g, link, n };
  }
  // cratère brûlant au sol
  const scorch = (ctx, p, col, r, life) => ctx.fx.decal(ground(p), 'ring', { r, inner: 0.25, color: col, dur: 0.15, hold: life, world: false });

  /* =====================================================================
     LÉGENDAIRES
     ===================================================================== */
  // Œil du Cyclone : un entonnoir de vent géant tourne autour de toi et broie tout, puis explose
  SK.l_cyclone = { ai: 'close', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, dur = ctx.lv >= 3 ? 5 : 4, R = 5.5;
    ctx.anim('Spellcast_Raise', 1.4); ctx.sfx('magic', { len: dur, g: 0.7 }); ctx.sfx('charge', { len: 0.8, g: 0.5 });
    // entonnoir : deux couches qui tournent en sens inverse
    const prof = []; for (let i = 0; i <= 12; i++) { const v = i / 12; prof.push(new THREE.Vector2(1.2 + Math.pow(v, 1.6) * (R + 1.5), v * 9)); }
    const funnel = new THREE.Group();
    const L1 = new THREE.Mesh(own(new THREE.LatheGeometry(prof, 48)), swirlMat(c, 3.5)), L2 = new THREE.Mesh(own(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p.x * 0.82, p.y * 0.95)), 48)), swirlMat(c, -2.2));
    L2.material.uniforms.uA.value = 0.5; funnel.add(L1, L2);
    fx.add(funnel, dur + 0.35, (k, o, dt, t) => {
      o.position.copy(f.pos).setY(0); const grow = Math.min(1, t * 3), fade = Math.min(1, (dur + 0.35 - t) * 3);
      o.scale.set(grow, 0.3 + 0.7 * grow, grow); L1.rotation.y += dt * 7; L2.rotation.y -= dt * 4.5;
      L1.material.uniforms.uT.value = t; L2.material.uniforms.uT.value = t; L1.material.uniforms.uA.value = fade * 0.8; L2.material.uniforms.uA.value = fade * 0.35;
    });
    ctx.zone({ pos: f.pos.clone().setY(0), life: dur, iv: 0.2, onTick: z => {
      z.pos.copy(f.pos).setY(0);
      ctx.hitSphere(z.pos.clone().setY(1), R, ctx.dmg(55), { posture: 0.3 });
      // débris aspirés en spirale
      for (let k = 0; k < 10; k++) { const a = Math.random() * 6.283, r = rnd(1.5, R + 1), h = rnd(0, 7); fx.spark(z.pos.clone().add(new V3(Math.cos(a) * r, h, Math.sin(a) * r)), new V3(-Math.sin(a) * 12 - Math.cos(a) * 3, rnd(2, 6), Math.cos(a) * 12 - Math.sin(a) * 3), { color: k % 3 ? c : 0xffffff, life: 0.45, size: rnd(0.3, 0.7), size1: 0.05 }); }
      fx.burst(z.pos.clone().setY(0.2), { n: 3, color: 0x6a6a6a, kind: 'smoke', speed: 6, up: 0.6, life: 0.8, size: 0.8, size1: 2, grav: -1, drag: 1.5, alpha: 0.5 });
    } });
    fx.decal(ground(f.pos), 'ring', { r: R + 0.5, inner: 0.9, color: c, dur: 0.3, hold: dur - 0.3, world: false });
    ctx.later(dur, () => {
      const p = f.center();
      shockDome(ctx, p, c, R + 3, 0.6); H.impact(ctx, p, c, 1.4, { pillar: true }); fx.flash(p, { color: 0xffffff, r: 4, life: 0.35, intensity: 9 });
      for (let i = 0; i < 3; i++) fx.ring(ground(f.pos), { r0: 0.5, r1: R + 3 + i * 2, color: i ? c : 0xffffff, life: 0.45 + i * 0.12, width: 0.3 });
      ctx.hitSphere(p, R + 1.5, ctx.dmg(ctx.lv >= 5 ? 900 : 600), { launch: 12, posture: 3 });
    });
  } };

  // Retour Temporel : un sceau-horloge marque l'instant ; 3 s plus tard le temps se rembobine jusqu'à lui
  SK.l_retour = { ai: 'self', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, mark = f.pos.clone(), hp0 = f.hp, delay = ctx.lv >= 3 ? 3.5 : 3;
    ctx.anim('Spellcast_Raise', 1.8); ctx.sfx('ult', { g: 0.4, rate: 1.6 });
    // horloge au sol : cadran, 12 graduations, deux aiguilles qui tournent à l'envers
    const g = new THREE.Group(); g.position.copy(ground(mark)).setY(0.13);
    const mat = new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(2.4), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const dial = new THREE.Mesh(own(new THREE.RingGeometry(1.9, 2.05, 64)), mat); dial.rotation.x = -Math.PI / 2; g.add(dial);
    for (let i = 0; i < 12; i++) { const tk = new THREE.Mesh(own(new THREE.PlaneGeometry(0.08, i % 3 ? 0.25 : 0.45)), mat); const a = i / 12 * 6.283; tk.rotation.x = -Math.PI / 2; tk.rotation.z = -a; tk.position.set(Math.sin(a) * 1.7, 0, Math.cos(a) * 1.7); g.add(tk); }
    const hand1 = new THREE.Mesh(own(new THREE.PlaneGeometry(0.1, 1.5)), mat), hand2 = new THREE.Mesh(own(new THREE.PlaneGeometry(0.07, 1.05)), mat);
    for (const hd of [hand1, hand2]) { hd.geometry.translate(0, hd === hand1 ? 0.75 : 0.52, 0); hd.rotation.x = -Math.PI / 2; g.add(hd); }
    fx.add(g, delay + 0.2, (k, o, dt, t) => { hand1.rotation.z = t * 4; hand2.rotation.z = t * 0.6; o.scale.setScalar(Math.min(1, t * 6)); mat.opacity = 0.6 + 0.4 * Math.sin(t * 10); });
    fx.pillar(ground(mark), { color: c, r: 0.5, h: 7, life: delay });
    // l'ombre du lanceur reste figée sur la marque
    const ghost = ctx.fighter({ id: 'echo_t', look: f.av.look, kind: 'summon', ghost: '#8fb0ff' });
    if (ghost) { ghost.pos.copy(mark); ghost.yaw = f.yaw; ghost.play('Idle'); }
    ctx.later(delay, () => {
      const from = f.center();
      // le temps se rembobine : traînée d'étincelles qui file jusqu'à la marque
      for (let i = 0; i < 26; i++) { const p = from.clone().lerp(mark.clone().setY(1), i / 26); fx.spark(p, new V3(rnd(-1, 1), rnd(0, 2), rnd(-1, 1)), { color: i % 3 ? c : 0xffffff, life: 0.5, size: 0.5, size1: 0.05 }); }
      fx.burst(from, { n: 40, color: c, speed: 9, life: 0.5 }); ctx.hitSphere(from, 3.5, ctx.dmg(300), {});
      f.pos.copy(mark); ctx.confine(); if (ghost) { try { ghost.dispose(); } catch (e) { /* déjà retiré */ } }
      if (f.alive !== false && f.hp < hp0) ctx.heal(f, (hp0 - f.hp) * (ctx.lv >= 5 ? 1 : 0.7));
      shockDome(ctx, f.center(), c, 6, 0.5); H.impact(ctx, f.center(), c, 1.1);
      fx.flash(f.center(), { color: 0xffffff, r: 3, life: 0.3, intensity: 8 }); ctx.slowmo(0.25);
      ctx.hitSphere(f.center(), 5, ctx.dmg(520), { stun: 0.6, posture: 2 });
    });
  } };

  // Javelots Solaires : des lances d'or apparaissent en couronne dans le ciel, visent, et s'abattent sur la cible
  SK.l_javelots = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, n = ctx.lv >= 3 ? 7 : 5;
    ctx.anim('Spellcast_Shoot', 1.5); ctx.act({ dur: 0.35, face: ctx.face() }); ctx.sfx('magic', { rate: 1.4 });
    const t0 = ctx.lockTarget(), center = (t0 ? t0.pos : ctx.aim).clone();
    // halo solaire au-dessus de la cible
    const halo = new THREE.Mesh(own(new THREE.PlaneGeometry(9, 9)), coronaMat(c)); halo.rotation.x = -Math.PI / 2;
    const life = 0.3 + n * 0.17 + 0.5;
    fx.add(halo, life, (k, o, dt, t) => { o.position.set(center.x, 14, center.z); o.material.uniforms.uT.value = t; o.material.uniforms.uA.value = Math.min(1, t * 4, (life - t) * 3); o.rotation.z = t; });
    for (let i = 0; i < n; i++) {
      const last = i === n - 1, len = last ? 5.5 : 2.6, a = i / n * 6.283, spawn = new V3(center.x + Math.cos(a) * 3.5, 14, center.z + Math.sin(a) * 3.5);
      const sp = spearMesh(last ? 0xfff2b0 : c, len); sp.position.copy(spawn);
      const tAppear = 0.05 * i, tFall = 0.3 + i * 0.17, fallDur = 0.16;
      fx.add(sp, tFall + fallDur + 0.9, (k, o, dt, t) => {
        // la lance suit sa cible jusqu'à l'impact, puis reste plantée
        if (!o.userData.done) o.userData.tgt = t0 && t0.alive !== false ? t0.pos.clone() : (o.userData.tgt || center.clone());
        const tgt = o.userData.tgt;
        if (t < tFall) { // apparition + visée
          const s = Math.min(1, Math.max(0, (t - tAppear) * 6)); o.scale.setScalar(s);
          const dir = tgt.clone().sub(o.position).normalize(); o.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir);
          if (Math.random() < 0.3) fx.spark(o.position.clone(), new V3(0, -1, 0), { color: c, life: 0.3, size: 0.3, size1: 0.02 });
        } else if (t < tFall + fallDur) { // chute
          const kk = (t - tFall) / fallDur; o.position.lerpVectors(spawn, tgt.clone().setY(len * 0.55), kk * kk);
          fx.spark(o.position.clone(), new V3(0, 6, 0), { color: 0xffffff, life: 0.2, size: 0.5, size1: 0.05 });
        } else if (!o.userData.done) { // impact : la lance reste plantée et brille
          o.userData.done = true; const p = ground(tgt);
          H.impact(ctx, p, c, last ? 1.5 : 0.65, { pillar: last, debris: true }); scorch(ctx, p, c, last ? 4 : 1.8, 1.2);
          if (last) { shockDome(ctx, p.clone().setY(1), c, 7, 0.55); fx.flash(p.clone().setY(2), { color: 0xffffff, r: 5, life: 0.4, intensity: 10 }); }
          ctx.hitSphere(p.clone().setY(1), last ? 4.5 : 2.4, ctx.dmg(last ? 700 : 260), { posture: last ? 3 : 0.8 });
        } else { o.children.forEach(ch => { ch.material.opacity = 1 - (t - tFall - fallDur) / 0.9; }); }
      });
    }
  } };

  // Chaînes du Jugement : des sceaux s'ouvrent autour de la cible et en jaillissent des chaînes de lumière
  SK.l_chaines = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, dur = ctx.lv >= 3 ? 2.2 : 1.6;
    ctx.anim('Spellcast_Shoot', 1.6); ctx.act({ dur: 0.3, face: ctx.face() }); ctx.sfx('zap', { g: 0.9, rate: 0.6 });
    const first = ctx.lockTarget(); if (!first) return;
    const tg = [first]; if (ctx.lv >= 5) for (const e of ctx.enemies().sort((a, b) => a.pos.distanceTo(first.pos) - b.pos.distanceTo(first.pos))) { if (tg.length >= 3) break; if (!tg.includes(e)) tg.push(e); }
    for (const t of tg) {
      ctx.hitTarget(t, ctx.dmg(200), { stun: dur, posture: 2 });
      sigil(ctx, t.pos, c, (t.r || 1) + 2.2, dur + 0.4, 0.8);
      for (let k = 0; k < 4; k++) {
        const a = k * 1.571 + 0.4, anchor = ground(t.pos).add(new V3(Math.cos(a) * ((t.r || 1) + 3.5), 0, Math.sin(a) * ((t.r || 1) + 3.5)));
        sigil(ctx, anchor, c, 0.8, dur + 0.4, -2);
        const ch = chainMesh(c, 8);
        fx.add(ch.g, dur + 0.3, (kk, o, dt, tt) => {
          const tip = t.pos.clone().setY((t.pos.y || 0) + 1 + (t.r || 1) * 0.3), d = tip.clone().sub(anchor), L = d.length(), ext = Math.min(1, tt * 6);
          o.position.copy(anchor); o.lookAt(tip); const shake = tt < dur ? 0.04 : 0; o.position.x += rnd(-shake, shake); o.position.y += rnd(-shake, shake);
          o.children.forEach((l, i) => { l.visible = i * 0.26 < L * ext; });
          o.scale.set(1, 1, 1);
        }, false, () => ch.link.dispose());
      }
      ctx.every(dur, 0.25, () => { ctx.hitTarget(t, ctx.dmg(70), {}); fx.spark(t.pos.clone().setY((t.pos.y || 0) + 1), new V3(rnd(-3, 3), rnd(1, 4), rnd(-3, 3)), { color: c, life: 0.4, size: 0.4 }); });
      ctx.later(dur, () => {
        // les chaînes se brisent
        fx.burst(t.pos.clone().setY((t.pos.y || 0) + 1), { n: 60, color: c, speed: 14, life: 0.6, size: 0.35, grav: 14 });
        fx.flash(t.pos, { color: c, r: 2.5, life: 0.3, intensity: 7 }); shockDome(ctx, t.pos.clone().setY(1), c, 4, 0.4);
        ctx.hitTarget(t, ctx.dmg(450), { posture: 2 }); ctx.shake(0.5); ctx.sfx('crit');
      });
    }
  } };

  // Éclipse : un soleil noir à couronne de feu pulse au-dessus de la zone puis s'effondre
  SK.l_eclipse = { ai: 'mid', cast(ctx) {
    const { f, fx, S } = ctx, c = ctx.color, p = ctx.clampAim(22), n = ctx.lv >= 3 ? 8 : 6, R = 6, life = n * 0.45 + 0.6;
    ctx.anim('Spellcast_Raise', 1.4); ctx.sfx('ult', { g: 0.5, rate: 0.7 });
    const g = new THREE.Group();
    const orb = new THREE.Mesh(own(new THREE.SphereGeometry(1, 32, 20)), new THREE.MeshBasicMaterial({ color: 0x020005 }));
    const rim = new THREE.Mesh(own(new THREE.SphereGeometry(1.08, 32, 20)), H.shellMat(c, 3, 1));
    const cor = new THREE.Mesh(own(new THREE.PlaneGeometry(5.5, 5.5)), coronaMat(c));
    g.add(orb, rim, cor);
    // satellites d'ombre en orbite
    const motes = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(own(new THREE.SphereGeometry(0.18, 10, 8)), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(2.5) })); g.add(m); motes.push(m); }
    fx.add(g, life, (k, o, dt, t) => {
      const pulse = 1 + 0.12 * Math.sin(t * 14), out = t > life - 0.4 ? Math.max(0.01, (life - t) / 0.4) : 1;
      o.position.set(p.x, 4.5, p.z); o.scale.setScalar(Math.min(1, t * 3) * 1.6 * pulse * out);
      rim.material.uniforms.uTime.value = t; cor.material.uniforms.uT.value = t; if (S && S.cam) cor.lookAt(S.cam.position);
      motes.forEach((m, i) => { const a = t * 2.5 + i / 6 * 6.283; m.position.set(Math.cos(a) * 2.2, Math.sin(a * 1.3) * 0.6, Math.sin(a) * 2.2); });
    });
    fx.decal(ground(p), 'ring', { r: R, inner: 0.92, color: c, dur: 0.3, hold: life - 0.3, world: false });
    ctx.every(n * 0.45, 0.45, () => {
      fx.ring(ground(p), { r0: R, r1: 0.4, color: c, life: 0.35, width: 0.3 });
      fx.beam && fx.beam(new V3(p.x, 4.5, p.z), ground(p), { color: c, width: 0.5, life: 0.2 });
      const hits = ctx.hitSphere(ground(p).setY(1), R, ctx.dmg(110), { posture: 0.5 });
      if (hits && hits.length) { ctx.heal(f, f.maxHp * 0.012 * Math.min(4, hits.length)); for (const t of hits.slice(0, 4)) if (t && t.pos) fx.bolt(t.pos.clone().setY(1), f.center(), { color: 0x8dffa0, life: 0.2, jitter: 0.6, segs: 8, light: false }); }
    });
    ctx.later(life - 0.2, () => {
      const q = p.clone().setY(2); fx.flash(q, { color: 0xffffff, r: 6, life: 0.45, intensity: 12, bright: 5 });
      shockDome(ctx, q, c, R + 3, 0.6); H.impact(ctx, q, c, 1.6); scorch(ctx, p, c, R, 1.5);
      ctx.hitSphere(ground(p).setY(1), R + 1, ctx.dmg(ctx.lv >= 5 ? 1100 : 700), { posture: 3, launch: 8 });
    });
  } };

  // Pluie de Comètes : des comètes à longue traînée s'abattent en diagonale, une par ennemi proche
  SK.l_cometes = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, n = ctx.lv >= 3 ? 12 : 8;
    ctx.anim('Spellcast_Raise', 1.5); ctx.sfx('fire', { len: 1.2 }); ctx.sfx('magic', { rate: 0.8 });
    const near = ctx.enemies().filter(e => e.pos.distanceTo(f.pos) < 24);
    const skyDir = new V3(rnd(-1, 1), 0, rnd(-1, 1)).normalize();
    for (let i = 0; i < n; i++) ctx.later(0.15 + i * 0.12, () => {
      const t = near.length ? near[i % near.length] : null, p = t ? t.pos.clone() : ctx.aim.clone().add(new V3(rnd(-4, 4), 0, rnd(-4, 4)));
      const from = p.clone().addScaledVector(skyDir, 14).add(new V3(rnd(-2, 2), 24, rnd(-2, 2))), to = ground(p), D = 0.42;
      const cm = cometMesh(i % 3 ? c : 0xffffff, rnd(0.8, 1.2)); cm.position.copy(from);
      const dir = to.clone().sub(from).normalize(); cm.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir);
      fx.decal(to, 'circle', { r: 2.2, color: c, dur: D, noWarn: true });
      fx.add(cm, D, (k, o) => { o.position.lerpVectors(from, to, k); for (let j = 0; j < 2; j++) fx.spark(o.position.clone(), dir.clone().multiplyScalar(-4).add(new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))), { color: j ? c : 0xffffff, life: 0.35, size: rnd(0.3, 0.6), size1: 0.05 }); }, false, () => {
        H.impact(ctx, to, c, 0.8, { debris: true }); scorch(ctx, to, c, 1.8, 1);
        ctx.hitSphere(to.clone().setY(1), 2.6, ctx.dmg(300), { posture: 1, freeze: ctx.lv >= 5 ? 0.5 : 0 });
      });
    });
  } };

  // Jugement de Foudre : un orage se forme, marque chaque ennemi d'un sceau, puis un éclair colossal frappe chacun
  SK.l_jugement = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, R = ctx.lv >= 3 ? 18 : 14;
    ctx.anim('Spellcast_Raise', 1.6); ctx.act({ dur: 0.5, face: ctx.face(), vel: new V3() }); ctx.sfx('zap', { rate: 0.5, g: 0.8 });
    fx.ring(ground(f.pos), { r0: 0.5, r1: R, color: c, life: 0.6, width: 0.3 });
    // nuage d'orage au-dessus de la zone
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R; fx.burst(f.pos.clone().add(new V3(Math.cos(a) * r, 16 + rnd(-1, 1), Math.sin(a) * r)), { n: 2, color: 0x1a1e2a, kind: 'smoke', speed: 1, life: 1.6, size: 3, size1: 6, grav: 0, drag: 2, alpha: 0.8 }); }
    ctx.every(1, 0.12, () => { const a = Math.random() * 6.283, r = Math.random() * R, q = f.pos.clone().add(new V3(Math.cos(a) * r, 16, Math.sin(a) * r)); fx.bolt(q, q.clone().add(new V3(rnd(-4, 4), rnd(-2, 1), rnd(-4, 4))), { color: c, life: 0.12, jitter: 0.8, segs: 6, light: false }); });
    const tg = ctx.enemies().filter(e => e.pos.distanceTo(f.pos) < R);
    for (const t of tg) sigil(ctx, t.pos, c, (t.r || 1) + 1.2, 1.2, 3);
    ctx.later(1, () => tg.forEach((t, i) => ctx.later(i * 0.06, () => {
      const p = t.pos.clone(), top = p.clone().setY(30);
      for (let k = 0; k < 3; k++) H.strike(ctx, top.clone().add(new V3(rnd(-1, 1), 0, rnd(-1, 1))), p, k ? c : 0xffffff, { r: 2, g: k ? 0.3 : 1 });
      const beam = new THREE.Mesh(own(new THREE.CylinderGeometry(1, 1, 30, 20, 1, true)), beamMat(c)); beam.geometry.translate(0, 15, 0);
      fx.add(beam, 0.45, (k, o, dt, tt) => { o.position.copy(ground(p)); o.scale.set(1.6 * (1 - k * 0.6), 1, 1.6 * (1 - k * 0.6)); o.material.uniforms.uT.value = tt; o.material.uniforms.uA.value = 1 - k; });
      fx.flash(p.clone().setY(2), { color: 0xffffff, r: 3, life: 0.25, intensity: 9 }); scorch(ctx, p, c, 2.2, 1);
      fx.burst(ground(p), { n: 30, color: c, speed: 12, life: 0.45, grav: 10 }); ctx.shake(0.25);
      ctx.hitTarget(t, ctx.dmg(ctx.lv >= 5 ? 800 : 560), { stun: 0.5, posture: 2 });
    })));
  } };

  // Lame du Vide : une entaille géante fend l'arène et ouvre une faille noire qui ronge tout ce qui la traverse
  SK.l_vide = { ai: 'mid', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, dir = ctx.dirToAim(), L = 26, yaw = ctx.face();
    ctx.anim(H.slashAnim(f), 1.4); ctx.act({ dur: 0.4, face: yaw, vel: new V3() }); ctx.sfx('charge', { len: 0.3, g: 0.5 });
    ctx.later(0.15, () => {
      const a = f.pos.clone().setY(1), b = a.clone().addScaledVector(dir, L);
      // l'entaille : une rafale d'arcs qui file le long de la ligne
      for (let i = 0; i <= 12; i++) ctx.later(i * 0.018, () => { const p = a.clone().lerp(b, i / 12); fx.slash(p, yaw, { r: 3.4, arc: 1.3, tilt: 1.45, color: i % 2 ? c : 0xffffff, life: 0.32 }); fx.burst(p, { n: 8, color: 0x1a0030, kind: 'smoke', speed: 3, life: 0.8, size: 0.9, size1: 1.8, grav: -1 }); });
      ctx.sfx('crit'); ctx.shake(0.6); ctx.hitstop(0.08); ctx.slowmo(0.2);
      ctx.hitLine(a, b, 2.4, ctx.dmg(ctx.lv >= 5 ? 900 : 650), { posture: 3, unblockable: true });
      // la faille au sol
      const life = ctx.lv >= 3 ? 4 : 3;
      const rift = new THREE.Mesh(own(new THREE.PlaneGeometry(L, 2.4, 1, 1)), riftMat(c)); rift.rotation.x = -Math.PI / 2; rift.rotation.z = Math.atan2(dir.z, dir.x) * -1;
      const mid = a.clone().lerp(b, 0.5); rift.position.set(mid.x, 0.1, mid.z); rift.renderOrder = 4;
      fx.add(rift, life + 0.4, (k, o, dt, t) => { o.material.uniforms.uT.value = t; o.material.uniforms.uA.value = Math.min(1, t * 6) * Math.min(1, (life + 0.4 - t) * 2.5); });
      ctx.zone({ pos: a.clone().setY(0), life, iv: 0.3, onTick: () => {
        ctx.hitLine(a, b, 1.6, ctx.dmg(45), {});
        for (let k = 0; k < 4; k++) { const p = a.clone().lerp(b, Math.random()).setY(0.1); fx.spark(p, new V3(rnd(-0.5, 0.5), rnd(2, 5), rnd(-0.5, 0.5)), { color: k % 2 ? c : 0x1a0030, life: 0.7, size: rnd(0.3, 0.7), size1: 0.05 }); }
      } });
    });
  } };

  /* =====================================================================
     ULTRA (un seul équipable à la fois ; vendus par le Marchand d'Arcanes, jamais dans les coffres)
     ===================================================================== */
  // Supernova : l'énergie de l'arène converge vers toi, une étoile naît dans ta main… et explose
  SK.x_supernova = { ai: 'close', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, R = 16, T0 = 1.1;
    ctx.anim('Spellcast_Raise', 1.0); ctx.act({ dur: T0, face: f.yaw, vel: new V3() }); ctx.sfx('ult', { g: 0.8, rate: 0.8 }); ctx.sfx('charge', { len: T0, g: 0.8 });
    f.inv = Math.max(f.inv || 0, T0 + 0.4);
    if (ctx.cine) ctx.cine({ at: f.pos.clone(), dur: T0 + 0.5, r: 6.5, h: 2.5, spin: 1.2 });
    // l'étoile qui grossit au-dessus de la tête
    const star = new THREE.Group();
    const core = new THREE.Mesh(own(new THREE.SphereGeometry(1, 32, 20)), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(4) }));
    const shell = new THREE.Mesh(own(new THREE.SphereGeometry(1.35, 32, 20)), H.shellMat(c, 2, 1)); star.add(core, shell);
    fx.add(star, T0, (k, o, dt, t) => { o.position.copy(f.center()).add(new V3(0, 1.6, 0)); o.scale.setScalar(0.1 + k * 0.9 + 0.08 * Math.sin(t * 40)); shell.material.uniforms.uTime.value = t; });
    ctx.every(T0, 0.08, i => { converge(ctx, f.center().add(new V3(0, 1.6, 0)), c, 12, 8, 0.45); if (i % 3 === 0) fx.ring(ground(f.pos), { r0: R, r1: 0.5, color: c, life: 0.3, width: 0.2 }); });
    // fissures lumineuses au sol
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, d = new V3(Math.cos(a), 0, Math.sin(a)); fx.beam && fx.beam(ground(f.pos).setY(0.1), ground(f.pos).addScaledVector(d, R * 0.7).setY(0.1), { color: c, width: 0.25, life: T0 + 0.4 }); }
    ctx.later(T0, () => {
      const p = f.center();
      ctx.slowmo(0.4); fx.flash(p, { color: 0xffffff, r: 8, life: 0.6, intensity: 14, bright: 7 });
      shockDome(ctx, p, c, R + 2, 0.8); shockDome(ctx, p, 0xffffff, R * 0.6, 0.45);
      H.impact(ctx, p, c, 2.8, { pillar: true }); ctx.shake(1.3); scorch(ctx, f.pos, c, R * 0.8, 2.5);
      const col = new THREE.Mesh(own(new THREE.CylinderGeometry(1, 1, 40, 24, 1, true)), beamMat(c)); col.geometry.translate(0, 20, 0);
      fx.add(col, 1.1, (k, o, dt, t) => { o.position.copy(ground(f.pos)); o.scale.set(5 * (1 - k * 0.7), 1, 5 * (1 - k * 0.7)); o.material.uniforms.uT.value = t; o.material.uniforms.uA.value = 1 - k; });
      ctx.hitSphere(p, R, ctx.dmg(ctx.lv >= 5 ? 2200 : 1600), { posture: 5, launch: 14, unblockable: true });
      for (let k = 1; k <= 3; k++) ctx.later(k * 0.45, () => { shockDome(ctx, f.center(), c, R * (0.45 + k * 0.17), 0.45); H.impact(ctx, f.center(), c, 1.2 + k * 0.3); ctx.hitSphere(f.center(), R * (0.5 + k * 0.17), ctx.dmg(ctx.lv >= 3 ? 520 : 380), { posture: 1.5 }); });
    });
  } };

  // Fin des Temps (ultime ultra) : le temps se fige, une horloge géante apparaît dans le ciel et déverse ses météores
  SK.ux_findestemps = { ai: 'ult', cast(ctx) {
    const { f, fx } = ctx, c = ctx.color, p = ctx.aim.clone(), n = ctx.lv >= 3 ? 16 : 12, total = 0.4 + n * 0.13 + 1.2;
    ctx.anim('Spellcast_Raise', 1.2); ctx.sfx('ult', { g: 0.9, rate: 0.6 });
    ctx.timeStop(2.2); if (ctx.cine) ctx.cine({ at: p.clone().setY(6), dur: 2.4, r: 13, h: -1.5, spin: 0.8 });
    // l'horloge du ciel : cadran, chiffres-runes, aiguilles qui tournent à rebours
    const clock = new THREE.Group(); clock.position.set(p.x, 22, p.z);
    const mat = new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(1.15), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const disc = new THREE.Mesh(own(new THREE.PlaneGeometry(26, 26)), coronaMat(c)); disc.rotation.x = -Math.PI / 2; clock.add(disc);
    for (const [r0, r1] of [[9.6, 10], [7.2, 7.4], [3, 3.2]]) { const rg = new THREE.Mesh(own(new THREE.RingGeometry(r0, r1, 96)), mat); rg.rotation.x = -Math.PI / 2; clock.add(rg); }
    for (let i = 0; i < 12; i++) { const tk = new THREE.Mesh(own(new THREE.PlaneGeometry(0.35, i % 3 ? 1.1 : 2)), mat); const a = i / 12 * 6.283; tk.rotation.x = -Math.PI / 2; tk.rotation.z = -a; tk.position.set(Math.sin(a) * 8.4, 0, Math.cos(a) * 8.4); clock.add(tk); }
    const hb = new THREE.Mesh(own(new THREE.PlaneGeometry(0.5, 6.5)), mat), hs = new THREE.Mesh(own(new THREE.PlaneGeometry(0.3, 9)), mat);
    hb.geometry.translate(0, 3.25, 0); hs.geometry.translate(0, 4.5, 0); hb.rotation.x = hs.rotation.x = -Math.PI / 2; clock.add(hb, hs);
    fx.add(clock, total, (k, o, dt, t) => {
      const s = Math.min(1, t * 2.5), out = Math.min(1, (total - t) * 2); o.scale.setScalar(s); mat.opacity = out * 0.75; disc.material.uniforms.uT.value = t; disc.material.uniforms.uA.value = out * 0.35;
      hs.rotation.z = -t * 9; hb.rotation.z = -t * 1.4; o.rotation.y = t * 0.15;
    });
    fx.decal(ground(p), 'ring', { r: 11, inner: 0.95, color: c, dur: 0.4, hold: total - 0.4, world: false });
    for (let i = 0; i < n; i++) ctx.later(0.3 + i * 0.13, () => {
      const q = p.clone().add(new V3(rnd(-9, 9), 0, rnd(-9, 9))), from = new V3(p.x + rnd(-6, 6), 21, p.z + rnd(-6, 6)), to = ground(q);
      const cm = cometMesh(i % 2 ? c : 0xffffff, 1.3); cm.position.copy(from); const dir = to.clone().sub(from).normalize(); cm.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir);
      fx.add(cm, 0.32, (k, o) => { o.position.lerpVectors(from, to, k * k); fx.spark(o.position.clone(), dir.clone().multiplyScalar(-5), { color: c, life: 0.3, size: 0.6, size1: 0.05 }); }, false, () => {
        H.impact(ctx, to, c, 0.9, { debris: true }); scorch(ctx, to, c, 2, 1.5);
        ctx.hitSphere(to.clone().setY(1), 3.5, ctx.dmg(260), { posture: 1 });
      });
    });
    ctx.later(0.4 + n * 0.13, () => {
      // le pilier final descend de l'horloge
      const col = new THREE.Mesh(own(new THREE.CylinderGeometry(1, 1, 60, 28, 1, true)), beamMat(c)); col.geometry.translate(0, 30, 0);
      fx.add(col, 1.3, (k, o, dt, t) => { o.position.copy(ground(p)); const w = 8 * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) * 0.8); o.scale.set(w, 1, w); o.material.uniforms.uT.value = t; o.material.uniforms.uA.value = 1 - k * 0.8; });
      fx.flash(p.clone().setY(3), { color: 0xffffff, r: 12, life: 0.7, intensity: 14, bright: 7 });
      shockDome(ctx, p.clone().setY(1), c, 16, 0.9); shockDome(ctx, p.clone().setY(1), 0xffffff, 9, 0.5);
      H.impact(ctx, ground(p), c, 3, { pillar: true }); ctx.shake(1.5); scorch(ctx, p, c, 10, 3);
      ctx.hitSphere(ground(p).setY(2), 12, ctx.dmg(ctx.lv >= 5 ? 3200 : 2400), { posture: 6, launch: 10, unblockable: true });
    });
  } };
})();
