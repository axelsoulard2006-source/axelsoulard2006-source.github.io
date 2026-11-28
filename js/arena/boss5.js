/* ===== arena/boss5.js : LE ROI-MARIONNETTISTE — Seigneur de la Citadelle (docs/PLAN-COLOSSES-100H.md §3.1) =====
   Un vieux roi géant flotte au-dessus du trône, au fond de la salle, et manipule des armures vivantes par des fils de lumière.
   On le blesse surtout en COUPANT LES FILS : au-dessus de chaque armure, une barre de contrôle lumineuse (point faible).
   Fil coupé → l'armure s'effondre quelques secondes et le roi encaisse un gros coup.
   Phases : I trois armures (charges, trio, cordes à sauter, chandeliers) · II quatre armures (ballet, liens, pantin)
            III « Dernier acte » : le roi descend dans l'arène, ses mains frappent, les projecteurs.
   Réseau : comme les autres colosses ; les fils coupés passent par extraState / applyExtra. */
(function () {
  const BR = window.BR, V3 = THREE.Vector3, AB = BR.ABoss, H = AB.H;
  if (!AB || !H) return;
  const rnd = H.rnd, RED = 0xff3020, VIOLET = 0xc58aff, GOLD = 0xffd76a;
  const fwdOf = yaw => new V3(Math.sin(yaw), 0, Math.cos(yaw));

  function marionnettiste(S, o) {
    const b = AB.base(S, o, 'marionnettiste'), A = b.A;
    const R = () => A.arenaR || 33;
    const M = H.mats(b, '#4a3a5e', VIOLET, { dark: '#1a1424', metalCol: '#d8b860', metal: 0.8, rough: 0.4 });
    const robe = new THREE.MeshStandardMaterial({ color: new THREE.Color('#5a1a2a').convertSRGBToLinear(), roughness: 0.85, flatShading: true, side: THREE.DoubleSide }); b.ownMats.push(robe);
    const armorM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#d4d8e2').convertSRGBToLinear(), roughness: 0.38, metalness: 0.5, flatShading: true, emissive: new THREE.Color('#3a1a5a'), emissiveIntensity: 0.35 }); b.ownMats.push(armorM);
    const strMat = new THREE.LineBasicMaterial({ color: new THREE.Color(VIOLET).multiplyScalar(2), transparent: true, opacity: 0.85 }); b.ownMats.push(strMat);
    b.size = 14; b.postureMax = 170;
    const mk = (geo, mat, opt) => H.mesh(b, geo, mat, opt);
    const throne = () => new V3(0, 0, R() - 6);
    b.pos.copy(throne()); b.vp.copy(b.pos); b.yaw = Math.PI;
    // ---------- le roi ----------
    const root = new THREE.Group(); b.group.add(root);
    const K = new THREE.Group(); root.add(K);
    K.add(mk(new THREE.ConeGeometry(3.2, 6.5, 10, 1, true), robe, { p: [0, -2.4, 0] }));              // grand manteau
    K.add(mk(H.lumpy(1, 1, 0.08, 501, 2.2, 2.0, 1.5), M.dark, { p: [0, 1.2, 0] }));                  // buste
    K.add(mk(new THREE.TorusGeometry(2.4, 0.35, 6, 20), new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.9 }), { p: [0, 2.15, 0], r: [Math.PI / 2, 0, 0], s: [0.9, 0.9, 0.8] }));   // fraise (col)
    // ===== TÊTE DE CLOWN D'HORREUR (textures peintes, mâchoire, paupières, expressions) =====
    const L = c => new THREE.Color(c).convertSRGBToLinear();
    const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; b.ownMats.push({ dispose: () => t.dispose() }); return t; };
    const frnd = BR.rngFrom(777);
    // peau : blanc sale, craquelée, losanges noirs sur les yeux, coulures, rouge à lèvres étalé jusqu'aux joues (visage centré en u = 0.25)
    const faceTex = canvasTex(1024, 512, (g, W, Hh) => {
      g.fillStyle = '#e4ddcf'; g.fillRect(0, 0, W, Hh);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + frnd() * 60},${80 + frnd() * 50},${70 + frnd() * 40},${0.04 + frnd() * 0.06})`; g.beginPath(); g.arc(frnd() * W, frnd() * Hh, 2 + frnd() * 14, 0, 7); g.fill(); }
      const cx = W * 0.25, cy = Hh * 0.5;
      // losanges noirs étirés sur les yeux + coulures
      for (const s of [-1, 1]) {
        const ex = cx + s * 58, ey = cy - 30;
        g.fillStyle = '#120a0e'; g.beginPath(); g.moveTo(ex, ey - 95); g.lineTo(ex + 34, ey); g.lineTo(ex, ey + 120); g.lineTo(ex - 34, ey); g.closePath(); g.fill();
        g.fillStyle = 'rgba(110,8,16,0.9)'; for (let k = 0; k < 3; k++) { const x = ex + (k - 1) * 12 + s * 6; g.fillRect(x, ey + 30, 4, 70 + frnd() * 70); g.beginPath(); g.arc(x + 2, ey + 100 + frnd() * 60, 5, 0, 7); g.fill(); }
      }
      // sourire peint qui déborde jusqu'aux joues
      g.strokeStyle = '#8a0a18'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 150, cy + 30); g.quadraticCurveTo(cx, cy + 150, cx + 150, cy + 30); g.stroke();
      g.strokeStyle = 'rgba(170,20,30,0.7)'; g.lineWidth = 12; g.beginPath(); g.moveTo(cx - 160, cy + 20); g.quadraticCurveTo(cx - 175, cy - 10, cx - 150, cy - 30); g.moveTo(cx + 160, cy + 20); g.quadraticCurveTo(cx + 175, cy - 10, cx + 150, cy - 30); g.stroke();
      // craquelures
      g.strokeStyle = 'rgba(40,30,30,0.75)'; g.lineWidth = 2;
      for (let i = 0; i < 26; i++) { let x = cx + (frnd() - 0.5) * 360, y = cy + (frnd() - 0.5) * 300; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (frnd() - 0.5) * 40; y += (frnd() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    });
    // craquelures lumineuses (phase III) : texture émissive
    const crackTex = canvasTex(1024, 512, (g, W, Hh) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh); g.strokeStyle = '#ff2a1a'; g.lineWidth = 4; const cx = W * 0.25, cy = Hh * 0.5;
      for (let i = 0; i < 18; i++) { let x = cx + (frnd() - 0.5) * 300, y = cy + (frnd() - 0.5) * 260; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (frnd() - 0.5) * 50; y += (frnd() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
    });
    // œil : jaune maladif, veines rouges, iris sang
    const eyeTex = canvasTex(256, 256, (g, W) => {
      const gr = g.createRadialGradient(W / 2, W / 2, 10, W / 2, W / 2, W / 2); gr.addColorStop(0, '#fff6d8'); gr.addColorStop(0.7, '#e8d890'); gr.addColorStop(1, '#a08a50'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
      g.strokeStyle = 'rgba(190,20,30,0.8)';
      for (let i = 0; i < 22; i++) { const a = frnd() * 6.283; let r = W / 2, x = W / 2 + Math.cos(a) * r, y = W / 2 + Math.sin(a) * r; g.lineWidth = 1 + frnd() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { r -= 14 + frnd() * 10; x = W / 2 + Math.cos(a + (frnd() - 0.5) * 0.4) * r; y = W / 2 + Math.sin(a + (frnd() - 0.5) * 0.4) * r; g.lineTo(x, y); } g.stroke(); }
    });
    const skin = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.75, emissiveMap: crackTex, emissive: L('#ff2a1a'), emissiveIntensity: 0 });
    const flesh = new THREE.MeshStandardMaterial({ color: L('#d8cfc0'), roughness: 0.8 });
    const eyeM = new THREE.MeshStandardMaterial({ map: eyeTex, roughness: 0.15, emissive: L('#ff3020'), emissiveIntensity: 0 });
    const irisM = new THREE.MeshStandardMaterial({ color: L('#b8121a'), roughness: 0.2, emissive: L('#ff2010'), emissiveIntensity: 0.3 });
    const black = new THREE.MeshStandardMaterial({ color: 0x050304, roughness: 0.4 }), socketM = new THREE.MeshBasicMaterial({ color: 0x0a0406 });
    const toothM = new THREE.MeshStandardMaterial({ color: L('#e8dcb0'), roughness: 0.35 }), gumM = new THREE.MeshStandardMaterial({ color: L('#5a0a14'), roughness: 0.5 });
    const throatM = new THREE.MeshBasicMaterial({ color: L('#3a0006') }), lipM = new THREE.MeshStandardMaterial({ color: L('#7a0612'), roughness: 0.3, metalness: 0.1 });
    const noseM = new THREE.MeshStandardMaterial({ color: L('#9a1018'), roughness: 0.6, flatShading: true }), hairM = new THREE.MeshStandardMaterial({ color: L('#b8261a'), roughness: 0.9, flatShading: true });
    const hatA = new THREE.MeshStandardMaterial({ color: L('#3a1a4a'), roughness: 0.9, flatShading: true }), hatB = new THREE.MeshStandardMaterial({ color: L('#8a7030'), roughness: 0.85, flatShading: true });
    const bell = new THREE.MeshStandardMaterial({ color: L('#7a5a2a'), roughness: 0.6, metalness: 0.7 });
    b.ownMats.push(skin, flesh, eyeM, irisM, black, socketM, toothM, gumM, throatM, lipM, noseM, hairM, hatA, hatB, bell);
    // cou (s'allonge au dernier acte) puis la tête
    const neck = new THREE.Group(); neck.position.y = 3.25; K.add(neck);
    const neckMesh = mk(new THREE.CylinderGeometry(0.55, 0.7, 1, 10), flesh, { p: [0, 0.5, 0] }); neck.add(neckMesh);
    const head = new THREE.Group(); head.position.y = 1.55; neck.add(head);
    const skull = mk(new THREE.SphereGeometry(1.6, 40, 30), skin, { s: [1, 1.12, 0.98] }); head.add(skull);
    // orbites creuses, yeux injectés, paupières
    const eyes = [-1, 1].map(s => {
      const e = new THREE.Group(); e.position.set(s * 0.6, 0.42, 1.18); e.rotation.y = s * 0.18; head.add(e);
      e.add(mk(new THREE.CircleGeometry(0.62, 20), socketM, { p: [0, 0, 0.12], s: [1, 1.3, 1] }));
      const ball = mk(new THREE.SphereGeometry(0.5, 24, 18), eyeM, { s: [1, 1.1, 0.75] }); e.add(ball);
      const pupil = new THREE.Group(); e.add(pupil);
      const iris = mk(new THREE.CircleGeometry(0.2, 18), irisM, { p: [0, 0, 0.39] }); pupil.add(iris);
      const dot = mk(new THREE.CircleGeometry(0.07, 12), black, { p: [0, 0, 0.395] }); pupil.add(dot);
      pupil.add(mk(new THREE.CircleGeometry(0.035, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), { p: [0.06, 0.07, 0.4] }));
      // paupière supérieure : demi-coque de peau qui descend pour cligner
      const lid = new THREE.Group(); e.add(lid);
      lid.add(mk(new THREE.SphereGeometry(0.53, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), flesh, { s: [1.02, 1.12, 0.8] }));
      const brow = mk(new THREE.BoxGeometry(0.95, 0.14, 0.18), black, { p: [0, 0.78, 0.2] }); e.add(brow);
      return { s, e, ball, pupil, dot, lid, brow };
    });
    // nez rond craquelé
    head.add(mk(H.lumpy(0.34, 1, 0.12, 530, 1, 0.95, 1), noseM, { p: [0, -0.05, 1.58] }));
    // la bouche : mâchoire articulée, deux rangées de dents pointues, gorge rougeoyante, lèvres
    const mouth = new THREE.Group(); mouth.position.set(0, -0.62, 1.05); head.add(mouth);
    const throat = mk(new THREE.SphereGeometry(0.62, 18, 12), throatM, { s: [1.45, 0.55, 0.5], p: [0, -0.05, 0.1] }); mouth.add(throat);
    const upper = new THREE.Group(); mouth.add(upper);
    upper.add(mk(new THREE.TorusGeometry(0.88, 0.11, 6, 24, Math.PI), lipM, { r: [0, 0, 0], s: [1.15, 0.55, 1], p: [0, 0.02, 0.18] }));
    for (let i = 0; i < 13; i++) { const a = Math.PI * (0.1 + 0.8 * i / 12), x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.32 + 0.12; upper.add(mk(new THREE.ConeGeometry(0.075 + (i % 3 === 1 ? 0.03 : 0), 0.26 + (i % 4 === 0 ? 0.14 : 0), 5), toothM, { p: [x, -0.08, z], r: [Math.PI, 0, (x) * -0.1] })); }
    const jaw = new THREE.Group(); jaw.position.set(0, 0.02, -0.25); mouth.add(jaw);       // charnière de la mâchoire
    jaw.add(mk(new THREE.SphereGeometry(0.95, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), flesh, { s: [1.2, 0.7, 1], p: [0, -0.05, 0.28] }));
    jaw.add(mk(new THREE.TorusGeometry(0.85, 0.1, 6, 24, Math.PI), lipM, { r: [0, 0, Math.PI], s: [1.12, 0.5, 1], p: [0, -0.06, 0.43] }));
    for (let i = 0; i < 12; i++) { const a = Math.PI * (0.12 + 0.76 * i / 11), x = Math.cos(a) * 0.9, z = Math.sin(a) * 0.3 + 0.36; jaw.add(mk(new THREE.ConeGeometry(0.07 + (i % 3 === 0 ? 0.03 : 0), 0.24 + (i % 5 === 2 ? 0.12 : 0), 5), toothM, { p: [x, 0.02, z] })); }
    jaw.add(mk(new THREE.BoxGeometry(1.6, 0.08, 0.5), gumM, { p: [0, -0.04, 0.3] }));
    const mouthGlow = new THREE.PointLight(0xff2010, 0, 6, 2); mouthGlow.position.set(0, -0.1, 0.4); mouth.add(mouthGlow);
    // cheveux roux en touffes ébouriffées
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) head.add(mk(H.lumpy(0.42, 0, 0.5, 540 + i + (s > 0 ? 20 : 0), 1, 1, 1), hairM, { p: [s * (1.35 + frnd() * 0.45), 0.2 + (i - 4) * 0.16 + frnd() * 0.2, -0.25 - frnd() * 0.6] }));
    // chapeau de bouffon déchiré, grelots rouillés (crown = le chapeau)
    const crown = new THREE.Group(); crown.position.y = 1.35; head.add(crown);
    crown.add(mk(new THREE.CylinderGeometry(1.48, 1.58, 0.5, 18), hatB));
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; crown.add(mk(new THREE.ConeGeometry(0.16, 0.42, 3), hatB, { p: [Math.sin(a) * 1.55, -0.38, Math.cos(a) * 1.55], r: [Math.PI, 0, 0] })); }   // franges déchirées
    const horns = [-1, 0, 1].map((s, i) => {
      const h = new THREE.Group(); h.position.set(s * 0.8, 0.2, s ? 0 : -0.25); h.rotation.z = -s * 0.95; h.rotation.x = s ? 0 : -0.55; crown.add(h);
      let par = h; const segs = [];
      for (let k = 0; k < 5; k++) { const sg = new THREE.Group(); sg.position.y = k ? 0.5 : 0; par.add(sg); sg.add(mk(new THREE.CylinderGeometry(0.4 - k * 0.075, 0.48 - k * 0.075, 0.58, 9), (i + k) % 2 ? hatA : hatB, { p: [0, 0.29, 0] })); par = sg; segs.push(sg); }
      const tip = mk(new THREE.SphereGeometry(0.19, 10, 8), bell, { p: [0, 0.62, 0] }); par.add(tip);
      return { segs, s };
    });
    // ===== le rire synthétisé (pas de fichier son : WebAudio) =====
    const laughSound = (pitch, n) => {
      const ctx = BR.Audio && BR.Audio.ctx && BR.Audio.ctx(), bus = BR.Audio && BR.Audio.bus && BR.Audio.bus(); if (!ctx || !bus) return;
      const t0 = ctx.currentTime + 0.02; n = n || 7;
      for (let i = 0; i < n; i++) {
        const st = t0 + i * (0.13 + Math.random() * 0.03), f0 = (pitch || 1) * (230 - i * 9 + Math.random() * 30);
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), bp = ctx.createBiquadFilter(), bp2 = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(f0 * 1.25, st); o.frequency.exponentialRampToValueAtTime(f0 * 0.8, st + 0.11); o2.frequency.setValueAtTime(f0 * 0.5, st);
        bp.type = 'bandpass'; bp.frequency.value = 750 + Math.random() * 120; bp.Q.value = 5; bp2.type = 'bandpass'; bp2.frequency.value = 1500; bp2.Q.value = 7;
        g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.22, st + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.12);
        o.connect(bp); o.connect(bp2); o2.connect(bp); bp.connect(g); bp2.connect(g); g.connect(bus);
        o.start(st); o2.start(st); o.stop(st + 0.14); o2.stop(st + 0.14);
      }
    };
    // ===== moteur d'expressions =====
    const face = { mouth: 0, wantMouth: 0.05, brow: 0, wantBrow: 0.2, tilt: 0, wantTilt: 0, turn: 0, blinkT: 2, blink: 0, wide: 0, mood: null, moodT: 0, jerkT: 2.5, jerk: new V3(), spin: 0, glow: 0, neckK: 0 };
    face.set = (m, dur) => {
      face.mood = m; face.moodT = dur || 1.4;
      if (m === 'laugh') laughSound(1, 8);
      if (m === 'scream') { A.sfx('roar', { rate: 1.6, g: 0.5 }); }
      if (m === 'snarl') { laughSound(0.6, 3); }
    };
    const light = new THREE.PointLight(VIOLET, 3, 30, 2); light.position.set(0, 2, 2); K.add(light);
    // les mains (longs doigts d'où partent les fils)
    const hands = [-1, 1].map(s => {
      const g = new THREE.Group(); K.add(g); g.position.set(s * 4.2, 1.2, 1.6);
      g.add(mk(H.lumpy(1, 1, 0.1, 510 + s, 0.9, 0.35, 1.0), M.rock));
      const tips = [];
      for (let f = 0; f < 4; f++) { const fg = mk(new THREE.CylinderGeometry(0.09, 0.06, 1.5, 5), M.rock, { p: [(f - 1.5) * 0.35, -0.1, 1.2], r: [Math.PI / 2 + 0.3, 0, 0] }); g.add(fg); const tip = new THREE.Object3D(); tip.position.set((f - 1.5) * 0.35, -0.3, 1.9); g.add(tip); tips.push(tip); }
      return { s, g, tips };
    });
    // ---------- les marionnettes (armures vivantes) ----------
    const homes = [[-9, 2], [9, 2], [0, -9], [0, 10]];
    const pups = homes.map((hm, i) => {
      const g = new THREE.Group(); b.group.add(g);
      const body = new THREE.Group(); g.add(body);
      body.add(mk(new THREE.BoxGeometry(1.3, 1.6, 0.8), armorM, { p: [0, 2.1, 0] }));
      body.add(mk(new THREE.BoxGeometry(1.0, 0.5, 0.7), M.dark, { p: [0, 1.15, 0] }));
      const helm = mk(new THREE.CylinderGeometry(0.42, 0.48, 0.75, 8), armorM, { p: [0, 3.25, 0] }); body.add(helm);
      body.add(mk(new THREE.BoxGeometry(0.5, 0.08, 0.1), M.glow, { p: [0, 3.25, 0.45] }));
      const legs = [-1, 1].map(s => { const l = mk(new THREE.BoxGeometry(0.4, 1.1, 0.45), armorM, { p: [s * 0.35, 0.55, 0] }); body.add(l); return l; });
      const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.85, 2.7, 0); body.add(a); a.add(mk(new THREE.BoxGeometry(0.35, 1.2, 0.35), armorM, { p: [0, -0.55, 0] })); return a; });
      const sword = mk(new THREE.BoxGeometry(0.14, 2.4, 0.06), M.metal, { p: [0, -1.6, 0.5], r: [Math.PI / 2.6, 0, 0] }); arms[1].add(sword);
      // la barre de contrôle (point faible) et les fils
      const knot = new THREE.Group(); b.group.add(knot);
      knot.add(mk(new THREE.BoxGeometry(2.0, 0.16, 0.16), M.glow)); knot.add(mk(new THREE.BoxGeometry(0.16, 0.16, 1.4), M.glow));
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 2 * 3), 3)); b.ownGeos.push(geo);
      const lines = new THREE.LineSegments(geo, strMat); lines.frustumCulled = false; b.group.add(lines);
      return { i, home: new V3(hm[0], 0, hm[1]), pos: new V3(hm[0], 0, hm[1]), want: null, yaw: 0, hop: 0, swing: 0, down: 0, active: i < 3, str: 0, g, body, legs, arms, knot, lines, geo };
    });
    const STR = () => b.maxHp * 0.035;                       // « PV » d'un fil
    pups.forEach(p => { p.str = STR(); });
    // parties touchables : tête, buste, puis les 4 barres de contrôle (points faibles)
    const HEAD = b.parts.length; b.parts.push({ obj: head, off: new V3(0, 0, 0.5), r: 1.9 });
    b.parts.push({ obj: K, off: new V3(0, 1.2, 0.6), r: 2.6 });
    const KNOT0 = b.parts.length; pups.forEach(p => b.parts.push({ obj: p.knot, off: new V3(0, 0, 0), r: 1.5, weak: true }));
    b.focus = () => b.partPos(1);
    b.blockers = () => [{ x: b.pos.x, z: b.pos.z, r: 3.0 * b.sc, h: 3 }];
    b.attacks._hunt = null;

    // ---------- fils coupés ----------
    const cutFx = p => {
      const c = p.knot.position.clone(); S.fx.burst(c, { n: 50, color: VIOLET, speed: 12, life: 0.7, world: true }); S.fx.flash(c, { color: VIOLET, r: 3, life: 0.3, intensity: 7 });
      A.sfx('break', { g: 0.9 }); A.shake(0.5); face.set('snarl', 1.6); BR.Arena.banner('FIL COUPÉ !', 'L\'armure s\'effondre — le roi vacille', 1.4, 'gold');
    };
    const dmg0 = b.damage;
    b.damage = function (i, dmg, posture, src, opt) {
      if (i >= KNOT0 && i < KNOT0 + pups.length) {
        const p = pups[i - KNOT0];
        if (!p.active || p.down > 0) return dmg0.call(b, 1, dmg * 0.3, posture, src, opt);
        p.str -= dmg;
        if (p.str <= 0) { p.str = STR(); p.down = 7; cutFx(p); dmg0.call(b, HEAD, b.maxHp * 0.03, 40, src, opt); }
        return dmg0.call(b, i, dmg, (posture || 0) * 1.6, src, opt);
      }
      if (b.stage < 3) dmg *= 0.55;    // le roi lui-même, loin sur son trône, se protège : il faut couper les fils
      return dmg0.call(b, i, dmg, posture, src, opt);
    };
    b.extraState = () => pups.map(p => Math.round(p.down * 10) / 10);
    b.applyExtra = ex => { if (!Array.isArray(ex)) return; pups.forEach((p, i) => { const v = +ex[i] || 0; if (p.down <= 0 && v > 0.5) cutFx(p); p.down = v; }); };

    // ---------- phases ----------
    b.wantStage = function () { const k = b.hp / b.maxHp; return Math.min(b.maxStage, k < 0.35 ? 3 : k < 0.7 ? 2 : 1); };
    b.onStage = function (s) {
      if (s === 2) { pups[3].active = true; A.later(0.8, () => BR.Arena.banner('LE BALLET', 'Une quatrième armure entre en scène', 2, 'gold')); }
      if (s === 3) { A.later(0.8, () => BR.Arena.banner('DERNIER ACTE', 'Le roi descend dans l\'arène', 2.4, 'stop')); M.glow.emissiveIntensity = 3.6; }
    };

    // ---------- animation ----------
    const tmp = new V3();
    b.animate = function (dt) {
      const descend = b.stage >= 3 && !b.dead;
      root.position.set(b.vp.x, 0, b.vp.z); root.rotation.y = b.vy; root.scale.setScalar(b.sc * 0.8);   // la salle du trône a un plafond (~11 m)
      K.position.y = (descend ? 4.6 : 5.4) + Math.sin(b.t * 0.8) * 0.3 + (b.airY || 0) - (b.broken > 0 ? 2 : 0);
      // ===== visage : humeurs, clignements, tics, regard =====
      const F = face, lastAct = b.stage >= 3;
      F.moodT = Math.max(0, F.moodT - dt); if (F.moodT <= 0) F.mood = null;
      const m = F.mood;
      // cibles selon l'humeur
      let wm = lastAct ? 0.18 : 0.06, wb = 0.15, wTilt = Math.sin(b.t * 0.45) * 0.22, wide = 0;
      if (m === 'laugh') { wm = 0.35 + Math.abs(Math.sin(b.t * 22)) * 0.55; wb = 0.6; wTilt = Math.sin(b.t * 9) * 0.25; }
      else if (m === 'scream') { wm = 1.25; wb = 1; wide = 1; wTilt = 0; }
      else if (m === 'stare') { wm = 0.02; wb = -0.6; wTilt = 1.35; wide = 0.6; }
      else if (m === 'snarl') { wm = 0.32; wb = -1; wTilt = (Math.random() - 0.5) * 0.3; }
      if (b.dead) { wm = 0.9; wTilt = 0.9; }
      F.mouth += (wm - F.mouth) * Math.min(1, dt * (m === 'laugh' ? 30 : 9)); F.brow += (wb - F.brow) * Math.min(1, dt * 8); F.wide += (wide - F.wide) * Math.min(1, dt * 8);
      F.tilt += (wTilt - F.tilt) * Math.min(1, dt * (m === 'stare' ? 1.6 : 5));
      // tics : la tête claque brusquement de côté puis revient (plus souvent au dernier acte)
      F.jerkT -= dt; if (F.jerkT <= 0 && !m) { F.jerkT = (lastAct ? 0.8 : 1.8) + Math.random() * 2.5; F.jerk.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.7); if (Math.random() < 0.5) A.sfx('break', { g: 0.12, rate: 2.2 }); }
      F.jerk.multiplyScalar(Math.exp(-dt * 9));
      // au dernier acte : la tête fait parfois un tour complet (« exorciste »)
      if (lastAct && !m && F.spin <= 0 && Math.random() < dt * 0.06) { F.spin = 1; laughSound(0.75, 5); }
      const spinA = F.spin > 0 ? (1 - F.spin) * Math.PI * 2 : 0; if (F.spin > 0) F.spin = Math.max(0, F.spin - dt * 0.9);
      head.rotation.set(F.jerk.x - F.mouth * 0.12, Math.sin(b.t * 0.5) * 0.2 + F.jerk.y + spinA, F.tilt + F.jerk.z);
      // cou qui s'allonge et ondule au dernier acte
      F.neckK += ((lastAct ? 1 : 0) - F.neckK) * Math.min(1, dt * 0.8);
      neckMesh.scale.y = 1 + F.neckK * 2.6; neckMesh.position.y = 0.5 * neckMesh.scale.y; head.position.y = 1.55 + F.neckK * 2.6;
      neck.rotation.z = Math.sin(b.t * 1.3) * 0.18 * F.neckK; neck.rotation.x = Math.sin(b.t * 0.9) * 0.12 * F.neckK + (m === 'scream' ? 0.35 : 0);
      // mâchoire et lèvres
      jaw.rotation.x = F.mouth * 0.95; throat.scale.set(1.45, 0.55 + F.mouth * 1.3, 0.5); upper.position.y = F.mouth * 0.08;
      F.glow += (((lastAct ? 1 : 0) + (m === 'scream' || m === 'snarl' ? 1 : 0)) - F.glow) * Math.min(1, dt * 4);
      mouthGlow.intensity = 0.6 + F.mouth * 3 + F.glow * 2;
      skin.emissiveIntensity = F.neckK * (0.8 + Math.sin(b.t * 5) * 0.4);
      // yeux : clignements rapides, regard qui suit la cible avec des saccades, pupilles qui rétrécissent quand il s'énerve
      F.blinkT -= dt; if (F.blinkT <= 0) { F.blinkT = 1.5 + Math.random() * 4; F.blink = 1; }
      F.blink = Math.max(0, F.blink - dt * 7);
      const closed = F.blink > 0 ? Math.sin(F.blink * Math.PI) : 0;
      const tp = b.targetPos();
      eyes.forEach((E, i) => {
        const lp = E.e.worldToLocal(new V3(tp.x, 1.5, tp.z)); lp.z = Math.max(0.5, lp.z); lp.normalize();
        const twitch = Math.random() < dt * 3 ? (Math.random() - 0.5) * 0.12 : 0;
        E.pupil.position.set(lp.x * 0.22 + twitch, lp.y * 0.22, 0);
        const k = 1 - F.wide * 0.45 - F.glow * 0.25; E.dot.scale.setScalar(Math.max(0.35, k)); E.pupil.scale.setScalar(1 + F.wide * 0.1);
        E.ball.scale.set(1 + F.wide * 0.18, 1.1 + F.wide * 0.25, 0.75);
        // paupière : descend pour cligner, mi-close quand il grogne, relevée quand il hurle
        const lidOpen = m === 'snarl' ? 0.55 : m === 'scream' || m === 'stare' ? -0.25 : 0.15;
        E.lid.rotation.x = -0.25 + lidOpen * 0.6 + closed * 1.55; E.lid.visible = closed > 0.05 || lidOpen > 0.1;
        E.brow.rotation.z = E.s * (-F.brow * 0.45); E.brow.position.y = 0.78 + F.brow * 0.12;
        eyeM.emissiveIntensity = F.glow * 1.6; irisM.emissiveIntensity = 0.3 + F.glow * 2.5;
      });
      // bave au dernier acte
      if (lastAct && Math.random() < dt * 4) S.fx.spark(mouth.localToWorld(new V3((Math.random() - 0.5) * 0.8, -0.3, 0.5)), new V3(0, -3, 0), { color: 0x9a1018, life: 0.8, size: 0.25, size1: 0.05, grav: 10, world: true });
      // cornes du chapeau qui ballottent
      horns.forEach((h, i) => h.segs.forEach((sg, k) => { if (!k) return; sg.rotation.z = -h.s * 0.34 + Math.sin(b.t * 3 + i * 1.7 + k) * 0.14 + (m === 'laugh' ? Math.sin(b.t * 20 + k) * 0.12 : 0); sg.rotation.x = (h.s ? 0 : -0.3) + Math.sin(b.t * 2.4 + i * 2 + k) * 0.1; }));
      hands.forEach((h, k) => { h.g.position.y = 1.2 + Math.sin(b.t * 2.2 + k * 2) * 0.35 + (h.lift || 0); h.g.rotation.x = Math.sin(b.t * 1.7 + k) * 0.25 - (h.pull || 0); });
      light.intensity = 2.6 + Math.sin(b.t * 2) * 0.6;
      pups.forEach((p, idx) => {
        p.down = Math.max(0, p.down - dt);
        const show = p.active || p.down > 0; p.g.visible = p.knot.visible = p.lines.visible = p.active;
        if (!show) return;
        // position : cible imposée par une attaque, sinon retour à la place
        const tgt = p.want || p.home; tmp.copy(tgt).sub(p.pos).setY(0); const L = tmp.length();
        if (p.down <= 0 && L > 0.05) { const sp = p.want ? (p.fast || 9) : 5; p.pos.addScaledVector(tmp.normalize(), Math.min(L, sp * dt)); p.yaw += BR.angDiff(p.yaw, Math.atan2(tmp.x, tmp.z)) * Math.min(1, dt * 8); }
        else if (p.down <= 0) { const tp = b.targetPos(); p.yaw += BR.angDiff(p.yaw, Math.atan2(tp.x - p.pos.x, tp.z - p.pos.z)) * Math.min(1, dt * 3); }
        const fallen = p.down > 0, bob = fallen ? 0 : Math.abs(Math.sin(b.t * 6 + idx)) * 0.15;
        p.g.position.set(p.pos.x, (p.hop || 0) + bob, p.pos.z); p.g.rotation.y = p.yaw;
        p.body.rotation.x += ((fallen ? -1.45 : 0) - p.body.rotation.x) * Math.min(1, dt * (fallen ? 6 : 3));
        p.body.position.y += ((fallen ? 0.4 : 0) - p.body.position.y) * Math.min(1, dt * 6);
        p.arms.forEach((a, k) => { a.rotation.x = fallen ? -0.3 : (k ? -(p.swing || 0) * 2.2 : Math.sin(b.t * 5 + idx) * 0.3); });
        p.legs.forEach((l, k) => { l.rotation.x = fallen ? 0 : Math.sin(b.t * 8 + k * Math.PI) * (L > 0.3 ? 0.5 : 0.05); });
        // barre de contrôle au-dessus, fils vers la marionnette et vers les doigts du roi
        p.knot.position.set(p.pos.x, (p.hop || 0) + (fallen ? 5.5 : 5.2) + Math.sin(b.t * 2 + idx) * 0.2, p.pos.z); p.knot.rotation.y = p.yaw + Math.sin(b.t * 1.5 + idx) * 0.2;
        const a = p.geo.attributes.position.array, kp = p.knot.position;
        const ends = fallen ? [] : [p.g.localToWorld(new V3(0, 3.6, 0)), p.g.localToWorld(new V3(-0.9, 2.2, 0)), p.g.localToWorld(new V3(0.9, 2.2, 0))];
        const tip = hands[idx % 2].tips[(idx >> 1) % 4].getWorldPosition(new V3());
        let w = 0; const put = (x, y) => { a[w++] = x.x; a[w++] = x.y; a[w++] = x.z; a[w++] = y.x; a[w++] = y.y; a[w++] = y.z; };
        put(kp, tip); ends.forEach(e => put(kp, e)); while (w < a.length) a[w++] = kp.x;
        p.geo.attributes.position.needsUpdate = true; p.geo.setDrawRange(0, (1 + ends.length) * 2);
        b.parts[KNOT0 + idx].nohit = !p.active;
      });
      strMat.opacity = 0.65 + Math.sin(b.t * 6) * 0.2;
    };
    b.move = function (dt) {
      // sur le trône jusqu'au dernier acte ; ensuite il descend et poursuit sa cible (sans quitter le centre)
      const tp = b.targetPos();
      const want = b.stage >= 3 ? (() => { const q = H.clampR(tp.x * 0.4, tp.z * 0.4, 14); return new V3(q[0], 0, q[1]); })() : throne();
      const d = want.sub(b.pos).setY(0), L = d.length(); if (L > 0.2) b.pos.addScaledVector(d.normalize(), Math.min(L, (b.stage >= 3 ? 3.5 : 6) * b.speed * dt));
      b.faceToward(dt, tp, 2);
    };
    const activeIdx = () => pups.filter(p => p.active && p.down <= 0).map(p => p.i);
    b.choose = function () {
      const sg = b.stage, n = b.nPlayers(), ids = A.players().map(p => p.id), act = activeIdx();
      const pk = () => act.length ? act[Math.floor(b.rng() * act.length)] : 0;
      const L = [['charge', act.length ? 3 : 0, 0.9, { i: pk() }], ['trio', act.length >= 2 ? 2.4 : 0, 1.2, { ii: act.slice(0, 3), a: +(b.rng() * 6.283).toFixed(2) }], ['cordes', 2, 1.3, { a: +(b.rng() * 6.283).toFixed(2), d: b.rng() < 0.5 ? -1 : 1 }], ['lustres', 1.6, 1.1, { pts: b.rainPts(7 + n * 3, 8) }]];
      if (sg >= 2) L.push(['ballet', act.length >= 2 && b.t - (b.lastBal || -99) > 14 ? 2.4 : 0, 1.4, { d: b.rng() < 0.5 ? -1 : 1 }], ['liens', act.length && b.t - (b.lastLien || -99) > 16 ? 2 : 0, 1.3, { ids }], ['pantin', 1.8, 1.2, { a: +(b.rng() * 6.283).toFixed(2) }], ['charge', act.length ? 1.6 : 0, 0.6, { i: pk() }, ['charge', () => ({ i: pk() }), 0.35, 1]]);
      if (sg >= 3) L.push(['main', 2.6, 1.0], ['projecteurs', b.t - (b.lastProj || -99) > 18 ? 2.6 : 0, 1.4, { safes: spots(3) }]);
      const x = b.weighted(L);
      if (x[0] === 'ballet') b.lastBal = b.t; if (x[0] === 'liens') b.lastLien = b.t; if (x[0] === 'projecteurs') b.lastProj = b.t;
      return [x[0], x[2], x[3], x[4]];
    };
    function spots(k) { const out = [], a0 = b.rng() * 6.283; for (let i = 0; i < k; i++) { const a = a0 + i / k * 6.283, r = 8 + b.rng() * 10; out.push(H.pt(Math.sin(a) * r, Math.cos(a) * r)); } return out; }
    const tgOf = id => { const p = A.player(id); return p && p.alive ? p.pos : null; };
    const pupHit = (p, inst, key, r, dmg, o2) => A.hurtCircle(p.pos.x, p.pos.z, r, dmg, Object.assign({ kb: 8, up: 4 }, o2 || {}), inst, key);

    /* ---------------- attaques ---------------- */
    // charge : une armure fonce en ligne droite vers sa cible (ligne d'alerte), traverse tout
    b.attacks.charge = (P) => {
      const p = pups[P.i || 0]; if (!p || !p.active) return { dur: 0.1, main: false, update() {} };
      const from = p.pos.clone(), tp = tgOf(P.tg) || new V3(P.tx, 0, P.tz), yaw = Math.atan2(tp.x - from.x, tp.z - from.z), len = Math.min(26, from.distanceTo(tp) + 8);
      const to = from.clone().addScaledVector(fwdOf(yaw), len); { const q = H.clampR(to.x, to.z, R() - 2); to.set(q[0], 0, q[1]); }
      S.fx.decal(from, 'line', { len: from.distanceTo(to), width: 2.6, yaw, color: RED, dur: 0.9 });
      hands[p.i % 2].pull = 0.6; A.sfx('swing', { rate: 0.6, g: 0.7 });
      const inst = { dur: 2.0, main: true, update(t) {
        if (p.down > 0) { p.want = null; return; }
        if (t < 0.9) { p.want = from.clone(); p.yaw = yaw; p.swing = t / 0.9; }
        else if (t < 1.5) { const k = Math.min(1, (t - 0.9) / 0.5); p.fast = 60; p.want = to.clone(); p.pos.lerpVectors(from, to, k); pupHit(p, inst, 'c', 1.8, 150); if (Math.random() < 0.6) S.fx.spark(p.pos.clone().setY(1), new V3(0, 2, 0), { color: VIOLET, life: 0.3, size: 0.5, world: true }); }
        else { p.swing = 0; p.want = null; p.fast = 0; }
      }, end() { p.want = null; p.swing = 0; hands[p.i % 2].pull = 0; }, cancel() { this.end(); } };
      return inst;
    };
    // trio : les armures bondissent autour de la cible et frappent ensemble
    b.attacks.trio = (P) => {
      const ii = (P.ii || []).map(i => pups[i]).filter(p => p && p.active), tp = tgOf(P.tg) || new V3(P.tx, 0, P.tz), c = tp.clone().setY(0);
      const spots2 = ii.map((p, k) => { const a = (P.a || 0) + k / ii.length * 6.283; const q = H.clampR(c.x + Math.sin(a) * 3.4, c.z + Math.cos(a) * 3.4, R() - 2); return { p, from: p.pos.clone(), to: new V3(q[0], 0, q[1]) }; });
      spots2.forEach(s => S.fx.decal(s.to, 'circle', { r: 3.4, color: RED, dur: 1.4 }));
      A.sfx('roar', { rate: 1.4, g: 0.5 });
      const inst = { dur: 2.2, main: true, update(t) {
        spots2.forEach((s, k) => {
          const p = s.p; if (p.down > 0) return;
          if (t < 0.5) { p.want = s.from; p.swing = t * 2; }
          else if (t < 1.3) { const kk = (t - 0.5) / 0.8; p.pos.lerpVectors(s.from, s.to, kk); p.want = s.to; p.hop = Math.sin(kk * Math.PI) * 5; }
          else { p.hop = 0; if (!inst['h' + k] && t >= 1.4) { inst['h' + k] = 1; p.swing = 0; H.blast(b, inst, 't' + k, s.to.x, s.to.z, 3.4, 140, VIOLET, { g: 0.6, rate: 1.2, shake: 0.4 }); } }
        });
      }, end() { spots2.forEach(s => { s.p.want = null; s.p.hop = 0; s.p.swing = 0; }); }, cancel() { this.end(); } };
      return inst;
    };
    // cordes : des fils tendus balaient l'arène au ras du sol — il faut SAUTER par-dessus
    b.attacks.cordes = (P) => {
      const a0 = P.a || 0, dir = P.d || 1, n = (P.sg || 1) >= 2 ? 3 : 2, len = R() * 2 + 4, dur = 4.2;
      const lines = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(S.fx.geo.box, new THREE.MeshBasicMaterial({ color: new THREE.Color(VIOLET).multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.renderOrder = 6; lines.push(m); S.fx.add(m, dur + 0.2, () => {}, true); }
      BR.Arena.banner('LES CORDES', 'Saute par-dessus les fils !', 1.4, 'gold'); hands.forEach(h => { h.lift = 1.2; });
      const inst = { dur: dur + 0.2, main: true, update(t) {
        const on = t > 1.0, spin = on ? (t - 1.0) * 0.55 * dir : 0;
        lines.forEach((m, i) => {
          const y = a0 + i / n * Math.PI + spin, c = new V3(0, 0, 0);
          m.position.set(0, 0.55, 0); m.rotation.set(0, y, 0); m.scale.set(on ? 0.18 : 0.08, on ? 0.18 : 0.05, len); m.material.opacity = on ? 0.95 : Math.min(1, t) * 0.4;
          if (on) A.hurtLine(c.x - Math.sin(y) * len / 2, c.z - Math.cos(y) * len / 2, y, len, 0.7, 110, { kb: 6, up: 6, h: 1.1 }, inst, 'k' + i + '_' + Math.floor(t * 2));
        });
      }, end() { hands.forEach(h => { h.lift = 0; }); lines.forEach(m => { m.visible = false; }); }, cancel() { this.end(); } };
      return inst;
    };
    // les lustres tombent du plafond
    b.attacks.lustres = (P) => b.rain(P, 3.0, GOLD, (P.pts || []).length, 0x8a6a30);
    // le ballet : toutes les armures tournent autour du centre, épée tendue (reste au centre ou dehors)
    b.attacks.ballet = (P) => {
      const act = pups.filter(p => p.active && p.down <= 0), dir = P.d || 1, R0 = 13, dur = 5;
      S.fx.decal(new V3(0, 0.05, 0), 'ring', { r: R0 + 2.5, inner: (R0 - 2.5) / (R0 + 2.5), color: RED, dur: 1.2, hold: dur - 1.2, world: true });
      A.sfx('magic', { rate: 0.7, g: 0.8 }); hands.forEach(h => { h.lift = 1.5; });
      const inst = { dur, main: true, update(t) {
        act.forEach((p, k) => {
          if (p.down > 0) return;
          const a = k / act.length * 6.283 + (t > 1.2 ? (t - 1.2) * 1.2 * dir : 0), at = new V3(Math.sin(a) * R0, 0, Math.cos(a) * R0);
          if (t < 1.2) { p.want = at; p.fast = 18; } else { p.pos.copy(at); p.want = at; p.yaw = a + dir * Math.PI / 2; p.swing = 1; pupHit(p, inst, 'b' + k + '_' + Math.floor(t * 3), 2.6, 90, { kb: 10 }); }
        });
      }, end() { act.forEach(p => { p.want = null; p.swing = 0; p.fast = 0; }); hands.forEach(h => { h.lift = 0; }); }, cancel() { this.end(); } };
      return inst;
    };
    // les liens : chaque joueur est relié à une armure — ni trop près (5 m), ni trop loin (15 m)
    b.attacks.liens = (P) => {
      const act = pups.filter(p => p.active && p.down <= 0); if (!act.length) return { dur: 0.1, main: false, update() {} };
      const ids = P.ids || [], me = A.me(), myIdx = ids.indexOf(me && me.id), p = act[Math.max(0, myIdx) % act.length];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const mat = new THREE.LineBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.9 }), line = new THREE.Line(g, mat); line.frustumCulled = false;
      S.fx.add(line, 5.2, () => {}, true);
      BR.Arena.banner('LES LIENS', 'Reste entre 5 et 15 m de ton armure', 1.8, 'gold');
      const inst = { dur: 5.2, main: false, update(t) {
        if (!me || !me.alive || myIdx < 0) return;
        const d = me.pos.distanceTo(p.pos), bad = d < 5 || d > 15;
        const arr = g.attributes.position.array; arr[0] = me.pos.x; arr[1] = 1.2; arr[2] = me.pos.z; arr[3] = p.pos.x; arr[4] = 2.6; arr[5] = p.pos.z; g.attributes.position.needsUpdate = true;
        mat.color.setHex(bad ? 0xff3020 : 0x7dff9a);
        if (t > 1 && bad) H.hurtMe(A, 45, { kb: 0, up: 0 }, inst, 'li' + Math.floor(t * 2));
      } };
      return inst;
    };
    // le pantin : il saisit les fils de sa cible et la traîne vers des pics — esquive (Maj) pour te libérer
    b.attacks.pantin = (P) => {
      const tp = tgOf(P.tg) || new V3(P.tx, 0, P.tz), dirA = P.a || 0, spike = tp.clone().addScaledVector(fwdOf(dirA), 9); { const q = H.clampR(spike.x, spike.z, R() - 3); spike.set(q[0], 0, q[1]); }
      S.fx.decal(spike, 'circle', { r: 3.4, color: RED, dur: 2.6 });
      const me = A.me(), mine = me && me.id === P.tg; let free = false;
      if (mine) BR.Arena.banner('PANTIN !', 'Esquive (Maj) pour casser les fils !', 1.6, 'stop');
      hands.forEach(h => { h.pull = 0.8; });
      const inst = { dur: 3.0, main: true, update(t, dt) {
        if (mine && !free && me.alive && t < 2.6) {
          if (me.dashT > 0) { free = true; S.fx.burst(me.center(), { n: 30, color: VIOLET, speed: 8, life: 0.5, world: true }); A.sfx('break', { g: 0.6 }); }
          else { const d = spike.clone().sub(me.pos).setY(0), L = d.length(); if (L > 0.3) me.pos.addScaledVector(d.normalize(), Math.min(L, 3.2 * dt)); if (Math.random() < dt * 20) S.fx.spark(me.center().add(new V3(0, 2, 0)), new V3(0, 4, 0), { color: VIOLET, life: 0.3, size: 0.4, world: true }); }
        }
        if (t >= 2.6 && !inst.h) { inst.h = 1; H.blast(b, inst, 'pa', spike.x, spike.z, 3.4, 210, VIOLET, { g: 0.8, shake: 0.6 }); for (let k = 0; k < 10; k++) S.fx.pillar(new V3(spike.x + rnd(Math.random, -2, 2), 0, spike.z + rnd(Math.random, -2, 2)), { color: 0xcfd8e6, r: 0.25, h: 3, life: 0.5, world: true }); }
      }, end() { hands.forEach(h => { h.pull = 0; }); }, cancel() { this.end(); } };
      return inst;
    };
    // dernier acte : sa main géante s'abat sur la cible (le roi est descendu)
    b.attacks.main = (P) => {
      const c = (tgOf(P.tg) || new V3(P.tx, 0, P.tz)).clone().setY(0), dec = S.fx.decal(c, 'circle', { r: 5, color: RED, dur: 1.2 });
      const h = hands[P.s % 2]; A.sfx('magic', { rate: 0.4, g: 0.8 });
      const inst = { dur: 2.0, main: true, update(t, dt) {
        if (t < 0.8) { const tp = tgOf(P.tg); if (tp) { c.x += (tp.x - c.x) * Math.min(1, dt * 3); c.z += (tp.z - c.z) * Math.min(1, dt * 3); dec.set(c); } h.lift = 2; }
        else if (t < 1.2) h.lift = 4; else h.lift = -2;
        if (t >= 1.2 && !inst.h) { inst.h = 1; H.blast(b, inst, 'm', c.x, c.z, 5, 200, VIOLET, { g: 1, rate: 0.9, shake: 0.9, light: true }); H.wave(b, c.x, c.z, { r0: 5, rMax: 14, dmg: 90, color: VIOLET }); }
      }, end() { h.lift = 0; }, cancel() { this.end(); } };
      return inst;
    };
    // les projecteurs : la scène s'éteint, seuls trois cercles de lumière protègent
    b.attacks.projecteurs = (P) => {
      const safes = P.safes || [], r = 4.2;
      safes.forEach(s => { const c = H.safeColumn(b, 0xfff2b0, r, 4.0); c.set(s[0], s[1]); S.fx.decal({ x: s[0], z: s[1] }, 'circle', { r, color: 0xfff2b0, dur: 3.2, noWarn: true }); });
      BR.Arena.banner('LES PROJECTEURS', 'Mets-toi dans la lumière !', 2.2, 'stop'); A.sfx('charge', { len: 3, g: 0.9 });
      const inst = { dur: 4.0, main: true, update(t) {
        if (t >= 3.2 && !inst.h) { inst.h = 1; A.shake(1.2); A.sfx('boom', { g: 1.1, rate: 0.5, len: 1.4 }); for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283; S.fx.pillar(new V3(Math.sin(a) * 16, 0, Math.cos(a) * 16), { color: VIOLET, r: 1.2, h: 16, life: 0.5, world: true }); } if (!H.inSafe(A, safes, r)) H.hurtMe(A, 360, { up: 7, unblockable: true }, inst, 'pj'); }
      } };
      return inst;
    };
    const MOOD = { charge: 'stare', trio: 'laugh', cordes: 'laugh', lustres: 'scream', ballet: 'laugh', liens: 'stare', pantin: 'laugh', main: 'scream', projecteurs: 'stare', _evo: 'scream' };
    Object.keys(MOOD).forEach(id => { const fn = b.attacks[id]; if (!fn) return; b.attacks[id] = (P, r) => { try { face.set(MOOD[id], id === 'ballet' ? 2.4 : id === 'liens' || id === 'projecteurs' ? 2.6 : 1.5); } catch (e) { /* visuel seulement */ } return fn(P, r); }; });
    return b;
  }
  AB.register('marionnettiste', marionnettiste);
})();
