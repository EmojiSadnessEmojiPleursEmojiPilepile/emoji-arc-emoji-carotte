import { describe, expect, it } from 'vitest';
import { CONFIG } from './config.ts';
import { isSolid, parseMap } from './map.ts';
import { createWorld, emptyIntent, step, type Intent, type World } from './world.ts';

const DT = CONFIG.stepSeconds;

// Petite carte de test : un sol, un mur à droite, deux points d'apparition.
const arena = parseMap([
  '################',
  '................',
  '................',
  '................',
  '..S.......S...#.',
  '################',
]);

function run(world: World, seconds: number, intents: Record<string, Partial<Intent>> = {}) {
  const events = [];
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i += 1) {
    const map = new Map(
      Object.entries(intents).map(([id, intent]) => [id, { ...emptyIntent(), ...intent }]),
    );
    events.push(...step(world, map, DT));
    // Les commandes ponctuelles ne valent qu'un pas.
    for (const intent of Object.values(intents)) {
      intent.jump = false;
      intent.shoot = null;
    }
  }
  return events;
}

describe('carte', () => {
  it('a 32 × 18 tuiles et 8 points d’apparition posés sur un sol', () => {
    const map = parseMap();
    expect([map.width, map.height]).toEqual([32, 18]);
    expect(map.spawns).toHaveLength(8);
    for (const spawn of map.spawns) {
      expect(isSolid(map, Math.floor(spawn.x), spawn.y)).toBe(true);
      expect(isSolid(map, Math.floor(spawn.x), spawn.y - 1)).toBe(false);
    }
  });

  it('refuse une ligne de mauvaise longueur', () => {
    expect(() => parseMap(['###', '##'])).toThrow(/Ligne 1/);
  });
});

describe('déplacements', () => {
  it('un lapin reste posé sur le sol', () => {
    const world = createWorld(arena, ['a']);
    run(world, 1);
    expect(world.bunnies.get('a')).toMatchObject({ y: 5, onGround: true });
  });

  it('court, passe d’un bord à l’autre de la carte, puis bute sur le mur', () => {
    const world = createWorld(arena, ['a']);
    run(world, 0.5, { a: { move: -1 } });
    const bunny = world.bunnies.get('a')!;
    expect(bunny.facing).toBe(-1);
    // Parti de x = 2,5 vers la gauche, il réapparaît à droite et s’arrête contre le mur de la colonne 14.
    expect(bunny.x).toBeCloseTo(15 + CONFIG.player.width / 2, 5);
  });

  it('saute, fait un double saut, mais pas un troisième', () => {
    const world = createWorld(arena, ['a']);
    run(world, 0.1);
    const bunny = world.bunnies.get('a')!;
    run(world, DT, { a: { jump: true } });
    expect(bunny.vy).toBeLessThan(0);
    run(world, 0.1);
    run(world, DT, { a: { jump: true } });
    expect(bunny.vy).toBeCloseTo(-CONFIG.doubleJumpSpeed + CONFIG.gravity * DT, 1);
    run(world, 0.05);
    const before = bunny.vy;
    run(world, DT, { a: { jump: true } });
    expect(bunny.vy).toBeGreaterThan(before);
  });

  it('s’arrête contre un mur', () => {
    const world = createWorld(arena, ['a', 'b']);
    run(world, 0.1);
    const bunny = world.bunnies.get('b')!;
    run(world, 0.5, { b: { move: 1 } });
    expect(bunny.x + CONFIG.player.width / 2).toBeCloseTo(14, 5);
  });

  it('rebondit sur la tête d’un autre lapin sans l’éliminer', () => {
    const world = createWorld(arena, ['a', 'b']);
    run(world, 0.1);
    const top = world.bunnies.get('a')!;
    const bottom = world.bunnies.get('b')!;
    Object.assign(top, { x: bottom.x, y: bottom.y - CONFIG.player.height - 1, vy: 5 });
    run(world, 0.2);
    expect(bottom.alive).toBe(true);
    expect(top.vy).toBeLessThan(0);
  });
});

describe('flèches', () => {
  it('une flèche tirée se plante dans le mur, puis se ramasse', () => {
    const world = createWorld(arena, ['b']);
    run(world, 0.1);
    const bunny = world.bunnies.get('b')!;
    const events = run(world, 0.5, { b: { shoot: 0 } });
    expect(events).toContainEqual({ type: 'shot', player: 'b' });
    expect(bunny.arrows).toBe(CONFIG.startArrows - 1);
    expect(world.arrows[0]).toMatchObject({ state: 'stuck' });
    const pickups = run(world, 1, { b: { move: 1 } });
    expect(pickups).toContainEqual({ type: 'pickup', player: 'b' });
    expect(bunny.arrows).toBe(CONFIG.startArrows);
    expect(world.arrows).toHaveLength(0);
  });

  it('un tir sans flèche ne fait rien (R-09)', () => {
    const world = createWorld(arena, ['a']);
    world.bunnies.get('a')!.arrows = 0;
    expect(run(world, DT, { a: { shoot: 'facing' } })).toEqual([
      { type: 'empty-quiver', player: 'a' },
    ]);
    expect(world.arrows).toHaveLength(0);
  });

  it('une flèche élimine un autre lapin, et ses flèches tombent (R-02, R-08)', () => {
    const world = createWorld(arena, ['a', 'b']);
    run(world, 0.1);
    // Assez près pour que la flèche, qui retombe, touche b avant le sol.
    world.bunnies.get('a')!.x = world.bunnies.get('b')!.x - 4;
    const events = run(world, 1, { a: { shoot: 0 } });
    expect(events).toContainEqual({ type: 'death', victim: 'b', killer: 'a' });
    expect(world.bunnies.get('b')!.alive).toBe(false);
    expect(world.bunnies.get('b')!.arrows).toBe(0);
    // La flèche du tir et les trois flèches de b, toutes plantées au sol.
    expect(world.arrows.filter((arrow) => arrow.state === 'stuck')).toHaveLength(4);
  });

  it('un lapin ne tire qu’une fois par recharge de 0,2 s', () => {
    const world = createWorld(arena, ['a']);
    run(world, 0.1);
    const shots = () => world.arrows.length;
    run(world, DT, { a: { shoot: 'facing' } });
    run(world, 0.1);
    run(world, DT, { a: { shoot: 'facing' } });
    expect(shots()).toBe(1);
    run(world, 0.1);
    run(world, DT, { a: { shoot: 'facing' } });
    expect(shots()).toBe(2);
  });

  it('une flèche ne touche pas son tireur au départ', () => {
    const world = createWorld(arena, ['a']);
    run(world, 0.1);
    const events = run(world, 0.5, { a: { shoot: 6 } });
    expect(events.filter((event) => event.type === 'death')).toHaveLength(0);
  });
});
