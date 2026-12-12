import { describe, expect, it } from 'vitest';
import { CONFIG } from './config.ts';
import { MAPS, isSolid, parseMap, tileAt } from './map.ts';
import { defaultRules, type Rules } from './settings.ts';
import {
  createWorld,
  emptyIntent,
  givePower,
  solidAt,
  step,
  warn,
  type Intent,
  type World,
  type WorldEvent,
} from './world.ts';

const DT = CONFIG.stepSeconds;

// Petite carte de test : un sol, un mur à droite, deux points d'apparition.
const arena = parseMap([
  '################',
  '................',
  '................',
  '................',
  '................',
  '................',
  '..............#.',
  '..S.......S...#.',
  '################',
]);

function run(world: World, seconds: number, intents: Record<string, Partial<Intent>> = {}) {
  const events: WorldEvent[] = [];
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i += 1) {
    const map = new Map(
      Object.entries(intents).map(([id, intent]) => [id, { ...emptyIntent(), ...intent }]),
    );
    events.push(...step(world, map, DT));
    // Les commandes ponctuelles ne valent qu'un pas.
    for (const intent of Object.values(intents)) {
      intent.jump = false;
      intent.dash = false;
      intent.shoot = null;
    }
  }
  return events;
}

describe('carte', () => {
  it.each(MAPS.map((map) => [map.name.fr, map]))(
    '%s : format 5:4 de 20 × 16 à 60 × 48, 8 lapins et 4 objets au moins posés sur un sol (MAP-03)',
    (_, map) => {
      expect(map.width * 4).toBe(map.height * 5);
      expect(map.width).toBeGreaterThanOrEqual(20);
      expect(map.width).toBeLessThanOrEqual(60);
      expect(map.spawns).toHaveLength(8);
      expect(map.itemSpawns.length).toBeGreaterThanOrEqual(4);
      for (const spawn of [...map.spawns, ...map.itemSpawns]) {
        expect(tileAt(map, Math.floor(spawn.x), spawn.y)).toBe('wall');
        expect(isSolid(map, Math.floor(spawn.x), spawn.y - 1)).toBe(false);
      }
    },
  );

  it.each(MAPS.map((map) => [map.name.fr, map]))(
    '%s : a un mur de 1 tuile pour le dash fantôme (MAP-04)',
    (_, map) => {
      const thin = map.solid.some((row, y) =>
        row.some(
          (solid, x) =>
            solid &&
            y > 0 &&
            y < map.height - 1 &&
            !isSolid(map, x - 1, y) &&
            !isSolid(map, x + 1, y),
        ),
      );
      expect(thin).toBe(true);
    },
  );

  it('refuse une ligne de mauvaise longueur', () => {
    expect(() => parseMap(['###', '##'])).toThrow(/Ligne 1/);
  });
});

describe('déplacements', () => {
  it('un lapin reste posé sur le sol', () => {
    const world = createWorld(arena, ['a']);
    run(world, 1);
    expect(world.bunnies.get('a')).toMatchObject({ y: 8, onGround: true });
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
    const pickups = run(world, 1.5, { b: { move: 1 } });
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
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'death', victim: 'b', killer: 'a', cause: 'arrow' }),
    );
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
    const events = run(world, 0.5, { a: { shoot: 12 } });
    expect(events.filter((event) => event.type === 'death')).toHaveLength(0);
  });
});

const deaths = (events: WorldEvent[]) => events.filter((event) => event.type === 'death');

describe('dash', () => {
  it('avance de 3 tuiles environ, puis attend 1 s avant le suivant (MV-03)', () => {
    const world = createWorld(arena, ['b']);
    run(world, 0.1);
    // Seul dans la manche, b apparaît au premier point (x = 2,5) et regarde à droite.
    const bunny = world.bunnies.get('b')!;
    run(world, 0.3, { b: { dash: true } });
    expect(bunny.x).toBeGreaterThan(2.5 + 2.8);
    expect(bunny.x).toBeLessThan(2.5 + 3.4);
    const x = bunny.x;
    run(world, 0.3, { b: { dash: true } });
    expect(bunny.x).toBe(x);
    run(world, 1, {});
    run(world, 0.3, { b: { dash: true } });
    expect(bunny.x).toBeGreaterThan(x + 2.8);
  });

  it('s’arrête devant un mur (MV-04)', () => {
    const world = createWorld(arena, ['b']);
    run(world, 0.1);
    const bunny = Object.assign(world.bunnies.get('b')!, { x: 12, facing: 1 });
    run(world, 0.3, { b: { dash: true } });
    expect(bunny.x + CONFIG.player.width / 2).toBeCloseTo(14, 5);
  });

  it('traverse un mur de 1 tuile avec le dash fantôme (MV-05)', () => {
    const world = createWorld(arena, ['b']);
    run(world, 0.1);
    const bunny = Object.assign(world.bunnies.get('b')!, { x: 12, facing: 1, ghostDash: true });
    run(world, 0.3, { b: { dash: true } });
    expect(bunny.x - CONFIG.player.width / 2).toBeGreaterThan(15 - 1e-3);
  });

  it('un seul dash en l’air avant d’atterrir', () => {
    const world = createWorld(arena, ['a']);
    run(world, 0.1);
    const bunny = world.bunnies.get('a')!;
    run(world, DT, { a: { jump: true } });
    run(world, 0.2, { a: { dash: true } });
    expect(bunny.airDash).toBe(false);
    bunny.dashCooldown = 0;
    const x = bunny.x;
    run(world, DT, { a: { dash: true } });
    expect(bunny.dashTime).toBe(0);
    expect(bunny.x).toBe(x);
  });
});

describe('power-ups', () => {
  // a tire vers la droite sur b, 4 tuiles plus loin.
  function duel(ids = ['a', 'b']) {
    const world = createWorld(arena, ids);
    run(world, 0.1);
    const a = world.bunnies.get('a')!;
    const b = world.bunnies.get('b')!;
    a.x = b.x - 4;
    a.facing = 1;
    return { world, a, b };
  }

  it('le bouclier absorbe une touche, puis disparaît (P-07)', () => {
    const { world, b } = duel();
    b.shield = true;
    const events = run(world, 1, { a: { shoot: 0 } });
    expect(events).toContainEqual({ type: 'shield-broken', player: 'b' });
    expect(b.alive).toBe(true);
    expect(b.shield).toBe(false);
  });

  it('la flèche explosive tue tout le monde à portée et compte une élimination multiple', () => {
    const { world, a, b } = duel(['a', 'b', 'c']);
    Object.assign(world.bunnies.get('c')!, { x: b.x + 1, y: b.y });
    a.arrowPowers.explosive = CONFIG.arrowPowerShots;
    const events = run(world, 1, { a: { shoot: 0 } });
    expect(deaths(events).map((event) => event.type === 'death' && event.victim)).toEqual([
      'b',
      'c',
    ]);
    expect(events).toContainEqual({ type: 'multi-kill', player: 'a' });
    expect(a.arrowPowers.explosive).toBe(CONFIG.arrowPowerShots - 1);
  });

  it('la flèche rebondissante rebondit sur un mur', () => {
    const world = createWorld(arena, ['b']);
    run(world, 0.1);
    Object.assign(world.bunnies.get('b')!, { x: 12, arrowPowers: { bouncing: 9 } });
    run(world, 0.08, { b: { shoot: 0 } });
    expect(world.arrows[0]).toMatchObject({
      state: 'flying',
      bounced: true,
      bouncesLeft: CONFIG.bounces - 1,
    });
  });

  it('la flèche hit-scan touche dans le même pas, sans temps de trajet', () => {
    const { world, a, b } = duel();
    a.x = b.x - 7;
    a.arrowPowers.hitscan = CONFIG.arrowPowerShots;
    const events = run(world, DT, { a: { shoot: 0 } });
    expect(deaths(events)).toHaveLength(1);
    expect(world.effects).toContainEqual(expect.objectContaining({ type: 'trace' }));
  });

  it('le tir multiple tire 3 flèches ; seule celle du milieu reste au sol', () => {
    const world = createWorld(arena, ['a']);
    run(world, 0.1);
    const a = world.bunnies.get('a')!;
    a.arrowPowers.multishot = CONFIG.arrowPowerShots;
    run(world, DT, { a: { shoot: 12 } });
    expect(world.arrows).toHaveLength(3);
    expect(a.arrows).toBe(CONFIG.startArrows - 1);
    run(world, 2);
    expect(world.arrows.filter((arrow) => arrow.state === 'stuck')).toHaveLength(1);
  });

  it('les munitions infinies ne coûtent rien et leurs flèches disparaissent', () => {
    const world = createWorld(arena, ['a']);
    run(world, 0.1);
    const a = world.bunnies.get('a')!;
    a.timers.infinite = CONFIG.infiniteSeconds;
    run(world, DT, { a: { shoot: 14 } });
    expect(a.arrows).toBe(CONFIG.startArrows);
    run(world, 2);
    expect(world.arrows).toHaveLength(0);
  });

  it('un debuff touche tous les ennemis, pas celui qui le ramasse (section 8.3)', () => {
    const world = createWorld(arena, ['a', 'b']);
    run(world, 0.1);
    const [a, b] = [world.bunnies.get('a')!, world.bunnies.get('b')!];
    const events: WorldEvent[] = [];
    givePower(world, a, 'dizzy', events);
    expect(events).toContainEqual({ type: 'debuff', player: 'b', power: 'dizzy', from: 'a' });
    expect(a.timers.dizzy).toBe(0);
    const x = b.x;
    run(world, 0.2, { b: { move: 1 } });
    expect(b.x).toBeLessThan(x);
  });

  it('le tir inversé renvoie la flèche dans la direction opposée', () => {
    const world = createWorld(arena, ['a', 'b']);
    run(world, 0.1);
    givePower(world, world.bunnies.get('a')!, 'reverse-shot', []);
    run(world, DT, { b: { shoot: 8 } });
    expect(world.arrows[0]!.vx).toBeGreaterThan(0);
  });

  it('la lenteur réduit la course de 40 %', () => {
    const world = createWorld(arena, ['a', 'b']);
    run(world, 0.1);
    const b = world.bunnies.get('b')!;
    givePower(world, world.bunnies.get('a')!, 'slow', []);
    const x = b.x;
    run(world, 0.2, { b: { move: -1 } });
    expect(x - b.x).toBeCloseTo(CONFIG.runSpeed * CONFIG.slowFactor * 0.2, 1);
  });

  it('le retrait enlève tous les power-ups des ennemis', () => {
    const world = createWorld(arena, ['a', 'b']);
    const b = world.bunnies.get('b')!;
    Object.assign(b, { shield: true, ghostDash: true, arrowPowers: { explosive: 4 } });
    givePower(world, world.bunnies.get('a')!, 'strip', []);
    expect(b).toMatchObject({ shield: false, ghostDash: false, arrowPowers: {} });
  });
});

describe('objets', () => {
  const garden = parseMap([
    '################',
    '................',
    '................',
    '................',
    '..S...P...S.....',
    '################',
  ]);

  it('le premier objet apparaît après 15 s, et se ramasse en le touchant (P-02, P-03)', () => {
    const world = createWorld(garden, ['a'], defaultRules(), () => 0);
    const early = run(world, CONFIG.firstItemSeconds - 0.5);
    expect(early.some((event) => event.type === 'item-spawned')).toBe(false);
    const events = run(world, 1);
    expect(events).toContainEqual({ type: 'item-spawned', power: 'shield' });
    expect(world.items).toHaveLength(1);
    const pickup = run(world, 1, { a: { move: 1 } });
    expect(pickup).toContainEqual({ type: 'power', player: 'a', power: 'shield' });
    expect(world.items).toHaveLength(0);
    expect(world.bunnies.get('a')!.shield).toBe(true);
  });

  it('un objet sur deux reste mystère : son power-up est tiré au ramassage', () => {
    const world = createWorld(garden, ['a'], defaultRules(), () => 0.99);
    world.itemTimer = 0;
    expect(run(world, DT)).toContainEqual({ type: 'item-spawned', power: null });
  });

  it('un saut reste possible juste après avoir quitté le bord (période de grâce)', () => {
    const world = createWorld(arena, ['a']);
    run(world, 0.1);
    const bunny = world.bunnies.get('a')!;
    Object.assign(bunny, { onGround: false, coyote: CONFIG.coyoteSeconds / 2, vy: 2 });
    run(world, DT, { a: { jump: true } });
    expect(bunny.vy).toBeLessThan(-CONFIG.doubleJumpSpeed);
    expect(bunny.airJumps).toBe(1);
  });

  it('le tir horizontal part un peu vers le haut', () => {
    const world = createWorld(arena, ['a']);
    run(world, 0.1);
    run(world, DT, { a: { shoot: 0 } });
    // Sans ce relèvement, la gravité ferait déjà descendre la flèche au premier pas.
    expect(world.arrows[0]!.vy).toBeLessThan(0);
  });

  it('le vote peut choisir le power-up de l’objet', () => {
    const world = createWorld(garden, ['a'], defaultRules(), () => 0);
    world.choosePower = () => 'slow';
    world.itemTimer = 0;
    expect(run(world, DT)).toContainEqual({ type: 'item-spawned', power: 'slow' });
  });

  it('aucun objet quand l’hôte les désactive', () => {
    const rules: Rules = { ...defaultRules(), itemIntervalSeconds: Infinity };
    const world = createWorld(garden, ['a'], rules);
    run(world, 20);
    expect(world.items).toHaveLength(0);
  });
});

describe('mort subite', () => {
  const rules: Rules = { ...defaultRules(), suddenDeathSeconds: 1 };

  it('commence à l’heure, coupe la boucle et fait avancer les bordures (SD-01)', () => {
    const world = createWorld(arena, ['a', 'b'], rules);
    const events = run(world, 1.1);
    expect(events).toContainEqual({ type: 'sudden-death' });
    expect(world.suddenDeath).toBe(true);
    const b = world.bunnies.get('b')!;
    b.x = 15.5;
    run(world, 0.3, { b: { move: 1 } });
    expect(b.x).toBeLessThan(16);
    world.border = 3;
    const later = run(world, DT);
    expect(later).toContainEqual(
      expect.objectContaining({ type: 'death', victim: 'a', killer: null, cause: 'border' }),
    );
  });

  it('une flèche tombe au-dessus d’un lapin après l’alerte, sans point pour personne', () => {
    const world = createWorld(arena, ['a'], rules);
    run(world, 1.1 + CONFIG.hazardWarningSeconds);
    expect(world.warnings.length).toBeGreaterThan(0);
    const events = run(world, CONFIG.hazardWarningSeconds + 0.3);
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'death', victim: 'a', killer: null, cause: 'hazard' }),
    );
  });
});

describe('surfaces (v3)', () => {
  it('un pic tue le lapin qui se pose sur ses pointes, sans point pour personne', () => {
    const map = parseMap([
      '################',
      '................',
      '..S.............',
      '####^^##########',
    ]);
    const world = createWorld(map, ['a']);
    run(world, 0.1);
    const bunny = world.bunnies.get('a')!;
    bunny.x = 3.5;
    expect(deaths(run(world, 0.1))).toHaveLength(0);
    const events = run(world, 0.5, { a: { move: 1 } });
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'death', victim: 'a', killer: null, cause: 'spike' }),
    );
  });

  it('seule la face des pointes tue ; les autres faces sont un mur', () => {
    const map = parseMap([
      '################',
      '................',
      '..S.....^.....<.',
      '################',
    ]);
    const world = createWorld(map, ['a']);
    run(world, 0.1);
    const bunny = world.bunnies.get('a')!;
    run(world, 1, { a: { move: 1 } });
    expect(bunny.alive).toBe(true);
    expect(bunny.x + CONFIG.player.width / 2).toBeCloseTo(8, 5);
    bunny.x = 12;
    const events = run(world, 0.5, { a: { move: 1 } });
    expect(events).toContainEqual(expect.objectContaining({ type: 'death', cause: 'spike' }));
  });

  it('le bouclier absorbe un pic et éloigne le lapin des pointes', () => {
    const map = parseMap([
      '################',
      '................',
      '..S.............',
      '####^^##########',
    ]);
    const world = createWorld(map, ['a']);
    run(world, 0.1);
    const bunny = Object.assign(world.bunnies.get('a')!, { x: 5, shield: true });
    // Le lapin tombe d'une demi-tuile avant de toucher les pointes.
    let broken = false;
    for (let i = 0; i < 30 && !broken; i += 1) {
      broken = step(world, new Map(), DT).some((event) => event.type === 'shield-broken');
    }
    expect(broken).toBe(true);
    expect(bunny.alive).toBe(true);
    expect(bunny.vy).toBeLessThan(0);
  });

  it('un pic n’occupe que la moitié de sa case, côté socle', () => {
    const map = parseMap([
      '################',
      '................',
      '..S.............',
      '####^^##########',
    ]);
    const world = createWorld(map, ['a']);
    run(world, 0.1);
    const bunny = Object.assign(world.bunnies.get('a')!, { x: 5 });
    // Le lapin descend dans le creux : il touche les pointes à mi-case.
    const events = run(world, 0.3);
    expect(deaths(events)).toHaveLength(1);
    expect(bunny.y).toBeCloseTo(3.5, 1);
  });

  it('une flèche passe dans la moitié vide d’un pic', () => {
    const map = parseMap([
      '################',
      '................',
      '..S.....v.......',
      '................',
      '################',
    ]);
    const world = createWorld(map, ['a']);
    run(world, 0.1);
    // Les pointes vers le bas occupent le haut de la case (y de 2 à 2,5) ; la flèche passe en dessous.
    Object.assign(world.bunnies.get('a')!, { x: 6, y: 4 });
    run(world, DT, { a: { shoot: 0 } });
    const arrow = world.arrows[0]!;
    expect(arrow.y).toBeGreaterThan(2.5);
    run(world, 0.15);
    expect(arrow.x).toBeGreaterThan(9);
  });

  it('une surface rebondissante relance le lapin plus haut qu’un saut', () => {
    const map = parseMap([
      '################',
      '................',
      '................',
      '..S.............',
      '####BBBB########',
    ]);
    const world = createWorld(map, ['a']);
    run(world, 0.1);
    const bunny = Object.assign(world.bunnies.get('a')!, { x: 5.5 });
    let lowest = 0;
    for (let i = 0; i < 30; i += 1) {
      run(world, DT);
      lowest = Math.min(lowest, bunny.vy);
    }
    expect(lowest).toBeLessThan(-CONFIG.jumpSpeed);
  });

  it('une surface rebondissante renvoie les flèches', () => {
    const map = parseMap([
      '################',
      '..............B.',
      '..S...........B.',
      '################',
    ]);
    const world = createWorld(map, ['a']);
    run(world, 0.1);
    world.bunnies.get('a')!.x = 9;
    run(world, 0.2, { a: { shoot: 0 } });
    const arrow = world.arrows[0]!;
    expect(arrow.bounced).toBe(true);
    expect(arrow.surfaceBounces).toBe(CONFIG.surfaceBounces - 1);
  });

  it('une zone qui ralentit divise par deux la course et le vol des flèches', () => {
    const map = parseMap([
      '################',
      '.....~~~~~~~~...',
      '..S..~~~~~~~~...',
      '################',
    ]);
    const world = createWorld(map, ['a']);
    run(world, 0.1);
    const bunny = Object.assign(world.bunnies.get('a')!, { x: 7 });
    run(world, 0.2, { a: { move: 1 } });
    expect(bunny.x - 7).toBeCloseTo(CONFIG.runSpeed * 0.2 * CONFIG.slowZoneFactor, 1);
    run(world, DT, { a: { shoot: 0 } });
    const arrow = world.arrows[0]!;
    const start = arrow.x;
    run(world, 0.05);
    expect(arrow.x - start).toBeLessThan(CONFIG.arrowSpeed * 0.05 * 0.6);
  });

  it('un bloc qui s’effondre casse sous le lapin, puis revient', () => {
    const map = parseMap([
      '################',
      '................',
      '..S.............',
      '..====..........',
      '................',
      '................',
      '################',
    ]);
    const world = createWorld(map, ['a']);
    const bunny = world.bunnies.get('a')!;
    run(world, CONFIG.crumbleSeconds - 0.2);
    expect(bunny.y).toBe(3);
    run(world, 0.6);
    expect(solidAt(world, 2, 3)).toBe(false);
    expect(bunny.y).toBe(6);
    run(world, CONFIG.crumbleRespawnSeconds);
    expect(solidAt(world, 2, 3)).toBe(true);
  });
});

describe('carte qui boucle de haut en bas (v3)', () => {
  const well = parseMap(
    [
      '#..............#',
      '#..............#',
      '#..S...........#',
      '#.###..........#',
      '#..............#',
      '#..............#',
    ],
    { fr: 'Test', en: 'Test' },
    'vertical',
  );

  it('le Puits boucle de haut en bas, les autres cartes de gauche à droite', () => {
    expect(MAPS.map((map) => map.wrap)).toEqual([
      'horizontal',
      'horizontal',
      'horizontal',
      'horizontal',
      'vertical',
    ]);
  });

  it('un lapin qui tombe par le bas réapparaît en haut', () => {
    const world = createWorld(well, ['a']);
    const bunny = Object.assign(world.bunnies.get('a')!, { x: 8, y: 5.95, vy: 10 });
    run(world, DT);
    expect(bunny.y).toBeLessThan(1);
    expect(bunny.alive).toBe(true);
  });

  it('les côtés sont des murs', () => {
    const world = createWorld(well, ['a']);
    run(world, 0.1);
    const bunny = world.bunnies.get('a')!;
    run(world, 0.5, { a: { move: -1 } });
    expect(bunny.x - CONFIG.player.width / 2).toBeCloseTo(1, 5);
  });

  it('une flèche qui tombe sans fin disparaît après deux tours', () => {
    const world = createWorld(well, ['a']);
    Object.assign(world.bunnies.get('a')!, { x: 8, y: 2 });
    run(world, DT, { a: { shoot: 4 } });
    expect(world.arrows).toHaveLength(1);
    run(world, 3);
    expect(world.arrows).toHaveLength(0);
  });

  it('une flèche du haut ne refait pas le tour', () => {
    const world = createWorld(well, []);
    warn(world, 8, null);
    run(world, CONFIG.hazardWarningSeconds + DT);
    expect(world.arrows).toHaveLength(1);
    run(world, 0.5);
    expect(world.arrows).toHaveLength(0);
  });

  it('en mort subite, les bordures avancent depuis le haut et le bas', () => {
    const rules: Rules = { ...defaultRules(), suddenDeathSeconds: 0.5 };
    const world = createWorld(MAPS[4]!, ['a', 'b'], rules);
    run(world, 0.6);
    expect(world.suddenDeath).toBe(true);
    world.border = 4;
    const events = run(world, DT);
    // Les lapins du haut du Puits (ligne 2) sont dans la bordure du haut.
    expect(deaths(events)).toHaveLength(2);
    expect(events).toContainEqual(expect.objectContaining({ cause: 'border' }));
  });
});

describe('flèches qui traversent les murs', () => {
  it('une flèche qui tombe traverse une plateforme', () => {
    const map = parseMap([
      '################',
      '................',
      '....######......',
      '................',
      '..S.....S.......',
      '################',
    ]);
    const world = createWorld(map, ['a', 'b']);
    run(world, 0.1);
    Object.assign(world.bunnies.get('a')!, { x: 7 });
    warn(world, 7, null);
    const events = run(world, CONFIG.hazardWarningSeconds + 0.5);
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'death', victim: 'a', cause: 'hazard' }),
    );
  });

  it('les flèches pièges traversent les murs sans vider le carquois', () => {
    const map = parseMap([
      '################',
      '................',
      '................',
      '.......#........',
      '..S....#..S.....',
      '################',
    ]);
    const world = createWorld(map, ['a', 'b']);
    run(world, 0.1);
    const shooter = world.bunnies.get('a')!;
    givePower(world, shooter, 'trap', []);
    // Assez près pour que la flèche, qui retombe, touche b avant le sol.
    Object.assign(shooter, { x: 6, arrows: 0 });
    const events = run(world, 0.6, { a: { shoot: 0 } });
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'death', victim: 'b', killer: 'a', cause: 'arrow' }),
    );
    expect(shooter.arrows).toBe(0);
    expect(shooter.arrowPowers.trap).toBe(CONFIG.trapArrowShots - 1);
    // La flèche piège disparaît à l’impact ; les flèches de b tombent.
    expect(world.arrows.filter((arrow) => arrow.phase)).toHaveLength(0);
  });
});

describe('grillage', () => {
  const map = parseMap([
    '################',
    '................',
    '................',
    '................',
    '..S....H..S.....',
    '################',
  ]);

  it('arrête les lapins', () => {
    const world = createWorld(map, ['a']);
    run(world, 1, { a: { move: 1 } });
    expect(world.bunnies.get('a')!.x).toBeLessThanOrEqual(7 - CONFIG.player.width / 2 + 1e-6);
  });

  it('laisse passer les flèches', () => {
    const world = createWorld(map, ['a', 'b']);
    run(world, 0.1);
    world.bunnies.get('a')!.x = 6;
    const events = run(world, 0.6, { a: { shoot: 0 } });
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'death', victim: 'b', killer: 'a' }),
    );
  });
});

describe('mort subite', () => {
  it('donne une flèche toutes les trois secondes', () => {
    const rules: Rules = { ...defaultRules(), suddenDeathSeconds: 0.5 };
    const world = createWorld(arena, ['a'], rules);
    run(world, 0.6);
    // Au centre et sans flèche du plafond : le lapin reste en vie pendant le test.
    const bunny = Object.assign(world.bunnies.get('a')!, { x: 8, arrows: 0 });
    world.hazardTimer = Infinity;
    run(world, CONFIG.suddenDeathReloadSeconds + 0.1);
    expect(bunny.arrows).toBe(1);
    bunny.arrows = CONFIG.maxArrows;
    run(world, CONFIG.suddenDeathReloadSeconds);
    expect(bunny.arrows).toBe(CONFIG.maxArrows);
  });
});
