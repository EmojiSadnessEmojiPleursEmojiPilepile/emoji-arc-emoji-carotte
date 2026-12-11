import { CONFIG } from './config.ts';
import { isSolid, wrapX, type GameMap, type Spawn } from './map.ts';
import { ARROW_POWERS, isDebuff, pick, type ArrowPower, type PowerId } from './powerups.ts';
import { defaultRules, type Rules } from './settings.ts';

// Simulation d'une manche, sans navigateur : testable avec Vitest.
// Position d'un lapin : x au centre, y sous les pieds. Axe y vers le bas.

export type Direction = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

// 0 : droite, puis dans le sens des aiguilles d'une montre (2 : bas, 4 : gauche, 6 : haut).
const DIAGONAL = Math.SQRT1_2;
export const DIRECTIONS: readonly (readonly [number, number])[] = [
  [1, 0],
  [DIAGONAL, DIAGONAL],
  [0, 1],
  [-DIAGONAL, DIAGONAL],
  [-1, 0],
  [-DIAGONAL, -DIAGONAL],
  [0, -1],
  [DIAGONAL, -DIAGONAL],
];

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
  airJumps: number;
  arrows: number;
  // Secondes avant le prochain tir possible.
  reload: number;
  alive: boolean;
  dashTime: number;
  dashDir: -1 | 1;
  dashCooldown: number;
  airDash: boolean;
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
  bounced: boolean;
  explosive: boolean;
  // Disparaît à l'impact au lieu de se planter (munitions infinies, côtés du tir multiple).
  vanish: boolean;
  // Ennemis éliminés par cette flèche et son explosion.
  kills: number;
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

export type Effect =
  | { type: 'explosion'; x: number; y: number; age: number }
  | { type: 'trace'; points: [number, number][]; age: number };

export type DeathCause = 'arrow' | 'explosion' | 'border' | 'hazard' | 'left';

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
  nextId: number;
  // Secondes de jeu dans la manche.
  time: number;
  itemTimer: number;
  hazardTimer: number;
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
    nextId: 1,
    time: 0,
    itemTimer: CONFIG.firstItemSeconds,
    hazardTimer: 0,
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
      airJumps: 1,
      arrows: rules.startArrows,
      reload: 0,
      alive: true,
      dashTime: 0,
      dashDir: 1,
      dashCooldown: 0,
      airDash: true,
      shield: false,
      arrowPowers: {},
      timers: { infinite: 0, dizzy: 0, reverseShot: 0, slow: 0 },
      ghostDash: false,
    });
  });
  return world;
}

// Écart horizontal le plus court entre deux positions, en tenant compte de la boucle.
export function wrappedDelta(map: GameMap, from: number, to: number): number {
  const half = map.width / 2;
  return wrapX(map, to - from + half) - half;
}

export function aliveBunnies(world: World): Bunny[] {
  return [...world.bunnies.values()].filter((bunny) => bunny.alive);
}

function maxArrows(world: World): number {
  return Math.max(CONFIG.maxArrows, world.rules.startArrows);
}

// En mort subite, la carte ne boucle plus (SD-01) : les côtés deviennent solides.
function solidAt(world: World, column: number, row: number): boolean {
  if (world.suddenDeath && (column < 0 || column >= world.map.width)) return true;
  return isSolid(world.map, column, row);
}

function wrapIfLooping(world: World, x: number): number {
  return world.suddenDeath ? x : wrapX(world.map, x);
}

function boxTouchesSolid(world: World, left: number, top: number, right: number, bottom: number) {
  for (let row = Math.floor(top + EPSILON); row <= Math.floor(bottom - EPSILON); row += 1) {
    for (let col = Math.floor(left + EPSILON); col <= Math.floor(right - EPSILON); col += 1) {
      if (solidAt(world, col, row)) return true;
    }
  }
  return false;
}

function bunnyOverlapsSolid(world: World, bunny: Bunny): boolean {
  return boxTouchesSolid(world, bunny.x - W / 2, bunny.y - H, bunny.x + W / 2, bunny.y);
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
  const top = bunny.y - H;
  const dir = bunny.vx > 0 ? 1 : -1;
  const col = dir > 0 ? Math.floor(next + W / 2 - EPSILON) : Math.floor(next - W / 2 + EPSILON);
  if (boxTouchesSolid(world, col, top, col + 1, bunny.y)) {
    if (canPhase(world, bunny, col, dir)) {
      bunny.x = next;
      return;
    }
    bunny.x = dir > 0 ? col - W / 2 : col + 1 + W / 2;
    // Un dash qui rencontre un mur s'arrête devant (MV-04).
    bunny.dashTime = 0;
    return;
  }
  bunny.x = next;
}

function moveVertically(world: World, bunny: Bunny, dt: number): void {
  const next = bunny.y + bunny.vy * dt;
  const left = bunny.x - W / 2;
  const right = bunny.x + W / 2;
  bunny.onGround = false;
  if (bunny.vy >= 0) {
    const row = Math.floor(next - EPSILON);
    if (boxTouchesSolid(world, left, row, right, row + 1) && row >= Math.floor(bunny.y - EPSILON)) {
      bunny.y = row;
      bunny.vy = 0;
      bunny.onGround = true;
      bunny.airJumps = 1;
      bunny.airDash = true;
      return;
    }
  } else {
    const row = Math.floor(next - H + EPSILON);
    if (boxTouchesSolid(world, left, row, right, row + 1)) {
      bunny.y = row + 1 + H;
      bunny.vy = 0;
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
      bunny.x = wrapIfLooping(world, start + dir * d);
      if (!bunnyOverlapsSolid(world, bunny)) return;
    }
  }
  bunny.x = start;
}

function directionOf(bunny: Bunny, shoot: Direction | 'facing'): Direction {
  if (shoot !== 'facing') return shoot;
  return bunny.facing === 1 ? 0 : 4;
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
    bounced: false,
    explosive: false,
    vanish: false,
    kills: 0,
    ...arrow,
  };
}

function shoot(world: World, bunny: Bunny, shot: Direction | 'facing', events: WorldEvent[]) {
  // Un tir pendant la recharge est ignoré, sans signal.
  if (bunny.reload > 0) return;
  const infinite = bunny.timers.infinite > 0;
  if (!infinite && bunny.arrows === 0) {
    events.push({ type: 'empty-quiver', player: bunny.id });
    return;
  }
  let direction = directionOf(bunny, shot);
  if (bunny.timers.reverseShot > 0) direction = ((direction + 4) % 8) as Direction;
  if (!infinite) bunny.arrows -= 1;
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
  const base = Math.atan2(dy, dx);
  const spread = CONFIG.multiShotSpread;
  const angles = powers.has('multishot') ? [base - spread, base, base + spread] : [base];
  angles.forEach((angle, index) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const arrow = newArrow(world, {
      x: wrapIfLooping(world, bunny.x + cos * 0.5),
      y: bunny.y - H / 2 + sin * 0.5,
      vx: cos * CONFIG.arrowSpeed,
      vy: sin * CONFIG.arrowSpeed,
      owner: bunny.id,
      bouncesLeft: powers.has('bouncing') ? CONFIG.bounces : 0,
      explosive: powers.has('explosive'),
      // Seule la flèche du milieu du tir multiple tombe ; les autres disparaissent.
      vanish: infinite || (angles.length > 1 && index !== 1),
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
    if (bunny.onGround) {
      bunny.vy = -CONFIG.jumpSpeed * jumpScale;
      bunny.onGround = false;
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
}

function moveBunny(world: World, bunny: Bunny, intent: Intent, dt: number): void {
  tickTimers(bunny, dt);
  if (bunny.dashTime > 0) {
    bunny.vx = bunny.dashDir * CONFIG.dashSpeed;
    bunny.vy = 0;
    moveHorizontally(world, bunny, dt);
    bunny.x = wrapIfLooping(world, bunny.x);
    bunny.dashTime = Math.max(0, bunny.dashTime - dt);
    if (bunny.dashTime === 0) leaveWall(world, bunny);
    return;
  }
  const move = (bunny.timers.dizzy > 0 ? -intent.move : intent.move) as Intent['move'];
  const slow = bunny.timers.slow > 0 ? CONFIG.slowFactor : 1;
  bunny.vx = move * world.rules.runSpeed * slow;
  bunny.vy = Math.min(CONFIG.maxFallSpeed, bunny.vy + CONFIG.gravity * dt);
  moveHorizontally(world, bunny, dt);
  bunny.x = wrapIfLooping(world, bunny.x);
  const previousFeet = bunny.y;
  moveVertically(world, bunny, dt);
  stomp(world, bunny, previousFeet);
}

// Atterrir sur la tête d'un autre lapin : pas d'élimination, un saut plus haut (R-05).
function stomp(world: World, bunny: Bunny, previousFeet: number): void {
  if (bunny.vy <= 0) return;
  for (const other of aliveBunnies(world)) {
    if (other === bunny) continue;
    const head = other.y - H;
    const close = Math.abs(wrappedDelta(world.map, bunny.x, other.x)) < W;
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

function insideBunny(world: World, bunny: Bunny, x: number, y: number, margin = 0): boolean {
  return (
    Math.abs(wrappedDelta(world.map, bunny.x, x)) <= W / 2 + margin &&
    y >= bunny.y - H - margin &&
    y <= bunny.y + margin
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
    const dx = wrappedDelta(world.map, arrow.x, bunny.x);
    const dy = bunny.y - H / 2 - arrow.y;
    if (Math.hypot(dx, dy) <= CONFIG.explosionRadius)
      strike(world, bunny, arrow, 'explosion', events);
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
function bounce(world: World, arrow: Arrow, nextX: number, nextY: number): void {
  const hitX = solidAt(world, Math.floor(nextX), Math.floor(arrow.y));
  const hitY = solidAt(world, Math.floor(arrow.x), Math.floor(nextY));
  if (hitX) arrow.vx = -arrow.vx;
  if (hitY) arrow.vy = -arrow.vy;
  if (!hitX && !hitY) {
    arrow.vx = -arrow.vx;
    arrow.vy = -arrow.vy;
  }
  arrow.bouncesLeft -= 1;
  arrow.bounced = true;
  arrow.angle = Math.atan2(arrow.vy, arrow.vx);
}

function victimAt(world: World, arrow: Arrow, x: number, y: number, ownerSafe: boolean) {
  return aliveBunnies(world).find(
    (bunny) => !(ownerSafe && bunny.id === arrow.owner) && insideBunny(world, bunny, x, y),
  );
}

// Flèche hit-scan : pas de gravité ni de temps de trajet. Elle reste à son point d'impact.
function traceHitscan(world: World, arrow: Arrow, events: WorldEvent[]): void {
  const stepLength = 0.1;
  const speed = Math.hypot(arrow.vx, arrow.vy);
  const points: [number, number][] = [[arrow.x, arrow.y]];
  let travelled = 0;
  while (travelled < CONFIG.hitscanRange) {
    const nextX = wrapIfLooping(world, arrow.x + (arrow.vx / speed) * stepLength);
    const nextY = arrow.y + (arrow.vy / speed) * stepLength;
    if (solidAt(world, Math.floor(nextX), Math.floor(nextY))) {
      points.push([arrow.x, arrow.y]);
      if (arrow.bouncesLeft > 0) {
        bounce(world, arrow, nextX, nextY);
        continue;
      }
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

function moveArrow(world: World, arrow: Arrow, dt: number, events: WorldEvent[]): void {
  const steps = 2;
  const step = dt / steps;
  for (let i = 0; i < steps; i += 1) {
    const gravity =
      arrow.state === 'dropping'
        ? CONFIG.gravity
        : arrow.state === 'hazard'
          ? 0
          : CONFIG.arrowGravity;
    arrow.vy += gravity * step;
    const x = wrapIfLooping(world, arrow.x + arrow.vx * step);
    const y = arrow.y + arrow.vy * step;
    if (solidAt(world, Math.floor(x), Math.floor(y))) {
      if (arrow.state === 'flying' && arrow.bouncesLeft > 0) {
        bounce(world, arrow, x, y);
        continue;
      }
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
  const power = world.choosePower();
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

// Pose un marqueur : une flèche tombe du plafond à cet endroit après l'alerte (SD-02).
export function warn(world: World, x: number, owner: string | null): void {
  world.warnings.push({ x: wrapX(world.map, x), timer: CONFIG.hazardWarningSeconds, owner });
}

function dropHazards(world: World, dt: number): void {
  world.warnings = world.warnings.filter((warning) => {
    warning.timer -= dt;
    if (warning.timer > 0) return true;
    world.arrows.push(
      newArrow(world, {
        x: warning.x,
        y: 1.05,
        vy: CONFIG.hazardSpeed,
        owner: null,
        state: 'hazard',
      }),
    );
    return false;
  });
}

// Mort subite (section 5) : bordures mortelles et flèches qui tombent au-dessus des lapins.
function updateSuddenDeath(world: World, dt: number, events: WorldEvent[]): void {
  if (!world.suddenDeath) {
    if (world.time < world.rules.suddenDeathSeconds) return;
    world.suddenDeath = true;
    world.hazardTimer = CONFIG.hazardWarningSeconds;
    events.push({ type: 'sudden-death' });
  }
  const { width } = world.map;
  world.border = Math.min(
    (width - CONFIG.borderMinGap) / 2,
    world.border + CONFIG.borderSpeed * dt,
  );
  for (const bunny of aliveBunnies(world)) {
    // Une élimination par une bordure ne donne de point à personne (SD-04).
    if (bunny.x < world.border || bunny.x > width - world.border) {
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
  }
  for (const arrow of world.arrows) {
    arrow.age += dt;
    if (arrow.state !== 'stuck' && arrow.state !== 'gone') moveArrow(world, arrow, dt, events);
  }
  pickUpArrows(world, events);
  pickUpItems(world, events);
  spawnItems(world, dt, events);
  dropHazards(world, dt);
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
