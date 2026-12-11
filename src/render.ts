import { CONFIG } from './config.ts';
import { drawHat } from './hats.ts';
import type { Match } from './match.ts';
import { TEXT, type Locale } from './text.ts';
import type { Bunny } from './world.ts';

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

export interface RenderOptions {
  locale: Locale;
  // Option « taille des textes » : 1, 1,3 ou 1,6.
  textScale: number;
}

interface Frame {
  ctx: CanvasRenderingContext2D;
  tile: number;
  left: number;
  top: number;
}

function text(
  frame: Frame,
  value: string,
  x: number,
  y: number,
  size: number,
  align: CanvasTextAlign = 'center',
): void {
  const { ctx } = frame;
  ctx.font = `bold ${Math.round(size)}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 6);
  ctx.strokeStyle = BACKGROUND;
  ctx.strokeText(value, x, y);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(value, x, y);
}

function drawMap(frame: Frame, match: Match): void {
  const { ctx, tile, left, top } = frame;
  const { map } = match.world;
  ctx.fillStyle = SKY;
  ctx.fillRect(left, top, map.width * tile, map.height * tile);
  map.solid.forEach((row, y) =>
    row.forEach((solid, x) => {
      if (!solid) return;
      ctx.fillStyle = WALL;
      ctx.fillRect(left + x * tile, top + y * tile, tile, tile);
      if (!map.solid[y - 1]?.[x]) {
        ctx.fillStyle = WALL_TOP;
        ctx.fillRect(left + x * tile, top + y * tile, tile, tile * 0.15);
      }
    }),
  );
}

function drawArrows(frame: Frame, match: Match): void {
  const { ctx, tile, left, top } = frame;
  ctx.strokeStyle = ARROW;
  ctx.lineWidth = Math.max(2, tile * 0.08);
  for (const arrow of match.world.arrows) {
    const tipX = left + arrow.x * tile;
    const tipY = top + arrow.y * tile;
    const length = CONFIG.arrowLength * tile;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - Math.cos(arrow.angle) * length, tipY - Math.sin(arrow.angle) * length);
    ctx.stroke();
  }
}

function drawBunny(frame: Frame, match: Match, bunny: Bunny, x: number, options: RenderOptions) {
  const { ctx, tile, left, top } = frame;
  const player = match.players.get(bunny.id);
  const color = PLAYER_COLORS[player?.color ?? 0] ?? PLAYER_COLORS[0]!;
  const { width, height } = CONFIG.player;
  const centerX = left + x * tile;
  const feet = top + bunny.y * tile;
  const head = feet - height * tile;
  ctx.fillStyle = color;
  ctx.fillRect(centerX - (width / 2) * tile, head, width * tile, height * tile);
  // Oreilles.
  ctx.fillRect(centerX - 0.3 * tile, head - 0.45 * tile, 0.15 * tile, 0.45 * tile);
  ctx.fillRect(centerX + 0.15 * tile, head - 0.45 * tile, 0.15 * tile, 0.45 * tile);
  // Œil du côté où le lapin regarde.
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(
    centerX + bunny.facing * 0.18 * tile - 0.06 * tile,
    head + 0.25 * tile,
    0.12 * tile,
    0.12 * tile,
  );
  drawHat(ctx, player?.hat ?? 0, centerX, head, tile, bunny.facing);
  if (player) text(frame, player.name, centerX, head - 1.1 * tile, 0.45 * tile * options.textScale);
}

function drawBunnies(frame: Frame, match: Match, options: RenderOptions): void {
  const { width } = match.world.map;
  for (const bunny of match.world.bunnies.values()) {
    if (!bunny.alive) continue;
    drawBunny(frame, match, bunny, bunny.x, options);
    // Près d'un bord, le lapin apparaît aussi de l'autre côté (la carte boucle).
    if (bunny.x < 1) drawBunny(frame, match, bunny, bunny.x + width, options);
    if (bunny.x > width - 1) drawBunny(frame, match, bunny, bunny.x - width, options);
  }
}

function nameOf(match: Match, playerId: string | null): string {
  return (playerId && match.players.get(playerId)?.name) || '?';
}

function drawHud(frame: Frame, match: Match, options: RenderOptions, width: number): void {
  const t = TEXT[options.locale];
  const size = frame.tile * 0.55 * options.textScale;
  // Au centre : la console affiche son bandeau « jeu local » ou « non vérifié » en haut à gauche.
  text(frame, t.round(match.round), width / 2, frame.top + frame.tile * 0.5, size);
  const scores = [...match.wins]
    .map(([id, wins]) => `${nameOf(match, id)} ${'★'.repeat(wins)}${wins === 0 ? '0' : ''}`)
    .join('   ');
  text(
    frame,
    scores,
    width - frame.left - frame.tile * 0.5,
    frame.top + frame.tile * 0.5,
    size,
    'right',
  );
}

function drawOverlay(
  frame: Frame,
  match: Match,
  options: RenderOptions,
  width: number,
  height: number,
) {
  const t = TEXT[options.locale];
  const big = frame.tile * 1.6 * options.textScale;
  const medium = frame.tile * 0.8 * options.textScale;
  const middle = height / 2;
  if (match.phase === 'intro') {
    text(frame, String(Math.max(1, Math.ceil(match.timer))), width / 2, middle, big * 1.5);
  } else if (match.phase === 'round-end') {
    const value = match.roundWinner ? t.roundWinner(nameOf(match, match.roundWinner)) : t.draw;
    text(frame, value, width / 2, middle, big);
  } else if (match.phase === 'scores' || match.phase === 'over') {
    const { ctx } = frame;
    ctx.fillStyle = 'rgb(11 14 28 / 80%)';
    ctx.fillRect(0, 0, width, height);
    const title =
      match.phase === 'over'
        ? t.matchWinner(nameOf(match, match.results()[0]?.playerId ?? null))
        : t.scores;
    text(frame, title, width / 2, frame.top + frame.tile * 3, big);
    match.results().forEach((result, index) => {
      const line = `${result.rank}. ${nameOf(match, result.playerId)} — ${result.score}`;
      text(frame, line, width / 2, frame.top + frame.tile * (6 + index * 1.3), medium);
    });
    if (match.phase === 'scores') {
      text(frame, t.target(CONFIG.roundsToWin), width / 2, frame.top + frame.tile * 16.5, medium);
    }
  }
}

export function render(canvas: HTMLCanvasElement, match: Match, options: RenderOptions): void {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { map } = match.world;
  const tile = Math.min(width / map.width, height / map.height);
  const frame: Frame = {
    ctx,
    tile,
    left: (width - map.width * tile) / 2,
    top: (height - map.height * tile) / 2,
  };
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(frame.left, frame.top, map.width * tile, map.height * tile);
  ctx.clip();
  drawMap(frame, match);
  drawArrows(frame, match);
  drawBunnies(frame, match, options);
  ctx.restore();
  drawHud(frame, match, options, width);
  drawOverlay(frame, match, options, width, height);
}
