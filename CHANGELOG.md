# Journal des modifications

Ce fichier suit le format [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le [versionnage sémantique](https://semver.org/lang/fr/).

## [Non publié]

### Ajouté

- Nouveaux graphismes en SVG, ronds et brillants : lapins avec un arc, chapeaux, flèches-carottes, surfaces et décors.
- Quatre thèmes visuels : Gelée Aero, Bonbon pastel, Synthwave et Evil. Chaque carte a le sien.
- Réglage « Thème » : l'hôte peut imposer un thème pour toute la partie.
- Animations des lapins : respiration, course, saut, dash avec traînée, recul au tir et éclatement à l'élimination.

### Modifié

- Les pics n'occupent plus qu'une demi-tuile, côté socle : collisions et dessin. Les flèches passent dans la moitié vide.

## [3.0.0] - 2026-12-11

### Ajouté

- Surfaces : pics orientés, surfaces rebondissantes, zones lentes et blocs friables qui reviennent après 5 s.
- Cartes qui bouclent de haut en bas. En mort subite, leurs bordures avancent depuis le haut et le bas.
- Deux nouvelles cartes : La Serre (boucle de gauche à droite) et Le Puits (boucle de haut en bas).

### Modifié

- Les cartes passent de 32 × 18 à 40 × 22 tuiles : la vue est plus large. Les textes gardent leur taille.
- Le Potager, Les Clapiers et Le Terrier sont redessinés et reçoivent des surfaces.

### Corrigé

- Avec beaucoup de joueurs, la ligne des scores ne couvre plus le nom de la manche.

## [2.0.0] - 2026-12-11

### Ajouté

- Écran d'avant-partie sur la TV : chaque joueur choisit un chapeau (deux joueurs n'ont jamais le même) et se déclare prêt.
- Réglages de l'hôte : mode, objectif, carte, mort subite, flèches au départ, vitesse de course, hauteur de saut, vitesse du jeu, fréquence des objets, rattrapage, rôle des lapins éliminés et power-ups activés.
- Mode points : élimination +1, manche gagnée +2, bonus après un rebond, en l'air ou pour une élimination multiple, −1 pour s'éliminer soi-même.
- Dash avec un bouton « Dash » : 3 tuiles, 1 s de recharge, un seul en l'air.
- Objets au sol et 11 power-ups : bouclier, flèches explosives, rebondissantes et éclair, tir multiple, munitions infinies, dash fantôme ; vertige, tir inversé, lenteur et retrait pour les ennemis.
- Rattrapage : un buff pour les joueurs au score le plus bas au début de chaque manche.
- Mort subite : la boucle s'arrête, des bordures mortelles avancent et des flèches tombent au-dessus des lapins après une alerte.
- Lapins éliminés : ils votent pour le prochain objet et lâchent des flèches depuis le plafond, avec une recharge.
- Deux nouvelles cartes : Les Clapiers et Le Terrier. Le Potager reçoit des points d'apparition d'objets.
- Sous-titres des événements importants sur la TV ; effets actifs affichés sur la TV et sur le téléphone, avec une icône et un texte.
- Option « pas d'effets clignotants » : les explosions n'ont plus de flash plein.

## [1.0.0] - 2026-12-11

### Ajouté

- Cœur du jeu : course, saut, double saut, tir dans 8 directions avec 0,2 s entre deux tirs.
- Flèches qui se plantent et se ramassent, carquois de 3 à 6 flèches, une vie par manche.
- Carte de 32 × 18 tuiles qui boucle de gauche à droite.
- Mode manches : le premier à 5 manches gagne le match.
- Lapins à chapeau dessinés avec des rectangles de couleur, un chapeau par forme de joueur.
- Manette avec un joystick, un bouton saut et une zone de tir.
- Options d'accessibilité : mode lent et taille des textes.
- Release automatique de l'archive `game.zip` sur un tag `vX.Y.Z`.

[Non publié]: https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte/compare/v3.0.0...HEAD
[3.0.0]: https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte/compare/v2.0.0...v3.0.0
[2.0.0]: https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte/releases/tag/v1.0.0
