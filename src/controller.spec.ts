import { describe, expect, it } from 'vitest';
import {
  BACK_TO_EDITOR_BUTTON,
  ERASE_BUTTON,
  PLACE_BUTTON,
  QUIT_BUTTON,
  STATUS,
  TEST_BUTTON,
  arenaLayout,
  editorLayout,
  ghostLayout,
  lobbyLayout,
  withBackToEditor,
} from './controller.ts';
import { MOVE_STICK } from './gestures.ts';
import { Match } from './match.ts';
import { defaultRules } from './settings.ts';

type Box = { x: number; y: number; w: number; h: number };
type AnyLayout = {
  id: string;
  components: readonly { id: string }[];
  landscape: { columns: number; rows: number; positions: Record<string, Box> };
};

// Chaque composant est dans la grille, sans recouvrir un autre.
function expectFits(layout: AnyLayout) {
  const { landscape: grid } = layout;
  const used = new Set<string>();
  for (const { id } of layout.components) {
    const box = grid.positions[id]!;
    expect(box, id).toBeDefined();
    expect(box.x + box.w, id).toBeLessThanOrEqual(grid.columns);
    expect(box.y + box.h, id).toBeLessThanOrEqual(grid.rows);
    for (let x = box.x; x < box.x + box.w; x += 1) {
      for (let y = box.y; y < box.y + box.h; y += 1) {
        expect(used.has(`${x},${y}`), id).toBe(false);
        used.add(`${x},${y}`);
      }
    }
  }
}

const match = () =>
  new Match(
    ['a', 'b'].map((id, hat) => ({ id, name: id, color: 0, hat, connected: true })),
    { ...defaultRules(), ghostVotes: true, ghostTraps: true },
  );

const layouts = (): AnyLayout[] => [
  lobbyLayout(),
  editorLayout(false),
  editorLayout(true),
  arenaLayout(),
  arenaLayout(true),
  ghostLayout(match()),
  withBackToEditor(ghostLayout(match())),
];

const ids = (layout: AnyLayout) => layout.components.map((component) => component.id);

describe('manettes', () => {
  it('placent chaque composant dans la grille, sans recouvrement', () => {
    for (const layout of layouts()) expectFits(layout);
  });

  it('sont en paysage seulement : la plateforme verrouille l’orientation', () => {
    for (const layout of layouts()) expect(layout).not.toHaveProperty('portrait');
  });

  it('n’ont pas de bandeau de texte en partie ni dans l’éditeur', () => {
    for (const layout of [arenaLayout(), arenaLayout(true), editorLayout(true)]) {
      expect(ids(layout)).not.toContain(STATUS);
      expect(layout.landscape.rows).toBe(3);
    }
  });

  it('mettent « Poser » et « Effacer » côte à côte, « Tester » et « Quitter » au-dessus du joystick', () => {
    const { positions } = editorLayout(true).landscape;
    expect(positions[PLACE_BUTTON]!.y).toBe(positions[ERASE_BUTTON]!.y);
    expect(positions[TEST_BUTTON]!.y).toBe(positions[QUIT_BUTTON]!.y);
    expect(positions[TEST_BUTTON]!.y).toBeLessThan(positions[MOVE_STICK]!.y);
    expect(editorLayout(false).landscape.positions[MOVE_STICK]!.h).toBe(3);
  });

  it("ajoutent à l'hôte un bouton de retour à l'éditeur pendant une partie de test", () => {
    expect(ids(arenaLayout(true))).toContain(BACK_TO_EDITOR_BUTTON);
    expect(ids(arenaLayout())).not.toContain(BACK_TO_EDITOR_BUTTON);
    const ghost = withBackToEditor(ghostLayout(match()));
    expect(ids(ghost)).toContain(BACK_TO_EDITOR_BUTTON);
    expect(ghost.landscape.positions[STATUS]!.w).toBe(3);
  });
});
