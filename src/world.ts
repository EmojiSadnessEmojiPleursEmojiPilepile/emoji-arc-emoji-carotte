import { CONFIG } from './config.ts';
import { isSolid, wrapX, type GameMap, type Spawn } from './map.ts';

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
  shoot: Direction | 'facing' | null;
}

export function emptyIntent(): Intent {
  return { move: 0, jump: false, shoot: null };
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
}

export type ArrowState = 'flying' | 'dropping' | 'stuck';

export interface Arrow {
  id: number;
  // Position de la pointe.
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  owner: string;
  age: number;
  state: ArrowState;
}

export type WorldEvent =
  | { type: 'death'; victim: string; killer: string | null }
  | { type: 'pickup'; player: string }
  | { type: 'empty-quiver'; player: string }
  | { type: 'shot'; player: string };

export interface World {
  map: GameMap;
  bunnies: Map<string, Bunny>;
  arrows: Arrow[];
  nextArrowId: number;
}

const EPSILON = 1e-4;
const { width: W, height: H } = CONFIG.player;

export function createWorld(map: GameMap, playerIds: readonly string[]): World {
  const world: World = { map, bunnies: new Map(), arrows: [], nextArrowId: 1 };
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
      arrows: CONFIG.startArrows,
      reload: 0,
      alive: true,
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

function boxTouchesSolid(map: GameMap, left: number, top: number, right: number, bottom: number) {
  for (let row = Math.floor(top + EPSILON); row <= Math.floor(bottom - EPSILON); row += 1) {
    for (let col = Math.floor(left + EPSILON); col <= Math.floor(right - EPSILON); col += 1) {
      if (isSolid(map, col, row)) return true;
    }
  }
  return false;
}

function moveHorizontally(map: GameMap, bunny: Bunny, dt: number): void {
  if (bunny.vx === 0) return;
  const next = bunny.x + bunny.vx * dt;
  const top = bunny.y - H;
  if (bunny.vx > 0) {
    const col = Math.floor(next + W / 2 - EPSILON);
    if (boxTouchesSolid(map, col, top, col + 1, bunny.y)) {
      bunny.x = col - W / 2;
      return;
    }
  } else {
    const col = Math.floor(next - W / 2 + EPSILON);
    if (boxTouchesSolid(map, col, top, col + 1, bunny.y)) {
      bunny.x = col + 1 + W / 2;
      return;
    }
  }
  bunny.x = next;
}

function moveVertically(map: GameMap, bunny: Bunny, dt: number): void {
  const next = bunny.y + bunny.vy * dt;
  const left = bunny.x - W / 2;
  const right = bunny.x + W / 2;
  bunny.onGround = false;
  if (bunny.vy >= 0) {
    const row = Math.floor(next - EPSILON);
    if (boxTouchesSolid(map, left, row, right, row + 1) && row >= Math.floor(bunny.y - EPSILON)) {
      bunny.y = row;
      bunny.vy = 0;
      bunny.onGround = true;
      bunny.airJumps = 1;
      return;
    }
  } else {
    const row = Math.floor(next - H + EPSILON);
    if (boxTouchesSolid(map, left, row, right, row + 1)) {
      bunny.y = row + 1 + H;
      bunny.vy = 0;
      return;
    }
  }
  bunny.y = next;
}

function directionOf(bunny: Bunny, shoot: Direction | 'facing'): Direction {
  if (shoot !== 'facing') return shoot;
  return bunny.facing === 1 ? 0 : 4;
}

function spawnArrow(world: World, arrow: Omit<Arrow, 'id' | 'age' | 'angle'>): void {
  world.arrows.push({
    ...arrow,
    id: world.nextArrowId++,
    age: 0,
    angle: Math.atan2(arrow.vy, arrow.vx),
  });
}

function applyIntent(world: World, bunny: Bunny, intent: Intent, events: WorldEvent[]): void {
  if (intent.move !== 0) bunny.facing = intent.move;

  if (intent.jump) {
    if (bunny.onGround) {
      bunny.vy = -CONFIG.jumpSpeed;
      bunny.onGround = false;
    } else if (bunny.airJumps > 0) {
      bunny.vy = -CONFIG.doubleJumpSpeed;
      bunny.airJumps -= 1;
    }
  }

  // Un tir pendant la recharge est ignoré, sans signal.
  if (intent.shoot !== null && bunny.reload <= 0) {
    if (bunny.arrows === 0) {
      events.push({ type: 'empty-quiver', player: bunny.id });
    } else {
      const [dx, dy] = DIRECTIONS[directionOf(bunny, intent.shoot)]!;
      bunny.arrows -= 1;
      // La marge absorbe l'arrondi des pas de 1/60 s.
      bunny.reload = CONFIG.shotCooldownSeconds - 1e-6;
      spawnArrow(world, {
        x: wrapX(world.map, bunny.x + dx * 0.5),
        y: bunny.y - H / 2 + dy * 0.5,
        vx: dx * CONFIG.arrowSpeed,
        vy: dy * CONFIG.arrowSpeed,
        owner: bunny.id,
        state: 'flying',
      });
      events.push({ type: 'shot', player: bunny.id });
    }
  }
}

function moveBunny(world: World, bunny: Bunny, intent: Intent, dt: number): void {
  bunny.reload = Math.max(0, bunny.reload - dt);
  bunny.vx = intent.move * CONFIG.runSpeed;
  bunny.vy = Math.min(CONFIG.maxFallSpeed, bunny.vy + CONFIG.gravity * dt);
  moveHorizontally(world.map, bunny, dt);
  bunny.x = wrapX(world.map, bunny.x);
  const previousFeet = bunny.y;
  moveVertically(world.map, bunny, dt);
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
      bunny.vy = -CONFIG.stompBounceSpeed;
      bunny.onGround = false;
      bunny.airJumps = 1;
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

function kill(world: World, victim: Bunny, killer: string | null, events: WorldEvent[]): void {
  victim.alive = false;
  events.push({ type: 'death', victim: victim.id, killer });
  // Les flèches du lapin tombent là où il meurt (R-08).
  for (let i = 0; i < victim.arrows; i += 1) {
    spawnArrow(world, {
      x: victim.x,
      y: victim.y - H / 2,
      vx: (i - (victim.arrows - 1) / 2) * 3,
      vy: -6,
      owner: victim.id,
      state: 'dropping',
    });
  }
  victim.arrows = 0;
}

function moveArrow(world: World, arrow: Arrow, dt: number, events: WorldEvent[]): void {
  const steps = 2;
  const step = dt / steps;
  for (let i = 0; i < steps; i += 1) {
    const gravity = arrow.state === 'dropping' ? CONFIG.gravity : CONFIG.arrowGravity;
    arrow.vy += gravity * step;
    const x = wrapX(world.map, arrow.x + arrow.vx * step);
    const y = arrow.y + arrow.vy * step;
    if (isSolid(world.map, Math.floor(x), Math.floor(y))) {
      // La flèche reste plantée là où elle touche (R-03).
      if (arrow.state === 'flying') arrow.angle = Math.atan2(arrow.vy, arrow.vx);
      arrow.state = 'stuck';
      arrow.vx = 0;
      arrow.vy = 0;
      return;
    }
    arrow.x = x;
    arrow.y = y;
    if (arrow.state === 'flying') {
      arrow.angle = Math.atan2(arrow.vy, arrow.vx);
      const victim = aliveBunnies(world).find(
        (bunny) =>
          (bunny.id !== arrow.owner || arrow.age >= CONFIG.ownerGraceSeconds) &&
          insideBunny(world, bunny, arrow.x, arrow.y),
      );
      if (victim) {
        kill(world, victim, arrow.owner, events);
        arrow.state = 'dropping';
        arrow.vx = 0;
        arrow.vy = 0;
        return;
      }
    }
  }
}

function pickUpArrows(world: World, events: WorldEvent[]): void {
  world.arrows = world.arrows.filter((arrow) => {
    if (arrow.state !== 'stuck') return true;
    const bunny = aliveBunnies(world).find(
      (candidate) =>
        candidate.arrows < CONFIG.maxArrows && insideBunny(world, candidate, arrow.x, arrow.y, 0.3),
    );
    if (!bunny) return true;
    bunny.arrows += 1;
    events.push({ type: 'pickup', player: bunny.id });
    return false;
  });
}

// Un pas de simulation. Les intentions du pas sont lues une fois, puis oubliées par l'appelant.
export function step(world: World, intents: ReadonlyMap<string, Intent>, dt: number): WorldEvent[] {
  const events: WorldEvent[] = [];
  for (const bunny of aliveBunnies(world)) {
    applyIntent(world, bunny, intents.get(bunny.id) ?? emptyIntent(), events);
  }
  for (const bunny of aliveBunnies(world)) {
    moveBunny(world, bunny, intents.get(bunny.id) ?? emptyIntent(), dt);
  }
  for (const arrow of world.arrows) {
    arrow.age += dt;
    if (arrow.state !== 'stuck') moveArrow(world, arrow, dt, events);
  }
  pickUpArrows(world, events);
  return events;
}

// Déconnexion pendant la manche : le lapin meurt, sans point pour personne (N-07).
export function removeFromRound(world: World, playerId: string): WorldEvent[] {
  const bunny = world.bunnies.get(playerId);
  if (!bunny?.alive) return [];
  const events: WorldEvent[] = [];
  kill(world, bunny, null, events);
  return events;
}
