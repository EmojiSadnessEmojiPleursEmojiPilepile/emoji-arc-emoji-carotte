// Huit chapeaux, un par joueur : la forme distingue les lapins sans la couleur seule.
// Sans textures : chaque chapeau est fait de rectangles.
export const HAT_NAMES = [
  { fr: 'Haut-de-forme', en: 'Top hat' },
  { fr: 'Casquette', en: 'Cap' },
  { fr: 'Couronne', en: 'Crown' },
  { fr: 'Bonnet', en: 'Beanie' },
  { fr: 'Chapeau de cowboy', en: 'Cowboy hat' },
  { fr: 'Chapeau de fête', en: 'Party hat' },
  { fr: 'Béret', en: 'Beret' },
  { fr: 'Toque', en: 'Chef hat' },
] as const;

type Rect = [x: number, y: number, w: number, h: number, color: string];

// Rectangles en tuiles, x centré sur la tête, y vers le haut depuis le haut de la tête.
const HATS: readonly ((facing: number) => Rect[])[] = [
  () => [
    [-0.45, 0, 0.9, 0.1, '#1b1b22'],
    [-0.28, 0.1, 0.56, 0.5, '#1b1b22'],
    [-0.28, 0.12, 0.56, 0.08, '#c0392b'],
  ],
  (facing) => [
    [-0.32, 0, 0.64, 0.22, '#2e86de'],
    [facing > 0 ? 0.2 : -0.6, 0, 0.4, 0.08, '#2e86de'],
  ],
  () => [
    [-0.32, 0, 0.64, 0.2, '#f1c40f'],
    [-0.32, 0.2, 0.14, 0.16, '#f1c40f'],
    [-0.07, 0.2, 0.14, 0.22, '#f1c40f'],
    [0.18, 0.2, 0.14, 0.16, '#f1c40f'],
  ],
  () => [
    [-0.33, 0, 0.66, 0.3, '#27ae60'],
    [-0.33, 0, 0.66, 0.08, '#ecf0f1'],
    [-0.08, 0.3, 0.16, 0.16, '#ecf0f1'],
  ],
  () => [
    [-0.6, 0, 1.2, 0.1, '#8e5a2b'],
    [-0.25, 0.1, 0.5, 0.28, '#8e5a2b'],
  ],
  () => [
    [-0.3, 0, 0.6, 0.15, '#e84393'],
    [-0.2, 0.15, 0.4, 0.15, '#fdcb6e'],
    [-0.1, 0.3, 0.2, 0.15, '#e84393'],
    [-0.04, 0.45, 0.08, 0.1, '#fdcb6e'],
  ],
  (facing) => [
    [facing > 0 ? -0.3 : -0.5, 0, 0.8, 0.14, '#6c5ce7'],
    [-0.04, 0.14, 0.08, 0.08, '#6c5ce7'],
  ],
  () => [
    [-0.27, 0, 0.54, 0.4, '#f5f6fa'],
    [-0.38, 0.4, 0.76, 0.2, '#f5f6fa'],
  ],
];

export function drawHat(
  ctx: CanvasRenderingContext2D,
  index: number,
  centerX: number,
  headTop: number,
  tile: number,
  facing: number,
): void {
  const hat = HATS[((index % HATS.length) + HATS.length) % HATS.length]!;
  for (const [x, y, w, h, color] of hat(facing)) {
    ctx.fillStyle = color;
    ctx.fillRect(centerX + x * tile, headTop - (y + h) * tile, w * tile, h * tile);
  }
}
