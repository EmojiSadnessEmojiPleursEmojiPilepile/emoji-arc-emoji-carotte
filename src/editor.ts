import { CONFIG } from './config.ts';
import { mapRows, parseMap, type GameMap } from './map.ts';

// Éditeur de cartes : chaque joueur déplace un curseur librement et pose le bloc choisi.
// Blocs, dans l'ordre de la croix ◀ ▶ (mêmes caractères que map.ts).
export const BLOCKS = ['#', '^', 'v', '<', '>', 'B', '~', '=', 'H', 'S', 'P'] as const;
export type Block = (typeof BLOCKS)[number];

// Au moins deux points d'apparition : une manche se joue à deux.
export const MIN_SPAWNS = 2;

export interface EditorCursor {
  x: number;
  y: number;
  // Direction du joystick, de -1 à 1 sur chaque axe.
  move: [number, number];
  block: number;
  // Bouton tenu : le curseur peint ou efface en se déplaçant.
  painting: 'place' | 'erase' | null;
}

export type EditorProblem = 'spawns' | 'items';

export class Editor {
  readonly source: GameMap;
  readonly rows: string[][];
  readonly cursors = new Map<string, EditorCursor>();
  // Change à chaque modification : le rendu sait quand refaire l'image de la carte.
  version = 0;
  #map: GameMap | null = null;

  constructor(source: GameMap) {
    this.source = source;
    this.rows = mapRows(source).map((row) => [...row]);
  }

  get width(): number {
    return this.source.width;
  }

  get height(): number {
    return this.source.height;
  }

  join(playerId: string): void {
    if (this.cursors.has(playerId)) return;
    // Les curseurs partent du centre, un peu décalés pour ne pas se cacher.
    const offset = this.cursors.size - 1.5;
    this.cursors.set(playerId, {
      x: this.width / 2 + offset,
      y: this.height / 2,
      move: [0, 0],
      block: 0,
      painting: null,
    });
  }

  leave(playerId: string): void {
    this.cursors.delete(playerId);
  }

  cursorOf(playerId: string): EditorCursor {
    this.join(playerId);
    return this.cursors.get(playerId)!;
  }

  blockOf(playerId: string): Block {
    return BLOCKS[this.cursorOf(playerId).block]!;
  }

  steer(playerId: string, x: number, y: number): void {
    const clamp = (value: number) => Math.max(-1, Math.min(1, value));
    this.cursorOf(playerId).move = [clamp(x), clamp(y)];
  }

  cycle(playerId: string, delta: number): void {
    const cursor = this.cursorOf(playerId);
    cursor.block = (cursor.block + delta + BLOCKS.length) % BLOCKS.length;
  }

  // Pose (ou efface) sur la case du curseur ; tenir le bouton continue en se déplaçant.
  paint(playerId: string, mode: 'place' | 'erase' | null): void {
    const cursor = this.cursorOf(playerId);
    cursor.painting = mode;
    if (mode) this.#apply(cursor);
  }

  update(dt: number): void {
    for (const cursor of this.cursors.values()) {
      const [mx, my] = cursor.move;
      if (mx === 0 && my === 0) continue;
      const cellBefore = this.#cell(cursor);
      cursor.x = Math.max(
        0,
        Math.min(this.width - 0.01, cursor.x + mx * CONFIG.editorCursorSpeed * dt),
      );
      cursor.y = Math.max(
        0,
        Math.min(this.height - 0.01, cursor.y + my * CONFIG.editorCursorSpeed * dt),
      );
      if (cursor.painting && this.#cell(cursor) !== cellBefore) this.#apply(cursor);
    }
  }

  // Carte jouable tirée des modifications (gardée tant que rien ne change).
  toMap(): GameMap {
    this.#map ??= parseMap(
      this.rows.map((row) => row.join('')),
      { fr: `${this.source.name.fr} (modifiée)`, en: `${this.source.name.en} (edited)` },
      this.source.wrap,
      this.source.theme,
    );
    return this.#map;
  }

  // Ce qui empêche de tester la carte.
  problems(): EditorProblem[] {
    const map = this.toMap();
    const problems: EditorProblem[] = [];
    if (map.spawns.length < MIN_SPAWNS) problems.push('spawns');
    if (map.itemSpawns.length === 0) problems.push('items');
    return problems;
  }

  #cell(cursor: EditorCursor): number {
    return Math.floor(cursor.y) * this.width + Math.floor(cursor.x);
  }

  #apply(cursor: EditorCursor): void {
    const row = this.rows[Math.floor(cursor.y)];
    const x = Math.floor(cursor.x);
    if (!row || x < 0 || x >= row.length) return;
    const char = cursor.painting === 'erase' ? '.' : BLOCKS[cursor.block]!;
    if (row[x] === char) return;
    row[x] = char;
    this.version += 1;
    this.#map = null;
  }
}
