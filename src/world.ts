import { CONFIG } from './config.ts';
import { isSolidTile, tileAt, wrapX, wrapY, type GameMap, type Spawn, type Tile } from './map.ts';
import { ARROW_POWERS, isDebuff, pick, type ArrowPower, type PowerId } from './powerups.ts';
import { defaultRules, type Rules } from './settings.ts';

// Simulation d'une manche, sans navigateur : testable avec Vitest.
// Position d'un lapin : x au centre, y sous les pieds. Axe y vers le bas.

// 0 : droite, puis dans le sens des aiguilles d'une montre, par pas de 22,5°
// (4 : bas, 8 : gauche, 12 : haut).
export type Direction = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
export const DIRECTION_COUNT = 16;
export const DIRECTIONS: readonly (readonly [number, number])[] = Array.from(
  { length: DIRECTION_COUNT },
  (_, index) => {
    const angle = (index / DIRECTION_COUNT) * Math.PI * 2;
    return [Math.cos(angle), Math.sin(angle)] as const;
  },
);

export interface Intent {
  move: -1 | 0 | 1;
  jump: boolean;
  dash: boolean;
  shoot: Direction | 'facing' | null;
}

export function emptyIntent(): Intent {
  return { move: 0, jump: false, dash: false, shoot: null };
}

// Effets à durée, en secondes restantes.
export interface Timers {
  infinite: number;
  dizzy: number;
  reverseShot: number;
  slow: number;
}

export interface Bunny {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  onGround: boolean;
  // Secondes pendant lesquelles un saut depuis le sol reste possible après avoir quitté le sol.
  coyote: number;
  airJumps: number;
  arrows: number;
  // Secondes avant le prochain tir possible.
  reload: number;
  alive: boolean;
  dashTime: number;
  dashDir: -1 | 1;
  dashCooldown: number;
  airDash: boolean;
  // Poussée horizontale d'une surface rebondissante ou d'un pic, qui revient à zéro.
  pushVx: number;
  shield: boolean;
  // Tirs restants de chaque power-up de flèches (P-06).
  arrowPowers: Partial<Record<ArrowPower, number>>;
  timers: Timers;
  ghostDash: boolean;
}

// gone : la flèche disparaît à la fin du pas.
export type ArrowState = 'flying' | 'dropping' | 'stuck' | 'hazard' | 'gone';

export interface Arrow {
  id: number;
  // Position de la pointe.
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  // null : flèche qui tombe du plafond en mort subite.
  owner: string | null;
  age: number;
  state: ArrowState;
  bouncesLeft: number;
  // Rebonds restants sur les surfaces rebondissantes de la carte.
  surfaceBounces: number;
  bounced: boolean;
  explosive: boolean;
  // Disparaît à l'impact au lieu de se planter (munitions infinies, côtés du tir multiple).
  vanish: boolean;
  // Ennemis éliminés par cette flèche et son explosion.
  kills: number;
  // Tours de la carte de haut en bas.
  wraps: number;
  // Traverse les murs et les surfaces : flèches qui tombent et flèches pièges.
  phase: boolean;
}

export interface Item {
  id: number;
  x: number;
  y: number;
  // null : power-up tiré au hasard au ramassage (P-03).
  power: PowerId | null;
}

// Marqueur d'une flèche qui va tomber du plafond (SD-02).
export interface Warning {
  x: number;
  timer: number;
  owner: string | null;
}

// Bloc qui s'effondre : il casse après un délai, puis revient.
export interface Crumble {
  timer: number;
  broken: boolean;
}

export type Effect =
  | { type: 'explosion'; x: number; y: number; age: number }
  | { type: 'trace'; points: [number, number][]; age: number };

export type DeathCause = 'arrow' | 'explosion' | 'border' | 'hazard' | 'spike' | 'left';

export type WorldEvent =
  | {
      type: 'death';
      victim: string;
      killer: string | null;
      cause: DeathCause;
      // Bonus du mode points : flèche après un rebond, victime en l'air.
      bounce: boolean;
      air: boolean;
    }
  | { type: 'multi-kill'; player: string }
  | { type: 'shield-broken'; player: string }
  | { type: 'pickup'; player: string }
  | { type: 'power'; player: string; power: PowerId }
  | { type: 'debuff'; player: string; power: PowerId; from: string }
  | { type: 'empty-quiver'; player: string }
  | { type: 'shot'; player: string }
  | { type: 'item-spawned'; power: PowerId | null }
  | { type: 'sudden-death' }
  | { type: 'explosion' };

export interface World {
  map: GameMap;
  rules: Rules;
  bunnies: Map<string, Bunny>;
  arrows: Arrow[];
  items: Item[];
  warnings: Warning[];
  effects: Effect[];
  // Blocs qui s'effondrent touchés, par numéro de case (ligne × largeur + colonne).
  crumbles: Map<number, Crumble>;
  nextId: number;
  // Secondes de jeu dans la manche.
  time: number;
  itemTimer: number;
  hazardTimer: number;
  // Temps avant la prochaine flèche offerte en mort subite.
  reloadTimer: number;
  suddenDeath: boolean;
  // Largeur de chaque bordure mortelle, en tuiles.
  border: number;
  random: () => number;
  // Power-up du prochain objet : le vote des lapins éliminés peut le choisir.
  choosePower: () => PowerId | null;
}

const EPSILON = 1e-4;
const EFFECT_SECONDS = 0.4;
const { width: W, height: H } = CONFIG.player;

export function createWorld(
  map: GameMap,
  playerIds: readonly string[],
  rules: Rules = defaultRules(),
  random: () => number = Math.random,
): World {
  const world: World = {
    map,
    rules,
    bunnies: new Map(),
    arrows: [],
    items: [],
    warnings: [],
    effects: [],
    crumbles: new Map(),
    nextId: 1,
    time: 0,
    itemTimer: CONFIG.firstItemSeconds,
    hazardTimer: 0,
    reloadTimer: 0,
    suddenDeath: false,
    border: 0,
    random,
    choosePower: () => null,
  };
  playerIds.forEach((id, index) => {
    const spawn: Spawn = map.spawns[index % map.spawns.length]!;
    world.bunnies.set(id, {
      id,
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      facing: spawn.x < map.width / 2 ? 1 : -1,
      onGround: false,
      coyote: 0,
      airJumps: 1,
      arrows: rules.startArrows,
      reload: 0,
      alive: true,
      dashTime: 0,
      dashDir: 1,
      dashCooldown: 0,
      airDash: true,
      pushVx: 0,
      shield: false,
      arrowPowers: {},
      timers: { infinite: 0, dizzy: 0, reverseShot: 0, slow: 0 },
      ghostDash: false,
    });
  });
  return world;
}

function modulo(value: number, size: number): number {
  return ((value % size) + size) % size;
}

// Écart le plus court entre deux positions, en tenant compte de la boucle de la carte.
export function deltaX(map: GameMap, from: number, to: number): number {
  if (map.wrap !== 'horizontal') return to - from;
  const half = map.width / 2;
  return modulo(to - from + half, map.width) - half;
}

export function deltaY(map: GameMap, from: number, to: number): number {
  if (map.wrap !== 'vertical') return to - from;
  const half = map.height / 2;
  return modulo(to - from + half, map.height) - half;
}

export function aliveBunnies(world: World): Bunny[] {
  return [...world.bunnies.values()].filter((bunny) => bunny.alive);
}

function maxArrows(world: World): number {
  return Math.max(CONFIG.maxArrows, world.rules.startArrows);
}

function cellKey(map: GameMap, column: number, row: number): number {
  return modulo(row, map.height) * map.width + modulo(column, map.width);
}

// En mort subite, la carte ne boucle plus (SD-01) : tout ce qui sort de la carte devient solide.
export function tileOf(world: World, column: number, row: number): Tile {
  const { map } = world;
  const outside = column < 0 || column >= map.width || row < 0 || row >= map.height;
  if (world.suddenDeath && outside) return 'wall';
  return tileAt(map, column, row);
}

export function solidAt(world: World, column: number, row: number): boolean {
  const tile = tileOf(world, column, row);
  if (tile === 'crumble') return !world.crumbles.get(cellKey(world.map, column, row))?.broken;
  return isSolidTile(tile);
}

function wrapXIf(world: World, x: number): number {
  return world.suddenDeath ? x : wrapX(world.map, x);
}

function wrapYIf(world: World, y: number): number {
  return world.suddenDeath ? y : wrapY(world.map, y);
}

// Cases touchées par un rectangle, avec leurs coordonnées non bouclées.
function cellsOf(left: number, top: number, right: number, bottom: number): [number, number][] {
  const cells: [number, number][] = [];
  for (let row = Math.floor(top + EPSILON); row <= Math.floor(bottom - EPSILON); row += 1) {
    for (let col = Math.floor(left + EPSILON); col <= Math.floor(right - EPSILON); col += 1) {
      cells.push([col, row]);
    }
  }
  return cells;
}

// Partie solide d'une case : la case entière, ou la moitié côté socle pour un pic.
type Box = [left: number, top: number, right: number, bottom: number];

function solidBox(world: World, col: number, row: number): Box | null {
  if (!solidAt(world, col, row)) return null;
  const depth = CONFIG.spikeDepth;
  switch (tileOf(world, col, row)) {
    case 'spike-up':
      return [col, row + 1 - depth, col + 1, row + 1];
    case 'spike-down':
      return [col, row, col + 1, row + depth];
    case 'spike-left':
      return [col + 1 - depth, row, col + 1, row + 1];
    case 'spike-right':
      return [col, row, col + depth, row + 1];
    default:
      return [col, row, col + 1, row + 1];
  }
}

interface Hit {
  box: Box;
  tile: Tile;
}

function solidHits(world: World, left: number, top: number, right: number, bottom: number): Hit[] {
  const hits: Hit[] = [];
  for (const [col, row] of cellsOf(left, top, right, bottom)) {
    const box = solidBox(world, col, row);
    if (!box) continue;
    if (overlap(left, right, box[0], box[2]) <= EPSILON) continue;
    if (overlap(top, bottom, box[1], box[3]) <= EPSILON) continue;
    hits.push({ box, tile: tileOf(world, col, row) });
  }
  return hits;
}

function boxTouchesSolid(world: World, left: number, top: number, right: number, bottom: number) {
  return solidHits(world, left, top, right, bottom).length > 0;
}

// Pour les flèches : un point est-il dans la partie solide de sa case ?
function solidPoint(world: World, x: number, y: number): boolean {
  if (tileOf(world, Math.floor(x), Math.floor(y)) === 'mesh') return false;
  const box = solidBox(world, Math.floor(x), Math.floor(y));
  return box !== null && x >= box[0] && x < box[2] && y >= box[1] && y < box[3];
}

function boxTouchesTile(
  world: World,
  tile: Tile,
  left: number,
  top: number,
  right: number,
  bottom: number,
): boolean {
  return cellsOf(left, top, right, bottom).some(([col, row]) => tileOf(world, col, row) === tile);
}

function bunnyOverlapsSolid(world: World, bunny: Bunny): boolean {
  return boxTouchesSolid(world, bunny.x - W / 2, bunny.y - H, bunny.x + W / 2, bunny.y);
}

function inSlowZone(world: World, bunny: Bunny): boolean {
  return boxTouchesTile(world, 'slow', bunny.x - W / 2, bunny.y - H, bunny.x + W / 2, bunny.y);
}

// Un bloc qui s'effondre commence à casser dès qu'un lapin se pose dessus.
function touchCrumbles(world: World, left: number, right: number, row: number): void {
  for (const [col] of cellsOf(left, row, right, row + 1)) {
    if (tileOf(world, col, row) !== 'crumble') continue;
    const key = cellKey(world.map, col, row);
    if (!world.crumbles.has(key)) {
      world.crumbles.set(key, { timer: CONFIG.crumbleSeconds, broken: false });
    }
  }
}

// Dash fantôme (MV-05) : le dash traverse un mur seulement s'il fait 1 tuile d'épaisseur.
function canPhase(world: World, bunny: Bunny, column: number, dir: number): boolean {
  if (bunny.dashTime <= 0 || !bunny.ghostDash) return false;
  const next = column + dir;
  return !boxTouchesSolid(world, next, bunny.y - H, next + 1, bunny.y);
}

function moveHorizontally(world: World, bunny: Bunny, dt: number): void {
  if (bunny.vx === 0) return;
  const next = bunny.x + bunny.vx * dt;
  const dir = bunny.vx > 0 ? 1 : -1;
  const front = bunny.x + (dir * W) / 2;
  // Seuls les obstacles devant le lapin l'arrêtent, pas ceux qu'il traverse déjà (dash fantôme).
  const hits = solidHits(world, next - W / 2, bunny.y - H, next + W / 2, bunny.y).filter(
    ({ box }) => (dir > 0 ? box[0] >= front - EPSILON : box[2] <= front + EPSILON),
  );
  if (hits.length === 0) {
    bunny.x = next;
    return;
  }
  const edge =
    dir > 0
      ? Math.min(...hits.map(({ box }) => box[0]))
      : Math.max(...hits.map(({ box }) => box[2]));
  const col = dir > 0 ? Math.floor(edge + EPSILON) : Math.floor(edge - EPSILON);
  if (canPhase(world, bunny, col, dir)) {
    bunny.x = next;
    return;
  }
  bunny.x = edge - (dir * W) / 2;
  // Un dash qui rencontre un mur s'arrête devant (MV-04).
  bunny.dashTime = 0;
  // Une surface rebondissante repousse le lapin.
  if (hits.some(({ tile }) => tile === 'bounce')) bunny.pushVx = -dir * CONFIG.bouncePush;
}

function moveVertically(world: World, bunny: Bunny, dt: number): void {
  const next = bunny.y + bunny.vy * dt;
  const left = bunny.x - W / 2;
  const right = bunny.x + W / 2;
  bunny.onGround = false;
  if (bunny.vy >= 0) {
    // Seul un sol sous les pieds arrête la chute, pas un obstacle que le lapin traverse déjà.
    const hits = solidHits(world, left, bunny.y - H, right, next).filter(
      ({ box }) => box[1] >= bunny.y - EPSILON,
    );
    if (hits.length > 0) {
      const ground = Math.min(...hits.map(({ box }) => box[1]));
      bunny.y = ground;
      bunny.airJumps = 1;
      bunny.airDash = true;
      touchCrumbles(world, left, right, Math.floor(ground + EPSILON));
      // Une surface rebondissante relance le lapin plus haut qu'un saut.
      if (hits.some(({ box, tile }) => tile === 'bounce' && box[1] === ground)) {
        bunny.vy = -CONFIG.bounceSpeed;
        return;
      }
      bunny.vy = 0;
      bunny.onGround = true;
      return;
    }
  } else {
    const head = bunny.y - H;
    const hits = solidHits(world, left, next - H, right, bunny.y).filter(
      ({ box }) => box[3] <= head + EPSILON,
    );
    if (hits.length > 0) {
      const ceiling = Math.max(...hits.map(({ box }) => box[3]));
      bunny.y = ceiling + H;
      const bounce = hits.some(({ box, tile }) => tile === 'bounce' && box[3] === ceiling);
      bunny.vy = bounce ? CONFIG.bounceSpeed / 3 : 0;
      return;
    }
  }
  bunny.y = next;
}

// Un dash fantôme qui finit dans un mur passe de l'autre côté (MV-05).
function leaveWall(world: World, bunny: Bunny): void {
  if (!bunnyOverlapsSolid(world, bunny)) return;
  const start = bunny.x;
  for (const dir of [bunny.dashDir, -bunny.dashDir]) {
    for (let d = 0.05; d <= 1.5; d += 0.05) {
      bunny.x = wrapXIf(world, start + dir * d);
      if (!bunnyOverlapsSolid(world, bunny)) return;
    }
  }
  bunny.x = start;
}

function directionOf(bunny: Bunny, shoot: Direction | 'facing'): Direction {
  if (shoot !== 'facing') return shoot;
  return bunny.facing === 1 ? 0 : 8;
}

function newArrow(world: World, arrow: Partial<Arrow> & Pick<Arrow, 'x' | 'y' | 'owner'>): Arrow {
  const vx = arrow.vx ?? 0;
  const vy = arrow.vy ?? 0;
  return {
    id: world.nextId++,
    vx,
    vy,
    angle: Math.atan2(vy, vx),
    age: 0,
    state: 'flying',
    bouncesLeft: 0,
    surfaceBounces: CONFIG.surfaceBounces,
    bounced: false,
    explosive: false,
    vanish: false,
    kills: 0,
    wraps: 0,
    phase: false,
    ...arrow,
  };
}

function shoot(world: World, bunny: Bunny, shot: Direction | 'facing', events: WorldEvent[]) {
  // Un tir pendant la recharge est ignoré, sans signal.
  if (bunny.reload > 0) return;
  const infinite = bunny.timers.infinite > 0;
  // Les flèches pièges sont offertes : elles ne sortent pas du carquois.
  const free = infinite || (bunny.arrowPowers.trap ?? 0) > 0;
  if (!free && bunny.arrows === 0) {
    events.push({ type: 'empty-quiver', player: bunny.id });
    return;
  }
  let direction = directionOf(bunny, shot);
  if (bunny.timers.reverseShot > 0) {
    direction = ((direction + DIRECTION_COUNT / 2) % DIRECTION_COUNT) as Direction;
  }
  if (!free) bunny.arrows -= 1;
  // La marge absorbe l'arrondi des pas de 1/60 s.
  bunny.reload = CONFIG.shotCooldownSeconds - 1e-6;

  // Chaque power-up de flèches actif compte un tir (P-06).
  const powers = new Set<ArrowPower>();
  for (const power of ARROW_POWERS) {
    const left = bunny.arrowPowers[power] ?? 0;
    if (left <= 0) continue;
    powers.add(power);
    if (left <= 1) delete bunny.arrowPowers[power];
    else bunny.arrowPowers[power] = left - 1;
  }

  const [dx, dy] = DIRECTIONS[direction]!;
  // Un tir horizontal monte de quelques degrés (y vers le bas : un angle négatif monte à droite).
  const lift =
    direction % (DIRECTION_COUNT / 2) === 0 ? CONFIG.horizontalShotLift * Math.sign(dx) : 0;
  const base = Math.atan2(dy, dx) - lift;
  const spread = CONFIG.multiShotSpread;
  const angles = powers.has('multishot') ? [base - spread, base, base + spread] : [base];
  angles.forEach((angle, index) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const arrow = newArrow(world, {
      x: wrapXIf(world, bunny.x + cos * W * 0.6),
      y: wrapYIf(world, bunny.y - H / 2 + sin * W * 0.6),
      vx: cos * CONFIG.arrowSpeed,
      vy: sin * CONFIG.arrowSpeed,
      owner: bunny.id,
      bouncesLeft: powers.has('bouncing') ? CONFIG.bounces : 0,
      explosive: powers.has('explosive'),
      phase: powers.has('trap'),
      // Seule la flèche du milieu du tir multiple tombe ; les autres disparaissent.
      vanish: infinite || powers.has('trap') || (angles.length > 1 && index !== 1),
    });
    if (powers.has('hitscan')) traceHitscan(world, arrow, events);
    else world.arrows.push(arrow);
  });
  events.push({ type: 'shot', player: bunny.id });
}

function applyIntent(world: World, bunny: Bunny, intent: Intent, events: WorldEvent[]): void {
  const move = (bunny.timers.dizzy > 0 ? -intent.move : intent.move) as Intent['move'];
  if (move !== 0) bunny.facing = move;
  const { jumpScale } = world.rules;

  if (intent.jump) {
    if (bunny.onGround || bunny.coyote > 0) {
      bunny.vy = -CONFIG.jumpSpeed * jumpScale;
      bunny.onGround = false;
      bunny.coyote = 0;
    } else if (bunny.airJumps > 0) {
      bunny.vy = -CONFIG.doubleJumpSpeed * jumpScale;
      bunny.airJumps -= 1;
    }
  }

  // Dash (MV-03) : dans la direction du regard, un seul en l'air avant d'atterrir.
  if (intent.dash && bunny.dashCooldown <= 0 && (bunny.onGround || bunny.airDash)) {
    if (!bunny.onGround) bunny.airDash = false;
    bunny.dashTime = CONFIG.dashLength / CONFIG.dashSpeed;
    bunny.dashDir = bunny.facing;
    bunny.dashCooldown = CONFIG.dashCooldownSeconds;
  }

  if (intent.shoot !== null) shoot(world, bunny, intent.shoot, events);
}

function tickTimers(bunny: Bunny, dt: number): void {
  bunny.reload = Math.max(0, bunny.reload - dt);
  bunny.dashCooldown = Math.max(0, bunny.dashCooldown - dt);
  const { timers } = bunny;
  timers.infinite = Math.max(0, timers.infinite - dt);
  timers.dizzy = Math.max(0, timers.dizzy - dt);
  timers.reverseShot = Math.max(0, timers.reverseShot - dt);
  timers.slow = Math.max(0, timers.slow - dt);
  // La poussée revient à zéro à vitesse constante.
  const decay = (CONFIG.bouncePush / CONFIG.bouncePushSeconds) * dt;
  bunny.pushVx = Math.sign(bunny.pushVx) * Math.max(0, Math.abs(bunny.pushVx) - decay);
}

function moveBunny(world: World, bunny: Bunny, intent: Intent, dt: number): void {
  tickTimers(bunny, dt);
  // Dans une zone qui ralentit, le temps du lapin passe moins vite.
  const local = inSlowZone(world, bunny) ? dt * CONFIG.slowZoneFactor : dt;
  if (bunny.dashTime > 0) {
    bunny.vx = bunny.dashDir * CONFIG.dashSpeed;
    bunny.vy = 0;
    moveHorizontally(world, bunny, local);
    bunny.x = wrapXIf(world, bunny.x);
    bunny.dashTime = Math.max(0, bunny.dashTime - local);
    if (bunny.dashTime === 0) leaveWall(world, bunny);
    return;
  }
  const move = bunny.timers.dizzy > 0 ? -intent.move : intent.move;
  const slow = bunny.timers.slow > 0 ? CONFIG.slowFactor : 1;
  bunny.vx = move * world.rules.runSpeed * slow + bunny.pushVx;
  bunny.vy = Math.min(CONFIG.maxFallSpeed, bunny.vy + CONFIG.gravity * local);
  moveHorizontally(world, bunny, local);
  bunny.x = wrapXIf(world, bunny.x);
  const previousFeet = bunny.y;
  moveVertically(world, bunny, local);
  bunny.coyote = bunny.onGround ? CONFIG.coyoteSeconds : Math.max(0, bunny.coyote - dt);
  stomp(world, bunny, previousFeet);
  bunny.y = wrapYIf(world, bunny.y);
}

// Atterrir sur la tête d'un autre lapin : pas d'élimination, un saut plus haut (R-05).
function stomp(world: World, bunny: Bunny, previousFeet: number): void {
  if (bunny.vy <= 0) return;
  for (const other of aliveBunnies(world)) {
    if (other === bunny) continue;
    const head = other.y - H;
    const close = Math.abs(deltaX(world.map, bunny.x, other.x)) < W;
    if (close && previousFeet <= head + EPSILON && bunny.y >= head) {
      bunny.y = head;
      bunny.vy = -CONFIG.stompBounceSpeed * world.rules.jumpScale;
      bunny.onGround = false;
      bunny.airJumps = 1;
      bunny.airDash = true;
      return;
    }
  }
}

function overlap(a1: number, a2: number, b1: number, b2: number): number {
  return Math.min(a2, b2) - Math.max(a1, b1);
}

// Pics (v3) : seule la face des pointes tue ; les autres faces sont un mur.
function spikeContact(world: World, bunny: Bunny): Tile | null {
  const reach = CONFIG.spikeContact;
  const left = bunny.x - W / 2;
  const right = bunny.x + W / 2;
  const top = bunny.y - H;
  const bottom = bunny.y;
  for (const [col, row] of cellsOf(left - reach, top - reach, right + reach, bottom + reach)) {
    const tile = tileOf(world, col, row);
    if (!tile.startsWith('spike')) continue;
    const box = solidBox(world, col, row);
    if (!box) continue;
    const acrossX = overlap(left, right, box[0], box[2]) > reach;
    const acrossY = overlap(top, bottom, box[1], box[3]) > reach;
    if (tile === 'spike-up' && acrossX && Math.abs(bottom - box[1]) <= reach) return tile;
    if (tile === 'spike-down' && acrossX && Math.abs(top - box[3]) <= reach) return tile;
    if (tile === 'spike-left' && acrossY && Math.abs(right - box[0]) <= reach) return tile;
    if (tile === 'spike-right' && acrossY && Math.abs(left - box[2]) <= reach) return tile;
  }
  return null;
}

function checkSpikes(world: World, bunny: Bunny, events: WorldEvent[]): void {
  const spike = spikeContact(world, bunny);
  if (!spike) return;
  if (bunny.shield) {
    // Le bouclier absorbe la touche et éloigne le lapin des pointes.
    bunny.shield = false;
    events.push({ type: 'shield-broken', player: bunny.id });
    if (spike === 'spike-up') bunny.vy = -CONFIG.jumpSpeed;
    else if (spike === 'spike-down') bunny.vy = CONFIG.bounceSpeed / 3;
    else bunny.pushVx = (spike === 'spike-left' ? -1 : 1) * CONFIG.bouncePush;
    return;
  }
  // Une mort sur un pic ne donne de point à personne.
  kill(world, bunny, null, 'spike', events);
}

function insideBunny(world: World, bunny: Bunny, x: number, y: number, margin = 0): boolean {
  const dy = deltaY(world.map, bunny.y, y);
  return (
    Math.abs(deltaX(world.map, bunny.x, x)) <= W / 2 + margin && dy >= -H - margin && dy <= margin
  );
}

function kill(
  world: World,
  victim: Bunny,
  killer: string | null,
  cause: DeathCause,
  events: WorldEvent[],
  bounce = false,
): void {
  victim.alive = false;
  events.push({
    type: 'death',
    victim: victim.id,
    killer,
    cause,
    bounce,
    air: !victim.onGround,
  });
  // Les flèches du lapin tombent là où il meurt (R-08).
  for (let i = 0; i < victim.arrows; i += 1) {
    world.arrows.push(
      newArrow(world, {
        x: victim.x,
        y: victim.y - H / 2,
        vx: (i - (victim.arrows - 1) / 2) * 3,
        vy: -6,
        owner: victim.id,
        state: 'dropping',
      }),
    );
  }
  victim.arrows = 0;
}

// Une touche : le bouclier l'absorbe (P-07), sinon le lapin meurt. Renvoie true si le lapin meurt.
function strike(
  world: World,
  victim: Bunny,
  arrow: Arrow,
  cause: DeathCause,
  events: WorldEvent[],
): boolean {
  if (victim.shield) {
    victim.shield = false;
    events.push({ type: 'shield-broken', player: victim.id });
    return false;
  }
  kill(world, victim, arrow.owner, cause, events, arrow.bounced);
  // Bonus : deux ennemis ou plus avec une flèche ou une explosion (M-05).
  if (arrow.owner !== null && victim.id !== arrow.owner) {
    arrow.kills += 1;
    if (arrow.kills === 2) events.push({ type: 'multi-kill', player: arrow.owner });
  }
  return true;
}

function explode(world: World, arrow: Arrow, events: WorldEvent[]): void {
  arrow.explosive = false;
  world.effects.push({ type: 'explosion', x: arrow.x, y: arrow.y, age: 0 });
  events.push({ type: 'explosion' });
  // L'explosion touche tous les lapins à portée, tireur compris.
  for (const bunny of aliveBunnies(world)) {
    const dx = deltaX(world.map, arrow.x, bunny.x);
    const dy = deltaY(world.map, arrow.y, bunny.y - H / 2);
    if (Math.hypot(dx, dy) <= CONFIG.explosionRadius) {
      strike(world, bunny, arrow, 'explosion', events);
    }
  }
}

// Impact sur le décor. Une flèche explosive explose, puis tombe comme une flèche normale (Q-07).
function impact(world: World, arrow: Arrow, events: WorldEvent[]): void {
  if (arrow.state === 'hazard' || arrow.vanish) {
    if (arrow.explosive) explode(world, arrow, events);
    arrow.state = 'gone';
    return;
  }
  if (arrow.explosive && arrow.state === 'flying') explode(world, arrow, events);
  arrow.state = 'stuck';
  arrow.vx = 0;
  arrow.vy = 0;
}

function hitBunny(world: World, arrow: Arrow, victim: Bunny, events: WorldEvent[]): void {
  const hazard = arrow.state === 'hazard';
  strike(world, victim, arrow, hazard ? 'hazard' : 'arrow', events);
  if (hazard) {
    arrow.state = 'gone';
    return;
  }
  if (arrow.explosive) explode(world, arrow, events);
  arrow.state = arrow.vanish ? 'gone' : 'dropping';
  arrow.vx = 0;
  arrow.vy = 0;
}

// Rebond sur le décor : la composante qui entre dans le mur s'inverse.
function reflect(world: World, arrow: Arrow, nextX: number, nextY: number): void {
  const hitX = solidPoint(world, nextX, arrow.y);
  const hitY = solidPoint(world, arrow.x, nextY);
  if (hitX) arrow.vx = -arrow.vx;
  if (hitY) arrow.vy = -arrow.vy;
  if (!hitX && !hitY) {
    arrow.vx = -arrow.vx;
    arrow.vy = -arrow.vy;
  }
  arrow.bounced = true;
  arrow.angle = Math.atan2(arrow.vy, arrow.vx);
}

// Une flèche en vol ou qui tombe rebondit sur une surface rebondissante, sinon sur un power-up.
function tryBounce(world: World, arrow: Arrow, nextX: number, nextY: number): boolean {
  const moving = arrow.state === 'flying' || arrow.state === 'dropping';
  const tile = tileOf(world, Math.floor(nextX), Math.floor(nextY));
  if (moving && tile === 'bounce' && arrow.surfaceBounces > 0) {
    arrow.surfaceBounces -= 1;
    reflect(world, arrow, nextX, nextY);
    return true;
  }
  if (arrow.state === 'flying' && arrow.bouncesLeft > 0) {
    arrow.bouncesLeft -= 1;
    reflect(world, arrow, nextX, nextY);
    return true;
  }
  return false;
}

function victimAt(world: World, arrow: Arrow, x: number, y: number, ownerSafe: boolean) {
  return aliveBunnies(world).find(
    (bunny) =>
      !(ownerSafe && bunny.id === arrow.owner) &&
      insideBunny(world, bunny, x, y, CONFIG.arrowHitMargin),
  );
}

// Ramène la flèche dans la carte sur l'axe qui boucle. Renvoie false si elle doit disparaître.
function wrapArrow(world: World, arrow: Arrow, x: number, y: number): [number, number] | null {
  const { map } = world;
  if (world.suddenDeath || map.wrap === 'horizontal') return [wrapXIf(world, x), y];
  if (y >= 0 && y < map.height) return [x, y];
  // Une flèche du plafond ne refait pas le tour ; une flèche qui tourne trop longtemps disparaît.
  if (arrow.state === 'hazard') return null;
  arrow.wraps += 1;
  if (arrow.wraps > CONFIG.maxVerticalWraps) return null;
  return [x, wrapY(map, y)];
}

// Flèche hit-scan : pas de gravité ni de temps de trajet. Elle reste à son point d'impact.
function traceHitscan(world: World, arrow: Arrow, events: WorldEvent[]): void {
  const stepLength = 0.1;
  const points: [number, number][] = [[arrow.x, arrow.y]];
  let travelled = 0;
  while (travelled < CONFIG.hitscanRange) {
    const speed = Math.hypot(arrow.vx, arrow.vy);
    const rawX = arrow.x + (arrow.vx / speed) * stepLength;
    const rawY = arrow.y + (arrow.vy / speed) * stepLength;
    const next = wrapArrow(world, arrow, rawX, rawY);
    if (!next) {
      arrow.state = 'gone';
      break;
    }
    const [nextX, nextY] = next;
    if (arrow.phase && outOfReach(world, arrow, nextY)) {
      arrow.state = 'gone';
      break;
    }
    if (!arrow.phase && solidPoint(world, nextX, nextY)) {
      points.push([arrow.x, arrow.y]);
      if (tryBounce(world, arrow, nextX, nextY)) continue;
      impact(world, arrow, events);
      break;
    }
    arrow.x = nextX;
    arrow.y = nextY;
    travelled += stepLength;
    if (Math.round(travelled / stepLength) % 5 === 0) points.push([arrow.x, arrow.y]);
    const victim = victimAt(world, arrow, arrow.x, arrow.y, travelled < 1);
    if (victim) {
      points.push([arrow.x, arrow.y]);
      hitBunny(world, arrow, victim, events);
      break;
    }
  }
  if (arrow.state === 'flying') arrow.state = 'dropping';
  arrow.vx = 0;
  arrow.vy = 0;
  world.effects.push({ type: 'trace', points, age: 0 });
  if (arrow.state !== 'gone') world.arrows.push(arrow);
}

// Une flèche qui traverse les murs disparaît une fois sortie de la carte, ou après un délai.
function outOfReach(world: World, arrow: Arrow, y: number): boolean {
  return arrow.age > CONFIG.phaseArrowSeconds || y < -1 || y > world.map.height + 1;
}

function arrowInSlowZone(world: World, arrow: Arrow): boolean {
  return tileOf(world, Math.floor(arrow.x), Math.floor(arrow.y)) === 'slow';
}

function moveArrow(world: World, arrow: Arrow, dt: number, events: WorldEvent[]): void {
  const steps = 2;
  for (let i = 0; i < steps; i += 1) {
    // Dans une zone qui ralentit, le temps de la flèche passe moins vite.
    const step = (dt / steps) * (arrowInSlowZone(world, arrow) ? CONFIG.slowZoneFactor : 1);
    const gravity =
      arrow.state === 'dropping'
        ? CONFIG.gravity
        : arrow.state === 'hazard'
          ? 0
          : CONFIG.arrowGravity;
    arrow.vy = Math.min(arrow.vy + gravity * step, CONFIG.arrowSpeed * 1.5);
    const next = wrapArrow(world, arrow, arrow.x + arrow.vx * step, arrow.y + arrow.vy * step);
    if (!next) {
      arrow.state = 'gone';
      return;
    }
    const [x, y] = next;
    if (arrow.phase && outOfReach(world, arrow, y)) {
      arrow.state = 'gone';
      return;
    }
    if (!arrow.phase && solidPoint(world, x, y)) {
      if (tryBounce(world, arrow, x, y)) continue;
      // La flèche reste plantée là où elle touche (R-03).
      if (arrow.state === 'flying') arrow.angle = Math.atan2(arrow.vy, arrow.vx);
      impact(world, arrow, events);
      return;
    }
    arrow.x = x;
    arrow.y = y;
    if (arrow.state === 'flying' || arrow.state === 'hazard') {
      if (arrow.state === 'flying') arrow.angle = Math.atan2(arrow.vy, arrow.vx);
      const ownerSafe = arrow.state === 'flying' && arrow.age < CONFIG.ownerGraceSeconds;
      const victim = victimAt(world, arrow, arrow.x, arrow.y, ownerSafe);
      if (victim) {
        hitBunny(world, arrow, victim, events);
        return;
      }
    }
  }
}

function pickUpArrows(world: World, events: WorldEvent[]): void {
  world.arrows = world.arrows.filter((arrow) => {
    if (arrow.state === 'gone') return false;
    if (arrow.state !== 'stuck') return true;
    const bunny = aliveBunnies(world).find(
      (candidate) =>
        candidate.arrows < maxArrows(world) && insideBunny(world, candidate, arrow.x, arrow.y, 0.3),
    );
    if (!bunny) return true;
    bunny.arrows += 1;
    events.push({ type: 'pickup', player: bunny.id });
    return false;
  });
}

// Blocs qui s'effondrent : ils cassent après le délai, puis reviennent quand la case est libre.
function updateCrumbles(world: World, dt: number): void {
  const { map } = world;
  for (const [key, crumble] of world.crumbles) {
    crumble.timer -= dt;
    if (crumble.timer > 0) continue;
    const col = key % map.width;
    const row = Math.floor(key / map.width);
    if (!crumble.broken) {
      crumble.broken = true;
      crumble.timer = CONFIG.crumbleRespawnSeconds;
      // Les flèches plantées dans le bloc tombent.
      for (const arrow of world.arrows) {
        const inside =
          arrow.state === 'stuck' && cellKey(map, Math.floor(arrow.x), Math.floor(arrow.y)) === key;
        if (inside) arrow.state = 'dropping';
      }
      continue;
    }
    const occupied = aliveBunnies(world).some(
      (bunny) =>
        overlap(bunny.x - W / 2, bunny.x + W / 2, col, col + 1) > 0 &&
        overlap(bunny.y - H, bunny.y, row, row + 1) > 0,
    );
    if (!occupied) world.crumbles.delete(key);
  }
}

function applyDebuff(bunny: Bunny, power: PowerId): void {
  if (power === 'dizzy') bunny.timers.dizzy = CONFIG.dizzySeconds;
  else if (power === 'reverse-shot') bunny.timers.reverseShot = CONFIG.reverseShotSeconds;
  else if (power === 'slow') bunny.timers.slow = CONFIG.slowSeconds;
  else if (power === 'strip') {
    // Retrait : tous les power-ups actifs disparaissent.
    bunny.shield = false;
    bunny.arrowPowers = {};
    bunny.timers.infinite = 0;
    bunny.ghostDash = false;
  }
}

// Donne un power-up : un buff au joueur, un debuff à tous ses ennemis en vie (section 8.3).
export function givePower(world: World, bunny: Bunny, power: PowerId, events: WorldEvent[]): void {
  events.push({ type: 'power', player: bunny.id, power });
  if (isDebuff(power)) {
    for (const enemy of aliveBunnies(world)) {
      if (enemy === bunny) continue;
      applyDebuff(enemy, power);
      events.push({ type: 'debuff', player: enemy.id, power, from: bunny.id });
    }
  } else if (power === 'shield') bunny.shield = true;
  else if (power === 'infinite') bunny.timers.infinite = CONFIG.infiniteSeconds;
  else if (power === 'ghost-dash') bunny.ghostDash = true;
  else if (power === 'trap') bunny.arrowPowers.trap = CONFIG.trapArrowShots;
  else bunny.arrowPowers[power as ArrowPower] = CONFIG.arrowPowerShots;
}

function spawnItems(world: World, dt: number, events: WorldEvent[]): void {
  if (!Number.isFinite(world.rules.itemIntervalSeconds) || world.rules.powers.length === 0) return;
  world.itemTimer -= dt;
  if (world.itemTimer > 0) return;
  world.itemTimer = world.rules.itemIntervalSeconds;
  if (world.items.length >= CONFIG.maxItems) return;
  const free = world.map.itemSpawns.filter(
    (spot) => !world.items.some((item) => item.x === spot.x && item.y === spot.y),
  );
  if (free.length === 0) return;
  const spot = pick(free, world.random);
  // Le vote des éliminés est montré ; sinon, un objet sur deux montre son power-up.
  const power =
    world.choosePower() ??
    (world.random() < CONFIG.itemRevealChance ? pick(world.rules.powers, world.random) : null);
  world.items.push({ id: world.nextId++, x: spot.x, y: spot.y, power });
  events.push({ type: 'item-spawned', power });
}

function pickUpItems(world: World, events: WorldEvent[]): void {
  const half = CONFIG.itemSize / 2;
  world.items = world.items.filter((item) => {
    const bunny = aliveBunnies(world).find((candidate) =>
      insideBunny(world, candidate, item.x, item.y - half, half),
    );
    if (!bunny) return true;
    givePower(world, bunny, item.power ?? pick(world.rules.powers, world.random), events);
    return false;
  });
}

// Pose un marqueur : une flèche tombe du haut de la carte à cet endroit après l'alerte (SD-02).
export function warn(world: World, x: number, owner: string | null): void {
  world.warnings.push({ x: wrapX(world.map, x), timer: CONFIG.hazardWarningSeconds, owner });
}

// Hauteur de départ des flèches qui tombent : sous le plafond, ou sous la bordure du haut.
function hazardStart(world: World): number {
  if (world.map.wrap === 'horizontal') return 1.05;
  return (world.suddenDeath ? world.border : 0) + 0.05;
}

function dropHazards(world: World, dt: number): void {
  world.warnings = world.warnings.filter((warning) => {
    warning.timer -= dt;
    if (warning.timer > 0) return true;
    world.arrows.push(
      newArrow(world, {
        x: warning.x,
        y: hazardStart(world),
        vy: CONFIG.hazardSpeed,
        owner: null,
        state: 'hazard',
        phase: true,
      }),
    );
    return false;
  });
}

// Mort subite (section 5) : bordures mortelles et flèches qui tombent au-dessus des lapins.
// Sur une carte qui boucle de haut en bas, les bordures avancent depuis le haut et le bas.
function updateSuddenDeath(world: World, dt: number, events: WorldEvent[]): void {
  if (!world.suddenDeath) {
    if (world.time < world.rules.suddenDeathSeconds) return;
    world.suddenDeath = true;
    world.hazardTimer = CONFIG.hazardWarningSeconds;
    world.reloadTimer = CONFIG.suddenDeathReloadSeconds;
    events.push({ type: 'sudden-death' });
  }
  world.reloadTimer -= dt;
  if (world.reloadTimer <= 0) {
    world.reloadTimer += CONFIG.suddenDeathReloadSeconds;
    for (const bunny of aliveBunnies(world)) {
      if (bunny.arrows >= maxArrows(world)) continue;
      bunny.arrows += 1;
      events.push({ type: 'pickup', player: bunny.id });
    }
  }
  const { map } = world;
  const vertical = map.wrap === 'vertical';
  const size = vertical ? map.height : map.width;
  world.border = Math.min((size - CONFIG.borderMinGap) / 2, world.border + CONFIG.borderSpeed * dt);
  for (const bunny of aliveBunnies(world)) {
    const position = vertical ? bunny.y - H / 2 : bunny.x;
    // Une élimination par une bordure ne donne de point à personne (SD-04).
    if (position < world.border || position > size - world.border) {
      kill(world, bunny, null, 'border', events);
    }
  }
  world.hazardTimer -= dt;
  if (world.hazardTimer <= 0) {
    world.hazardTimer = CONFIG.hazardIntervalSeconds;
    const alive = aliveBunnies(world);
    if (alive.length > 0) warn(world, pick(alive, world.random).x, null);
  }
}

// Un pas de simulation. Les intentions du pas sont lues une fois, puis oubliées par l'appelant.
export function step(world: World, intents: ReadonlyMap<string, Intent>, dt: number): WorldEvent[] {
  const events: WorldEvent[] = [];
  world.time += dt;
  for (const bunny of aliveBunnies(world)) {
    applyIntent(world, bunny, intents.get(bunny.id) ?? emptyIntent(), events);
  }
  for (const bunny of aliveBunnies(world)) {
    moveBunny(world, bunny, intents.get(bunny.id) ?? emptyIntent(), dt);
    checkSpikes(world, bunny, events);
  }
  for (const arrow of world.arrows) {
    arrow.age += dt;
    if (arrow.state !== 'stuck' && arrow.state !== 'gone') moveArrow(world, arrow, dt, events);
  }
  pickUpArrows(world, events);
  pickUpItems(world, events);
  spawnItems(world, dt, events);
  dropHazards(world, dt);
  updateCrumbles(world, dt);
  updateSuddenDeath(world, dt, events);
  for (const effect of world.effects) effect.age += dt;
  world.effects = world.effects.filter((effect) => effect.age < EFFECT_SECONDS);
  return events;
}

// Déconnexion pendant la manche : le lapin meurt, sans point pour personne (N-07).
export function removeFromRound(world: World, playerId: string): WorldEvent[] {
  const bunny = world.bunnies.get(playerId);
  if (!bunny?.alive) return [];
  const events: WorldEvent[] = [];
  kill(world, bunny, null, 'left', events);
  return events;
}
