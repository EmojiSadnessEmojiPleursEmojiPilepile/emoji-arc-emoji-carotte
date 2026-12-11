import type { GameMap, Tile } from '../map.ts';
import {
  BUNNY_BOX,
  CARROT_BOX,
  bounce,
  bunny,
  carrot,
  crumble,
  orb,
  slow,
  spikes,
  type CrumbleState,
  type SpikeKind,
} from './pieces.ts';
import { Defs } from './svg.ts';
import { THEMES, type ThemeId } from './themes.ts';

// Les SVG sont convertis en images une fois par taille de tuile, puis gardés en mémoire.
// Une image se charge en quelques millisecondes : en attendant, sprite() renvoie null.

type Box = readonly [number, number, number, number];

export interface Sprite {
  image: HTMLCanvasElement;
  // Coin haut gauche, en pixels, par rapport au point d'ancrage de la pièce.
  left: number;
  top: number;
}

const MAX_ENTRIES = 400;
const cache = new Map<string, { sprite: Sprite | null }>();

function sprite(key: string, box: Box, tilePx: number, build: (d: Defs) => string): Sprite | null {
  const found = cache.get(key);
  if (found) return found.sprite;
  const entry: { sprite: Sprite | null } = { sprite: null };
  cache.set(key, entry);
  // Les images les plus anciennes partent d'abord (par exemple après un changement de taille).
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  const scale = tilePx / 100;
  const width = Math.max(1, Math.ceil(box[2] * scale));
  const height = Math.max(1, Math.ceil(box[3] * scale));
  const d = new Defs();
  const body = build(d);
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')?.drawImage(image, 0, 0, width, height);
    entry.sprite = { image: canvas, left: box[0] * scale, top: box[1] * scale };
  };
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(d.svg(box, width, height, body))}`;
  return null;
}

const px = (tilePx: number) => Math.max(4, Math.round(tilePx));

export function bunnySprite(
  theme: ThemeId,
  color: string,
  hat: number,
  blink: boolean,
  tilePx: number,
): Sprite | null {
  const size = px(tilePx);
  return sprite(`bunny:${theme}:${color}:${hat}:${blink}:${size}`, BUNNY_BOX, size, (d) =>
    bunny(d, THEMES[theme], color, hat, blink),
  );
}

export function carrotSprite(theme: ThemeId, glow: string | null, tilePx: number): Sprite | null {
  const size = px(tilePx);
  return sprite(`carrot:${theme}:${glow}:${size}`, CARROT_BOX, size, (d) =>
    carrot(d, THEMES[theme], glow),
  );
}

export function crumbleSprite(theme: ThemeId, state: CrumbleState, tilePx: number): Sprite | null {
  const size = px(tilePx);
  return sprite(`crumble:${theme}:${state}:${size}`, [0, 0, 100, 100], size, (d) =>
    crumble(d, THEMES[theme], state),
  );
}

export function orbSprite(theme: ThemeId, tilePx: number): Sprite | null {
  const size = px(tilePx);
  return sprite(`orb:${theme}:${size}`, [-45, -45, 90, 90], size, (d) => orb(d, THEMES[theme]));
}

// --- Décor d'une carte ---------------------------------------------------------------------------

type Rect = [x: number, y: number, w: number, h: number];

// Regroupe les cases d'un même type en rectangles : un mur long est dessiné d'un seul bloc.
function rects(map: GameMap, kind: Tile): Rect[] {
  const used = map.tiles.map((row) => row.map(() => false));
  const free = (x: number, y: number) => map.tiles[y]?.[x] === kind && !used[y]![x];
  const out: Rect[] = [];
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      if (!free(x, y)) continue;
      let w = 1;
      while (free(x + w, y)) w += 1;
      let h = 1;
      while (
        y + h < map.height &&
        Array.from({ length: w }, (_, i) => free(x + i, y + h)).every(Boolean)
      ) {
        h += 1;
      }
      for (let dy = 0; dy < h; dy += 1)
        for (let dx = 0; dx < w; dx += 1) used[y + dy]![x + dx] = true;
      out.push([x, y, w, h]);
    }
  }
  return out;
}

function levelKey(map: GameMap, theme: ThemeId, width: number): string {
  return `${map.name.en}:${map.width}x${map.height}:${theme}:${width}`;
}

// Fond, murs, pics et surfaces rebondissantes : tout ce qui ne bouge pas, en une image.
export function levelSprite(map: GameMap, theme: ThemeId, tilePx: number): Sprite | null {
  const size = px(tilePx);
  const t = THEMES[theme];
  const box: Box = [0, 0, map.width * 100, map.height * 100];
  return sprite(`level:${levelKey(map, theme, size)}`, box, size, (d) => {
    let body = t.bg(d, box[2], box[3]);
    for (const [x, y, w, h] of rects(map, 'wall'))
      body += t.wall(d, x * 100, y * 100, w * 100, h * 100);
    for (const [x, y, w, h] of rects(map, 'bounce')) {
      for (let row = 0; row < h; row += 1) body += bounce(d, t, x * 100, (y + row) * 100, w * 100);
    }
    map.tiles.forEach((row, y) =>
      row.forEach((kind, x) => {
        if (kind.startsWith('spike')) body += spikes(d, t, x * 100, y * 100, kind as SpikeKind);
      }),
    );
    return body;
  });
}

// Zones lentes, dessinées par-dessus les lapins.
export function slowSprite(map: GameMap, theme: ThemeId, tilePx: number): Sprite | null {
  const size = px(tilePx);
  const t = THEMES[theme];
  const box: Box = [0, 0, map.width * 100, map.height * 100];
  return sprite(`slow:${levelKey(map, theme, size)}`, box, size, (d) =>
    rects(map, 'slow')
      .map(([x, y, w, h]) => slow(d, t, x * 100, y * 100, w * 100, h * 100))
      .join(''),
  );
}
