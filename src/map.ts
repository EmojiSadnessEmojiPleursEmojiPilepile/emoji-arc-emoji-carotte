// Cartes de 40 × 22 tuiles. S et P marquent la tuile vide où se posent les pieds :
// S : point d'apparition d'un lapin ; P : point d'apparition d'un objet.
// Tuiles : # mur ; ^ v < > pics (pointes vers le haut, le bas, la gauche, la droite) ;
// B surface rebondissante ; ~ zone qui ralentit (traversable) ; = bloc qui s'effondre.
// Une carte boucle de gauche à droite OU de haut en bas, jamais les deux (R-06, R-07).
// Chaque carte a des murs de 1 tuile (MAP-04).
const POTAGER = [
  '########################################',
  '........................................',
  '........................................',
  '...S.P..........................P.S.....',
  '..#######......................#######..',
  '........................................',
  '........................................',
  '.................S....S.................',
  '..............############..............',
  '........................................',
  '........................................',
  '........................................',
  'S...............P......P...............S',
  '####..........####====####..........####',
  '........................................',
  '........................................',
  '......###......................###......',
  '........................................',
  '.............~~~~......~~~~.............',
  '.............~~~~......~~~~.............',
  '......S...#..~~~~..P...~~~~..#...S......',
  '########################################',
];

const CLAPIERS = [
  '########################################',
  '........................................',
  '........................................',
  '.......S........................S.......',
  '.....##########..........##########.....',
  '..............#..........#..............',
  '..............#....P.....#..............',
  '..............############..............',
  '........................................',
  '........................................',
  '..S..................................S..',
  '######....P..................P....######',
  '.........#######........#######.........',
  '.........vvvvvvv........vvvvvvv.........',
  '........................................',
  '........................................',
  '...S.....#....................#.....S...',
  '#######..#....................#..#######',
  '........................................',
  '........................................',
  '......S........P........P.......S.......',
  '##########^^^^####BBBB####^^^^##########',
];

const TERRIER = [
  '########################################',
  '........................................',
  '........................................',
  '..S.......P..................P.......S..',
  '########==######........######==########',
  '........................................',
  '........................................',
  '........................................',
  '.......#........................#.......',
  '...S...#.......S........S.......#...S...',
  '############...##########...############',
  '........................................',
  '........................................',
  '........................................',
  '..............#..........#..............',
  '.....P........#..........#........P.....',
  '##########....############....##########',
  '........................................',
  '...............~~~~~~~~~~...............',
  '...............~~~~~~~~~~...............',
  '....S...P...........................S...',
  '##########^^^^################^^^^######',
];

const SERRE = [
  '########################################',
  '........................................',
  '........................................',
  '....S...........P......P...........S....',
  '...######.....##########.......######...',
  '...vvvvvv......................vvvvvv...',
  '........................................',
  '........................................',
  '~~~~.......S..................S.....~~~~',
  '~~~~.....######====..====######.....~~~~',
  '~~~~................................~~~~',
  '........................................',
  '........................................',
  '.....P.S........................S.P.....',
  '...########........BB........########...',
  '........................................',
  '........................................',
  '.........###................###.........',
  '...................#....................',
  '...................#....................',
  '....S.......P......#.......P.......S....',
  '######BB#######^^^^#^^^^######BB########',
];

// Boucle de haut en bas : les côtés sont des murs, le haut et le bas communiquent.
const PUITS = [
  '#..................##..................#',
  '#......................................#',
  '#..S................................S..#',
  '#########.....BBBBBBBBBBBB.....#########',
  '#vvvvvv..........................vvvvvv#',
  '#......PS......................SP......#',
  '#.....#####..................#####.....#',
  '#......................................#',
  '#......................................#',
  '#.............S..........S.............#',
  '#..........########....########........#',
  '#......................................#',
  '#>..................~~~~..............<#',
  '#>..................~~~~..............<#',
  '#>..................~~~~..............<#',
  '#......................................#',
  '#.P.S..............................S.P.#',
  '######====.....BBBBBBBBBB.....====######',
  '#......................................#',
  '#...................#..................#',
  '#...................#..................#',
  '#......................................#',
];

import type { ThemeId } from './art/themes.ts';

export type Tile =
  | 'empty'
  | 'wall'
  | 'spike-up'
  | 'spike-down'
  | 'spike-left'
  | 'spike-right'
  | 'bounce'
  | 'slow'
  | 'crumble';

const TILES: Record<string, Tile> = {
  '#': 'wall',
  '^': 'spike-up',
  v: 'spike-down',
  '<': 'spike-left',
  '>': 'spike-right',
  B: 'bounce',
  '~': 'slow',
  '=': 'crumble',
};

// Sens de la boucle : gauche/droite ou haut/bas.
export type Wrap = 'horizontal' | 'vertical';

export interface Spawn {
  x: number;
  y: number;
}

export interface GameMap {
  name: { fr: string; en: string };
  width: number;
  height: number;
  wrap: Wrap;
  // Thème visuel de la carte, sauf si l'hôte en impose un autre.
  theme: ThemeId;
  tiles: Tile[][];
  // Tuiles qui arrêtent les lapins et les flèches (murs, pics, rebonds, blocs qui s'effondrent).
  solid: boolean[][];
  spawns: Spawn[];
  itemSpawns: Spawn[];
}

export function isSolidTile(tile: Tile): boolean {
  return tile !== 'empty' && tile !== 'slow';
}

export function parseMap(
  rows: readonly string[] = POTAGER,
  name = { fr: 'Le Potager', en: 'The Garden' },
  wrap: Wrap = 'horizontal',
  theme: ThemeId = 'aero',
): GameMap {
  const width = rows[0]?.length ?? 0;
  const spawns: Spawn[] = [];
  const itemSpawns: Spawn[] = [];
  const tiles = rows.map((row, y) => {
    if (row.length !== width) throw new Error(`Ligne ${y} de la carte : ${row.length} tuiles.`);
    return [...row].map((char, x) => {
      if (char === 'S') spawns.push({ x: x + 0.5, y: y + 1 });
      if (char === 'P') itemSpawns.push({ x: x + 0.5, y: y + 1 });
      return TILES[char] ?? 'empty';
    });
  });
  const solid = tiles.map((row) => row.map(isSolidTile));
  return { name, width, height: rows.length, wrap, theme, tiles, solid, spawns, itemSpawns };
}

// Noms provisoires : MAP-06 laisse les noms et les thèmes à la direction artistique.
export const MAPS: readonly GameMap[] = [
  parseMap(POTAGER, { fr: 'Le Potager', en: 'The Garden' }),
  parseMap(CLAPIERS, { fr: 'Les Clapiers', en: 'The Hutches' }, 'horizontal', 'candy'),
  parseMap(TERRIER, { fr: 'Le Terrier', en: 'The Burrow' }, 'horizontal', 'synthwave'),
  parseMap(SERRE, { fr: 'La Serre', en: 'The Greenhouse' }),
  parseMap(PUITS, { fr: 'Le Puits', en: 'The Well' }, 'vertical', 'evil'),
];

function modulo(value: number, size: number): number {
  return ((value % size) + size) % size;
}

// Ramène une position dans la carte sur l'axe qui boucle ; l'autre axe ne change pas.
export function wrapX(map: GameMap, x: number): number {
  return map.wrap === 'horizontal' ? modulo(x, map.width) : x;
}

export function wrapY(map: GameMap, y: number): number {
  return map.wrap === 'vertical' ? modulo(y, map.height) : y;
}

// Tuile d'une case. Hors de la carte : mur sur l'axe qui ne boucle pas, tuile d'en face sinon.
export function tileAt(map: GameMap, column: number, row: number): Tile {
  const col = map.wrap === 'horizontal' ? modulo(column, map.width) : column;
  const line = map.wrap === 'vertical' ? modulo(row, map.height) : row;
  if (col < 0 || col >= map.width || line < 0 || line >= map.height) return 'wall';
  return map.tiles[line]![col]!;
}

export function isSolid(map: GameMap, column: number, row: number): boolean {
  return isSolidTile(tileAt(map, column, row));
}
