# Emoji ARC Emoji CAROTTE

Tir à l'arc en versus sur un seul écran, pour la console CAPSLOCK. Des lapins à chapeau, une vie, trois flèches : le dernier lapin debout gagne la manche. Le premier à 5 manches gagne le match.

- 2 à 8 joueurs, chacun avec son téléphone comme manette.
- Le jeu tourne dans la console CAPSLOCK : il ne se lance pas seul.

## Jouer

1. Ouvrez une console CAPSLOCK et créez un salon.
2. Dans « Jeux extérieurs », collez l'adresse de ce dépôt : `https://github.com/EmojiSadnessEmojiPleursEmojiPilepile/emoji-arc-emoji-carotte`.
3. Cliquez « Importer le jeu ». La console télécharge la dernière release et affiche le jeu comme « non vérifié ».
4. Rejoignez le salon avec les téléphones, puis lancez la partie.

### Contrôles

| Élément de la manette | Geste                        | Action                                            |
| --------------------- | ---------------------------- | ------------------------------------------------- |
| Joystick (gauche)     | Pencher à gauche ou à droite | Courir                                            |
| Bouton « Sauter »     | Appuyer                      | Sauter (une deuxième fois en l'air : double saut) |
| Zone de tir (droite)  | Glisser dans une direction   | Tirer dans une des 8 directions                   |
| Zone de tir           | Toucher sans glisser         | Tirer devant soi                                  |

Avec l'option d'accessibilité de la manette, la zone de tir devient 8 boutons fléchés, un par direction.

### Règles

- Une flèche élimine le lapin qu'elle touche, y compris son tireur.
- Une flèche tirée se plante dans le décor. Passez dessus pour la ramasser (6 flèches au plus).
- Sauter sur la tête d'un lapin ne l'élimine pas, mais fait sauter plus haut.
- La carte boucle de gauche à droite.
- Si tous les lapins meurent en même temps, la manche est nulle.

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

| Fichier                        | Rôle                                                     |
| ------------------------------ | -------------------------------------------------------- |
| `manifest.json`                | Manifeste du jeu lu par la console                       |
| `src/world.ts`                 | Simulation d'une manche (sans navigateur, testée)        |
| `src/match.ts`                 | Enchaînement des manches et scores                       |
| `src/gestures.ts`              | Lecture du joystick, du bouton saut et de la zone de tir |
| `src/render.ts`, `src/hats.ts` | Dessin sur le canvas                                     |
| `src/controller.ts`            | Disposition de la manette et texte du carquois           |
| `src/main.ts`                  | Connexion au SDK et boucle de jeu à 60 Hz                |
| `src/config.ts`                | Valeurs ajustables (vitesses, flèches, manches)          |

## Publier une version

1. Changez la version dans `manifest.json` et `package.json`.
2. Complétez `CHANGELOG.md`.
3. Poussez un tag `vX.Y.Z` égal à cette version.

Le workflow `release.yml` crée la release avec l'archive `game.zip` : `manifest.json`, `CREDITS.md` et le dossier `dist/`.

## Licence

MIT. Voir [LICENSE](LICENSE) et [CREDITS.md](CREDITS.md).
