/* ===== arena/asc-talk.js : ce que racontent les habitants du village (crieur, forgeron, sage) =====
   Les répliques évoluent avec la campagne des Sceaux (Q.SEIGNEURS / Q.sealBroken) et les déblocages.
   village.js ajoute un point d'interaction sur chacun de ces PNJ et appelle Q.npcTalk(do). */
(function () {
  const BR = window.BR, Q = BR.Asc; if (!Q) return;
  const seals = () => Object.keys(Q.SEIGNEURS || {}).filter(m => Q.sealBroken(m));
  const lastSeal = () => { const s = seals(); return s.length ? Q.SEIGNEURS[s[s.length - 1]] : null; };
  const nextLord = () => { const m = Object.keys(Q.SEIGNEURS || {}).find(k => !Q.sealBroken(k)); return m ? Q.SEIGNEURS[m] : null; };
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // chaque PNJ : liste de [condition, répliques] — la première condition vraie l'emporte
  const TALK = {
    crier: { n: 'Le crieur', lines: () => {
      const s = seals().length, L = lastSeal(), nx = nextLord();
      if (s >= 5) return ['Oyez ! Les cinq sceaux sont brisés ! On raconte qu\'un sixième dort sous le Néant…', 'Oyez ! Le village a ses héros ! Mais la sage dit que le pire reste à venir…'];
      if (s && L) return [`Oyez ! ${L.n} est tombé·e ! ${s} sceau${s > 1 ? 'x' : ''} sur 5 brisé${s > 1 ? 's' : ''} !`, nx ? `Oyez ! Prochain Seigneur à abattre : ${nx.n}. Qui s'en charge ?` : 'Oyez ! Oyez !'];
      return ['Oyez ! Cinq Seigneurs colosses scellent les donjons. Qui brisera le premier sceau ?', nx ? `Oyez ! ${nx.n} règne sur la Grotte aux Cristaux. Les braves se présentent au grand portail !` : 'Oyez !'];
    } },
    smith: { n: 'Le forgeron', lines: () => {
      const bLock = Q.classLock && Q.classLock('berserk');
      if (bLock) return ['Des haches jumelles ? J\'en ai forgé pour un fou furieux. Bats la Citadelle et il viendra te les montrer.', 'Le marchand en robe violette vend des pouvoirs. Moi je vends du solide. Enfin, je vendrais, si j\'avais des clients.'];
      return ['Ton Berserk a encore ébréché mes deux meilleures haches. Dis-lui de frapper moins fort. Non, en fait, ne lui dis rien.', 'Les Seigneurs gardent des pouvoirs légendaires. Brise un sceau et tu verras de quoi je parle.', 'Un pouvoir trouvé dans un coffre, tu ne le gardes pas. Le Marchand d\'Arcanes te le fait moins cher, par contre.'];
    } },
    sage: { n: 'La sage des âmes', lines: () => {
      const s = seals().length, nx = nextLord();
      if (s >= 5) return ['Cinq sceaux brisés… et pourtant j\'entends encore battre un cœur de pierre sous le Néant. Le Colosse Originel s\'éveille.', 'Les Seigneurs n\'étaient que ses gardiens. Prépare-toi, voyageur.'];
      if (s >= 3) return ['Plus les sceaux tombent, plus les âmes affluent vers la roue. Quelque chose les attire, tout au fond.', nx ? `${nx.n} t'attend. Elle — ou il — sait que tu viens.` : '…'];
      if (s >= 1) return ['Un sceau brisé, et le monde respire mieux. Mais chaque Seigneur abattu réveille un peu plus ce qui dort dessous.', 'Les éclats d\'âme que tu rapportes nourrissent la roue. Elle te le rendra.'];
      return ['Cinq Seigneurs colosses scellent les donjons. Personne ne sait ce qu\'ils gardent… ni ce qui les a créés.', 'Chaque course te rend plus fort, même quand tu tombes. Surtout quand tu tombes.'];
    } },
  };
  Q.NPC_TALK = TALK;
  Q.npcTalk = id => { const T = TALK[id]; if (!T) return null; return { n: T.n, t: pick(T.lines()) }; };
})();
