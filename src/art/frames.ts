// Fichier généré par le script atlas.cjs des rendus Blender : ne pas modifier à la main.
// Planche du lapin : 6 images par ligne, dans cet ordre. Pieds en (feet) dans chaque case.
// hat : haut de la tête en tuiles depuis les pieds (x vers l'avant, y vers le haut) ; hatAngle en degrés.

export const BUNNY_CELL = 256;
export const BUNNY_COLUMNS = 6;
export const BUNNY_PX_PER_TILE = 98.46153846153845;
export const BUNNY_FEET: readonly [number, number] = [128, 206.77];

export const BUNNY_FRAMES = {
  'idle-0': { hat: [0.175, 0.958], hatAngle: 0 },
  'idle-1': { hat: [0.1771, 0.9436], hatAngle: 0 },
  'idle-blink': { hat: [0.175, 0.958], hatAngle: 0 },
  'run-0': { hat: [0.4598, 0.7706], hatAngle: -6 },
  'run-1': { hat: [0.473, 0.6222], hatAngle: -6 },
  'run-2': { hat: [0.4775, 0.5893], hatAngle: -6 },
  'run-3': { hat: [0.4261, 0.8107], hatAngle: -6 },
  'run-4': { hat: [0.4173, 0.9145], hatAngle: -6 },
  'run-5': { hat: [0.4465, 0.7927], hatAngle: -6 },
  'jump-up': { hat: [0.1952, 1.1682], hatAngle: 0 },
  'jump-down': { hat: [0.2501, 1.0414], hatAngle: 0 },
  'jump-land': { hat: [0.1995, 0.7708], hatAngle: 0 },
  dash: { hat: [0.5191, 0.5543], hatAngle: -6 },
  eliminated: { hat: [0.224, 0.6897], hatAngle: 0 },
  'shoot-up-drawn': { hat: [0.0411, 0.9891], hatAngle: 22.5 },
  'shoot-up-loose': { hat: [0.0411, 0.9891], hatAngle: 22.5 },
  'shoot-up-forward-drawn': { hat: [0.108, 0.9786], hatAngle: 11.25 },
  'shoot-up-forward-loose': { hat: [0.108, 0.9786], hatAngle: 11.25 },
  'shoot-forward-drawn': { hat: [0.175, 0.958], hatAngle: 0 },
  'shoot-forward-loose': { hat: [0.175, 0.958], hatAngle: 0 },
  'shoot-down-forward-drawn': { hat: [0.2406, 0.9271], hatAngle: -11.25 },
  'shoot-down-forward-loose': { hat: [0.2406, 0.9271], hatAngle: -11.25 },
  'shoot-down-drawn': { hat: [0.3035, 0.8864], hatAngle: -22.5 },
  'shoot-down-loose': { hat: [0.3035, 0.8864], hatAngle: -22.5 },
} as const;

export type BunnyFrame = keyof typeof BUNNY_FRAMES;

export const BUNNY_COLORS = [
  'red',
  'amber',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'silver',
] as const;

// Accessoires : 140 pixels par tuile.
export const PROP_PX_PER_TILE = 140;
// Couvre-chef : case de 112 × 84, base posée sur la tête en (56, 65.8).
export const HAT_CELL: readonly [number, number] = [112, 84];
export const HAT_BASE: readonly [number, number] = [56, 65.8];
// Carotte : pointe en (149.8, 24).
export const CARROT_TIP: readonly [number, number] = [149.8, 24];
// Éclats : une ligne par couleur, 6 éclats de 42 × 42.
export const SHARD_CELL = 42;
export const SHARD_COUNT = 6;
