# Emoji ARC Emoji CAROTTE

Tir à l'arc en versus sur un seul écran, pour la console CAPSLOCK. Des lapins à chapeau, une vie, trois flèches : le dernier lapin debout gagne la manche. Power-ups, mort subite et lapins éliminés qui votent et piègent gardent chaque manche courte.

- 2 à 8 joueurs, chacun avec son téléphone comme manette.
- Le jeu tourne dans la console CAPSLOCK : il ne se lance pas seul.

## Jouer

1. Ouvrez une console CAPSLOCK et créez un salon.
2. Dans « Jeux extérieurs », collez l'adresse de ce dépôt : `https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte`.
3. Cliquez « Importer le jeu ». La console télécharge la dernière release et affiche le jeu comme « non vérifié ».
4. Rejoignez le salon avec les téléphones, puis lancez le jeu.

### Avant la partie

La TV affiche les joueurs et les réglages. Chaque téléphone a une croix et un bouton « Valider ».

- Chaque joueur choisit son chapeau avec ◀ ▶. Deux joueurs n'ont jamais le même chapeau.
- Chaque joueur appuie sur « Valider » quand il est prêt.
- L'hôte choisit une ligne avec ▲ ▼ et change sa valeur avec ◀ ▶ : mode (manches ou points), objectif, carte, thème, mort subite, flèches au départ, vitesse de course, hauteur de saut, vitesse du jeu, objets, rattrapage, rôle des lapins éliminés et power-ups activés.
- Quand tous les joueurs sont prêts, l'hôte valide « Lancer la partie ».
- L'hôte peut aussi ouvrir l'éditeur de cartes avec « ✏️ Éditeur ».

### Contrôles

Les manettes sont en paysage seulement : la plateforme verrouille l'orientation du téléphone, ou demande de le tourner.

| Élément de la manette | Geste                        | Action                                            |
| --------------------- | ---------------------------- | ------------------------------------------------- |
| Joystick (gauche)     | Pencher à gauche ou à droite | Courir                                            |
| Bouton « Sauter »     | Appuyer                      | Sauter (une deuxième fois en l'air : double saut) |
| Zone de tir (droite)  | Glisser dans une direction   | Tirer dans une des 16 directions                  |
| Zone de tir           | Toucher sans glisser         | Tirer devant soi                                  |
| Bouton « Dash »       | Appuyer                      | Dash de 3 tuiles devant soi (1 s de recharge)     |

Avec l'option d'accessibilité de la manette, la zone de tir devient 8 boutons fléchés, un par direction.

La manette n'affiche pas de texte en jeu. Sous la carte, la télé montre une carte par joueur : son lapin, son nom, ses points, une carotte par flèche et une icône par effet en cours. Le carquois vide clignote en rouge.

Un lapin éliminé a une autre manette jusqu'à la fin de la manche : un bouton par power-up proposé au vote, une croix pour déplacer son piège et un bouton « Lâcher une flèche ».

### Règles

- Une flèche élimine le lapin qu'elle touche, y compris son tireur.
- Une flèche tirée se plante dans le décor. Passez dessus pour la ramasser (6 flèches au plus).
- Sauter sur la tête d'un lapin ne l'élimine pas, mais fait sauter plus haut.
- Chaque carte boucle de gauche à droite ou de haut en bas, jamais les deux.
- Si tous les lapins meurent en même temps, la manche est nulle.
- Mode manches : le premier à 5 manches gagne (réglable). Mode points : élimination +1, manche gagnée +2, bonus +1 après un rebond, en l'air ou pour deux éliminations d'un coup, −1 pour s'éliminer soi-même ; le premier à 10 gagne.
- Des objets apparaissent au sol. Un objet donne un buff à celui qui le ramasse, ou un debuff à tous ses ennemis.
- Après 60 s, la mort subite commence : la carte ne boucle plus, les bords avancent et des flèches tombent du plafond en traversant les murs, et chaque lapin reçoit une flèche toutes les 3 s. Sur une carte qui boucle de haut en bas, les bords avancent depuis le haut et le bas.
- Un lapin éliminé vote pour le prochain objet et lâche des flèches pièges depuis le plafond. Ces flèches traversent les murs et ne donnent de point à personne.
- Au début de chaque manche, les joueurs au score le plus bas reçoivent un buff (rattrapage).

### Surfaces

| Surface               | Effet                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pics                  | Occupent une demi-tuile, collés au mur voisin. Éliminent le lapin qui touche les pointes, sans point pour personne. Les autres faces sont un mur. |
| Surface rebondissante | Relance les lapins plus haut qu'un saut, les repousse sur les côtés et renvoie les flèches.                                                       |
| Zone lente            | Traversable. Les lapins et les flèches s'y déplacent deux fois moins vite.                                                                        |
| Bloc friable          | Casse 0,6 s après qu'un lapin s'y pose, puis revient après 5 s.                                                                                   |
| Grillage              | Arrête les lapins. Les flèches passent au travers.                                                                                                |

Le bouclier absorbe aussi une touche des pics.

### Cartes

Les cartes sont au format 5:4, de 20 × 16 à 60 × 48 tuiles : Le Potager, Les Clapiers et Le Puits font 35 × 28 ; Le Terrier et La Serre font 40 × 32. Le Potager, Les Clapiers, Le Terrier et La Serre bouclent de gauche à droite. Le Puits boucle de haut en bas : ses côtés sont des murs.

### Éditeur de cartes

L'éditeur part de la carte choisie dans « Carte » (Le Potager pour la rotation ou le hasard).

- Chaque joueur déplace son curseur au joystick, sans gravité ni collision. Son bloc est écrit sur la télé, près du curseur.
- ◀ ▶ choisit le bloc : mur, pics (4 sens), rebond, zone lente, bloc friable, grillage, apparition d'un lapin, apparition d'un objet.
- « Poser » place le bloc sur la case du curseur ; « Effacer » vide la case. Les deux boutons sont côte à côte. Tenir le bouton peint en se déplaçant.
- « Tester » (hôte, au-dessus du joystick) lance une partie sur la carte, avec les réglages du salon. À la fin, ou avec le bouton « ✏️ Éditeur » de la manette de l'hôte, on revient à l'éditeur.
- « Quitter » (hôte) revient au salon. La carte reste en mémoire jusqu'à la fermeture du jeu.
- Il faut au moins 2 points d'apparition de lapin et 1 point d'objet pour tester.

### Thèmes

Chaque carte a son thème visuel. L'hôte peut imposer un thème pour toute la partie avec le réglage « Thème ».

| Thème         | Cartes               |
| ------------- | -------------------- |
| Gelée Aero    | Le Potager, La Serre |
| Bonbon pastel | Les Clapiers         |
| Synthwave     | Le Terrier           |
| Evil          | Le Puits             |

### Power-ups

| Power-up                  | Effet                                    | Durée                       |
| ------------------------- | ---------------------------------------- | --------------------------- |
| 🛡️ Bouclier               | Absorbe une touche                       | Jusqu'à la touche           |
| 💥 Flèches explosives     | Explosion à l'impact, tireur compris     | 9 tirs                      |
| 🏀 Flèches rebondissantes | 3 rebonds sur les murs                   | 9 tirs                      |
| ⚡ Flèches éclair         | Ni gravité ni temps de trajet            | 9 tirs                      |
| 🔱 Tir multiple           | 3 flèches en éventail pour le prix d'une | 9 tirs                      |
| 🌀 Flèches pièges         | Traversent les murs, hors carquois       | 3 tirs                      |
| ♾️ Munitions infinies     | Les tirs ne coûtent pas de flèche        | 10 s                        |
| 👻 Dash fantôme           | Le dash traverse les murs de 1 tuile     | Jusqu'à la fin de la manche |
| 😵 Vertige (ennemis)      | Gauche et droite inversées               | 15 s                        |
| 🔄 Tir inversé (ennemis)  | Tirs dans la direction opposée           | 15 s                        |
| 🐌 Lenteur (ennemis)      | Course −40 %                             | 10 s                        |
| 🧹 Retrait (ennemis)      | Retire tous leurs power-ups              | Immédiat                    |

## Développer

Prérequis : Node.js 24 ou plus récent, et une console CAPSLOCK lancée en local (dépôt EpiAirConsole).

1. Installez les dépendances : `npm install`.
2. Copiez `.env.example` en `.env` si votre console n'est pas sur `http://localhost:8080`.
3. Lancez le jeu : `npm run dev` (port 5175).
4. Sur la console, cochez « Mode développeur », puis chargez le jeu local `http://localhost:5175/`.
5. Ajoutez des manettes avec le simulateur et lancez la partie.

Le serveur de développement transmet `/sdk/` à la console. Le code se recharge à chaque modification.

| Commande            | Rôle                                               |
| ------------------- | -------------------------------------------------- |
| `npm test`          | Tests unitaires (Vitest)                           |
| `npm run lint`      | ESLint                                             |
| `npm run format`    | Prettier                                           |
| `npm run build`     | Contrôle des types et build dans `dist/`           |
| `npm run sdk:types` | Met à jour `sdk/sdk-screen.d.ts` depuis la console |

### Structure

| Fichier                           | Rôle                                                              |
| --------------------------------- | ----------------------------------------------------------------- |
| `manifest.json`                   | Manifeste du jeu lu par la console                                |
| `src/world.ts`                    | Simulation d'une manche (sans navigateur, testée)                 |
| `src/map.ts`                      | Les cinq cartes, leurs surfaces et le sens de la boucle           |
| `src/lobby.ts`, `src/settings.ts` | Avant la partie : chapeaux et réglages de l'hôte                  |
| `src/editor.ts`                   | Éditeur de cartes : curseurs, blocs posés, carte jouable          |
| `src/powerups.ts`                 | Liste des power-ups, icônes et noms                               |
| `src/match.ts`                    | Manches, points, lapins éliminés, vote et rattrapage              |
| `src/gestures.ts`                 | Lecture du joystick, du bouton saut et de la zone de tir          |
| `src/render.ts`, `src/hats.ts`    | Dessin sur le canvas et animations des lapins                     |
| `src/art/`                        | Rendus Blender (`bitmaps/`) et dessins SVG de secours             |
| `src/controller.ts`               | Manettes (avant la partie, en jeu, éliminé) et texte du téléphone |
| `src/main.ts`                     | Connexion au SDK et boucle de jeu à 60 Hz                         |
| `src/config.ts`                   | Valeurs ajustables (vitesses, flèches, power-ups, mort subite)    |

## Publier une version

1. Changez la version dans `manifest.json` et `package.json`.
2. Complétez `CHANGELOG.md`.
3. Poussez un tag `vX.Y.Z` égal à cette version.

Le workflow `release.yml` crée la release avec l'archive `game.zip` : `manifest.json`, `CREDITS.md` et le dossier `dist/`.

## Licence

MIT. Voir [LICENSE](LICENSE) et [CREDITS.md](CREDITS.md).
