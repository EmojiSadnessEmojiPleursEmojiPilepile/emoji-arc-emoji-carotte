import {
  borderSprite,
  bunnySprite,
  carrotSprite,
  crumbleSprite,
  levelSprite,
  orbSprite,
  slowSprite,
  type Sprite,
} from './art/sprites.ts';
import {
  drawBubbleBitmap,
  drawBunnyBitmap,
  drawCarrotBitmap,
  drawShardBitmap,
} from './art/bitmaps.ts';
import {
  borderBitmap,
  drawCrumbleBitmap,
  drawExplosionBitmap,
  drawPowerIcon,
  levelBitmap,
  slowBitmap,
} from './art/decor.ts';
import type { BunnyFrame } from './art/frames.ts';
import { THEMES, type ThemeId } from './art/themes.ts';
import { CONFIG } from './config.ts';
import { HAT_NAMES, drawHat } from './hats.ts';
import type { Lobby, LobbyRow } from './lobby.ts';
import type { Match, MatchPlayer } from './match.ts';
import { ARROW_POWERS, POWERS, type PowerId } from './powerups.ts';
import { SETTINGS, valueOf, type SettingOption } from './settings.ts';
import { TEXT, powerName, type Locale } from './text.ts';
import type { Editor } from './editor.ts';
import type { GameMap, Tile } from './map.ts';
import type { Arrow, Bunny, Crumble, World } from './world.ts';

// Couleurs des joueurs de la plateforme, index 0 à 7 (rouge, ambre, jaune, vert, bleu, violet, rose, argent).
const PLAYER_COLORS = [
  '#e8202e',
  '#f28c0f',
  '#ffd21f',
  '#35c24a',
  '#1656cc',
  '#7331c2',
  '#f04fa8',
  '#c3c8d2',
];
const BACKGROUND = '#0b0e1c';
const SKY = '#1a2140';
const WALL = '#4a5a8c';
const WALL_TOP = '#7f93cf';
const ARROW = '#f4e3b1';
const DANGER = '#ff4d4d';
const GOLD = '#ffd21f';
const PANEL = 'rgb(11 14 28 / 80%)';
const CURSOR = '#3fd0ff';
const SPIKE = '#e6e9f2';
const BOUNCE = '#35c2a0';
const CRUMBLE = '#a0703c';
const CRUMBLE_CRACKING = '#d29a55';
const SLOW = 'rgb(63 150 255 / 30%)';
const SLOW_WAVE = 'rgb(160 210 255 / 70%)';
// Le lobby, le HUD et les textes sont dessinés sur une grille virtuelle de 32 × 18 tuiles :
// leur taille ne change pas quand une carte plus grande dézoome.
const GRID = { width: 32, height: 18 };

export interface Caption {
  text: string;
  until: number;
}

export interface RenderOptions {
  locale: Locale;
  // Option « taille des textes » : 1, 1,3 ou 1,6.
  textScale: number;
  // Option « pas d'effets clignotants » : pas de flash d'explosion.
  noFlashing: boolean;
  captions: readonly Caption[];
}

export interface LobbyPlayer {
  id: string;
  name: string;
  color: number;
}

interface Frame {
  ctx: CanvasRenderingContext2D;
  tile: number;
  // Taille d'une tuile de la grille virtuelle, pour les textes.
  unit: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

function colorOf(index: number | undefined): string {
  return PLAYER_COLORS[index ?? 0] ?? PLAYER_COLORS[0]!;
}

function text(
  frame: Frame,
  value: string,
  x: number,
  y: number,
  size: number,
  align: CanvasTextAlign = 'center',
  color = '#ffffff',
): void {
  const { ctx } = frame;
  ctx.font = `bold ${Math.round(size)}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 6);
  ctx.strokeStyle = BACKGROUND;
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function setup(canvas: HTMLCanvasElement, columns: number, rows: number): Frame | null {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const tile = Math.min(width / columns, height / rows);
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, width, height);
  return {
    ctx,
    tile,
    unit: Math.min(width / GRID.width, height / GRID.height),
    left: (width - columns * tile) / 2,
    top: (height - rows * tile) / 2,
    width,
    height,
  };
}

// Dessine une image de art/sprites.ts. Les images sont faites pour une tuile en pixels entiers :
// le rapport corrige l'écart avec la vraie taille de tuile.
function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  tile: number,
) {
  const ratio = tile / Math.max(4, Math.round(tile));
  const { image } = sprite;
  ctx.drawImage(
    image,
    x + sprite.left * ratio,
    y + sprite.top * ratio,
    image.width * ratio,
    image.height * ratio,
  );
}

// Valeur fixe entre 0 et 1 par joueur : les lapins ne bougent pas tous en même temps.
function seedOf(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) % 1000;
  return hash / 1000;
}

interface Pose {
  dx: number;
  dy: number;
  sx: number;
  sy: number;
  rotate: number;
  skew: number;
  blink: boolean;
  frame: BunnyFrame;
  // Regard imposé par un tir vers l'arrière.
  facing?: -1 | 1;
}

const STILL: Pose = {
  dx: 0,
  dy: 0,
  sx: 1,
  sy: 1,
  rotate: 0,
  skew: 0,
  blink: false,
  frame: 'idle-0',
};

// Index de la couleur d'un joueur ; argent pour les lapins sans joueur (éditeur).
function colorIndexOf(color: string): number {
  const index = PLAYER_COLORS.indexOf(color);
  return index < 0 ? PLAYER_COLORS.length - 1 : index;
}

// Lapin dessiné avec son image (ou en rectangles le temps qu'elle charge).
// La pose (en tuiles et en facteurs) donne les animations : respiration, course, saut, dash, recul.
function drawBunnyArt(
  frame: Frame,
  theme: ThemeId,
  centerX: number,
  feet: number,
  color: string,
  hat: number,
  facing: number,
  tile: number,
  pose: Pose = STILL,
): void {
  const { ctx } = frame;
  ctx.save();
  ctx.translate(centerX + facing * pose.dx * tile, feet + pose.dy * tile);
  ctx.rotate(facing * pose.rotate);
  ctx.scale(facing * pose.sx, pose.sy);
  ctx.transform(1, 0, pose.skew, 1, 0, 0);
  // Rendu Blender d'abord ; le dessin SVG, puis les rectangles, le temps du chargement.
  let drawn = drawBunnyBitmap(ctx, colorIndexOf(color), hat, pose.frame, tile);
  if (!drawn) {
    const sprite = bunnySprite(theme, color, hat, pose.blink, tile);
    if (sprite) drawSprite(ctx, sprite, 0, 0, tile);
    drawn = sprite !== null;
  }
  ctx.restore();
  if (!drawn) drawBunnyShape(frame, centerX, feet, color, hat, facing, tile / frame.tile);
}

// Lapin en rectangles : corps, oreilles, œil du côté du regard, chapeau.
function drawBunnyShape(
  frame: Frame,
  centerX: number,
  feet: number,
  color: string,
  hat: number,
  facing: number,
  scale = 1,
): void {
  const { ctx } = frame;
  const tile = frame.tile * scale;
  const { width, height } = CONFIG.player;
  const head = feet - height * tile;
  ctx.fillStyle = color;
  ctx.fillRect(centerX - (width / 2) * tile, head, width * tile, height * tile);
  ctx.fillRect(centerX - 0.3 * tile, head - 0.45 * tile, 0.15 * tile, 0.45 * tile);
  ctx.fillRect(centerX + 0.15 * tile, head - 0.45 * tile, 0.15 * tile, 0.45 * tile);
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(
    centerX + facing * 0.18 * tile - 0.06 * tile,
    head + 0.25 * tile,
    0.12 * tile,
    0.12 * tile,
  );
  drawHat(ctx, hat, centerX, head, tile, facing);
}

// --- Avant la partie -------------------------------------------------------------------------

function optionLabel(row: LobbyRow, lobby: Lobby, locale: Locale): [string, string] {
  const t = TEXT[locale];
  if (row.type === 'setting') {
    const setting = SETTINGS[row.id];
    const options = setting.options as readonly SettingOption<unknown>[];
    return [setting.label[locale], `◀ ${options[lobby.settings.choices[row.id]]!.label[locale]} ▶`];
  }
  if (row.type === 'power') {
    return [powerName(row.id, locale), lobby.settings.powers[row.id] ? t.on : t.off];
  }
  return ['', ''];
}

export function renderLobby(
  canvas: HTMLCanvasElement,
  lobby: Lobby,
  players: readonly LobbyPlayer[],
  hostId: string | null,
  options: RenderOptions,
): void {
  const frame = setup(canvas, GRID.width, GRID.height);
  if (!frame) return;
  const { ctx, tile, left, top } = frame;
  const t = TEXT[options.locale];
  const scale = Math.min(options.textScale, 1.3);
  const choice = valueOf(lobby.settings, 'theme');
  const theme: ThemeId = choice === 'map' ? 'aero' : choice;
  const x = (column: number) => left + column * tile;
  const y = (row: number) => top + row * tile;

  ctx.fillStyle = SKY;
  ctx.fillRect(left, top, GRID.width * tile, GRID.height * tile);
  text(frame, t.title, x(16), y(1), tile * 1.1 * scale);
  text(frame, t.lobbyTitle, x(16), y(2.2), tile * 0.6 * scale);

  // Joueurs : deux colonnes de quatre cartes.
  players.forEach((player, index) => {
    const cardX = 0.5 + (index % 2) * 7.5;
    const cardY = 3.2 + Math.floor(index / 2) * 3.3;
    ctx.fillStyle = PANEL;
    ctx.fillRect(x(cardX), y(cardY), 7 * tile, 3 * tile);
    ctx.strokeStyle = colorOf(player.color);
    ctx.lineWidth = tile * 0.08;
    ctx.strokeRect(x(cardX), y(cardY), 7 * tile, 3 * tile);
    const hat = lobby.hatOf(player.id);
    drawBunnyArt(
      frame,
      theme,
      x(cardX + 1.2),
      y(cardY + 2.6),
      colorOf(player.color),
      hat,
      1,
      tile * 1.3,
    );
    const size = tile * 0.45 * scale;
    text(frame, player.name, x(cardX + 2.4), y(cardY + 0.7), size, 'left');
    text(
      frame,
      HAT_NAMES[hat]?.[options.locale] ?? '',
      x(cardX + 2.4),
      y(cardY + 1.5),
      size * 0.85,
      'left',
    );
    const state =
      player.id === hostId ? t.host : lobby.ready.has(player.id) ? `✔ ${t.ready}` : t.choosing;
    const ready = player.id === hostId || lobby.ready.has(player.id);
    text(
      frame,
      state,
      x(cardX + 2.4),
      y(cardY + 2.3),
      size * 0.85,
      'left',
      ready ? GOLD : '#ffffff',
    );
  });

  // Réglages de l'hôte, puis power-ups sur deux colonnes, puis « Lancer ».
  const rows = lobby.rows();
  const rowHeight = 0.62 * scale;
  const size = tile * 0.4 * scale;
  ctx.fillStyle = PANEL;
  ctx.fillRect(x(15.6), y(3.2), 16 * tile, 13.6 * tile);
  let line = 3.7;
  let powerIndex = 0;
  const powerTop =
    3.7 +
    rowHeight * rows.filter((row) => row.type === 'hat' || row.type === 'setting').length +
    0.6;
  rows.forEach((row, index) => {
    let rowX = 16;
    let rowY = line;
    let rowWidth = 15.2;
    if (row.type === 'power') {
      rowX = 16 + (powerIndex % 2) * 7.6;
      rowY = powerTop + Math.floor(powerIndex / 2) * rowHeight;
      rowWidth = 7.4;
      powerIndex += 1;
    } else if (row.type === 'start' || row.type === 'editor') {
      // « Éditeur » et « Lancer » partagent la dernière ligne.
      rowY = powerTop + Math.ceil(powerIndex / 2) * rowHeight + 0.4;
      rowX = row.type === 'editor' ? 16 : 21.4;
      rowWidth = row.type === 'editor' ? 5 : 9.8;
    } else {
      line += rowHeight;
    }
    if (index === lobby.cursor) {
      ctx.strokeStyle = CURSOR;
      ctx.lineWidth = tile * 0.08;
      ctx.strokeRect(
        x(rowX - 0.15),
        y(rowY - rowHeight / 2),
        (rowWidth + 0.3) * tile,
        rowHeight * tile,
      );
    }
    if (row.type === 'editor') {
      text(frame, t.editor, x(rowX + rowWidth / 2), y(rowY), size * 1.15, 'center', CURSOR);
      return;
    }
    if (row.type === 'start') {
      const waiting = players.filter((p) => p.id !== hostId && !lobby.ready.has(p.id)).length;
      const label = waiting > 0 ? `${t.start} — ${t.waitReady(waiting)}` : `▶ ${t.start}`;
      text(
        frame,
        label,
        x(rowX + rowWidth / 2),
        y(rowY),
        size * 1.15,
        'center',
        waiting ? '#ffffff' : GOLD,
      );
      return;
    }
    if (row.type === 'hat') {
      const hat = hostId === null ? '' : (HAT_NAMES[lobby.hatOf(hostId)]?.[options.locale] ?? '');
      text(frame, t.yourHat, x(rowX), y(rowY), size, 'left');
      text(frame, `◀ ${hat} ▶`, x(rowX + rowWidth), y(rowY), size, 'right');
      return;
    }
    const [label, value] = optionLabel(row, lobby, options.locale);
    const on = row.type !== 'power' || lobby.settings.powers[row.id];
    text(frame, label, x(rowX), y(rowY), size, 'left', on ? '#ffffff' : '#8a90a8');
    text(frame, value, x(rowX + rowWidth), y(rowY), size, 'right', on ? GOLD : '#8a90a8');
  });
  text(frame, t.powersTitle, x(16), y(powerTop - rowHeight * 0.9), size, 'left', CURSOR);

  const hostName = players.find((p) => p.id === hostId)?.name ?? '?';
  text(frame, t.hostHelp(hostName), x(16), y(17.1), tile * 0.4 * scale);
  text(frame, t.playersHelp, x(16), y(17.65), tile * 0.35 * scale);
}

// --- Partie ----------------------------------------------------------------------------------

const SPIKE_TURN: Record<string, number> = {
  'spike-up': 0,
  'spike-right': Math.PI / 2,
  'spike-down': Math.PI,
  'spike-left': -Math.PI / 2,
};

// Pics : trois pointes collées au mur voisin, sur la moitié de la case, tournées vers la face qui tue.
function drawSpikes(frame: Frame, x: number, y: number, kind: Tile): void {
  const { ctx, tile } = frame;
  const depth = CONFIG.spikeDepth * tile;
  ctx.save();
  // Dessin dans le repère « pointes vers le haut », centré sur la case, puis tourné.
  ctx.translate(x + tile / 2, y + tile / 2);
  ctx.rotate(SPIKE_TURN[kind] ?? 0);
  const bottom = tile / 2;
  const tip = bottom - depth;
  ctx.fillStyle = SPIKE;
  for (let i = 0; i < 3; i += 1) {
    const a = -tile / 2 + (i * tile) / 3;
    const b = a + tile / 3;
    ctx.beginPath();
    ctx.moveTo(a, bottom);
    ctx.lineTo((a + b) / 2, tip);
    ctx.lineTo(b, bottom);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Surface rebondissante : un bloc vert avec des chevrons.
function drawBounce(frame: Frame, x: number, y: number): void {
  const { ctx, tile } = frame;
  ctx.fillStyle = BOUNCE;
  ctx.fillRect(x, y, tile, tile);
  ctx.strokeStyle = BACKGROUND;
  ctx.lineWidth = Math.max(1, tile * 0.08);
  for (const offset of [0.35, 0.7]) {
    ctx.beginPath();
    ctx.moveTo(x + tile * 0.2, y + tile * offset);
    ctx.lineTo(x + tile * 0.5, y + tile * (offset - 0.2));
    ctx.lineTo(x + tile * 0.8, y + tile * offset);
    ctx.stroke();
  }
}

// Grillage : des fils croisés dans un cadre.
function drawMesh(frame: Frame, x: number, y: number): void {
  const { ctx, tile } = frame;
  ctx.strokeStyle = WALL_TOP;
  ctx.lineWidth = Math.max(1, tile * 0.04);
  ctx.beginPath();
  for (const offset of [0, 0.5]) {
    ctx.moveTo(x + offset * tile, y);
    ctx.lineTo(x + (offset + 0.5) * tile, y + tile);
    ctx.moveTo(x + (offset + 0.5) * tile, y);
    ctx.lineTo(x + offset * tile, y + tile);
  }
  ctx.stroke();
  ctx.strokeStyle = WALL;
  ctx.lineWidth = Math.max(2, tile * 0.1);
  ctx.strokeRect(x, y, tile, tile);
}

// Bloc qui s'effondre : brun avec une fissure, puis seulement un contour pointillé une fois cassé.
function drawCrumble(
  frame: Frame,
  x: number,
  y: number,
  state: Crumble | undefined,
  noFlashing: boolean,
): void {
  const { ctx, tile } = frame;
  if (state?.broken) {
    ctx.strokeStyle = CRUMBLE;
    ctx.setLineDash([tile * 0.15, tile * 0.15]);
    ctx.lineWidth = Math.max(1, tile * 0.05);
    ctx.strokeRect(x + tile * 0.05, y + tile * 0.05, tile * 0.9, tile * 0.9);
    ctx.setLineDash([]);
    return;
  }
  // Un bloc qui casse tremble un peu, sauf avec l'option « pas d'effets clignotants ».
  const shake = state && !noFlashing ? Math.sin(performance.now() / 25) * tile * 0.04 : 0;
  const px = x + shake;
  ctx.fillStyle = state ? CRUMBLE_CRACKING : CRUMBLE;
  ctx.fillRect(px, y, tile, tile);
  ctx.strokeStyle = BACKGROUND;
  ctx.lineWidth = Math.max(1, tile * 0.05);
  ctx.beginPath();
  ctx.moveTo(px + tile * 0.3, y);
  ctx.lineTo(px + tile * 0.45, y + tile * 0.5);
  ctx.lineTo(px + tile * 0.3, y + tile);
  if (state) {
    ctx.moveTo(px + tile * 0.7, y);
    ctx.lineTo(px + tile * 0.55, y + tile * 0.6);
    ctx.lineTo(px + tile * 0.8, y + tile);
  }
  ctx.stroke();
}

function themeOf(match: Match): ThemeId {
  return match.rules.theme === 'map' ? match.world.map.theme : match.rules.theme;
}

function drawMap(
  frame: Frame,
  map: GameMap,
  crumbles: ReadonlyMap<number, Crumble>,
  options: RenderOptions,
  theme: ThemeId,
): void {
  const { ctx, tile, left, top } = frame;
  const level = levelBitmap(map, theme, tile) ?? levelSprite(map, theme, tile)?.image;
  if (!level) {
    drawMapShapes(frame, map, crumbles, options);
    return;
  }
  ctx.drawImage(level, left, top, map.width * tile, map.height * tile);
  map.tiles.forEach((row, y) =>
    row.forEach((kind, x) => {
      if (kind !== 'crumble') return;
      const state = crumbles.get(y * map.width + x);
      const look = !state ? 'intact' : state.broken ? 'broken' : 'cracking';
      const sprite = crumbleSprite(theme, look, tile);
      // Un bloc qui casse tremble un peu, sauf avec l'option « pas d'effets clignotants ».
      const shake =
        look === 'cracking' && !options.noFlashing
          ? Math.sin(performance.now() / 25) * tile * 0.04
          : 0;
      if (drawCrumbleBitmap(ctx, theme, look, left + x * tile + shake, top + y * tile, tile))
        return;
      if (sprite) drawSprite(ctx, sprite, left + x * tile + shake, top + y * tile, tile);
      else drawCrumble(frame, left + x * tile, top + y * tile, state, options.noFlashing);
    }),
  );
}

// Dessin simple de la carte, le temps que l'image du décor charge.
function drawMapShapes(
  frame: Frame,
  map: GameMap,
  crumbles: ReadonlyMap<number, Crumble>,
  options: RenderOptions,
): void {
  const { ctx, tile, left, top } = frame;
  ctx.fillStyle = SKY;
  ctx.fillRect(left, top, map.width * tile, map.height * tile);
  map.tiles.forEach((row, y) =>
    row.forEach((kind, x) => {
      const px = left + x * tile;
      const py = top + y * tile;
      if (kind === 'wall') {
        ctx.fillStyle = WALL;
        ctx.fillRect(px, py, tile, tile);
        if (map.tiles[y - 1]?.[x] !== 'wall') {
          ctx.fillStyle = WALL_TOP;
          ctx.fillRect(px, py, tile, tile * 0.15);
        }
      } else if (kind.startsWith('spike')) {
        drawSpikes(frame, px, py, kind);
      } else if (kind === 'bounce') {
        drawBounce(frame, px, py);
      } else if (kind === 'crumble') {
        drawCrumble(frame, px, py, crumbles.get(y * map.width + x), options.noFlashing);
      } else if (kind === 'mesh') {
        drawMesh(frame, px, py);
      }
    }),
  );
}

// Zones qui ralentissent : un voile bleu par-dessus les lapins et les flèches qui les traversent.
function drawSlowZones(frame: Frame, map: GameMap, theme: ThemeId): void {
  const { ctx, tile, left, top } = frame;
  const layer = slowBitmap(map, theme, tile) ?? slowSprite(map, theme, tile)?.image;
  if (layer) {
    ctx.drawImage(layer, left, top, map.width * tile, map.height * tile);
    return;
  }
  ctx.fillStyle = SLOW;
  ctx.strokeStyle = SLOW_WAVE;
  ctx.lineWidth = Math.max(1, tile * 0.05);
  map.tiles.forEach((row, y) =>
    row.forEach((kind, x) => {
      if (kind !== 'slow') return;
      const px = left + x * tile;
      const py = top + y * tile;
      ctx.fillRect(px, py, tile, tile);
      ctx.beginPath();
      ctx.moveTo(px, py + tile * 0.5);
      ctx.quadraticCurveTo(px + tile * 0.25, py + tile * 0.35, px + tile * 0.5, py + tile * 0.5);
      ctx.quadraticCurveTo(px + tile * 0.75, py + tile * 0.65, px + tile, py + tile * 0.5);
      ctx.stroke();
    }),
  );
}

function arrowColor(arrow: Arrow): string {
  if (arrow.state === 'hazard') return DANGER;
  if (arrow.explosive) return '#ff8c3a';
  if (arrow.bouncesLeft > 0) return '#7dff8a';
  return ARROW;
}

function arrowGlow(arrow: Arrow): string | null {
  if (arrow.state === 'hazard') return DANGER;
  // Flèche piège : elle traverse les murs.
  if (arrow.phase) return '#b47cff';
  if (arrow.explosive) return '#ff8c3a';
  if (arrow.bouncesLeft > 0) return '#7dff8a';
  return null;
}

const STUCK_WOBBLE_SECONDS = 0.45;

function drawArrows(frame: Frame, match: Match, theme: ThemeId, now: number): void {
  const { ctx, tile, left, top } = frame;
  const anim = anims.get(match.world);
  for (const arrow of match.world.arrows) {
    const glow = arrowGlow(arrow) ?? THEMES[theme].carrotGlow;
    ctx.save();
    ctx.globalAlpha = arrow.vanish ? 0.6 : 1;
    ctx.translate(left + arrow.x * tile, top + arrow.y * tile);
    // Une carotte plantée vibre un court instant autour de sa pointe.
    const since = now - (anim?.stuck.get(arrow.id) ?? -Infinity);
    const wobble =
      since < STUCK_WOBBLE_SECONDS
        ? Math.sin(since * 70) * 0.14 * (1 - since / STUCK_WOBBLE_SECONDS)
        : 0;
    ctx.rotate(arrow.angle + wobble);
    if (arrow.state === 'flying') {
      // Traînée de sucre derrière les fanes.
      const reach = CONFIG.arrowScale * tile;
      const trail = ctx.createLinearGradient(-1.05 * reach, 0, -1.9 * reach, 0);
      trail.addColorStop(0, glow ?? 'rgb(255 255 255 / 55%)');
      trail.addColorStop(1, 'rgb(255 255 255 / 0%)');
      ctx.strokeStyle = trail;
      ctx.lineCap = 'round';
      ctx.lineWidth = reach * 0.13;
      ctx.beginPath();
      ctx.moveTo(-1.05 * reach, 0);
      ctx.lineTo(-1.9 * reach, 0);
      ctx.stroke();
    }
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = tile * 0.35;
    }
    const drawn = drawCarrotBitmap(ctx, tile * CONFIG.arrowScale);
    ctx.restore();
    if (drawn) continue;
    ctx.lineWidth = Math.max(2, tile * 0.08);
    const sprite = carrotSprite(theme, arrowGlow(arrow), tile);
    if (sprite) {
      ctx.save();
      ctx.globalAlpha = arrow.vanish ? 0.6 : 1;
      ctx.translate(left + arrow.x * tile, top + arrow.y * tile);
      ctx.rotate(arrow.angle);
      drawSprite(ctx, sprite, 0, 0, tile);
      ctx.restore();
      continue;
    }
    const tipX = left + arrow.x * tile;
    const tipY = top + arrow.y * tile;
    const length = CONFIG.arrowLength * tile;
    ctx.globalAlpha = arrow.vanish ? 0.6 : 1;
    ctx.strokeStyle = arrowColor(arrow);
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - Math.cos(arrow.angle) * length, tipY - Math.sin(arrow.angle) * length);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawItems(frame: Frame, match: Match, now: number, theme: ThemeId): void {
  const { ctx, tile, left, top } = frame;
  const size = CONFIG.itemSize * tile;
  // L'objet flotte doucement pour se distinguer du décor.
  const bob = Math.sin(now / 300) * 0.08 * tile;
  const sprite = orbSprite(theme, tile);
  for (const item of match.world.items) {
    const x = left + item.x * tile - size / 2;
    const y = top + item.y * tile - size + bob - 0.1 * tile;
    const icon = item.power ? POWERS[item.power].icon : '?';
    // L'icône est dans la bulle : on la dessine d'abord, la bulle transparente passe devant.
    const inside = item.power
      ? drawPowerIcon(ctx, item.power, x + size / 2, y + size / 2, size * 0.72)
      : false;
    if (drawBubbleBitmap(ctx, x + size / 2, y + size / 2, size * 1.2)) {
      if (!inside) text(frame, icon, x + size / 2, y + size / 2, size * 0.55);
      continue;
    }
    if (sprite) {
      drawSprite(ctx, sprite, x + size / 2, y + size / 2, tile);
      text(frame, icon, x + size / 2, y + size / 2, size * 0.55);
      continue;
    }
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = Math.max(2, tile * 0.08);
    ctx.strokeRect(x, y, size, size);
    text(frame, icon, x + size / 2, y + size / 2, size * 0.7);
  }
}

// Effets actifs au-dessus du lapin (P-09).
function effectPowers(bunny: Bunny): PowerId[] {
  const powers: PowerId[] = [];
  if (bunny.timers.dizzy > 0) powers.push('dizzy');
  if (bunny.timers.reverseShot > 0) powers.push('reverse-shot');
  if (bunny.timers.slow > 0) powers.push('slow');
  if (bunny.timers.infinite > 0) powers.push('infinite');
  for (const power of ARROW_POWERS) {
    if (bunny.arrowPowers[power]) powers.push(power);
  }
  if (bunny.ghostDash) powers.push('ghost-dash');
  return powers;
}

// Rangée d'icônes de power-ups centrées sur y, à partir de x ; l'emoji remplace une image absente.
function drawPowerRow(
  frame: Frame,
  powers: readonly PowerId[],
  x: number,
  y: number,
  size: number,
  step = size,
): void {
  powers.forEach((power, index) => {
    const cx = x + step * index + size / 2;
    if (!drawPowerIcon(frame.ctx, power, cx, y, size))
      text(frame, POWERS[power].icon, cx, y, size * 0.8);
  });
}

// Ce que le rendu retient d'une image à l'autre pour animer les lapins et les carottes.
interface BunnyAnim {
  grounded: boolean;
  landedAt: number;
  shotAt: number;
  shotAngle: number;
  bornAt: number;
}

interface WorldAnim {
  bunnies: Map<string, BunnyAnim>;
  lastArrow: number;
  // Instant où chaque carotte s'est plantée.
  stuck: Map<number, number>;
}

const anims = new WeakMap<World, WorldAnim>();

function trackAnims(world: World, now: number): void {
  let state = anims.get(world);
  if (!state) {
    state = { bunnies: new Map(), lastArrow: -1, stuck: new Map() };
    anims.set(world, state);
  }
  for (const bunny of world.bunnies.values()) {
    let anim = state.bunnies.get(bunny.id);
    if (!anim) {
      anim = {
        grounded: bunny.onGround,
        landedAt: -Infinity,
        shotAt: -Infinity,
        shotAngle: 0,
        bornAt: now,
      };
      state.bunnies.set(bunny.id, anim);
    }
    if (bunny.onGround && !anim.grounded) anim.landedAt = now;
    anim.grounded = bunny.onGround;
  }
  let last = state.lastArrow;
  for (const arrow of world.arrows) {
    if (arrow.id > state.lastArrow) {
      last = Math.max(last, arrow.id);
      const anim = arrow.owner === null ? undefined : state.bunnies.get(arrow.owner);
      // Tir multiple : la première carotte donne la direction.
      if (anim && anim.shotAt !== now) {
        anim.shotAt = now;
        anim.shotAngle = arrow.angle;
      }
    }
    if (arrow.state === 'stuck' && !state.stuck.has(arrow.id)) state.stuck.set(arrow.id, now);
  }
  state.lastArrow = last;
  if (state.stuck.size > 200) {
    const alive = new Set(world.arrows.map((arrow) => arrow.id));
    for (const id of state.stuck.keys()) if (!alive.has(id)) state.stuck.delete(id);
  }
}

const SHOT_SECONDS = 0.3;
const LAND_SECONDS = 0.12;
const RUN_FPS = 14;

function aimOf(up: number): string {
  if (up > 0.9) return 'up';
  if (up > 0.3) return 'up-forward';
  if (up < -0.9) return 'down';
  if (up < -0.3) return 'down-forward';
  return 'forward';
}

function poseOf(bunny: Bunny, now: number, anim: BunnyAnim | undefined): Pose {
  const seed = seedOf(bunny.id);
  // Les yeux se ferment un court instant toutes les 4 secondes environ.
  const blink = (now + seed * 4) % 4.2 > 4.05;
  const pose: Pose = { ...STILL, blink };
  const shot = anim ? now - anim.shotAt : Infinity;
  if (anim && shot < SHOT_SECONDS) {
    // Corde tendue un instant, puis lâchée ; le lapin se tourne vers son tir.
    const dx = Math.cos(anim.shotAngle);
    const facing = Math.abs(dx) > 0.2 ? (dx > 0 ? 1 : -1) : bunny.facing;
    const aim = aimOf(-Math.sin(anim.shotAngle));
    const frame = `shoot-${aim}-${shot < 0.07 ? 'drawn' : 'loose'}` as BunnyFrame;
    return { ...pose, facing, frame, dx: -0.06 * (1 - shot / SHOT_SECONDS) };
  }
  if (bunny.dashTime > 0) return { ...pose, frame: 'dash' };
  if (!bunny.onGround) return { ...pose, frame: bunny.vy < 0 ? 'jump-up' : 'jump-down' };
  if (anim && now - anim.landedAt < LAND_SECONDS) return { ...pose, frame: 'jump-land' };
  if (Math.abs(bunny.vx) > 0.5) {
    const step = Math.floor(now * RUN_FPS + seed * 6) % 6;
    return { ...pose, frame: `run-${step}` as BunnyFrame };
  }
  // Repos : respiration.
  const breath = Math.sin((now + seed * 3) * ((Math.PI * 2) / 1.7));
  return {
    ...pose,
    // Deux images de repos : poitrine basse, puis haute, au rythme du souffle.
    frame: blink ? 'idle-blink' : breath > 0 ? 'idle-1' : 'idle-0',
    sx: 1 + 0.015 * breath,
    sy: 1 - 0.02 * breath,
  };
}

// Apparition : le lapin jaillit du sol avec un petit rebond.
const SPAWN_SECONDS = 0.4;

function spawnScale(age: number): number {
  if (age >= SPAWN_SECONDS) return 1;
  const t = age / SPAWN_SECONDS;
  const back = 2.2;
  return 1 + (back + 1) * (t - 1) ** 3 + back * (t - 1) ** 2;
}

function drawSparkles(frame: Frame, x: number, y: number, age: number, color: string): void {
  const { ctx, tile } = frame;
  ctx.globalAlpha = Math.max(0, 1 - age);
  ctx.fillStyle = color;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + age;
    const distance = (0.35 + age * 0.9) * tile;
    const r = tile * 0.07 * (1 - age * 0.6);
    const sx = x + Math.cos(angle) * distance;
    const sy = y + Math.sin(angle) * distance * 0.7;
    // Étoile de sucre à quatre branches.
    ctx.beginPath();
    ctx.moveTo(sx, sy - r * 2);
    ctx.quadraticCurveTo(sx, sy, sx + r * 2, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + r * 2);
    ctx.quadraticCurveTo(sx, sy, sx - r * 2, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - r * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShield(frame: Frame, centerX: number, feet: number): void {
  const { ctx, tile } = frame;
  const cy = feet - 0.7 * CONFIG.bunnyScale * tile;
  const radius = 0.95 * CONFIG.bunnyScale * tile;
  // La bulle des power-ups, en grand, autour du lapin.
  ctx.globalAlpha = 0.85;
  const drawn = drawBubbleBitmap(ctx, centerX, cy, radius * 2.3);
  ctx.globalAlpha = 1;
  if (drawn) return;
  const bubble = ctx.createRadialGradient(
    centerX - radius * 0.3,
    cy - radius * 0.4,
    radius * 0.1,
    centerX,
    cy,
    radius,
  );
  bubble.addColorStop(0, 'rgb(255 255 255 / 35%)');
  bubble.addColorStop(0.7, 'rgb(127 220 255 / 12%)');
  bubble.addColorStop(1, 'rgb(127 220 255 / 40%)');
  ctx.fillStyle = bubble;
  ctx.strokeStyle = CURSOR;
  ctx.lineWidth = Math.max(2, tile * 0.07);
  ctx.beginPath();
  ctx.arc(centerX, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawBunny(
  frame: Frame,
  match: Match,
  bunny: Bunny,
  [x, y]: [number, number],
  options: RenderOptions,
  theme: ThemeId,
) {
  const { ctx, tile, left, top } = frame;
  const player = match.players.get(bunny.id);
  const centerX = left + x * tile;
  const feet = top + y * tile;
  const color = colorOf(player?.color);
  const hat = player?.hat ?? 0;
  const now = performance.now() / 1000;
  const anim = anims.get(match.world)?.bunnies.get(bunny.id);
  const base = poseOf(bunny, now, anim);
  const facing = base.facing ?? bunny.facing;
  const born = anim ? now - anim.bornAt : SPAWN_SECONDS;
  const grow = spawnScale(born);
  const scale = grow * CONFIG.bunnyScale;
  const pose = { ...base, sx: base.sx * scale, sy: base.sy * scale };
  const ghost = bunny.dashTime > 0 && bunny.ghostDash ? 0.5 : 1;
  // Traînée du dash : deux copies pâles derrière le lapin.
  if (bunny.dashTime > 0) {
    for (const [offset, alpha] of [
      [0.7, 0.18],
      [0.35, 0.35],
    ] as const) {
      ctx.globalAlpha = alpha * ghost;
      drawBunnyArt(
        frame,
        theme,
        centerX - bunny.dashDir * offset * tile,
        feet,
        color,
        hat,
        facing,
        tile,
        pose,
      );
    }
  }
  ctx.globalAlpha = ghost;
  drawBunnyArt(frame, theme, centerX, feet, color, hat, facing, tile, pose);
  ctx.globalAlpha = 1;
  if (born < SPAWN_SECONDS * 1.5) {
    drawSparkles(frame, centerX, feet - 0.5 * tile, born / (SPAWN_SECONDS * 1.5), '#fffbe8');
  }
  if (bunny.shield) drawShield(frame, centerX, feet);
  const nameY = feet - CONFIG.player.height * tile - 1.1 * tile;
  const size = 0.45 * frame.unit * options.textScale;
  const name = player?.name ?? '';
  const powers = effectPowers(bunny);
  // Les icônes suivent le nom sur la même ligne : elles restent visibles sous le plafond.
  ctx.font = `bold ${Math.round(size)}px system-ui, sans-serif`;
  const nameWidth = ctx.measureText(name).width;
  const iconSize = size * 1.3;
  const iconsWidth = powers.length ? size * 0.25 + powers.length * iconSize : 0;
  const start = centerX - (nameWidth + iconsWidth) / 2;
  text(frame, name, start, nameY, size, 'left');
  drawPowerRow(frame, powers, start + nameWidth + size * 0.25, nameY, iconSize);
}

// Éclatement d'un lapin éliminé : des gouttes de sa couleur s'écartent puis disparaissent.
interface Pop {
  x: number;
  y: number;
  color: string;
  hat: number;
  facing: -1 | 1;
  start: number;
}

const POP_SECONDS = 0.9;
const SQUASH_SECONDS = 0.12;
const SHARD_GRAVITY = 16;
const pops = new WeakMap<World, { seen: Map<string, Pop>; active: Pop[] }>();

function trackPops(match: Match, now: number): Pop[] {
  const { world } = match;
  let state = pops.get(world);
  if (!state) {
    state = { seen: new Map(), active: [] };
    pops.set(world, state);
  }
  for (const bunny of world.bunnies.values()) {
    const color = colorOf(match.players.get(bunny.id)?.color);
    if (bunny.alive) {
      state.seen.set(bunny.id, {
        x: bunny.x,
        y: bunny.y,
        color,
        hat: match.players.get(bunny.id)?.hat ?? 0,
        facing: bunny.facing,
        start: now,
      });
    } else {
      const last = state.seen.get(bunny.id);
      if (last) {
        state.active.push({ ...last, start: now });
        state.seen.delete(bunny.id);
      }
    }
  }
  state.active = state.active.filter((pop) => now - pop.start < POP_SECONDS);
  return state.active;
}

function drawPops(frame: Frame, match: Match, theme: ThemeId): void {
  const { ctx, tile, left, top } = frame;
  const now = performance.now() / 1000;
  for (const pop of trackPops(match, now)) {
    const seconds = now - pop.start;
    const age = seconds / POP_SECONDS;
    const x = left + pop.x * tile;
    const feet = top + pop.y * tile;
    const colorIndex = colorIndexOf(pop.color);
    if (seconds < SQUASH_SECONDS) {
      drawBunnyArt(frame, theme, x, feet, pop.color, pop.hat, pop.facing, tile, {
        ...STILL,
        sx: CONFIG.bunnyScale,
        sy: CONFIG.bunnyScale,
        frame: 'eliminated',
      });
      continue;
    }
    const t = seconds - SQUASH_SECONDS;
    ctx.globalAlpha = Math.min(1, 2 * (1 - age));
    let drawn = true;
    for (let i = 0; i < 6; i += 1) {
      const angle = -Math.PI / 2 + (i - 2.5) * 0.5;
      const speed = 4 + (i % 3) * 1.2;
      ctx.save();
      ctx.translate(
        x + Math.cos(angle) * speed * t * tile,
        feet - 0.3 * tile + (Math.sin(angle) * speed * t + 0.5 * SHARD_GRAVITY * t * t) * tile,
      );
      ctx.rotate((i - 2.5) * 5 * t);
      drawn = drawShardBitmap(ctx, colorIndex, i, tile * 1.5 * CONFIG.bunnyScale) && drawn;
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    drawSparkles(frame, x, feet - 0.4 * tile, age, '#ffffff');
    if (drawn) continue;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = pop.color;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const distance = (0.3 + age * 0.9) * tile;
      ctx.beginPath();
      ctx.arc(
        left + pop.x * tile + Math.cos(angle) * distance,
        top + (pop.y - CONFIG.player.height / 2) * tile + Math.sin(angle) * distance,
        tile * 0.12 * (1 - age * 0.5),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawBunnies(frame: Frame, match: Match, options: RenderOptions, theme: ThemeId): void {
  const { width, height, wrap } = match.world.map;
  for (const bunny of match.world.bunnies.values()) {
    if (!bunny.alive) continue;
    const { x, y } = bunny;
    drawBunny(frame, match, bunny, [x, y], options, theme);
    // Près d'un bord, le lapin apparaît aussi de l'autre côté (la carte boucle).
    if (match.world.suddenDeath) continue;
    if (wrap === 'horizontal') {
      if (x < 1) drawBunny(frame, match, bunny, [x + width, y], options, theme);
      if (x > width - 1) drawBunny(frame, match, bunny, [x - width, y], options, theme);
    } else {
      if (y < CONFIG.player.height + 1)
        drawBunny(frame, match, bunny, [x, y + height], options, theme);
      if (y > height - 1) drawBunny(frame, match, bunny, [x, y - height], options, theme);
    }
  }
}

// Motifs des murs de mort subite, un par image (createPattern coûte cher à chaque image).
const patterns = new WeakMap<HTMLCanvasElement, CanvasPattern | null>();

function borderFill(frame: Frame, theme: ThemeId): CanvasPattern | null {
  const source = borderBitmap(theme) ?? borderSprite(theme, frame.tile)?.image;
  if (!source) return null;
  if (!patterns.has(source)) patterns.set(source, frame.ctx.createPattern(source, 'repeat'));
  const pattern = patterns.get(source) ?? null;
  // Le motif suit la grille de la carte, quelle que soit la taille de l'écran.
  const ratio = frame.tile / source.width;
  pattern?.setTransform(new DOMMatrix([ratio, 0, 0, ratio, frame.left, frame.top]));
  return pattern;
}

function drawSuddenDeath(frame: Frame, match: Match, theme: ThemeId): void {
  const { ctx, tile, left, top } = frame;
  const { world } = match;
  for (const warning of world.warnings) {
    const x = left + warning.x * tile;
    ctx.strokeStyle = DANGER;
    ctx.setLineDash([tile * 0.2, tile * 0.2]);
    ctx.lineWidth = Math.max(1, tile * 0.05);
    ctx.beginPath();
    const start = world.map.wrap === 'horizontal' ? 1 : world.border;
    ctx.moveTo(x, top + start * tile);
    ctx.lineTo(x, top + world.map.height * tile);
    ctx.stroke();
    ctx.setLineDash([]);
    text(frame, '⚠', x, top + (start + 0.5) * tile, tile * 0.8, 'center', DANGER);
  }
  if (world.border <= 0) return;
  const size = world.border * tile;
  const mapWidth = world.map.width * tile;
  const mapHeight = world.map.height * tile;
  const pattern = borderFill(frame, theme);
  ctx.fillStyle = pattern ?? 'rgb(255 77 77 / 45%)';
  // Sur une carte qui boucle de haut en bas, les bordures avancent depuis le haut et le bas.
  const vertical = world.map.wrap === 'vertical';
  const walls: [number, number, number, number][] = vertical
    ? [
        [left, top, mapWidth, size],
        [left, top + mapHeight - size, mapWidth, size],
      ]
    : [
        [left, top, size, mapHeight],
        [left + mapWidth - size, top, size, mapHeight],
      ];
  for (const [x, y, w, h] of walls) ctx.fillRect(x, y, w, h);
  if (!pattern) return;
  // Un bord net du côté de l'arène : la limite mortelle se lit d'un coup d'œil.
  ctx.strokeStyle = THEMES[theme].border.edge;
  ctx.lineWidth = Math.max(2, tile * 0.12);
  ctx.beginPath();
  if (vertical) {
    ctx.moveTo(left, top + size);
    ctx.lineTo(left + mapWidth, top + size);
    ctx.moveTo(left, top + mapHeight - size);
    ctx.lineTo(left + mapWidth, top + mapHeight - size);
  } else {
    ctx.moveTo(left + size, top);
    ctx.lineTo(left + size, top + mapHeight);
    ctx.moveTo(left + mapWidth - size, top);
    ctx.lineTo(left + mapWidth - size, top + mapHeight);
  }
  ctx.stroke();
}

function drawEffects(frame: Frame, match: Match, options: RenderOptions): void {
  const { ctx, tile, left, top } = frame;
  for (const effect of match.world.effects) {
    const fade = 1 - effect.age / 0.4;
    if (effect.type === 'explosion') {
      const radius = CONFIG.explosionRadius * tile * (0.5 + effect.age / 0.8);
      ctx.beginPath();
      ctx.arc(left + effect.x * tile, top + effect.y * tile, radius, 0, Math.PI * 2);
      // Sans effets clignotants : un simple contour, pas de flash plein.
      if (options.noFlashing) {
        ctx.strokeStyle = '#ff8c3a';
        ctx.lineWidth = Math.max(2, tile * 0.08);
        ctx.stroke();
      } else {
        // Boule de sucre qui éclate (Blender) ; le disque orange reste en secours.
        const size = CONFIG.explosionRadius * tile * 2.2;
        const x = left + effect.x * tile;
        const y = top + effect.y * tile;
        if (!drawExplosionBitmap(ctx, x, y, size, effect.age / 0.4)) {
          ctx.fillStyle = `rgb(255 140 58 / ${Math.round(fade * 70)}%)`;
          ctx.fill();
        }
      }
    } else {
      ctx.beginPath();
      effect.points.forEach(([px, py], index) => {
        const previous = effect.points[index - 1];
        const jump = previous && Math.abs(previous[0] - px) > match.world.map.width / 2;
        if (index === 0 || jump) ctx.moveTo(left + px * tile, top + py * tile);
        else ctx.lineTo(left + px * tile, top + py * tile);
      });
      // Éclair de sucre jaune : un halo large, puis un cœur blanc.
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = '#ffc21a';
      ctx.shadowBlur = tile * 0.5;
      ctx.strokeStyle = `rgb(255 194 26 / ${Math.round(fade * 80)}%)`;
      ctx.lineWidth = Math.max(3, tile * 0.22);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgb(255 252 235 / ${Math.round(fade * 100)}%)`;
      ctx.lineWidth = Math.max(1, tile * 0.07);
      ctx.stroke();
    }
  }
}

// Curseurs des lapins éliminés, en haut de la carte (section 11).
function drawGhosts(frame: Frame, match: Match, options: RenderOptions, theme: ThemeId): void {
  if (!match.rules.ghostTraps) return;
  const { ctx, tile, left, top } = frame;
  for (const [id, ghost] of match.ghosts) {
    const player = match.players.get(id);
    const x = left + ghost.x * tile;
    ctx.globalAlpha = ghost.cooldown > 0 ? 0.4 : 0.85;
    drawBunnyArt(
      frame,
      theme,
      x,
      top + 1.6 * tile,
      colorOf(player?.color),
      player?.hat ?? 0,
      1,
      tile * 0.6,
    );
    ctx.globalAlpha = 1;
    if (player) text(frame, player.name, x, top + 2 * tile, 0.32 * frame.unit * options.textScale);
  }
}

function nameOf(match: Match, playerId: string | null): string {
  return (playerId && match.players.get(playerId)?.name) || '?';
}

function drawHud(frame: Frame, match: Match, options: RenderOptions): void {
  const t = TEXT[options.locale];
  const size = frame.tile * 0.5 * options.textScale;
  const y = frame.top + frame.tile * 0.5;
  // Au centre : la console affiche son bandeau « jeu local » ou « non vérifié » en haut à gauche.
  const { world } = match;
  const remaining = Math.ceil(match.rules.suddenDeathSeconds - world.time);
  let center = `${t.round(match.round)} · ${world.map.name[options.locale]}`;
  if (match.phase === 'play' && !world.suddenDeath && remaining <= 10 && remaining > 0) {
    center = t.suddenDeathIn(remaining);
  }
  text(frame, center, frame.width / 2, y, size, 'center', world.suddenDeath ? DANGER : '#ffffff');
}

// right : bord droit de la carte, en pixels. Le panneau reste sur la carte, pas sur les joueurs.
function drawVotes(frame: Frame, match: Match, options: RenderOptions, right: number): void {
  if (!match.rules.ghostVotes || match.ghosts.size === 0 || match.phase !== 'play') return;
  const { ctx, tile } = frame;
  const t = TEXT[options.locale];
  const size = tile * 0.38 * options.textScale;
  const counts = match.voteCounts();
  const lines = match.voteOptions.map(
    (power, index) => `${powerName(power, options.locale)} : ${counts[index] ?? 0}`,
  );
  // En bas à droite : le panneau ne cache pas le haut de la carte, où tombent les pièges.
  const width = 9 * tile;
  const height = (lines.length + 1) * size * 1.4 + size * 0.4;
  const x = right - width - tile * 0.3;
  const y = frame.top + tile * 15.4 - height;
  const center = x + width / 2;
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, width, height);
  text(frame, t.votePanel, center, y + size * 0.9, size, 'center', CURSOR);
  lines.forEach((line, index) => text(frame, line, center, y + size * (2.3 + index * 1.4), size));
}

// Sous-titres des événements importants (SD-05, P-04, section 12), en bas à gauche.
function drawCaptions(frame: Frame, options: RenderOptions): void {
  const size = frame.tile * 0.45 * options.textScale;
  options.captions.forEach((caption, index) => {
    const y = frame.top + frame.tile * 15.2 - index * size * 1.4;
    text(frame, caption.text, frame.left + frame.tile * 0.6, y, size, 'left', GOLD);
  });
}

function drawOverlay(frame: Frame, match: Match, options: RenderOptions): void {
  const t = TEXT[options.locale];
  const { width, height, tile } = frame;
  const big = tile * 1.6 * options.textScale;
  const medium = tile * 0.8 * options.textScale;
  const middle = height / 2;
  if (match.phase === 'intro') {
    text(frame, String(Math.max(1, Math.ceil(match.timer))), width / 2, middle, big * 1.5);
  } else if (match.phase === 'round-end') {
    const value = match.roundWinner ? t.roundWinner(nameOf(match, match.roundWinner)) : t.draw;
    text(frame, value, width / 2, middle, big);
  } else if (match.phase === 'scores' || match.phase === 'over') {
    const { ctx } = frame;
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, width, height);
    const title =
      match.phase === 'over'
        ? t.matchWinner(nameOf(match, match.results()[0]?.playerId ?? null))
        : t.scores;
    text(frame, title, width / 2, frame.top + tile * 3, big);
    match.results().forEach((result, index) => {
      const line = `${result.rank}. ${nameOf(match, result.playerId)} — ${result.score}`;
      text(frame, line, width / 2, frame.top + tile * (6 + index * 1.3), medium);
    });
    if (match.phase === 'scores') {
      const target =
        match.rules.mode === 'points'
          ? t.targetPoints(match.rules.target)
          : t.targetRounds(match.rules.target);
      text(frame, target, width / 2, frame.top + tile * 16.5, medium);
    }
  }
}

function gridFrame(frame: Frame): Frame {
  const { unit, width, height } = frame;
  return {
    ...frame,
    tile: unit,
    left: (width - GRID.width * unit) / 2,
    top: (height - GRID.height * unit) / 2,
  };
}

// emptyUntil : fin du signal « carquois vide » de chaque joueur (performance.now()).
export function renderMatch(
  canvas: HTMLCanvasElement,
  match: Match,
  options: RenderOptions,
  emptyUntil: ReadonlyMap<string, number> = new Map(),
): void {
  const { map } = match.world;
  const screen = setup(canvas, map.width * (1 + 2 * SIDE_SHARE), map.height);
  if (!screen) return;
  // La carte au centre ; les joueurs dans deux colonnes, à gauche et à droite.
  const side = map.width * SIDE_SHARE * screen.tile;
  const frame = { ...screen, left: screen.left + side };
  const { ctx, tile, left, top } = frame;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, map.width * tile, map.height * tile);
  ctx.clip();
  const theme = themeOf(match);
  drawMap(frame, match.world.map, match.world.crumbles, options, theme);
  drawItems(frame, match, performance.now(), theme);
  const now = performance.now() / 1000;
  trackAnims(match.world, now);
  drawArrows(frame, match, theme, now);
  drawBunnies(frame, match, options, theme);
  drawPops(frame, match, theme);
  drawSlowZones(frame, match.world.map, theme);
  drawEffects(frame, match, options);
  drawSuddenDeath(frame, match, theme);
  drawGhosts(frame, match, options, theme);
  ctx.restore();
  drawPlayerColumns(screen, side, match, options, theme, emptyUntil);
  const ui = gridFrame(frame);
  drawHud(ui, match, options);
  drawVotes(ui, match, options, left + map.width * tile);
  drawCaptions(ui, options);
  drawOverlay(ui, match, options);
}

// --- Bandeau des joueurs ----------------------------------------------------------------------

// Part de la largeur de la carte réservée à chaque colonne de joueurs. Avec une carte 5:4,
// les deux colonnes remplissent un écran 16:9.
const SIDE_SHARE = 0.21;

// Effets en cours d'un lapin : une icône par power-up ou debuff, comme sur la carte.
function powerIcons(bunny: Bunny): PowerId[] {
  const powers: PowerId[] = [];
  if (bunny.shield) powers.push('shield');
  if (bunny.timers.infinite > 0) powers.push('infinite');
  for (const power of ARROW_POWERS) if (bunny.arrowPowers[power]) powers.push(power);
  if (bunny.ghostDash) powers.push('ghost-dash');
  if (bunny.timers.dizzy > 0) powers.push('dizzy');
  if (bunny.timers.reverseShot > 0) powers.push('reverse-shot');
  if (bunny.timers.slow > 0) powers.push('slow');
  return powers;
}

// Une colonne de chaque côté de la carte : les joueurs pairs à gauche, les impairs à droite.
// side : largeur d'une colonne, en pixels.
function drawPlayerColumns(
  screen: Frame,
  side: number,
  match: Match,
  options: RenderOptions,
  theme: ThemeId,
  emptyUntil: ReadonlyMap<string, number>,
): void {
  const players = [...match.players.values()];
  if (players.length === 0) return;
  const { left, top, tile } = screen;
  const height = match.world.map.height * tile;
  const mapWidth = match.world.map.width * tile;
  const gap = side * 0.06;
  const cardWidth = side - gap * 2;
  const slots = Math.max(2, Math.ceil(players.length / 2));
  const cardHeight = Math.min((height - gap * (slots + 1)) / slots, cardWidth * 0.85);
  [0, 1].forEach((column) => {
    const own = players.filter((_, index) => index % 2 === column);
    const x = left + gap + column * (side + mapWidth);
    const total = own.length * cardHeight + (own.length - 1) * gap;
    const startY = top + (height - total) / 2;
    own.forEach((player, index) => {
      const y = startY + index * (cardHeight + gap);
      drawPlayerCard(
        screen,
        match,
        player,
        [x, y, cardWidth, cardHeight],
        options,
        theme,
        emptyUntil,
      );
    });
  });
}

// Une carte par joueur : son nom et ses points en haut ; son lapin, une carotte par flèche et ses
// effets en dessous. Un lapin éliminé est estompé.
function drawPlayerCard(
  frame: Frame,
  match: Match,
  player: MatchPlayer,
  [x, y, cardWidth, cardHeight]: [number, number, number, number],
  options: RenderOptions,
  theme: ThemeId,
  emptyUntil: ReadonlyMap<string, number>,
): void {
  const { ctx } = frame;
  const now = performance.now();
  const bunny = match.world.bunnies.get(player.id);
  const alive = bunny?.alive ?? false;
  const color = colorOf(player.color);
  const pad = cardWidth * 0.06;
  ctx.globalAlpha = alive ? 1 : 0.45;
  ctx.fillStyle = PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, cardWidth, cardHeight, cardWidth * 0.08);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, cardWidth * 0.025);
  ctx.stroke();

  const size = Math.min(cardHeight * 0.14, cardWidth * 0.1) * Math.min(1.2, options.textScale);
  const nameY = y + pad + size * 0.6;
  const score = match.scores.get(player.id) ?? 0;
  const points = match.rules.mode === 'points' ? `${score}` : `★ ${score}`;
  ctx.font = `bold ${Math.round(size)}px system-ui, sans-serif`;
  const pointsWidth = ctx.measureText(points).width;
  text(frame, points, x + cardWidth - pad, nameY, size, 'right', GOLD);
  let name = player.name;
  const nameWidth = cardWidth - pad * 2 - pointsWidth - size * 0.5;
  while (name.length > 1 && ctx.measureText(name).width > nameWidth) name = name.slice(0, -1);
  text(frame, name === player.name ? name : `${name}…`, x + pad, nameY, size, 'left');

  // Le lapin à gauche : la même image que sur la carte, avec son chapeau.
  const bodyTop = nameY + size * 0.8;
  const body = y + cardHeight - pad - bodyTop;
  const avatar = body * 0.5;
  drawBunnyArt(frame, theme, x + pad + avatar * 0.7, bodyTop + body, color, player.hat, 1, avatar);
  if (!bunny) {
    ctx.globalAlpha = 1;
    return;
  }

  // À droite du lapin : une carotte debout par flèche ; le carquois vide clignote en rouge.
  const textX = x + pad + avatar * 1.55;
  const textWidth = x + cardWidth - pad - textX;
  const carrot = body * 0.45;
  const rowTop = bodyTop + body * 0.08;
  const rowHeight = carrot * 1.1;
  const empty = (emptyUntil.get(player.id) ?? 0) > now;
  if (bunny.timers.infinite > 0) {
    text(frame, '∞', textX, rowTop + rowHeight / 2, rowHeight, 'left', GOLD);
  } else if (bunny.arrows === 0) {
    if (!empty || Math.floor(now / 200) % 2 === 0) {
      ctx.strokeStyle = DANGER;
      ctx.lineWidth = Math.max(2, carrot * 0.1);
      ctx.strokeRect(textX, rowTop, carrot * 0.6, rowHeight);
    }
  } else {
    const step = Math.min(carrot * 0.55, textWidth / bunny.arrows);
    const sprite = carrotSprite(theme, null, carrot);
    for (let i = 0; i < bunny.arrows; i += 1) {
      const cx = textX + step * (i + 0.5);
      ctx.save();
      ctx.translate(cx, rowTop);
      ctx.rotate(-Math.PI / 2);
      const drawn = drawCarrotBitmap(ctx, carrot);
      if (!drawn && sprite) drawSprite(ctx, sprite, 0, 0, carrot);
      ctx.restore();
      if (!drawn && !sprite) {
        ctx.fillStyle = '#ff8c1a';
        ctx.fillRect(cx - carrot * 0.1, rowTop, carrot * 0.2, rowHeight);
      }
    }
  }
  const powers = powerIcons(bunny);
  const iconSize = Math.min(body * 0.3, size * 1.4);
  const step = Math.min(iconSize, textWidth / Math.max(1, powers.length));
  drawPowerRow(frame, powers, textX, bodyTop + body * 0.8, iconSize, step);
  ctx.globalAlpha = 1;
}

// --- Éditeur de cartes -----------------------------------------------------------------------

const NO_CRUMBLES: ReadonlyMap<number, Crumble> = new Map();

export function renderEditor(
  canvas: HTMLCanvasElement,
  editor: Editor,
  players: readonly LobbyPlayer[],
  hostId: string | null,
  options: RenderOptions,
): void {
  const map = editor.toMap();
  const frame = setup(canvas, map.width, map.height);
  if (!frame) return;
  const { ctx, tile, left, top } = frame;
  const theme = map.theme;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, map.width * tile, map.height * tile);
  ctx.clip();
  drawMap(frame, map, NO_CRUMBLES, options, theme);
  drawSlowZones(frame, map, theme);
  // Grille légère : on voit sur quelle case le bloc sera posé.
  ctx.strokeStyle = 'rgb(255 255 255 / 12%)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < map.width; x += 1) {
    ctx.moveTo(left + x * tile, top);
    ctx.lineTo(left + x * tile, top + map.height * tile);
  }
  for (let y = 1; y < map.height; y += 1) {
    ctx.moveTo(left, top + y * tile);
    ctx.lineTo(left + map.width * tile, top + y * tile);
  }
  ctx.stroke();
  // Points d'apparition : un lapin pâle (S) et une bulle d'objet (P).
  ctx.globalAlpha = 0.55;
  for (const spot of map.spawns) {
    drawBunnyArt(frame, theme, left + spot.x * tile, top + spot.y * tile, '#ffffff', 0, 1, tile, {
      ...STILL,
      sx: CONFIG.bunnyScale,
      sy: CONFIG.bunnyScale,
    });
  }
  ctx.globalAlpha = 1;
  const orb = orbSprite(theme, tile);
  for (const spot of map.itemSpawns) {
    const cx = left + spot.x * tile;
    const cy = top + (spot.y - 0.5) * tile;
    if (!drawBubbleBitmap(ctx, cx, cy, CONFIG.itemSize * tile * 1.2) && orb) {
      drawSprite(ctx, orb, cx, cy, tile);
    }
    text(frame, 'P', cx, cy, tile * 0.5);
  }
  // Curseurs : la case visée, au contour de la couleur du joueur, avec son nom et son bloc.
  const t = TEXT[options.locale];
  for (const player of players) {
    const cursor = editor.cursors.get(player.id);
    if (!cursor) continue;
    const cx = Math.floor(cursor.x);
    const cy = Math.floor(cursor.y);
    const color = colorOf(player.color);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(left + cx * tile, top + cy * tile, tile, tile);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, tile * 0.12);
    ctx.strokeRect(left + cx * tile, top + cy * tile, tile, tile);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(left + cursor.x * tile, top + cursor.y * tile, tile * 0.15, 0, Math.PI * 2);
    ctx.fill();
    const label = `${player.name} · ${t.blocks[editor.blockOf(player.id)]}`;
    text(
      frame,
      label,
      left + (cx + 0.5) * tile,
      top + (cy - 0.45) * tile,
      0.4 * frame.unit * options.textScale,
    );
  }
  ctx.restore();
  // Textes sur la grille virtuelle, comme en jeu.
  const ui = gridFrame(frame);
  const size = ui.tile * 0.45 * options.textScale;
  text(ui, t.editorTitle(map.name[options.locale]), ui.width / 2, ui.top + ui.tile * 0.5, size);
  text(ui, t.editorHelp, ui.width / 2, ui.top + ui.tile * 17.1, size * 0.8);
  const hostName = players.find((player) => player.id === hostId)?.name ?? '?';
  text(ui, t.editorHostHelp(hostName), ui.width / 2, ui.top + ui.tile * 17.65, size * 0.75);
  editor.problems().forEach((problem, index) => {
    const y = ui.top + ui.tile * (1.3 + index * 0.7);
    text(ui, t.editorProblems[problem], ui.width / 2, y, size * 0.8, 'center', DANGER);
  });
}
