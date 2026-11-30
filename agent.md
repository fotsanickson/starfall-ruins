# agent.md — mémoire de développement

Ce fichier est la **source de vérité** pour toute reprise du développement.
Le lire avant toute modification, et le mettre à jour à la fin de chaque
milestone. Roadmap détaillée : [ROADMAP.md](ROADMAP.md).

## 1. Projet

- **Nom** : STARFALL : LES RUINES.
- **Objectif** : action-aventure 2D top-down, crossover avec STARFALL
  (https://github.com/fotsanickson/starfall), thème ruines fantasy.
- **Périmètre v1** : 6–8 salles, 4 types d'ennemis, 3 reliques, un boss final
  à 2 phases, écran de victoire.
- **Crossover retenu** : ennemis (Drone, Darter, Gunner, Tank) et boss
  Dreadnought uniquement.
- **Exclu de la v1** : power-ups W/S/B/L, combo x5, palette néon, filtre CRT,
  chiptune, sauvegarde `localStorage`.

## 2. Stack et conventions

- HTML5 + **JavaScript vanilla**, Canvas 2D, **ES modules** (pas de bundler,
  pas de dépendance npm).
- Résolution logique **320x240**, mise à l'échelle en `image-rendering:
  pixelated`, boucle à pas fixe **60 FPS**.
- Sprites et effets **générés en code**, aucun asset externe.
- Style de code : 2 espaces, noms en `camelCase`, constantes en `SCREAMING_SNAKE_CASE`,
  commentaires en français.
- Fichiers : `src/main.js` (bootstrap), `config.js` (constantes), `input.js`,
  `render.js`, `map.js`, `entities.js`, `boss.js`, `game.js`.

## 3. Arborescence actuelle

```text
starfall-ruins/
  .gitignore
  README.md
  ROADMAP.md
  agent.md           <- ce fichier
  index.html         <- cadre type borne, Canvas 320x240 affiché en 640x480
  package.json       <- type: module (aucune dépendance)
  src/
    config.js        <- constantes, résolution, palette
    input.js         <- clavier : état maintenu / appuyé une fois, axis()
    render.js        <- primitives Canvas (rect, poly, line, circle, ellipse, text)
    map.js           <- 7 salles, collisions, portes, coffres, murs fissurés
    entities.js      <- joueur (épée/PV), 4 ennemis, projectiles
    game.js          <- états title/playing/paused/inventory/gameover, reliques
    main.js          <- boucle à pas fixe 60 FPS, hook #debug
  tests/
    logic-m2.mjs     <- vérifications headless du combat
    logic-m3.mjs     <- vérifications headless de la progression
    .gitkeep         <- smoke test prévu en M5
```

## 4. Stratégie de branches

```text
main  (stable, toujours jouable)
  └── dev  (intégration)
        ├── dev-M0-foundations  (fusionnée et supprimée)
        ├── dev-M1-world-movement  (fusionnée et supprimée)
        ├── dev-M2-combat-enemies  (fusionnée et supprimée)
        ├── dev-M3-items-progression  (fusionnée et supprimée)
        ├── dev-M4-boss-loop
        └── dev-M5-polish-tests
```

- Les six branches de milestone existent déjà, créées depuis `dev` sur le
  commit initial. Travailler sur `dev-Mx-...`, jamais directement sur `main`.
- Commits préfixés `feat(Mx):`, `fix(Mx):`, `docs(Mx):`.
- Fin de milestone : merge `dev-Mx` → `dev` → `main`, tag annoté `v0.x.0` sur
  `main`, suppression de la branche de milestone, mise à jour de ce fichier.
- Remote `origin` : `https://github.com/fotsanickson/starfall-ruins.git`.
  Dépôt GitHub **créé et poussé** : `main`, `dev` et les tags `v0.0.1` →
  `v0.2.0` sont en ligne ; les pushes suivants se font avec
  `git push origin <branche>` et `git push origin --tags`.

## 5. État des milestones

| Milestone | Branche | Tag | État |
| --- | --- | --- | --- |
| M0 — Fondations | `dev-M0-foundations` | `v0.0.1` | [x] terminé |
| M1 — Monde & déplacement | `dev-M1-world-movement` | `v0.1.0` | [x] terminé |
| M2 — Combat & ennemis | `dev-M2-combat-enemies` | `v0.2.0` | [x] terminé |
| M3 — Items & progression | `dev-M3-items-progression` | `v0.3.0` | [x] terminé |
| M4 — Boss & boucle complète | `dev-M4-boss-loop` | `v0.4.0` | [ ] à faire |
| M5 — Finition & tests | `dev-M5-polish-tests` | `v0.5.0` | [ ] à faire |

## 5.1 État courant (30/11/2026)

- M0 : boucle 60 FPS, input, états titre/jeu/pause, tag `v0.0.1`.
- M1 : 7 salles, collisions AABB, caméra, portes bidirectionnelles,
  tag `v0.1.0`.
- M2 validé : épée, 3 PV, invulnérabilité, HUD cœurs, mort/restart,
  Drone/Darter/Gunner/Tank, projectiles, portes verrouillées pendant le
  combat, **0 erreur console** dans le navigateur.
- M3 validé dans le navigateur : 3 coffres, reliques lame (2 dégâts / portée
  18), bombe (`B` détruit les murs fissurés), clé (portes dorées de la salle 6),
  inventaire (`I`), messages d'événement, reset complet en **0 erreur console**.
- Tests logiques Node verts : `M2 LOGIC OK` et
  `M3 LOGIC OK | chests=ok blade=ok bomb=ok key=ok inventory=ok reset=ok`.
- Correctif input majeur : `Input.consume()` et `endFrame()` ne nettoient que
  les appuis traités — une touche arrivée après la dernière update n'est plus
  perdue, et un appui n'est plus traité deux fois dans la même frame.
- Interface retravaillée (`dev-ui-polish`, `v0.3.1`) : sprites et ennemis à
  silhouettes (contours, ombres, plaques), tuiles texturées, coffres en 3D,
  cadre HTML-CSS et scaling **2×** (640×480) au lieu de 3×. Vérifié dans le
  navigateur : 315 couleurs distinctes, 71 819 pixels non vides, 0 erreur
  console. Les tests logiques M2/M3 restent verts.
- `window.__game` est exposé avec `#debug` dans l'URL pour les tests.
- Serveur local utilisé pour la vérification : `python -m http.server 8000`.

## 6. Commandes utiles

PowerShell (les outils ne sont **pas** dans le PATH sur cette machine) :

```powershell
$git = 'C:\Program Files\Git\cmd\git.exe'
$node = 'C:\Program Files\nodejs\node.exe'

# Lancer le jeu
python -m http.server 8000      # puis http://localhost:8000

# Git (le partage UNC exige safe.directory)
& $git -c safe.directory='*' switch -c dev-M1-world-movement dev
& $git -c safe.directory='*' add .
& $git -c safe.directory='*' commit -m "feat(M1): ..."
& $git -c safe.directory='*' tag -a v0.1.0 -m "M1"

# Test de fumée (à partir de M5)
& $node tests/smoke.mjs
```

## 7. Particularités de l'environnement

- Le workspace est un **partage UNC** :
  `\\e-srvdata.ensimlan.univ-lemans.fr\e2508372\Home\Documents\Projet par défaut`.
- `git` est installé mais **pas dans le PATH** : toujours utiliser le chemin
  complet et `-c safe.directory='*'`, sinon erreur « dubious ownership ».
- `node` est installé (`C:\Program Files\nodejs\node.exe`) mais pas dans le PATH.
- `python` 3.14.8 est disponible dans le PATH.
- `gh` (GitHub CLI) n'est pas installé : créer le dépôt GitHub via le site web
  ou fournir un accès/token pour le créer via l'API.
- `browse` 0.1.5 est installé et connecté au navigateur Edge (Chrome-family) ;
  pilotage via `tools.browse.*`, avec `world: "main"` pour lire `window.__game`.

## 8. Prochaine action

Commencer **M4 — Boss & boucle complète** sur `dev-M4-boss-loop` : salle
finale (salle 6), boss Dreadnought à 2 phases sous 50 % de PV, barre de PV,
attaques télégraphiées, écran de victoire et reset de run. Réutiliser
`Player`, `GameMap`, les ennemis, les reliques et la caméra sans les réécrire.

## 9. Points à confirmer avec l'utilisateur

- ✅ Dépôt GitHub créé et poussé (demande réglée le 30/11/2026).
- ✅ Reliques M3 retenues telles quelles (demande réglée).
- ✅ Interface « trop carrée » corrigée en `v0.3.1` (choix retenu : sprites
  détaillés + UI soignée, scaling 2×).
- Retour utilisateur (30/11/2026) : repasser en **mode confirmation avant
  action** après M3 (ne pas enchaîner M4/M5 automatiquement).
- Ajouts ultérieurs possibles : audio WebAudio minimal, filtre CRT, sauvegarde
  localStorage.
