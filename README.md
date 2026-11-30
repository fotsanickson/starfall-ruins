# STARFALL : LES RUINES

Jeu d'action-aventure 2D en vue de dessus, en **HTML5 / JavaScript vanilla**
(Canvas, ES modules, aucune dépendance). Crossover avec
[STARFALL](https://github.com/fotsanickson/starfall) : les ennemis et le boss
Dreadnought sont réinterprétés dans un décor de ruines fantasy.

Tous les visuels sont générés en code : aucun asset externe.

**Statut** : initialisation du dépôt — voir [ROADMAP.md](ROADMAP.md) et
[agent.md](agent.md).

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
| I | Inventaire |
| Échap | Pause |

## Structure

```text
index.html      page Canvas 320x240 mise à l'échelle
src/            boucle de jeu, rendu, cartes, entités, boss
tests/          tests de fumée headless (à partir de M5)
ROADMAP.md      milestones, branches et critères d'acceptation
agent.md        mémoire de développement pour les agents / contributeurs
```
