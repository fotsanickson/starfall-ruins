# STARFALL : LES RUINES

Jeu d'action-aventure 2D en vue de dessus, en **HTML5 / JavaScript vanilla**
(Canvas, ES modules, aucune dépendance). Crossover avec
[STARFALL](https://github.com/fotsanickson/starfall) : les ennemis et le boss
Dreadnought sont réinterprétés dans un décor de ruines fantasy.

Tous les visuels sont générés en code : aucun asset externe.

**Statut** : M3 + finitions d'interface (`v0.3.1`) — voir
[ROADMAP.md](ROADMAP.md) et [agent.md](agent.md).

Le jeu est présenté dans un cadre type borne et affiché en **640×480**
(2× la résolution logique 320×240) pour des pixels deux fois plus fins.

## Lancer le jeu

Depuis ce dossier :

```bat
python -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. Un serveur HTTP est nécessaire pour les
modules ES (`file://` ne fonctionne pas).

## Contrôles prévus

| Touche | Action |
| --- | --- |
| Flèches / WASD | Déplacement |
| Espace | Attaque à l'épée |
| B | Bombe (détruit les murs fissurés, relique requise) |
| I | Inventaire |
| Échap | Pause |
| R | Rejouer après une défaite |

Trois reliques sont à trouver dans des coffres : la **lame** (épée plus
longue et 2 dégâts), la **bombe** (ouvre les murs fissurés) et la **clé**
(ouvre les portes dorées menant au Gardien).

## Structure

```text
index.html      cadre HTML-CSS, Canvas 320x240 affiché en 640x480
src/            boucle de jeu, rendu, cartes, entités, boss
tests/          tests de fumée headless (à partir de M5)
ROADMAP.md      milestones, branches et critères d'acceptation
agent.md        mémoire de développement pour les agents / contributeurs
```
