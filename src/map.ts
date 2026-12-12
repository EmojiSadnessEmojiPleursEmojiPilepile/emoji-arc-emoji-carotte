// Cartes au format 5:4, de 20 × 16 à 60 × 48 tuiles. S et P marquent la tuile vide où se posent les pieds :
// S : point d'apparition d'un lapin ; P : point d'apparition d'un objet.
// Tuiles : # mur ; ^ v < > pics (pointes vers le haut, le bas, la gauche, la droite) ;
// B surface rebondissante ; ~ zone qui ralentit (traversable) ; = bloc qui s'effondre ;
// H grillage (arrête les lapins, laisse passer les flèches).
// Une carte boucle de gauche à droite OU de haut en bas, jamais les deux (R-06, R-07).
// Murs épais pour se cacher, quelques murs de 1 tuile pour le dash fantôme (MAP-04).
// Un lapin fait 1,2 × 1,65 tuile : les passages ont 2 cases de large et de haut au moins.
// Les surfaces rebondissantes renvoient les flèches : elles servent aux tirs en ricochet.
const POTAGER = [
  '###################################',
  '###........#BBBBBBBBBBB#........###',
  '...........#...........#...........',
  '...........#...........#...........',
  '...........#...........#...........',
  '...................................',
  '...................................',
  '.....#.......................#.....',
  '.....#P.S.................S.P#.....',
  '.....######.............######.....',
  '...................................',
  '.................B.................',
  '.......##........B........##.......',
  '.S...............B...............S.',
  '####.............B.............####',
  '.............#########.............',
  '..............vvvvvvv..............',
  '...................................',
  '.........S...............S.........',
  '........###.............###........',
  '.....###...................###.....',
  '...................................',
  '...........P...........P...........',
  '...........##=========##...........',
  '....~~~~...##.........##...~~~~....',
  '...S~~~~...##.........##...~~~~S...',
  'BB###########^^^^^^^^^###########BB',
  '###################################',
];

const CLAPIERS = [
  '###################################',
  '...................................',
  '...................................',
  '...................................',
  '...S.P.......B.......B.......P.S...',
  '######........B.....B........######',
  '######.........B...B.........######',
  '................B.B................',
  '.................B.................',
  '...................................',
  '..#########.............#########..',
  '..#########.............#########..',
  '..HH...........................HH..',
  '..HH...........................HH..',
  '..HH...........................HH..',
  '#.HH....S.....B.....B.....S....HH.#',
  '..#########...B.....B...#########..',
  '..............B.....B..............',
  '..............B.SPS.B..............',
  '..........##..#######..##..........',
  '..............#######..............',
  'HHHH...........................HHHH',
  '...................................',
  '..............#.....#..............',
  '.....S........#..P..#........S.....',
  '#######====#BB#######BB#====#######',
  '#######....#############....#######',
  '#######^^^^#############^^^^#######',
];

const TERRIER = [
  '########################################',
  '########################################',
  '...............BBBBBBBBBB...............',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '...........S................S...........',
  '..........######........######..........',
  '............##............##............',
  '#######.....##............##.....#######',
  '#######..........................#######',
  '........................................',
  '.............##..........##.............',
  '...S................................S...',
  '##########....................##########',
  '##########......P......P......##########',
  '................##====##................',
  '................##....##................',
  '................##....##................',
  '................##....##................',
  '....S...........##^^^^##...........S....',
  '..####.P........########........P.####..',
  '..#######.........#..#.........#######..',
  '..............HH..#..#..HH..............',
  '..........##......#..#......##..........',
  '..........##................##..........',
  '..........##...~~~~~~~~~~...##..........',
  '....S.....##...~~~~~~~~~~...##.....S....',
  'BB####################################BB',
  '########################################',
  '########################################',
];

const SERRE = [
  '########################################',
  '........................................',
  '........................................',
  '............B..............B............',
  '.S..........B..............B..........S.',
  '####........B..............B........####',
  '####........B..............B........####',
  '............B....BBBBBB....B............',
  '........................................',
  '........................................',
  '....S..............................S....',
  '..####..P......................P..####..',
  '......####....................####......',
  '........................................',
  '........................................',
  '...............H........H...............',
  '...........####H........H####...........',
  '...............H........H...............',
  '...............H..SP.S..H...............',
  '...............##########...............',
  '.....#....#....##########....#....#.....',
  '.....#~~S.#..................#.S~~#.....',
  '.....######..................######.....',
  '........................................',
  '........................................',
  '............P..............P............',
  '...........###============###...........',
  '~~.....#...###............###...#.....~~',
  '~~.....#...###............###...#.....~~',
  '~~.....#...###^^^^^^^^^^^^###...#.....~~',
  '####BBB##########################BBB####',
  '########################################',
];

// Boucle de haut en bas : les côtés sont des murs, le haut et le bas communiquent.
const PUITS = [
  '##...............................##',
  '##...............................##',
  '##...S..P.................P..S...##',
  '##########...............##########',
  '######.......................######',
  '##B.............................B##',
  '##B............BBBBB............B##',
  '##B............#####............B##',
  '##B............#####............B##',
  '##B.............................B##',
  '##B.S.........................S.B##',
  '########.......#...#.......########',
  '########.......#...#.......########',
  '##.........S...#...#...S.........##',
  '##........###=========###........##',
  '##........###.........###........##',
  '##...............................##',
  '##>..........^^^^^^^^^..........<##',
  '##>.......###############.......<##',
  '##>.......###############.......<##',
  '##>.............................<##',
  '##.......S...............S.......##',
  '##....P..####.........####..P....##',
  '##...####.................####...##',
  '##...............................##',
  '##...............................##',
  '##............BBBBBBB............##',
  '##...............................##',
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
  | 'crumble'
  | 'mesh';

const TILES: Record<string, Tile> = {
  '#': 'wall',
  '^': 'spike-up',
  v: 'spike-down',
  '<': 'spike-left',
  '>': 'spike-right',
  B: 'bounce',
  '~': 'slow',
  '=': 'crumble',
  H: 'mesh',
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
  // Tuiles qui arrêtent les lapins (murs, pics, rebonds, blocs qui s'effondrent, grillage).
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

// Texte d'une carte (une chaîne par ligne), comme dans ce fichier : l'inverse de parseMap.
export function mapRows(map: GameMap): string[] {
  const chars = Object.fromEntries(Object.entries(TILES).map(([char, tile]) => [tile, char]));
  const rows = map.tiles.map((row) => row.map((tile) => chars[tile] ?? '.'));
  for (const spot of map.spawns) rows[spot.y - 1]![Math.floor(spot.x)] = 'S';
  for (const spot of map.itemSpawns) rows[spot.y - 1]![Math.floor(spot.x)] = 'P';
  return rows.map((row) => row.join(''));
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
