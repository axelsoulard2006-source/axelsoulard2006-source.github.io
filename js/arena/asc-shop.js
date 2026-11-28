/* ===== arena/asc-shop.js : LE MARCHAND D'ARCANES (village de l'Ascension) =====
   Vend des pouvoirs contre des éclats d'âme ; remplace le déblocage au hasard des coffres (docs/PLAN-COLOSSES-100H.md §3.2).
   - communs et rares : toujours en stock
   - épiques : 3 en rotation chaque jour ; légendaire : 1 en vitrine chaque jour (même stock pour tout le monde)
   - pouvoir essayé en course (trouvé dans un coffre) : toujours achetable, -40 %
   - ultra : 1 par semaine, réservé aux héros (10 victoires) ; un seul équipable à la fois (asc-menu.js) */
(function () {
  const BR = window.BR, AR = BR.ARENA, UI = BR.UI, Au = BR.Audio, esc = BR.esc || (s => String(s));
  const Q = BR.Asc; if (!Q || !UI || !AR) return;
  const ICO = (n, sz, c) => BR.Icons.svg(n, sz, c);
  const PRICE = { commun: 60, rare: 150, epique: 400, legendaire: 1200, ultra: 4000 };
  const TRY_OFF = 0.6, ULTRA_WINS = 10;
  const RAR = r => (BR.RARITY && BR.RARITY[r]) || { label: r, color: '#ccc' };

  // tirage déterministe : le stock change à minuit (UTC) et le lundi pour l'ultra
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pickN = (list, n, r) => { const a = list.slice(), out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; };
  const dayKey = () => new Date().toISOString().slice(0, 10);
  const weekKey = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

  Q.arcanesStock = () => {
    const S = AR.SKILLS.filter(s => !s.only), by = r => S.filter(s => s.rarity === r), rd = rng(hash('arcanes|' + dayKey())), rw = rng(hash('ultra|' + weekKey()));
    return { base: S.filter(s => s.rarity === 'commun' || s.rarity === 'rare'), epic: pickN(by('epique'), 3, rd), leg: pickN(by('legendaire'), 1, rd), ultra: pickN(by('ultra'), 1, rw) };
  };
  Q.arcanesPrice = id => { const s = AR.skill(id); if (!s) return 0; return Math.round(PRICE[s.rarity] * (s.rarity !== 'ultra' && Q.data().vu.includes(id) ? TRY_OFF : 1)); };
  Q.arcanesBuy = (cls, id) => {
    const s = AR.skill(id);
    if (!s || !Q.CLASSES[cls] || Q.isUnlocked(cls, id)) return 'owned';
    const p = Q.arcanesPrice(id);
    // Q.data() remplace l'objet de sauvegarde à chaque appel (isUnlocked/arcanesPrice l'appellent) : le relire juste avant de modifier
    const D = Q.data();
    if (s.rarity === 'ultra' && (D.wins || 0) < ULTRA_WINS) return 'hero';
    if (D.sh < p) return 'poor';
    D.sh -= p; D.cls[cls].pw.push(id); Q.saveData();
    return 'ok';
  };

  UI.screen('asc-arcanes', {
    enter(n) {
      BR.curGame = 'arena'; BR.ascMode = true;
      const paint = () => {
        const D = Q.data(), cls = (D.sel || {}).cls, C = cls && Q.CLASSES[cls];
        const top = `<div class="wh-top"><button class="btn ghost back" data-a="back">${ICO('back', 18)}</button><h2>Marchand d'Arcanes</h2><div class="pts">${Q.glyph('univ', 20, '#b9a6ff')} <b>${D.sh}</b> éclats</div></div>`;
        if (!C) { n.innerHTML = `<div class="asc-wheel asc-shop">${top}<p class="shp-pitch">Choisis d'abord ta classe chez le Maître d'armes : je vends des pouvoirs taillés pour elle.</p></div>`; return; }
        const st = Q.arcanesStock(), heroOk = (D.wins || 0) >= ULTRA_WINS;
        const tried = D.vu.map(AR.skill).filter(s => s && s.rarity !== 'ultra' && !Q.isUnlocked(cls, s.id));
        const card = s => {
          const R = RAR(s.rarity), own = Q.isUnlocked(cls, s.id), p = Q.arcanesPrice(s.id), off = !own && s.rarity !== 'ultra' && D.vu.includes(s.id);
          const lock = s.rarity === 'ultra' && !heroOk, can = !own && !lock && D.sh >= p;
          const btn = own ? `<span class="shp-own">${ICO('check', 14)} Possédé</span>`
            : lock ? `<span class="shp-lock">${ICO('lock', 14)} ${D.wins || 0} / ${ULTRA_WINS} victoires</span>`
            : `<button class="btn ${can ? 'primary' : ''}" data-buy="${s.id}" ${can ? '' : 'disabled'}>${Q.glyph('univ', 14, '#fff')} ${p}${off ? ' <s>' + PRICE[s.rarity] + '</s>' : ''}</button>`;
          return `<div class="shp-c r-${s.rarity} ${own ? 'own' : ''}" style="--rc:${R.color}">
            <div class="shp-i" style="color:${s.color}">${ICO(s.type === 'ult' ? 'crown' : 'bolt', 30)}</div>
            <div class="shp-t"><b>${esc(Q.skillName(s.id, cls))}</b><small>${R.label} · ${s.type === 'ult' ? 'Ultime' : 'Compétence'}${off ? ' · <em>essayé -40 %</em>' : ''}</small><p>${esc(Q.skillDesc(s.id, cls))}</p></div>
            <div class="shp-b">${btn}</div></div>`;
        };
        const sec = (title, sub, list) => list.length ? `<div class="shp-sec"><h3>${title}${sub ? ` <small>${sub}</small>` : ''}</h3><div class="shp-grid">${list.map(card).join('')}</div></div>` : '';
        n.innerHTML = `<div class="asc-wheel asc-shop">${top}
          <p class="shp-pitch">Pouvoirs pour <b style="color:${C.col}">${esc(C.n)}</b>. Ce que tu achètes est débloqué <b>pour toujours</b> et s'équipe chez le Maître d'armes. Un pouvoir trouvé dans un coffre en course est <b>à l'essai</b> : il revient ici à -40 %.</p>
          ${sec('Vitrine ultra', 'cette semaine · réservé aux héros', st.ultra)}
          ${sec('Vitrine légendaire', "aujourd'hui seulement", st.leg)}
          ${sec('Épiques du jour', 'changent à minuit', st.epic)}
          ${sec('Essayés en course', 'toujours disponibles, -40 %', tried.filter(s => !st.epic.includes(s) && !st.leg.includes(s)))}
          ${sec('Pouvoirs de base', 'toujours en stock', st.base)}
        </div>`;
      };
      paint();
      n.onclick = e => {
        if (e.target.closest('[data-a=back]')) { Au.ui('back'); UI.show('asc'); return; }
        const b = e.target.closest('[data-buy]'); if (!b || b.disabled) return;
        const cls = (Q.data().sel || {}).cls, id = b.dataset.buy, r = Q.arcanesBuy(cls, id);
        if (r === 'ok') { const s = AR.skill(id); Au.fx('reveal', { rate: s.rarity === 'ultra' ? 1.8 : s.rarity === 'legendaire' ? 1.5 : 1 }); UI.toast && UI.toast(Q.skillName(id, cls) + ' débloqué ! Équipe-le chez le Maître d\'armes.'); }
        else Au.ui('error');
        paint();
      };
    },
  });
})();
