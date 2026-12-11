import { CONFIG } from './config.ts';
import { JUMP_BUTTON, MOVE_STICK, SHOOT_PAD } from './gestures.ts';
import type { Match } from './match.ts';
import { TEXT, type Locale } from './text.ts';

export const STATUS = 'quiver';

const both = (key: 'statusLabel' | 'moveLabel' | 'jumpLabel' | 'shootLabel') => ({
  fr: TEXT.fr[key],
  en: TEXT.en[key],
});

// Manette déclarative (ADR-0018 de la plateforme) : le joystick sous le pouce gauche,
// la zone de tir et le bouton saut sous le pouce droit.
// Les libellés sont donnés dans les deux langues : la manette choisit la sienne.
export function arenaLayout() {
  return {
    id: 'arena',
    components: [
      { id: STATUS, kind: 'status' as const, label: both('statusLabel') },
      { id: MOVE_STICK, kind: 'joystick' as const, label: both('moveLabel') },
      { id: JUMP_BUTTON, kind: 'button' as const, label: both('jumpLabel') },
      { id: SHOOT_PAD, kind: 'touchpad' as const, label: both('shootLabel') },
    ],
    landscape: {
      columns: 4,
      rows: 4,
      positions: {
        [STATUS]: { x: 0, y: 0, w: 4, h: 1 },
        [MOVE_STICK]: { x: 0, y: 1, w: 2, h: 3 },
        [SHOOT_PAD]: { x: 2, y: 1, w: 2, h: 2 },
        [JUMP_BUTTON]: { x: 2, y: 3, w: 2, h: 1 },
      },
    },
    portrait: {
      columns: 2,
      rows: 4,
      positions: {
        [STATUS]: { x: 0, y: 0, w: 2, h: 1 },
        [SHOOT_PAD]: { x: 0, y: 1, w: 2, h: 2 },
        [MOVE_STICK]: { x: 0, y: 3, w: 1, h: 1 },
        [JUMP_BUTTON]: { x: 1, y: 3, w: 1, h: 1 },
      },
    },
  };
}

// Texte du carquois sur le téléphone : nombre de flèches, avec un texte et pas seulement une icône (C-10).
export function statusText(match: Match, playerId: string, locale: Locale, emptyUntil = 0): string {
  const text = TEXT[locale];
  const bunny = match.world.bunnies.get(playerId);
  if (!bunny) return text.waiting;
  if (!bunny.alive) return text.eliminated;
  if (match.phase === 'intro') return text.getReady;
  if (bunny.arrows === 0 && emptyUntil > performance.now()) return text.emptyQuiver;
  return text.arrows(bunny.arrows, CONFIG.maxArrows);
}
