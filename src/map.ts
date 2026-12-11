// Carte de la première version : 32 × 18 tuiles. # : mur ; S : point d'apparition (pieds du lapin).
// La carte boucle de gauche à droite (R-06) ; le haut et le bas sont des bordures solides (R-07).
const ROWS = [
  '################################',
  '................................',
  '................................',
  '...S........................S...',
  '..#####..................#####..',
  '................................',
  '..............S..S..............',
  '...........##########...........',
  '................................',
  '................................',
  'S..............................S',
  '###.......#####..#####.......###',
  '................................',
  '................................',
  '................................',
  '................................',
  '.....S...#..............#...S...',
  '################################',
];

export interface Spawn {
  x: number;
  y: number;
}

export interface GameMap {
  width: number;
  height: number;
  solid: boolean[][];
  spawns: Spawn[];
}

export function parseMap(rows: readonly string[] = ROWS): GameMap {
  const width = rows[0]?.length ?? 0;
  const spawns: Spawn[] = [];
  const solid = rows.map((row, y) => {
    if (row.length !== width) throw new Error(`Ligne ${y} de la carte : ${row.length} tuiles.`);
    return [...row].map((tile, x) => {
      if (tile === 'S') spawns.push({ x: x + 0.5, y: y + 1 });
      return tile === '#';
    });
  });
  return { width, height: rows.length, solid, spawns };
}

export function wrapX(map: GameMap, x: number): number {
  return ((x % map.width) + map.width) % map.width;
}

// Hors de la carte en hauteur : solide. En largeur : la carte boucle.
export function isSolid(map: GameMap, column: number, row: number): boolean {
  if (row < 0 || row >= map.height) return true;
  return map.solid[row]![wrapX(map, column)] ?? false;
}
