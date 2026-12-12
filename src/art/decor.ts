import type { GameMap, Tile } from '../map.ts';
import type { PowerId } from '../powerups.ts';
import { image } from './bitmaps.ts';
import {
  DECOR_CELL,
  DECOR_COLUMNS,
  DECOR_SLOTS,
  EXPLOSION_CELL,
  EXPLOSION_FRAMES,
  POWER_CELL,
  POWER_COLUMNS,
  POWER_ORDER,
} from './decor-frames.ts';
import { levelKey } from './sprites.ts';
import type { ThemeId } from './themes.ts';

// Décor rendu dans Blender : fond, tuiles des murs et des surfaces, icônes, explosion.
// Tant que les planches chargent, les fonctions renvoient null ou false et le rendu garde les SVG.

type Ctx = CanvasRenderingContext2D;

const SPIKES: Partial<Record<Tile, number>> = {
  'spike-up': 0,
  'spike-right': 1,
  'spike-down': 2,
  'spike-left': 3,
};

function cell(
  ctx: Ctx,
  sheet: HTMLImageElement,
  slot: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.drawImage(
    sheet,
    (slot % DECOR_COLUMNS) * DECOR_CELL,
    Math.floor(slot / DECOR_COLUMNS) * DECOR_CELL,
    DECOR_CELL,
    DECOR_CELL,
    x,
    y,
    w,
    h,
  );
}

// Case voisine ; hors de la carte, on continue seulement sur l'axe qui boucle.
function tileOf(map: GameMap, x: number, y: number): Tile | undefined {
  const cx = map.wrap === 'horizontal' ? (x + map.width) % map.width : x;
  const cy = map.wrap === 'vertical' ? (y + map.height) % map.height : y;
  return map.tiles[cy]?.[cx];
}

// Voisins de même type : bits 1 haut, 2 droite, 4 bas, 8 gauche.
function around(map: GameMap, x: number, y: number, kind: Tile): number {
  return (
    (tileOf(map, x, y - 1) === kind ? 1 : 0) |
    (tileOf(map, x + 1, y) === kind ? 2 : 0) |
    (tileOf(map, x, y + 1) === kind ? 4 : 0) |
    (tileOf(map, x - 1, y) === kind ? 8 : 0)
  );
}

interface Layer {
  key: string;
  canvas: HTMLCanvasElement;
}

// Une image par couche ; l'éditeur en reconstruit une à chaque modification de la carte.
const layers = new Map<string, Layer>();

function layer(
  kind: string,
  map: GameMap,
  theme: ThemeId,
  size: number,
  build: (ctx: Ctx) => boolean,
): HTMLCanvasElement | null {
  const slot = `${kind}:${theme}`;
  const key = levelKey(map, theme, size);
  const found = layers.get(slot);
  if (found?.key === key) return found.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = map.width * size;
  canvas.height = map.height * size;
  const ctx = canvas.getContext('2d');
  if (!ctx || !build(ctx)) return null;
  layers.set(slot, { key, canvas });
  return canvas;
}

// Bord gauche de la colonne i en pixels entiers : les tuiles se touchent sans espace.
const edge = (i: number, size: number) => Math.round(i * size);

// Fond, murs, pics, rebonds et grillage : tout ce qui ne bouge pas.
export function levelBitmap(
  map: GameMap,
  theme: ThemeId,
  tilePx: number,
): HTMLCanvasElement | null {
  const size = Math.max(4, Math.round(tilePx));
  const sheet = image(`decor-${theme}`);
  const backdrop = image(`backdrop-${theme}`);
  if (!sheet || !backdrop) return null;
  return layer('level', map, theme, size, (ctx) => {
    ctx.drawImage(backdrop, 0, 0, map.width * size, map.height * size);
    // Murs : une tuile centrée sur chaque coin de case, choisie selon les 4 cases qui l'entourent.
    const wall = (x: number, y: number) => tileOf(map, x, y) === 'wall';
    for (let j = 0; j <= map.height; j += 1) {
      for (let i = 0; i <= map.width; i += 1) {
        const mask =
          (wall(i - 1, j - 1) ? 1 : 0) |
          (wall(i, j - 1) ? 2 : 0) |
          (wall(i - 1, j) ? 4 : 0) |
          (wall(i, j) ? 8 : 0);
        if (!mask) continue;
        // Bord inférieur : des coulures une fois sur trois seulement.
        const variant = mask === 3 && (i * 7 + j * 3) % 3 !== 0 ? 16 : mask;
        const x0 = edge(i - 0.5, size);
        const y0 = edge(j - 0.5, size);
        cell(
          ctx,
          sheet,
          DECOR_SLOTS.wall + variant,
          x0,
          y0,
          edge(i + 0.5, size) - x0,
          edge(j + 0.5, size) - y0,
        );
      }
    }
    map.tiles.forEach((row, y) =>
      row.forEach((kind, x) => {
        const x0 = edge(x, size);
        const y0 = edge(y, size);
        const w = edge(x + 1, size) - x0;
        const h = edge(y + 1, size) - y0;
        const spike = SPIKES[kind];
        if (spike !== undefined) cell(ctx, sheet, DECOR_SLOTS.spike + spike, x0, y0, w, h);
        if (kind === 'bounce') {
          const left = tileOf(map, x - 1, y) === 'bounce';
          const right = tileOf(map, x + 1, y) === 'bounce';
          const piece = !left && !right ? 0 : !left ? 1 : !right ? 3 : 2;
          cell(ctx, sheet, DECOR_SLOTS.bounce + piece, x0, y0, w, h);
        }
        if (kind === 'mesh')
          cell(ctx, sheet, DECOR_SLOTS.mesh + around(map, x, y, 'mesh'), x0, y0, w, h);
      }),
    );
    return true;
  });
}

// Zones lentes, dessinées par-dessus les lapins.
export function slowBitmap(map: GameMap, theme: ThemeId, tilePx: number): HTMLCanvasElement | null {
  const size = Math.max(4, Math.round(tilePx));
  const sheet = image(`decor-${theme}`);
  if (!sheet) return null;
  return layer('slow', map, theme, size, (ctx) => {
    map.tiles.forEach((row, y) =>
      row.forEach((kind, x) => {
        if (kind !== 'slow') return;
        const mask = around(map, x, y, 'slow');
        // Surface : une case sur trois porte une bulle (ou des yeux dans le thème Evil).
        const variant = mask === 14 && (x * 5 + y) % 3 === 0 ? 16 : mask;
        const x0 = edge(x, size);
        const y0 = edge(y, size);
        cell(
          ctx,
          sheet,
          DECOR_SLOTS.slow + variant,
          x0,
          y0,
          edge(x + 1, size) - x0,
          edge(y + 1, size) - y0,
        );
      }),
    );
    return true;
  });
}

const CRUMBLE_STATES = { intact: 0, cracking: 1, broken: 2 } as const;

export function drawCrumbleBitmap(
  ctx: Ctx,
  theme: ThemeId,
  state: keyof typeof CRUMBLE_STATES,
  x: number,
  y: number,
  tile: number,
): boolean {
  const sheet = image(`decor-${theme}`);
  if (!sheet) return false;
  cell(ctx, sheet, DECOR_SLOTS.crumble + CRUMBLE_STATES[state], x, y, tile, tile);
  return true;
}

// Motif des murs de mort subite : une case découpée de la planche, répétée par le rendu.
const borders = new Map<ThemeId, HTMLCanvasElement>();

export function borderBitmap(theme: ThemeId): HTMLCanvasElement | null {
  const found = borders.get(theme);
  if (found) return found;
  const sheet = image(`decor-${theme}`);
  if (!sheet) return null;
  const canvas = document.createElement('canvas');
  canvas.width = DECOR_CELL;
  canvas.height = DECOR_CELL;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  cell(ctx, sheet, DECOR_SLOTS.border, 0, 0, DECOR_CELL, DECOR_CELL);
  borders.set(theme, canvas);
  return canvas;
}

const POWER_INDEX = new Map<string, number>(POWER_ORDER.map((power, index) => [power, index]));

// Icône d'un power-up centrée en (x, y), de côté size.
export function drawPowerIcon(
  ctx: Ctx,
  power: PowerId,
  x: number,
  y: number,
  size: number,
): boolean {
  const sheet = image('powers');
  const index = POWER_INDEX.get(power);
  if (!sheet || index === undefined) return false;
  ctx.drawImage(
    sheet,
    (index % POWER_COLUMNS) * POWER_CELL,
    Math.floor(index / POWER_COLUMNS) * POWER_CELL,
    POWER_CELL,
    POWER_CELL,
    x - size / 2,
    y - size / 2,
    size,
    size,
  );
  return true;
}

// Explosion centrée en (x, y), de diamètre size ; progress va de 0 à 1.
export function drawExplosionBitmap(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  progress: number,
): boolean {
  const sheet = image('explosion');
  if (!sheet) return false;
  const frame = Math.min(
    EXPLOSION_FRAMES - 1,
    Math.max(0, Math.floor(progress * EXPLOSION_FRAMES)),
  );
  ctx.drawImage(
    sheet,
    frame * EXPLOSION_CELL,
    0,
    EXPLOSION_CELL,
    EXPLOSION_CELL,
    x - size / 2,
    y - size / 2,
    size,
    size,
  );
  return true;
}
