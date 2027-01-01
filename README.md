# סימולטור ירושלים — Jérusalem Simulator

Prototype de jeu de gestion de foule dans une ville low-poly inspirée de Jérusalem.
Jouable dans le navigateur, sans compte et sans installation.

**Jeu de fiction, sans lien avec la police israélienne ni avec aucune institution.**
La force représentée est une unité d'ordre municipal inventée (uniforme, véhicules et
enseignes inventés). Aucun insigne, aucun logo officiel. Pas de sang, pas de violence graphique.

## Jouer

Ouvrir `index.html` (ou l'URL GitHub Pages). Sur PC : ZQSD/WASD + souris, touches 1-3 pour
les ordres, 4-6 pour les formations. Sur téléphone : joystick à gauche, glisser pour regarder.

## Le jeu

- Vue troisième personne, caméra derrière l'agent.
- Une portion de ville : rue Jaffa avec le tramway, immeubles de pierre, marché de Mahane
  Yehuda, remparts et dômes en arrière-plan.
- Une foule de piétons simulée (~230 personnages) qui circule, avec des attroupements qui
  apparaissent à des points fixes de la carte.
- Une jauge de tension par attroupement : elle monte si on ne fait rien, elle baisse si on
  gère bien. À 100, incident (pénalité). À 4 ou moins, attroupement réglé (+150).
- Trois ordres (disperser, contenir, dialoguer) et trois formations (ligne, cordon, retrait),
  chacun avec un effet propre sur la tension et un temps de recharge.
- Score et record sauvegardé en local (`localStorage`).
- Interface en hébreu (RTL) par défaut, français, anglais.

## Technique

- Three.js r160 en modules ES, vendorisé dans `vendor/three.module.min.js`.
- HTML/CSS/JS statique, aucun build : le dépôt se publie tel quel sur GitHub Pages.
- Pas de textures externes : toutes les textures sont générées au chargement sur des canvas.
- Rendu léger : matériaux Lambert, pas d'ombres dynamiques, foule en `InstancedMesh`,
  pixel ratio plafonné, brouillard pour la profondeur.

## Structure

```
index.html      interface + importmap
css/style.css   interface (HUD, RTL, tactile)
js/i18n.js      hébreu / français / anglais
js/world.js     ville low-poly, tramway, marché, remparts
js/crowd.js     piétons instanciés + logique des attroupements
js/player.js    agent joueur, unité de 4 collègues, formations
js/main.js      boucle de jeu, caméra, entrées, HUD, score
vendor/         three.js r160
```
