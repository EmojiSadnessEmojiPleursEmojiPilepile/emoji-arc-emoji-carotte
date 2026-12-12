# Journal des modifications

Ce fichier suit le format [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le [versionnage sémantique](https://semver.org/lang/fr/).

## [Non publié]

## [4.0.0] - 2026-12-12

### Ajouté

- Décors rendus en 3D avec Blender pour les 4 thèmes : un paysage de fond par thème, murs en gelée d'un seul bloc, pics, surfaces rebondissantes, grillage, zones lentes translucides, blocs friables et motif de mort subite.
- Icônes des 12 power-ups en confiserie, dans les bulles, au-dessus des lapins et dans les colonnes des joueurs.
- Explosion en boule de sucre animée, bouclier en bulle et éclair lumineux des flèches éclair.
- Lapins en bonbon gélifié rendus en 3D avec Blender : 24 images par couleur (repos, course, saut, dash, élimination, tir dans 5 directions).
- Couvre-chefs en confiserie (réglisse, guimauve, caramel, sucre d'orge…), carottes gélifiées, bulles de power-up et éclats de bonbon, rendus avec Blender.
- Quatre thèmes visuels : Gelée Aero, Bonbon pastel, Synthwave et Evil. Chaque carte a le sien.
- Réglage « Thème » : l'hôte peut imposer un thème pour toute la partie.
- Animations des lapins : respiration, course, saut et atterrissage, dash avec traînée, tir tourné vers la cible, apparition avec étincelles, élimination en éclats de bonbon.
- Carottes : traînée de sucre en vol, vibration une fois plantées.
- Power-up « Flèches pièges » : 3 tirs qui traversent les murs et ne sortent pas du carquois.
- Surface « grillage » : elle arrête les lapins et laisse passer les flèches. Ajoutée aux Clapiers, au Terrier et à La Serre.
- Murs de mort subite texturés selon le thème, avec un bord net.
- En mort subite, chaque lapin reçoit une flèche toutes les 3 s.
- Manettes en paysage seulement : la plateforme verrouille l'orientation.
- En jeu, la manette n'a plus de bandeau de texte. La télé montre l'état de chaque joueur dans deux colonnes, à gauche et à droite de la carte : lapin, points, carottes, effets. La carte prend toute la hauteur de l'écran.
- Manette de l'éditeur sur 3 lignes : « Tester » et « Quitter » au-dessus du joystick, « Poser » et « Effacer » côte à côte.
- Éditeur de cartes : curseurs au joystick, choix du bloc, pose, effacement et partie de test. Pendant le test, le bouton « ✏️ Éditeur » de l'hôte ramène à l'éditeur.

### Modifié

- Les pics n'occupent plus qu'une demi-tuile, collés au mur voisin, sans socle : collisions et dessin. Les flèches passent dans la moitié vide.
- Les flèches qui tombent du plafond (pièges des lapins éliminés, mort subite) traversent les murs.
- Les cartes passent au format 5:4 et grandissent : 35 × 28 (Le Potager, Les Clapiers, Le Puits) et 40 × 32 (Le Terrier, La Serre).
- Les murs voisins forment un seul bloc, sans espace entre eux.
- Les lapins et les carottes sont 1,5 fois plus grands, avec leur zone de touche. Un lapin fait 1,2 × 1,65 tuile ; la portée de l'explosion passe à 2,4 tuiles.
- Un tir à l'horizontale part 8° vers le haut, et les carottes tombent un peu moins vite (gravité de 36 à 30) : elles vont plus loin.
- La zone de tir reconnaît 16 directions (secteurs de 22,5°) au lieu de 8. Les 8 boutons de l'option d'accessibilité ne changent pas.
- Un objet sur deux montre son power-up dans la bulle ; les autres restent mystère (« ? »).
- Période de grâce : un saut depuis le sol reste possible 0,1 s après avoir quitté un bord.
- Le bouton « Dash » de la manette est grisé pendant sa recharge.
- Les cartes sont adaptées aux lapins plus grands : passages de 2 cases de large et de haut au moins.
- Les cartes sont reprises pour supprimer les endroits inaccessibles et les pièges sans sortie. Elles ont des formes plus variées : planches fines, rebords, escaliers flottants, plateformes en T, îlots, jardinières en U, étagères en grillage, épines sous une plateforme.
- Au repos, le lapin alterne ses deux images de respiration.
- Les 5 cartes sont redessinées : murs épais pour se cacher, murs et plafonds rebondissants pour les tirs en ricochet, ponts et trappes friables au-dessus de pics, tremplins, grillages et zones lentes. Chaque carte garde 8 apparitions, au moins 4 objets et quelques murs de 1 tuile.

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

[Non publié]: https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte/compare/v4.0.0...HEAD
[4.0.0]: https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte/compare/v3.0.0...v4.0.0
[3.0.0]: https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte/compare/v2.0.0...v3.0.0
[2.0.0]: https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte/releases/tag/v1.0.0
