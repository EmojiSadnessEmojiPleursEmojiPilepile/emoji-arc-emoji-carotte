import {
  bunnySprite,
  carrotSprite,
  crumbleSprite,
  levelSprite,
  orbSprite,
  slowSprite,
  type Sprite,
} from './art/sprites.ts';
import type { ThemeId } from './art/themes.ts';
import { CONFIG } from './config.ts';
import { HAT_NAMES, drawHat } from './hats.ts';
import type { Lobby, LobbyRow } from './lobby.ts';
import type { Match } from './match.ts';
import { POWERS } from './powerups.ts';
import { SETTINGS, valueOf, type SettingOption } from './settings.ts';
import { TEXT, powerName, type Locale } from './text.ts';
import type { Tile } from './map.ts';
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
}

const STILL: Pose = { dx: 0, dy: 0, sx: 1, sy: 1, rotate: 0, skew: 0, blink: false };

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
  const sprite = bunnySprite(theme, color, hat, pose.blink, tile);
  if (!sprite) {
    drawBunnyShape(frame, centerX, feet, color, hat, facing, tile / frame.tile);
    return;
  }
  const { ctx } = frame;
  ctx.save();
  ctx.translate(centerX + facing * pose.dx * tile, feet + pose.dy * tile);
  ctx.rotate(facing * pose.rotate);
  ctx.scale(facing * pose.sx, pose.sy);
  ctx.transform(1, 0, pose.skew, 1, 0, 0);
  drawSprite(ctx, sprite, 0, 0, tile);
  ctx.restore();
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
  const powerTop = 3.7 + rowHeight * (rows.filter((row) => row.type !== 'power').length - 1) + 0.6;
  rows.forEach((row, index) => {
    let rowX = 16;
    let rowY = line;
    let rowWidth = 15.2;
    if (row.type === 'power') {
      rowX = 16 + (powerIndex % 2) * 7.6;
      rowY = powerTop + Math.floor(powerIndex / 2) * rowHeight;
      rowWidth = 7.4;
      powerIndex += 1;
    } else if (row.type === 'start') {
      rowY = powerTop + Math.ceil(powerIndex / 2) * rowHeight + 0.4;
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

// Pics : un socle et trois pointes sur la moitié de la case côté socle, tournés vers la face qui tue.
function drawSpikes(frame: Frame, x: number, y: number, kind: Tile): void {
  const { ctx, tile } = frame;
  const depth = CONFIG.spikeDepth * tile;
  const base = depth * 0.3;
  ctx.save();
  // Dessin dans le repère « pointes vers le haut », centré sur la case, puis tourné.
  ctx.translate(x + tile / 2, y + tile / 2);
  ctx.rotate(SPIKE_TURN[kind] ?? 0);
  const bottom = tile / 2;
  const tip = bottom - depth;
  ctx.fillStyle = WALL;
  ctx.fillRect(-tile / 2, bottom - base, tile, base);
  ctx.fillStyle = SPIKE;
  for (let i = 0; i < 3; i += 1) {
    const a = -tile / 2 + (i * tile) / 3;
    const b = a + tile / 3;
    ctx.beginPath();
    ctx.moveTo(a, bottom - base);
    ctx.lineTo((a + b) / 2, tip);
    ctx.lineTo(b, bottom - base);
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

function drawMap(frame: Frame, match: Match, options: RenderOptions, theme: ThemeId): void {
  const { ctx, tile, left, top } = frame;
  const { map, crumbles } = match.world;
  const level = levelSprite(map, theme, tile);
  if (!level) {
    drawMapShapes(frame, match, options);
    return;
  }
  ctx.drawImage(level.image, left, top, map.width * tile, map.height * tile);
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
      if (sprite) drawSprite(ctx, sprite, left + x * tile + shake, top + y * tile, tile);
      else drawCrumble(frame, left + x * tile, top + y * tile, state, options.noFlashing);
    }),
  );
}

// Dessin simple de la carte, le temps que l'image du décor charge.
function drawMapShapes(frame: Frame, match: Match, options: RenderOptions): void {
  const { ctx, tile, left, top } = frame;
  const { map, crumbles } = match.world;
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
      }
    }),
  );
}

// Zones qui ralentissent : un voile bleu par-dessus les lapins et les flèches qui les traversent.
function drawSlowZones(frame: Frame, match: Match, theme: ThemeId): void {
  const { ctx, tile, left, top } = frame;
  const { map } = match.world;
  const layer = slowSprite(map, theme, tile);
  if (layer) {
    ctx.drawImage(layer.image, left, top, map.width * tile, map.height * tile);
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
  if (arrow.explosive) return '#ff8c3a';
  if (arrow.bouncesLeft > 0) return '#7dff8a';
  return null;
}

function drawArrows(frame: Frame, match: Match, theme: ThemeId): void {
  const { ctx, tile, left, top } = frame;
  ctx.lineWidth = Math.max(2, tile * 0.08);
  for (const arrow of match.world.arrows) {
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

// Icônes des effets actifs au-dessus du lapin (P-09).
function effectIcons(bunny: Bunny): string {
  const icons: string[] = [];
  if (bunny.timers.dizzy > 0) icons.push(POWERS.dizzy.icon);
  if (bunny.timers.reverseShot > 0) icons.push(POWERS['reverse-shot'].icon);
  if (bunny.timers.slow > 0) icons.push(POWERS.slow.icon);
  if (bunny.timers.infinite > 0) icons.push(POWERS.infinite.icon);
  for (const power of ['explosive', 'bouncing', 'hitscan', 'multishot'] as const) {
    if (bunny.arrowPowers[power]) icons.push(POWERS[power].icon);
  }
  if (bunny.ghostDash) icons.push(POWERS['ghost-dash'].icon);
  return icons.join('');
}

function poseOf(bunny: Bunny, now: number): Pose {
  const seed = seedOf(bunny.id);
  // Les yeux se ferment un court instant toutes les 4 secondes environ.
  const blink = (now + seed * 4) % 4.2 > 4.05;
  // Recul juste après un tir.
  const recoil = Math.min(1, bunny.reload / CONFIG.shotCooldownSeconds);
  const pose: Pose = { ...STILL, blink, dx: -0.08 * recoil };
  if (bunny.dashTime > 0) return { ...pose, sx: 1.2, sy: 0.88, skew: -0.25 };
  if (!bunny.onGround) {
    // Étiré en montant, un peu moins en tombant.
    return bunny.vy < 0 ? { ...pose, sx: 0.92, sy: 1.08 } : { ...pose, sx: 0.96, sy: 1.04 };
  }
  if (Math.abs(bunny.vx) > 0.5) {
    // Course : petits bonds, écrasé à chaque appui, penché vers l'avant.
    const hop = Math.sin(((now * 2.4 + seed) % 1) * Math.PI);
    return {
      ...pose,
      dy: -0.18 * hop,
      sx: 1 + 0.06 * (1 - hop),
      sy: 1 - 0.08 * (1 - hop),
      rotate: 0.1,
    };
  }
  // Repos : respiration.
  const breath = Math.sin((now + seed * 3) * ((Math.PI * 2) / 1.7));
  return { ...pose, sx: 1 + 0.02 * breath, sy: 1 - 0.03 * breath };
}

function drawShield(frame: Frame, centerX: number, feet: number): void {
  const { ctx, tile } = frame;
  const cy = feet - 0.7 * tile;
  const radius = 0.95 * tile;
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
  const pose = poseOf(bunny, performance.now() / 1000);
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
        bunny.facing,
        tile,
        pose,
      );
    }
  }
  ctx.globalAlpha = ghost;
  drawBunnyArt(frame, theme, centerX, feet, color, hat, bunny.facing, tile, pose);
  ctx.globalAlpha = 1;
  if (bunny.shield) drawShield(frame, centerX, feet);
  const nameY = feet - CONFIG.player.height * tile - 1.1 * tile;
  const size = 0.45 * frame.unit * options.textScale;
  const name = player?.name ?? '';
  const icons = effectIcons(bunny);
  // Les icônes suivent le nom sur la même ligne : elles restent visibles sous le plafond.
  ctx.font = `bold ${Math.round(size)}px system-ui, sans-serif`;
  const nameWidth = ctx.measureText(name).width;
  const iconsWidth = icons ? ctx.measureText(` ${icons}`).width : 0;
  const start = centerX - (nameWidth + iconsWidth) / 2;
  text(frame, name, start, nameY, size, 'left');
  if (icons) text(frame, ` ${icons}`, start + nameWidth, nameY, size, 'left');
}

// Éclatement d'un lapin éliminé : des gouttes de sa couleur s'écartent puis disparaissent.
interface Pop {
  x: number;
  y: number;
  color: string;
  start: number;
}

const POP_SECONDS = 0.55;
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
        y: bunny.y - CONFIG.player.height / 2,
        color,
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

function drawPops(frame: Frame, match: Match): void {
  const { ctx, tile, left, top } = frame;
  const now = performance.now() / 1000;
  for (const pop of trackPops(match, now)) {
    const age = (now - pop.start) / POP_SECONDS;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = pop.color;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const distance = (0.3 + age * 0.9) * tile;
      ctx.beginPath();
      ctx.arc(
        left + pop.x * tile + Math.cos(angle) * distance,
        top + pop.y * tile + Math.sin(angle) * distance,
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

function drawSuddenDeath(frame: Frame, match: Match): void {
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
  ctx.fillStyle = 'rgb(255 77 77 / 45%)';
  // Sur une carte qui boucle de haut en bas, les bordures avancent depuis le haut et le bas.
  if (world.map.wrap === 'vertical') {
    ctx.fillRect(left, top, mapWidth, size);
    ctx.fillRect(left, top + mapHeight - size, mapWidth, size);
  } else {
    ctx.fillRect(left, top, size, mapHeight);
    ctx.fillRect(left + mapWidth - size, top, size, mapHeight);
  }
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
        ctx.fillStyle = `rgb(255 140 58 / ${Math.round(fade * 70)}%)`;
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = `rgb(255 241 150 / ${Math.round(fade * 90)}%)`;
      ctx.lineWidth = Math.max(2, tile * 0.1);
      ctx.beginPath();
      effect.points.forEach(([px, py], index) => {
        const previous = effect.points[index - 1];
        const jump = previous && Math.abs(previous[0] - px) > match.world.map.width / 2;
        if (index === 0 || jump) ctx.moveTo(left + px * tile, top + py * tile);
        else ctx.lineTo(left + px * tile, top + py * tile);
      });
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

function scoreLine(match: Match): string {
  return [...match.scores]
    .map(([id, score]) => {
      if (match.rules.mode === 'points') return `${nameOf(match, id)} ${score}`;
      return `${nameOf(match, id)} ${'★'.repeat(Math.max(0, score))}${score === 0 ? '0' : ''}`;
    })
    .join('   ');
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
  // Avec beaucoup de joueurs, la ligne des scores rétrécit pour ne pas couvrir le texte du centre.
  const { ctx } = frame;
  const scores = scoreLine(match);
  const right = frame.width - frame.left - frame.tile * 0.5;
  ctx.font = `bold ${Math.round(size)}px system-ui, sans-serif`;
  const space = right - (frame.width / 2 + ctx.measureText(center).width / 2 + frame.tile * 0.5);
  const fit = Math.min(1, space / ctx.measureText(scores).width);
  text(frame, scores, right, y, size * fit, 'right');
}

function drawVotes(frame: Frame, match: Match, options: RenderOptions): void {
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
  const x = frame.width - frame.left - width - tile * 0.3;
  const y = frame.top + tile * 17.7 - height;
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
    const y = frame.top + frame.tile * 17.3 - index * size * 1.4;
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

export function renderMatch(canvas: HTMLCanvasElement, match: Match, options: RenderOptions): void {
  const { map } = match.world;
  const frame = setup(canvas, map.width, map.height);
  if (!frame) return;
  const { ctx, tile, left, top } = frame;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, map.width * tile, map.height * tile);
  ctx.clip();
  const theme = themeOf(match);
  drawMap(frame, match, options, theme);
  drawItems(frame, match, performance.now(), theme);
  drawArrows(frame, match, theme);
  drawBunnies(frame, match, options, theme);
  drawPops(frame, match);
  drawSlowZones(frame, match, theme);
  drawEffects(frame, match, options);
  drawSuddenDeath(frame, match);
  drawGhosts(frame, match, options, theme);
  ctx.restore();
  const ui = gridFrame(frame);
  drawHud(ui, match, options);
  drawVotes(ui, match, options);
  drawCaptions(ui, options);
  drawOverlay(ui, match, options);
}
