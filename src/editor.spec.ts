import { describe, expect, it } from 'vitest';
import { CONFIG } from './config.ts';
import { BLOCKS, Editor } from './editor.ts';
import { MAPS, mapRows, parseMap } from './map.ts';

const empty = parseMap([
  '##########',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '##########',
]);

function editorAt(x: number, y: number) {
  const editor = new Editor(empty);
  Object.assign(editor.cursorOf('a'), { x, y });
  return editor;
}

describe('éditeur de cartes', () => {
  it('le texte d’une carte redonne la même carte', () => {
    for (const map of MAPS) {
      const again = parseMap(mapRows(map), map.name, map.wrap, map.theme);
      expect(again.tiles).toEqual(map.tiles);
      expect(again.spawns).toEqual(map.spawns);
      expect(again.itemSpawns).toEqual(map.itemSpawns);
    }
  });

  it('le curseur se déplace librement au joystick, sans sortir de la carte', () => {
    const editor = editorAt(5, 4);
    editor.steer('a', 1, -1);
    editor.update(0.1);
    const cursor = editor.cursorOf('a');
    expect(cursor.x).toBeCloseTo(5 + CONFIG.editorCursorSpeed * 0.1);
    expect(cursor.y).toBeCloseTo(4 - CONFIG.editorCursorSpeed * 0.1);
    editor.update(10);
    expect(cursor.x).toBeLessThan(empty.width);
    expect(cursor.y).toBeGreaterThanOrEqual(0);
  });

  it('pose le bloc choisi sur la case du curseur, puis l’efface', () => {
    const editor = editorAt(3.7, 4.2);
    editor.cycle('a', BLOCKS.indexOf('B'));
    editor.paint('a', 'place');
    expect(editor.toMap().tiles[4]![3]).toBe('bounce');
    editor.paint('a', 'erase');
    expect(editor.toMap().tiles[4]![3]).toBe('empty');
  });

  it('peint en se déplaçant tant que le bouton est tenu', () => {
    const editor = editorAt(1.5, 5.5);
    editor.paint('a', 'place');
    editor.steer('a', 1, 0);
    for (let i = 0; i < 30; i += 1) editor.update(1 / 60);
    editor.paint('a', null);
    editor.update(0.2);
    const row = editor.toMap().tiles[5]!;
    expect(row.slice(1, 6).every((tile) => tile === 'wall')).toBe(true);
    expect(row[9]).toBe('empty');
  });

  it('demande deux points d’apparition et un point d’objet avant de tester', () => {
    const editor = editorAt(2.5, 6.5);
    expect(editor.problems()).toEqual(['spawns', 'items']);
    editor.cycle('a', BLOCKS.indexOf('S'));
    editor.paint('a', 'place');
    Object.assign(editor.cursorOf('a'), { x: 7.5 });
    editor.paint('a', 'place');
    editor.cycle('a', 1);
    Object.assign(editor.cursorOf('a'), { x: 5.5 });
    editor.paint('a', 'place');
    expect(editor.problems()).toEqual([]);
    expect(editor.toMap().spawns).toHaveLength(2);
  });
});
