# Plan : faire passer COLOSSES : L'ASCENSION de ~4 h à ~100 h

> Document de passation entre sessions Claude Code. Rédigé le 28/11/2026 à partir d'une discussion avec Axel.
> **Avant de coder quoi que ce soit, lire ce fichier en entier**, puis cocher les cases de la feuille de route (§6) au fur et à mesure.
> Le jeu est servi directement par GitHub Pages depuis `main` : **chaque push est en ligne immédiatement** pour les joueurs.

---

## 1. État actuel (inventaire du code, nov. 2026)

Mode concerné : **COLOSSES : L'ASCENSION** (`js/arena/asc-*.js` + `village.js`, `boss*.js`, `cls-*.js`, `dungeon*.js`, `horde.js`).
Le « Colosses classique » (`js/arena/ui.js`, roulette, duels) est caché derrière le code « GMP » (`js/ui.js:262`) — hors sujet.

- **Roguelite façon Hades**, solo ou coop 4 (hôte autoritaire, relais WebSocket `js/net.js`).
- **15 étages** en 3 actes (`asc-data.js:38`, `Q.FLOORS`). Gardiens étages 5/10, « Colosse Ascendant » au 15 = un des 8 colosses tiré au hasard + affixes (pas de vrai boss final).
- `makeDoors` (`asc-run.js:293-315`) ne renvoie qu'**une porte** → couloir linéaire. ~moitié des étages = énigmes/quiz.
- **5 cartes** (`dungeon.js:21-46`) débloquées en chaîne : Grotte ×0,75, Citadelle ×1, Cimes ×1,35, Forge ×1,75, Néant ×2,2. **C'est ça qui fait les ~4 h.**
- **3 classes** (`asc-classes.js:28-32`) : chevalier, mage, archer. Elles réhabillent les **mêmes 25 pouvoirs** de `data.js:65-120` (18 compétences : 6 communes / 6 rares / 6 épiques / **0 légendaire** ; 7 ultimes). Niveau de pouvoir max 5, éveils aux niv. 3 et 5.
- **Déblocage des pouvoirs** : uniquement au hasard des coffres en course (`Q.unlockPower`, `asc-data.js:44`, appelé `asc-run.js:162`) → jugé « bizarre » par Axel.
- **Arbres de talents** (`asc-tree.js`) : 3 branches × 6 rangées par classe, ~45 nœuds / ~71 points, mais 48 points max au niv. 40.
- **Méta** : éclats d'âme → roue des âmes aléatoire (26 bonus, 105 niveaux, `asc-data.js:166-193`). Paliers 0-10 **globaux** (`asc-data.js:147`). Infini après l'étage 15. 35 succès, bestiaire (8 monstres + 8 colosses), contrats quotidiens/hebdo (`asc-quests.js`), défi hebdo.
- **8 colosses** (`boss.js`, `boss2.js`, `boss3.js`) : Titan, Hydre, Arachnide, Œil abyssal, Chevalier déchu, Béhémoth, Sorcière de givre, Oiseau-tonnerre. Aucun n'est lié à une carte.
- **Village** (`village.js`) : 3D, PNJ décoratifs sans dialogue, aucune boutique permanente, coffre de l'Arbre-Monde sans récompense (`village.js:1306`), ambiance nuit codée mais inutilisée (`village.js:43`).
- **Sauvegarde** : `Acc.p.asc` (serveur, via `js/account.js` → relais Render `/api/save`) + copie `localStorage` `br_asc_<pseudo>`. Normalisation/plafonds dans `normD` (`asc-run.js:21-57`).

### Pièges techniques connus
- **Plafonds de sauvegarde dans `normD`** (`asc-run.js:30-34`) : `st` 80 clés, `bes` 40, `ach` 120 (déjà ~83 utilisées), nœuds 120, pouvoirs 40. À relever AVANT d'ajouter succès/bestiaire/pouvoirs. Vérifier aussi si le serveur (`backrooms-relay`, autre dépôt) valide/tronque la taille.
- **Liste des classes en dur** `['chevalier','mage','archer']` : `normD` (`asc-run.js:30`), `asc-tree.js:18`, `asc-meta.js:79`. À rendre dynamique (lire `Q.CLASSES` ou équivalent) avant d'ajouter Berserk/Mutant.
- API d'extension existante : `Q.variant` / `Q.setName` (`asc-classes.js:420-428`), bus d'évènements `Q.on/emit` (`asc-combat.js:10-17`), tables `Q.BOONS`, `Q.CURSES`, `Q.AFFIX`, `Q.DEFIS`, `Q.PALIERS`, `Q.UNLOCKS`.
- Code mort réutilisable : UI d'offres/boutique/relance `asc-run.js:781-847`, `makeShop` (`:609`), `M.rerolls` jamais utilisable, tableau `ups` vide (`:529`), `biomeLabel` figé « La Citadelle » (`:744`).
- Gros fichiers d'assets (`assets-*.js`, 1-19 Mo) : ne pas les lire en entier.

---

## 2. Décisions d'Axel

| # | Idée | Statut |
|---|---|---|
| 1 | Campagne des 7 Sceaux (Seigneurs par carte, vrai boss final) | ✅ validée |
| 2 | Carte à embranchements / portes multiples | ❌ **refusée — ne pas faire** |
| 3 | Refonte des pouvoirs (raretés Légendaire + Ultra, Marchand au village) | ✅ validée (version révisée §3.2) |
| 4 | Nouvelles classes : **Berserk** et **Mutant** uniquement, **les deux à débloquer** (aucune dispo dès le début) | ✅ validée (§3.3) |
| 5 | Duos/bonus d'ensemble/reliques | non discuté — optionnel |
| 6 | Village qui se reconstruit | ✅ validée **avec la version 2 couches** (§3.4) à cause du multi |
| 7 | Pacte de difficulté modulable par carte et par classe | ✅ validée |
| 8 | Endgame (raids 4 joueurs, primordiaux, saisons Infini, boss rush) | ✅ validée |
| 9 | Variété (serviteurs, affixes, défis, mini-boss par carte, boss secret) | ✅ validée |

Principe directeur : **les 100 h doivent venir de contenu et d'objectifs, pas de chiffres gonflés.**

---

## 3. Spécifications

### 3.1 Campagne des 7 Sceaux (~20 h)
- Chaque carte reçoit un **Seigneur colosse unique** (mécaniques propres) ; les 8 colosses actuels deviennent des **lieutenants** répartis par carte (2 par carte).
- Ajouter **2 cartes** (ex. Marais engloutis, Cité céleste) → 7 sceaux.
- **Boss final : le Colosse Originel**, multi-phases avec changements d'arène, accessible après les 7 sceaux. Fin cachée : le battre à palier élevé avec chaque classe.
- Les PNJ du village obtiennent des **dialogues** qui évoluent avec les victoires/morts (récit progressif).

### 3.2 Pouvoirs (~20 h)
**Nouvelle échelle** (pool commun, réhabillé par classe comme aujourd'hui) :

| Rareté | Compétences (actuel → cible) |
|---|---|
| Commun | 6 → 8 |
| Rare | 6 → 10 |
| Épique | 6 → 10 |
| **Légendaire** | 0 → 8 (effets qui changent le gameplay) |
| **Ultra** (nouvelle) | 0 → 4-6 ; **un seul équipable** ; visuel doré irisé + effet d'écran |

+ ultimes Légendaire/Ultra en conséquence. Ajouter `ultra` à `AR.RMULT` (`data.js`), aux couleurs/UI de rareté, à `asc-data.js`.

**Déblocage (remplace le pur hasard des coffres)** :
1. **Marchand d'Arcanes au village** : vend des parchemins de pouvoir contre éclats d'âme. Communs/rares toujours en stock ; 3 emplacements épiques en rotation quotidienne (graine = date, comme `asc-quests.js`) ; un légendaire en « vitrine » de temps en temps, très cher.
2. **Essai en course** : un pouvoir trouvé dans un coffre n'est utilisable **que pour la course** ; ensuite il apparaît chez le marchand avec réduction. (Modifier `asc-run.js:162` : ne plus appeler `Q.unlockPower` directement, stocker l'id dans une liste « essayés ».)
3. **Légendaires** : chaque Seigneur (§3.1) donne son légendaire à la première victoire.
4. **Ultra** : quête d'éveil = légendaire au niv. 5 + matériau du Colosse Originel + épreuve solo dans une salle dédiée.

### 3.3 Nouvelles classes (~15 h) — **toutes deux à débloquer**
**Berserk** — déblocage : battre le 1er Sceau (pas dispo au départ).
- Deux haches ; quasi aucune zone (un petit moulinet), **énormes dégâts mono-cible**, se déplace très vite (ruées courtes en chaîne).
- Ressource **Rage** (au lieu de l'énergie) : se remplit en frappant ET en encaissant.
- **Marque de duel** : verrouille une cible → bonus contre elle, malus face aux foules.
- **Attaques cinématiques** (cœur de la classe) : coupe caméra + ralenti + ennemi saisi + joueur invulnérable. Ex. « Brise-Garde » : accroche, 6 coups, projette en l'air, saute, écrase. Sur colosse géant : **escalade** du boss et frappe d'un point faible.
- Ultime légendaire « Jugement du Bourreau » : temps figé, caméra en orbite, 12 coups en 2,5 s, coup final.
- Coop : cinématiques seulement sur cible marquée ou posture brisée ; **pas de pause du jeu** pour les autres (ils voient la scène de l'extérieur). Caméra locale uniquement.

**Mutant** — déblocage difficile : battre les 8 colosses + trouver le laboratoire secret du Néant.
- **5 emplacements corporels** : Bras (attaque de base), Jambes (esquive/mobilité), Dos (compétences), Peau (passif), Tête (ultime).
- Exemples : bras de pierre (lent, énorme), lames de mante, tentacule (portée + attraction) ; pattes de sauterelle ; ailes, pattes d'araignée ; carapace ; gueule, yeux laser.
- **ADN de colosse** : chaque colosse vaincu donne sa mutation (Hydre → bras à 3 têtes, Titan → poing de magma, Oiseau-tonnerre → ailes électriques…). Le bestiaire devient une collection.
- **Instabilité** : plus de mutations fortes = plus de dégâts, mais perte de PV lente / mutation incontrôlée.
- **Ultra = transformations complètes** : **Dragon Primordial** (dragon géant ~10 s, vol, coup final = énorme rayon de souffle qui balaie puis explose), Golem Titan, Kraken.
- Technique : `js/avatar.js` + `lib/GLTFLoader.js` existent → remplacement de parties du modèle ; transformation = modèle complet qui remplace le joueur.

### 3.4 Village en 2 couches (~10 h)
Problème soulevé par Axel : un village commun = un joueur qui arrive 2 mois plus tard n'a rien à construire.
- **Domaine perso** (derrière le village) : forge, bibliothèque, laboratoire du Mutant… construits avec SES matériaux (lâchés par les boss). C'est là que se débloquent les améliorations de puissance. Sauvegardé dans le profil du joueur.
- **Village commun** = social + saisons : chantiers communautaires (récompenses **uniquement cosmétiques**) ; à chaque saison un colosse attaque le village → reconstruction collective, donc les nouveaux arrivent toujours au bon moment. (Nécessite un état partagé côté serveur `backrooms-relay`.)
- **Rattrapage** : matériaux ×2 pour les nouveaux jusqu'au 2e Sceau ; **insignes de mentor** pour les vétérans qui jouent avec des débutants (→ cosmétiques).
- Bonus : activer le cycle jour/nuit (`village.js:43`), récompense au coffre de l'Arbre-Monde (`village.js:1306`).

### 3.5 Pacte de difficulté (~20 h)
Remplacer les paliers 0-10 globaux par 12-15 conditions réglables individuellement (boss enragés, pas de soin au feu de camp, chrono, élites doublées…). **Score de chaleur par carte ET par classe**, récompenses par seuil. Corrige l'exploit actuel (monter les paliers sur la carte facile).

### 3.6 Endgame (15 h+)
Raids 4 joueurs (2 colosses simultanés, mécaniques de coordination : plaques, bouclier partagé, cibles liées) ; Colosses primordiaux (versions corrompues post-campagne) ; boss rush chronométré ; saisons de l'Infini (modificateurs + classement + cosmétiques) ; relier l'Ascension aux `points` du compte (skins/auras).

### 3.7 Variété
Serviteurs 6 → ~20 (famille par carte) ; affixes 6 → 15 ; défis 3 → 12 ; un mini-boss par carte ; un boss secret dans le Néant.

---

## 4. Répartition visée des ~100 h
Campagne 20 · Pouvoirs 20 · Berserk + Mutant 15 · Village/domaine 10 · Pacte 20 · Endgame 15+.

---

## 5. Contraintes de travail
- Axel a peu de crédits : **avancer par petites étapes livrables**, du moins coûteux au plus coûteux.
- Tester en local avant de pousser (le site est en ligne dès le push). Le jeu se lance en servant la racine en statique (ex. `npx serve .`), puis hub → COLOSSES.
- Garder le style de code existant (fichiers IIFE, namespaces `BR`, `BR.Arena`/`AR`, `Q` pour l'Ascension, commentaires en français).
- Répondre en français à Axel.

---

## 6. Feuille de route (cocher au fur et à mesure)

**Étape 0 — préparation (peu coûteux)**
- [x] Plan de passation écrit (ce fichier) + `CLAUDE.md`
- [x] Texte du catalogue « 10 étages » → 15 (`js/catalog.js:7`)
- [x] Relever les plafonds de `normD` (succès 400, stats 200, bestiaire 80, nœuds 200, pouvoirs 80) **et côté serveur** (dépôt `backrooms-relay`, `cleanAsc` + profil 60 Ko). ⚠️ Le serveur doit être redéployé (push du dépôt relay) sinon il retronque.
- [x] Liste des classes dynamique (`Object.keys(Q.CLASSES)`) dans `normD`, `asc-tree.js`, `asc-meta.js`. Reste en dur : `ARM_CLS`/`ARM_SPOT` dans `asc-menu.js:149-151` (estrades 3D du Maître d'armes) et `ASC_CLS` côté serveur (déjà prêt pour berserk/mutant).

**Étape 1 — pouvoirs (§3.2)**
- [x] Rareté `ultra` : `AR.RMULT`, `AR.isUltra`, `BR.RARITY.ultra` (catalog.js), CSS `.r-ultra` ; jamais dans les coffres (`drawPowers`) ; **un seul ultra équipé** (`equip` dans asc-menu.js)
- [x] 8 compétences légendaires + 2 ultra (`x_supernova`, ultime `ux_findestemps`) : définitions dans `data.js`, logique dans **`js/arena/skills-leg.js`** (testées en course, sans erreur). Visuels génériques : pas encore d'habillage par classe (`NAMES` dans asc-classes.js / `cls-*.js`).
- [ ] Nouveaux communs (+2), rares (+4), épiques (+4)
- [x] Marchand d'Arcanes : **`js/arena/asc-shop.js`** (écran `asc-arcanes`), point d'interaction sur le PNJ marchand en robe de mage (`village.js`, id `arcanes`). Prix : 60 / 150 / 400 / 1200 / 4000 éclats ; épiques 3/jour, légendaire 1/jour, ultra 1/semaine (10 victoires requises).
- [x] « Essai en course » : un pouvoir trouvé en coffre n'est plus débloqué, il est ajouté à `D.vu` (sauvegardé client + serveur) → -40 % et toujours achetable chez le marchand.
- [ ] Quête d'éveil Ultra (remplacera la condition provisoire « 10 victoires »)

**Étape 2 — Berserk (§3.3)**
- [x] v1 jouable : **`js/arena/cls-berserk.js`** — haches jumelles (`AR.WEAPONS.axes`, modèle char_barbarian), +8 % PV, +10 % vitesse ; Rage (énergie qui remonte en frappant/encaissant, régén passive ×0,55) ; marque de duel (+35 % sur la cible marquée, -20 % sur les autres, anneau rouge) ; cinématiques **Brise-Garde** (variante de `ombre`) et **Jugement du bourreau** (variante de `u_lames`) avec caméra en orbite (`ctx.cine` ajouté dans engine.js). Testé en course sans erreur.
- [x] Verrou : `Q.classLock(cls)` → battre la Citadelle (`st.mapmax >= 2`). Onglet « Verrouillé » chez le Maître d'armes, classe masquée dans le choix en course. À remplacer par « 1er Sceau » quand la campagne existera.
- [x] Maître d'armes : classes dynamiques, estrade + bannière (haches croisées) + animation pour le Berserk (estrade de secours en [-4.4, 1.0], à côté du brasero : à repositionner si besoin).
- [x] Arbre de talents du Berserk : `Q.TREES.berserk` (44 nœuds, 75 points) + effets `EFX.bk_*` dans asc-tree.js (entailles sur la proie, hache volante, furie à rage pleine, hurlement, coup de grâce, tempête de haches, bain de sang…). Nœuds lus par cls-berserk.js : `bk_p_bg`, `bk_u_jug`, `bk_p_proie`. Testé en course (coups, esquives, stats).
- [x] Jauge d'énergie rouge (« rage ») pour le Berserk (engine.js, HUD).
- [x] Mise en scène du kit Berserk : Ruée (images rémanentes, sol labouré), Saut de l'exécuteur (caméra, haches en orbite, sol fendu en étoile), Moulinet (haches spectrales `axeMesh`), Riposte en rouge ; hache géante à la fin de Brise-Garde, haches en orbite pendant le Jugement.
- [x] Visuels sur mesure des 10 légendaires/ultra (skills-leg.js : `swirlMat`, `coronaMat`, `riftMat`, `beamMat`, `spearMesh`, `cometMesh`, `chainMesh`, `sigil`, `shockDome`). Leçons : rester sobre en luminosité (le bloom sature vite), poser les effets au sol à y ≥ 0.1 + polygonOffset (dalles surélevées), caméra cinématique avec `camClip`.
- [ ] Versions propres à chaque classe des 10 nouveaux pouvoirs (aujourd'hui même rendu pour tous) ; autres pouvoirs propres au Berserk (charge du taureau, hache boomerang, escalade des colosses).
**Étape 3 — Campagne des Sceaux (§3.1)**
- [x] 1re tranche : `Q.SEIGNEURS` (asc-data.js) — un Seigneur par carte = boss final fixe (+10 % PV, titre « SEIGNEUR — … », jamais tiré avant l'étage 15). Victoire → `D.st.sc_<carte>` (sceau brisé) + son légendaire débloqué pour **toutes** les classes. Affiché sur l'écran des cartes et l'écran de fin. Grotte→Arachnide/Pluie de Comètes, Citadelle→Chevalier déchu/Chaînes du Jugement, Cimes→Sorcière de givre/Œil du Cyclone, Forge→Titan/Javelots Solaires, Néant→Œil abyssal/Lame du Vide. Outil de test : `Q._endRun({ win: true })`.
- [x] **Colosse Originel** (`js/arena/boss4.js`, `AR.XBOSS.originel`) : portail « Le Cœur du Monde » après une victoire sur le Néant quand les 5 sceaux sont brisés (`Q.originelOpen`). Arène de 48 m (`hall(..., { R: 48 })`, `env.arenaR` lu par `R_ARENA` du moteur). 3 phases + cataclysme < 15 % : mains (écrasement suivi), ondes à sauter, pluie d'étoiles, regard (rayons), 4-5 rayons tournants, spirale de projectiles, gravité, bord de l'arène en fusion (phase III), jugement (cercles sûrs), cœur exposé (partie faible). Victoire : +1500 éclats, `D.st.originel`. Testé (toutes les attaques et phases, sans erreur). À équilibrer après des parties réelles (PV ~46 000 de base).
- [x] Décision d'Axel : **les Seigneurs deviennent de NOUVEAUX boss uniques** (les 8 colosses resteront → mini-boss le long des courses, à faire). 1er : **Le Roi-Marionnettiste** (Citadelle, `js/arena/boss5.js`, `AR.XBOSS.marionnettiste`) — roi-bouffon (gros yeux qui suivent le joueur, chapeau à grelots) sur son trône, 3 puis 4 armures vivantes sur des fils ; on le blesse en coupant les fils (barres de contrôle = points faibles, `extraState`). Attaques : charge, trio, cordes à sauter, lustres, ballet, liens (5-15 m), pantin (esquive pour se libérer), dernier acte (il descend : main, projecteurs). Seigneurs uniques : pas d'affixe « gigantesque ». Salle du trône couverte (~11 m) : garder les boss sous le plafond.
- [ ] Seigneurs suivants : Grotte = La Bête des Profondeurs (ver de cristal sous le sol) ; Cimes = boss aérien sur des ponts ; Forge = forgeron colossal ; Néant = boss qui tord la réalité (duel miroir ?). Puis les 8 colosses en mini-boss.
- [ ] (ancien) « Forme Seigneur » des colosses existants (phase finale propre, couronne/aura, présentation) ; lieutenants par carte ; 2 cartes de plus (7 sceaux) ; dialogues PNJ qui évoluent avec les sceaux ; Berserk débloqué par le 1er sceau (actuellement : Citadelle battue).
**Étape 4 — Mutant (§3.3)**
- [x] v1 : **`js/arena/cls-mutant.js`** — verrou : sceau du Néant brisé. ADN = colosse vaincu au moins une fois (bestiaire `D.bes['b_<boss>']`). Bras (attaque de base) : pierre, magma (Titan), mante (Chevalier), hydre (Hydre), araignée (Arachnide) — visibles sur les mains (chez soi seulement). Peau : chair, carapace (Béhémoth), givre (Sorcière), orage (Oiseau-tonnerre). Choix dans `D.st.mut_arm` / `D.st.mut_skin`, écran **Laboratoire** (`asc-lab`, bouton dans la barre du village).
- [x] **Dragon Primordial** (`ux_dragon`, ultra réservé au Mutant via `only`, éveillé à 5 ADN) : dragon procédural, envol, souffle-laser balayé, explosion finale. Testé.
- [x] Arbre de talents compact du Mutant (22 nœuds, `mu_*`).
- [ ] Mutations visibles par les autres joueurs en coop ; emplacements Jambes / Dos / Tête ; instabilité ; autres transformations (Golem, Kraken) ; laboratoire secret du Néant.
**Étape 5 — Domaine perso + village saisonnier (§3.4)**
- [x] Dialogues : crieur, forgeron et sage parlent (point « Parler » devant eux), répliques selon les sceaux brisés et le verrou du Berserk — **`js/arena/asc-talk.js`** (`Q.npcTalk`). La sage annonce le Colosse Originel après 5 sceaux.
- [x] Coffre de la cime (Arbre-Monde) : +40 éclats une fois par jour (`D.st.cime`).
- [ ] Domaine perso, matériaux de boss, chantiers communautaires saisonniers, cycle jour/nuit (`village.js:43`).
**Étape 6 — Pacte (§3.5)**
- [x] Palier max **par carte** (`Q.palMax(map)`, clé `D.st.pm_<carte>`) : corrige l'exploit du palier global. Migration : une carte déjà terminée hérite de l'ancien palier global. Le départ solo est plafonné au palier de la carte (toast). Affiché sur l'écran des cartes. ⚠️ En salon (coop), c'est encore le palier global de l'hôte.
- [ ] Pacte modulable (12-15 conditions réglables) et score par carte ET par classe.
**Étape 7 — Endgame + variété (§3.6, §3.7)**
- [x] Affixes 6 → 9 : Blindé, Implacable, Furieux (`Q.AFFIX` + `Q.applyAffixes` dans asc-combat.js — uniquement des stats du boss, sûr en coop).
- [x] Défis 3 → 6 : Canon de verre, Arcanes déchaînées, Fardeau (`Q.DEFIS` + `Q.onStart`).
- [ ] Serviteurs (6 → ~20, familles par carte), mini-boss par carte, boss secret, raids, primordiaux, saisons de l'Infini.

---

## 7. Finitions et corrections (journal)
- Hitbox d'un boss mort (engine.js `confine`), oral du Pr Boulon synchronisé par l'hôte (`def.net`) et 2× plus court, chemin piégé refait (13 rangées, lumière qui parcourt le chemin, barrière tant que tout le monde n'est pas sur la berge), anti-blocage des monstres (horde.js : contournement puis « s'enfouit et ressort »).
- Couloir des lames : bas-côtés murés, pièges télégraphiés (sol qui rougit, buses qui fument, jets de flammes, ombre des haches).
- Nouveau pouvoir à 4 emplacements pleins : clic ou touches 1-5 (pavé numérique compris) ; 5 = « garder pour la prochaine course » (débloqué, build inchangé).
- Menus ouverts depuis le village : fond = image floutée du village (`BR.Village.snapshot`, `#asc-bd`, liste dans `UI.show`). Écran « Rejoindre » avec un texte propre à l'Ascension.
- Vignettes des cartes : vraies captures `img/maps/<carte>.jpg` (écran des cartes + salon). Le salon 3D a un choix de carte (`data-pick="amap"`, champ `amap` côté serveur relay).
- Leçon de test : quand le panneau du navigateur intégré est caché, `requestAnimationFrame` ne tourne pas → le jeu est en pause (chaque capture d'écran fait avancer une image).
- Équilibrage solo / groupe (retour d'Axel : solo trop facile, à 3 trop dur sur les cartes 4-5) : seul = ennemis +30 % de dégâts, +15 % de PV, +2 de budget de horde par vague ; en groupe = PV de boss +55 %/joueur (au lieu de 75 %), PV des monstres +30 %/joueur (au lieu de 45 %), budget +1,6/joueur (au lieu de 2,4), dégâts −8 % à partir de 3 joueurs. À réajuster selon les retours.
- Berserk : kit de départ uniquement commun (Brise-Garde = variante de `onde`, Jugement du bourreau = variante de `u_lame`).
- Village : retour à sa position après un menu (`VG._last`), souris verrouillée au clic comme en combat.
- Succès annoncés à chaque relance : `Q.data()` renvoyait un nouvel objet à chaque appel → écritures perdues quand un code relisait Q.data() en cours de route. Désormais `Q.data()` met à jour et renvoie toujours le même objet.

---

## 8. PASSATION (fin de session du 28/11/2026) — à lire en premier

**Roi-Marionnettiste (Seigneur de la Citadelle, `js/arena/boss5.js`) : jouable, mais visuel jugé « bâclé » par Axel.**
- Fait : tête de clown d'horreur procédurale (texture peinte sur canevas : losanges noirs, coulures, sourire étalé, craquelures ; yeux injectés qui suivent le joueur ; paupières qui clignent ; mâchoire articulée avec 2 rangées de dents ; cheveux roux ; chapeau déchiré à grelots), moteur d'expressions `face.set(mood)` : `laugh` (rire synthétisé en WebAudio), `scream`, `stare` (tête penchée à 90°), `snarl` (fil coupé) ; tics de tête, tour de tête complet et cou qui s'allonge au dernier acte, craquelures lumineuses, bave. Humeurs branchées sur les attaques (table `MOOD` en fin de fabrique).
- **À FAIRE (demandé par Axel) : refaire le modèle dans Blender** pour un rendu bien plus fin. Blender 4.3 est installé : `C:\Program Files\Blender Foundation\Blender 4.3\blender.exe` (testé en mode sans fenêtre : `blender -b -P script.py`).
  Plan prévu :
  1. Script Python Blender qui génère le roi en objets NOMMÉS séparés (pour garder les animations) : `Robe` (en lambeaux), `Torso` + `Arm_L/R` (modificateur Skin + Subdivision → corps organique maigre et voûté), `Ruff`, `Neck`, `Head` (crâne sculpté : orbites creusées, menton allongé, pommettes, bouche creusée par booléen), `Jaw`, `TeethUp`/`TeethLow`, `Nose`, `Hair` (métaballes), `Hat_Base` + `Horn_i_k` + `Bell_i`, `Hand_L/R` + `Finger_s_f` (un objet par doigt pour pouvoir les plier). Matériaux Principled (couleurs). Export GLB dans `models/marionnettiste.glb`.
  2. Dans `boss5.js` : précharger le GLB avec `THREE.GLTFLoader` (`lib/GLTFLoader.js`) au chargement du script ; dans la fabrique, si le modèle est prêt, cloner la scène et remplacer les maillages procéduraux par les nœuds du GLB (mêmes groupes : `K`, `neck`, `head`, `jaw`, `upper`, `horns`, `hands`), sinon garder le procédural actuel en secours. Remettre la texture peinte du visage (`faceTex`) sur `Head` en recalculant des UV sphériques en JS (u = 0.25 + atan2(x, z)/2π, v = 0.5 + asin(y/r)/π). Garder les yeux procéduraux (texture + suivi du regard).
  3. Faire pareil pour les armures-marionnettes (actuellement des boîtes).
  4. Tester avec le panneau navigateur VISIBLE (sinon le jeu est en pause), caméra rapprochée via `S.cine` (voir l'historique : `s.cine = { at: tête, r: 7, ... }`).

**Ensuite (ordre convenu avec Axel)** : Seigneur de la Grotte = La Bête des Profondeurs (ver de cristal sous le sol) ; puis Cimes (boss aérien sur des ponts), Forge (forgeron colossal), Néant (boss qui tord la réalité) ; puis les 8 colosses en mini-boss dans les courses ; pacte de difficulté ; domaine perso au village ; nouveaux monstres et raids.

**Rappels techniques** : Axel a peu de crédits → petites étapes, toujours tester puis `git push` (le site est en ligne dès le push ; le push marche maintenant depuis le terminal). Incrémenter `?v=` dans index.html à chaque mise en ligne. Le serveur (`C:\Claude\backrooms-relay`, Render) doit être redéployé quand `server.js` change. Les fichiers ont des fins de ligne Windows (CRLF) : dans les scripts Node de remplacement, normaliser `\r\n` → `\n` avant de chercher.
