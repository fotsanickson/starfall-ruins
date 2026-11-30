# Roadmap — STARFALL : LES RUINES

## Décisions de cadrage

- **Stack** : HTML5 + JavaScript vanilla, Canvas, ES modules, sans bundler ni
  dépendance. Résolution logique 320x240, boucle à pas fixe 60 FPS.
- **Genre** : action-aventure top-down, ruines fantasy, 6 à 8 salles.
- **Crossover STARFALL** : uniquement les ennemis et le boss.
- **Hors périmètre v1** : power-ups W/S/B/L, combo x5, palette néon / filtre
  CRT / chiptune, sauvegarde `localStorage`.
- **Git** : `main` stable, `dev` d'intégration, une branche `dev-Mx-...` par
  milestone. Fusion `dev-Mx` → `dev` → `main`, puis tag `v0.x.0`.

## Mapping crossover

| STARFALL | STARFALL : LES RUINES |
| --- | --- |
| Drone (vol en zigzag) | Drone des ruines |
| Darter (plongeon) | Darter — charge en ligne droite |
| Gunner (tir visé) | Sentinelle — tir visé |
| Tank (blindé) | Golem — blindé, plus de PV |
| Dreadnought, phase < 50 % | Gardien des Ruines — boss final à 2 phases |

## Milestones

- [x] **M0 — Fondations** · `dev-M0-foundations` · tag `v0.0.1`
  - Dépôt, ignore, README, ROADMAP, agent.md, `index.html`, boucle de jeu,
    input clavier, canvas mis à l'échelle.
  - **Acceptation** : `python -m http.server 8000` → écran stable, 0 erreur
    console.

- [x] **M1 — Monde & déplacement** · `dev-M1-world-movement` · tag `v0.1.0`
  - Tuiles 16 px, 6–8 salles, collisions AABB, caméra, portes, sprites
    pixel art procéduraux.
  - **Acceptation** : traverser toutes les salles sans traverser les murs.

- [x] **M2 — Combat & ennemis** · `dev-M2-combat-enemies` · tag `v0.2.0`
  - Épée, PV, invulnérabilité, 4 archétypes crossover, projectiles, HUD
    cœurs, mort / restart.
  - **Acceptation** : battre les 4 types d'ennemis, game over fonctionnel.

- [x] **M3 — Items & progression** · `dev-M3-items-progression` · tag `v0.3.0`
  - Coffres, inventaire (`I`), reliques lame / bombe / clé, porte verrouillée.
  - **Acceptation** : un passage est bloqué puis ouvert par un objet trouvé.

- [ ] **M4 — Boss & boucle complète** · `dev-M4-boss-loop` · tag `v0.4.0`
  - Salle finale, Dreadnought 2 phases, barre de PV, attaques télégraphiées,
    écran de victoire, reset de run.
  - **Acceptation** : run complète titre → boss en moins de 10 min, victoire
    et défaite possibles.

- [ ] **M5 — Finition & tests** · `dev-M5-polish-tests` · tag `v0.5.0`
  - Menus / pause, fondus, particules, test de fumée headless, README joueur.
  - **Acceptation** : `node tests/smoke.mjs` vert, console propre.

## Règles de branche

1. `git switch dev`, puis `git switch -c dev-Mx-slug dev`.
2. Commits préfixés `feat(Mx): ...` (ou `fix(Mx): ...`, `docs(Mx): ...`).
3. À la fin : merge de `dev-Mx-slug` dans `dev`, puis `dev` dans `main`.
4. Tag annoté `v0.x.0` sur `main`, suppression de `dev-Mx-slug`.
5. `agent.md` mis à jour avec le nouvelle état et la prochaine action.
6. `main` doit rester jouable en permanence ; pas de commit direct sur `main`.

## Définition de done (par milestone)

- Critère d'acceptation vérifié dans le navigateur.
- Aucune erreur dans la console navigateur.
- `dev` et `main` à jour, tag créé, `agent.md` à jour.
