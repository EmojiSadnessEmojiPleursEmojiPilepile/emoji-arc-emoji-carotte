// Fichier généré par le script atlas_decor.cjs des rendus Blender : ne pas modifier à la main.
// Planche de décor d'un thème : cases de 80 × 80, 10 par ligne, dans cet ordre.

export const DECOR_CELL = 80;
export const DECOR_COLUMNS = 10;

// Première case de chaque pièce.
// Murs : 16 tuiles centrées sur un coin de 4 cases (bits 1 haut gauche, 2 haut droite, 4 bas gauche,
// 8 bas droite), puis la 16 : bord inférieur sans coulures.
// Pics : pointes vers le haut, la droite, le bas, la gauche. Rebond : seul, bout gauche, milieu, bout droit.
// Grillage et zone lente : 16 voisinages (bits 1 haut, 2 droite, 4 bas, 8 gauche) ; zone lente 16 : surface ornée.
// Blocs friables : intact, fissuré, cassé. Bordure : motif de mort subite qui se répète.
export const DECOR_SLOTS = {
  wall: 0,
  spike: 17,
  bounce: 21,
  mesh: 25,
  slow: 41,
  crumble: 58,
  border: 61,
} as const;

export const BACKDROP_SIZE: readonly [number, number] = [1600, 1280];

// Icônes des power-ups : cases de 128 × 128, 6 par ligne.
export const POWER_CELL = 128;
export const POWER_COLUMNS = 6;
export const POWER_ORDER = [
  'shield',
  'explosive',
  'bouncing',
  'hitscan',
  'multishot',
  'trap',
  'infinite',
  'ghost-dash',
  'dizzy',
  'reverse-shot',
  'slow',
  'strip',
] as const;

// Explosion : 6 images de 192 × 192 sur une ligne.
export const EXPLOSION_CELL = 192;
export const EXPLOSION_FRAMES = 6;
