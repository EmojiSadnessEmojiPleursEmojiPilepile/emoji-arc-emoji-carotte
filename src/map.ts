// Cartes de 32 × 18 tuiles. # : mur ; S : point d'apparition d'un lapin ; P : point d'apparition d'un objet.
// S et P marquent la tuile vide où se posent les pieds. La carte boucle de gauche à droite (R-06) ;
// le haut et le bas sont des bordures solides (R-07). Chaque carte a des murs de 1 tuile (MAP-04).
const POTAGER = [
  '################################',
  '................................',
  '................................',
  '...S.P...................P..S...',
  '..#####..................#####..',
  '................................',
  '..............S..S..............',
  '...........##########...........',
  '................................',
  '................................',
  'S...........P......P...........S',
  '###.......#####..#####.......###',
  '................................',
  '................................',
  '................................',
  '................................',
  '.....S...#......P.......#...S...',
  '################################',
];

const CLAPIERS = [
  '################################',
  '................................',
  '......S..................S......',
  '....########........########....',
  '...........#........#...........',
  '...........#...P....#...........',
  '...........##########...........',
  '................................',
  '..S...........................S.',
  '#####....P............P....#####',
  '........######....######........',
  '................................',
  '................................',
  '...S....#..............#....S...',
  '######..#..............#..######',
  '................................',
  '.....S.....P........P.....S.....',
  '################################',
];

const TERRIER = [
  '################################',
  '................................',
  '..S......P..........P.......S...',
  '######..######....######..######',
  '................................',
  '................................',
  '......#..................#......',
  '...S..#.......S..S.......#..S...',
  '##########...######...##########',
  '................................',
  '................................',
  '...........#........#...........',
  '....P......#........#......P....',
  '########...##########...########',
  '................................',
  '................................',
  '...S..........P..........S......',
  '################################',
];

export interface Spawn {
  x: number;
  y: number;
}

export interface GameMap {
  name: { fr: string; en: string };
  width: number;
  height: number;
  solid: boolean[][];
  spawns: Spawn[];
  itemSpawns: Spawn[];
}

export function parseMap(
  rows: readonly string[] = POTAGER,
  name = { fr: 'Le Potager', en: 'The Garden' },
): GameMap {
  const width = rows[0]?.length ?? 0;
  const spawns: Spawn[] = [];
  const itemSpawns: Spawn[] = [];
  const solid = rows.map((row, y) => {
    if (row.length !== width) throw new Error(`Ligne ${y} de la carte : ${row.length} tuiles.`);
    return [...row].map((tile, x) => {
      if (tile === 'S') spawns.push({ x: x + 0.5, y: y + 1 });
      if (tile === 'P') itemSpawns.push({ x: x + 0.5, y: y + 1 });
      return tile === '#';
    });
  });
  return { name, width, height: rows.length, solid, spawns, itemSpawns };
}

// Noms provisoires : MAP-06 laisse les noms et les thèmes à la direction artistique.
export const MAPS: readonly GameMap[] = [
  parseMap(POTAGER, { fr: 'Le Potager', en: 'The Garden' }),
  parseMap(CLAPIERS, { fr: 'Les Clapiers', en: 'The Hutches' }),
  parseMap(TERRIER, { fr: 'Le Terrier', en: 'The Burrow' }),
];

export function wrapX(map: GameMap, x: number): number {
  return ((x % map.width) + map.width) % map.width;
}

// Hors de la carte en hauteur : solide. En largeur : la carte boucle.
export function isSolid(map: GameMap, column: number, row: number): boolean {
  if (row < 0 || row >= map.height) return true;
  return map.solid[row]![wrapX(map, column)] ?? false;
}
