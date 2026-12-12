import { CONFIG } from './config.ts';
import { DIRECTION_COUNT, type Direction, type Intent } from './world.ts';

// Contrôles de la manette :
// - joystick « move » : courir à gauche ou à droite ;
// - bouton « jump » : sauter, puis double saut en l'air ;
// - bouton « dash » : dash dans la direction du regard ;
// - zone tactile « shoot » : glisser = tir dans une des 16 directions ; toucher sans glisser = tir devant soi.
// Un tir part dès que le doigt dépasse le seuil (C-08), puis la référence revient au doigt (C-06).
// Avec l'option d'accessibilité, la plateforme remplace la zone par 8 boutons qui envoient « swipe ».

export const MOVE_STICK = 'move';
export const JUMP_BUTTON = 'jump';
export const DASH_BUTTON = 'dash';
export const SHOOT_PAD = 'shoot';

export interface PadInput {
  c: string;
  k: string;
  d?: unknown;
}

function point(value: unknown): [number, number] | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const [x, y] = value as unknown[];
  return typeof x === 'number' && typeof y === 'number' ? [x, y] : null;
}

// Secteur de 22,5° le plus proche (C-07). L'axe y de la zone tactile va vers le bas, comme le jeu.
export function directionOf(dx: number, dy: number): Direction {
  const sector = Math.round(Math.atan2(dy, dx) / ((Math.PI * 2) / DIRECTION_COUNT));
  return (((sector % DIRECTION_COUNT) + DIRECTION_COUNT) % DIRECTION_COUNT) as Direction;
}

// Les 8 boutons de l'option d'accessibilité gardent les directions principales.
const SWIPE_DIRECTIONS: Record<string, Direction> = {
  right: 0,
  'down-right': 2,
  down: 4,
  'down-left': 6,
  left: 8,
  'up-left': 10,
  up: 12,
  'up-right': 14,
};

// Délai entre la fin d'un glissement du doigt et le « swipe » que la manette envoie ensuite.
const SWIPE_AFTER_END_MS = 300;

// Suit les entrées d'un joueur et remplit son intention du prochain pas.
export class GestureReader {
  #held: -1 | 0 | 1 = 0;
  #active = false;
  #ref: [number, number] | null = null;
  #gestured = false;
  #endedAt = 0;

  read(input: PadInput, intent: Intent, now = performance.now()): void {
    if (input.c === MOVE_STICK) this.#readStick(input);
    else if (input.c === JUMP_BUTTON && input.k === 'down') intent.jump = true;
    else if (input.c === DASH_BUTTON && input.k === 'down') intent.dash = true;
    else if (input.c === SHOOT_PAD) this.#readShoot(input, intent, now);
    intent.move = this.#held;
  }

  reset(): void {
    this.#held = 0;
    this.#active = false;
    this.#ref = null;
    this.#gestured = false;
  }

  #readStick({ k, d }: PadInput): void {
    const at = point(d);
    if (k === 'move' && at) {
      const [x] = at;
      this.#held = x <= -CONFIG.stickDeadZone ? -1 : x >= CONFIG.stickDeadZone ? 1 : 0;
    } else if (k === 'release') {
      this.#held = 0;
    }
  }

  #readShoot({ k, d }: PadInput, intent: Intent, now: number): void {
    const at = point(d);
    if (k === 'start' && at) {
      this.#active = true;
      this.#ref = at;
      this.#gestured = false;
    } else if (k === 'move' && at && this.#active && this.#ref) {
      const dx = at[0] - this.#ref[0];
      const dy = at[1] - this.#ref[1];
      if (Math.hypot(dx, dy) >= CONFIG.gestureThreshold) {
        intent.shoot = directionOf(dx, dy);
        this.#ref = at;
        this.#gestured = true;
      }
    } else if (k === 'end') {
      if (this.#active && !this.#gestured) intent.shoot = 'facing';
      this.#active = false;
      this.#ref = null;
      this.#endedAt = now;
    } else if (k === 'swipe' && typeof d === 'string') {
      // Le glissement du doigt a déjà tiré : le « swipe » qui le suit ne compte pas.
      const counted = this.#gestured && now - this.#endedAt < SWIPE_AFTER_END_MS;
      this.#gestured = false;
      const direction = SWIPE_DIRECTIONS[d];
      if (!counted && direction !== undefined) intent.shoot = direction;
    }
  }
}
