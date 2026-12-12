import {
  BUNNY_CELL,
  BUNNY_COLORS,
  BUNNY_COLUMNS,
  BUNNY_FEET,
  BUNNY_FRAMES,
  BUNNY_PX_PER_TILE,
  CARROT_TIP,
  HAT_BASE,
  HAT_CELL,
  PROP_PX_PER_TILE,
  SHARD_CELL,
  type BunnyFrame,
} from './frames.ts';

// Images rendues dans Blender (lapin gélifié, couvre-chefs, carotte, bulle, éclats).
// Elles se chargent au premier appel : en attendant, les fonctions renvoient false
// et le rendu garde les dessins SVG.

const URLS = import.meta.glob<string>('./bitmaps/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const images = new Map<string, HTMLImageElement>();

export function image(name: string): HTMLImageElement | null {
  let found = images.get(name);
  if (!found) {
    const url = URLS[`./bitmaps/${name}.webp`];
    if (!url || typeof Image === 'undefined') return null;
    found = new Image();
    found.src = url;
    images.set(name, found);
  }
  return found.complete && found.naturalWidth > 0 ? found : null;
}

const FRAME_INDEX = new Map(Object.keys(BUNNY_FRAMES).map((name, index) => [name, index]));

// Lapin vu vers la droite, pieds en (0, 0) : l'appelant place, retourne et étire le contexte.
export function drawBunnyBitmap(
  ctx: CanvasRenderingContext2D,
  colorIndex: number,
  hat: number,
  frame: BunnyFrame,
  tile: number,
): boolean {
  const color = BUNNY_COLORS[colorIndex] ?? BUNNY_COLORS[0];
  const sheet = image(`bunny-${color}`);
  const hats = image('hats');
  if (!sheet || !hats) return false;
  const index = FRAME_INDEX.get(frame) ?? 0;
  const k = tile / BUNNY_PX_PER_TILE;
  ctx.drawImage(
    sheet,
    (index % BUNNY_COLUMNS) * BUNNY_CELL,
    Math.floor(index / BUNNY_COLUMNS) * BUNNY_CELL,
    BUNNY_CELL,
    BUNNY_CELL,
    -BUNNY_FEET[0] * k,
    -BUNNY_FEET[1] * k,
    BUNNY_CELL * k,
    BUNNY_CELL * k,
  );
  if (frame === 'eliminated') return true;
  // Le couvre-chef suit la tête : position et inclinaison notées au rendu de chaque image.
  const head = BUNNY_FRAMES[frame];
  const h = tile / PROP_PX_PER_TILE;
  ctx.save();
  ctx.translate(head.hat[0] * tile, -head.hat[1] * tile);
  ctx.rotate((-head.hatAngle * Math.PI) / 180);
  ctx.drawImage(
    hats,
    (((hat % 8) + 8) % 8) * HAT_CELL[0],
    0,
    HAT_CELL[0],
    HAT_CELL[1],
    -HAT_BASE[0] * h,
    -HAT_BASE[1] * h,
    HAT_CELL[0] * h,
    HAT_CELL[1] * h,
  );
  ctx.restore();
  return true;
}

// Carotte, pointe en (0, 0), tournée vers +x.
export function drawCarrotBitmap(ctx: CanvasRenderingContext2D, tile: number): boolean {
  const carrot = image('carrot');
  if (!carrot) return false;
  const k = tile / PROP_PX_PER_TILE;
  ctx.drawImage(
    carrot,
    -CARROT_TIP[0] * k,
    -CARROT_TIP[1] * k,
    carrot.width * k,
    carrot.height * k,
  );
  return true;
}

// Bulle de power-up centrée en (x, y), de diamètre size.
export function drawBubbleBitmap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): boolean {
  const bubble = image('bubble');
  if (!bubble) return false;
  ctx.drawImage(bubble, x - size / 2, y - size / 2, size, size);
  return true;
}

// Éclat de bonbon n° piece de la couleur du joueur, centré en (0, 0).
export function drawShardBitmap(
  ctx: CanvasRenderingContext2D,
  colorIndex: number,
  piece: number,
  tile: number,
): boolean {
  const shards = image('shards');
  if (!shards) return false;
  const k = tile / PROP_PX_PER_TILE;
  const s = SHARD_CELL * k;
  ctx.drawImage(
    shards,
    piece * SHARD_CELL,
    colorIndex * SHARD_CELL,
    SHARD_CELL,
    SHARD_CELL,
    -s / 2,
    -s / 2,
    s,
    s,
  );
  return true;
}

// Charge les images dès le démarrage, pour qu'elles soient prêtes à la première partie.
export function preloadBitmaps(): void {
  for (const key of Object.keys(URLS)) image(key.slice('./bitmaps/'.length, -'.webp'.length));
}
