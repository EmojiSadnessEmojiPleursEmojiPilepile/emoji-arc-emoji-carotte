import { CONFIG } from './config.ts';
import { DASH_BUTTON, JUMP_BUTTON, MOVE_STICK, SHOOT_PAD } from './gestures.ts';
import { HAT_NAMES } from './hats.ts';
import type { Lobby } from './lobby.ts';
import type { Match } from './match.ts';
import { ARROW_POWERS } from './powerups.ts';
import { TEXT, powerName, type Locale } from './text.ts';

// Manettes déclaratives (ADR-0018 de la plateforme). Les libellés sont donnés dans les deux langues :
// la manette choisit la sienne.
export const STATUS = 'quiver';
export const NAV_PAD = 'nav';
export const CONFIRM_BUTTON = 'confirm';
export const AIM_PAD = 'aim';
export const TRAP_BUTTON = 'trap';
export const VOTE_PREFIX = 'vote-';
// Le texte d'un composant « status » a 200 caractères au plus.
const STATUS_MAX_LENGTH = 200;

type TextKey = {
  [K in keyof (typeof TEXT)['fr']]: (typeof TEXT)['fr'][K] extends string ? K : never;
}[keyof (typeof TEXT)['fr']];

const both = (key: TextKey) => ({ fr: TEXT.fr[key], en: TEXT.en[key] });

type Box = { x: number; y: number; w: number; h: number };

// Avant la partie : la croix choisit, le bouton valide (lobby.ts).
export function lobbyLayout() {
  return {
    id: 'lobby',
    components: [
      { id: STATUS, kind: 'status' as const, label: both('lobbyStatusLabel') },
      { id: NAV_PAD, kind: 'dpad' as const, axes: 'both' as const, label: both('navLabel') },
      { id: CONFIRM_BUTTON, kind: 'button' as const, label: both('confirmLabel') },
    ],
    landscape: {
      columns: 4,
      rows: 4,
      positions: {
        [STATUS]: { x: 0, y: 0, w: 4, h: 1 },
        [NAV_PAD]: { x: 0, y: 1, w: 2, h: 3 },
        [CONFIRM_BUTTON]: { x: 2, y: 1, w: 2, h: 3 },
      },
    },
    portrait: {
      columns: 2,
      rows: 4,
      positions: {
        [STATUS]: { x: 0, y: 0, w: 2, h: 1 },
        [NAV_PAD]: { x: 0, y: 1, w: 2, h: 2 },
        [CONFIRM_BUTTON]: { x: 0, y: 3, w: 2, h: 1 },
      },
    },
  };
}

// En jeu : le joystick sous le pouce gauche, la zone de tir, « Sauter » et « Dash » sous le pouce droit.
export function arenaLayout() {
  return {
    id: 'arena',
    components: [
      { id: STATUS, kind: 'status' as const, label: both('statusLabel') },
      { id: MOVE_STICK, kind: 'joystick' as const, label: both('moveLabel') },
      { id: JUMP_BUTTON, kind: 'button' as const, label: both('jumpLabel') },
      { id: DASH_BUTTON, kind: 'button' as const, label: both('dashLabel') },
      { id: SHOOT_PAD, kind: 'touchpad' as const, label: both('shootLabel') },
    ],
    landscape: {
      columns: 4,
      rows: 4,
      positions: {
        [STATUS]: { x: 0, y: 0, w: 4, h: 1 },
        [MOVE_STICK]: { x: 0, y: 1, w: 2, h: 3 },
        [SHOOT_PAD]: { x: 2, y: 1, w: 2, h: 2 },
        [JUMP_BUTTON]: { x: 2, y: 3, w: 1, h: 1 },
        [DASH_BUTTON]: { x: 3, y: 3, w: 1, h: 1 },
      },
    },
    portrait: {
      columns: 2,
      rows: 5,
      positions: {
        [STATUS]: { x: 0, y: 0, w: 2, h: 1 },
        [SHOOT_PAD]: { x: 0, y: 1, w: 2, h: 2 },
        [MOVE_STICK]: { x: 0, y: 3, w: 1, h: 2 },
        [JUMP_BUTTON]: { x: 1, y: 3, w: 1, h: 1 },
        [DASH_BUTTON]: { x: 1, y: 4, w: 1, h: 1 },
      },
    },
  };
}

// Lapin éliminé (D-01) : un bouton par power-up proposé au vote, une croix et un bouton pour le piège.
// L'id change à chaque nouveau vote : la console renvoie alors la manette avec les nouveaux libellés.
export function ghostLayout(match: Match) {
  const { ghostVotes, ghostTraps } = match.rules;
  const votes = ghostVotes ? match.voteOptions : [];
  const components = [
    { id: STATUS, kind: 'status' as const, label: both('ghostLabel') },
    ...votes.map((power, index) => ({
      id: `${VOTE_PREFIX}${index}`,
      kind: 'button' as const,
      label: {
        fr: TEXT.fr.voteLabel(powerName(power, 'fr')),
        en: TEXT.en.voteLabel(powerName(power, 'en')),
      },
    })),
    ...(ghostTraps
      ? [
          {
            id: AIM_PAD,
            kind: 'dpad' as const,
            axes: 'horizontal' as const,
            label: both('aimLabel'),
          },
          { id: TRAP_BUTTON, kind: 'button' as const, label: both('trapLabel') },
        ]
      : []),
  ];
  const landscape: Record<string, Box> = { [STATUS]: { x: 0, y: 0, w: 4, h: 1 } };
  const portrait: Record<string, Box> = { [STATUS]: { x: 0, y: 0, w: 2, h: 1 } };
  const voteColumn = ghostTraps ? 2 : 0;
  votes.forEach((_, index) => {
    landscape[`${VOTE_PREFIX}${index}`] = { x: voteColumn, y: 1 + index, w: 4 - voteColumn, h: 1 };
    portrait[`${VOTE_PREFIX}${index}`] = { x: 0, y: 1 + index, w: 2, h: 1 };
  });
  if (ghostTraps) {
    const width = votes.length > 0 ? 2 : 4;
    landscape[AIM_PAD] = { x: 0, y: 1, w: width, h: 2 };
    landscape[TRAP_BUTTON] = { x: 0, y: 3, w: width, h: 1 };
    portrait[AIM_PAD] = { x: 0, y: 1 + votes.length, w: 2, h: 1 };
    portrait[TRAP_BUTTON] = { x: 0, y: 2 + votes.length, w: 2, h: 1 };
  }
  return {
    id: `ghost-${match.voteRound}`,
    components,
    landscape: { columns: 4, rows: 4, positions: landscape },
    portrait: { columns: 2, rows: 3 + votes.length, positions: portrait },
  };
}

export function lobbyStatus(lobby: Lobby, playerId: string, isHost: boolean, locale: Locale) {
  const text = TEXT[locale];
  const hat = HAT_NAMES[lobby.hatOf(playerId)]?.[locale] ?? '?';
  if (isHost) return text.hostHint(hat);
  return lobby.ready.has(playerId) ? text.readyWith(hat) : text.hatChoice(hat);
}

// Carquois, power-ups et debuffs actifs, avec un texte et pas seulement une icône (C-10, P-09).
export function arenaStatus(match: Match, playerId: string, locale: Locale, emptyUntil = 0) {
  const text = TEXT[locale];
  const bunny = match.world.bunnies.get(playerId);
  if (!bunny) return text.waiting;
  if (!bunny.alive) return text.eliminated;
  if (match.phase === 'intro') return text.getReady;
  if (bunny.arrows === 0 && bunny.timers.infinite <= 0 && emptyUntil > performance.now()) {
    return text.emptyQuiver;
  }
  const seconds = (value: number) => text.seconds(Math.ceil(value));
  const parts = [text.arrows(bunny.arrows, Math.max(CONFIG.maxArrows, match.rules.startArrows))];
  if (bunny.timers.infinite > 0) {
    parts.push(`${powerName('infinite', locale)} ${seconds(bunny.timers.infinite)}`);
  }
  if (bunny.shield) parts.push(powerName('shield', locale));
  for (const power of ARROW_POWERS) {
    const shots = bunny.arrowPowers[power];
    if (shots) parts.push(`${powerName(power, locale)} ${text.shots(shots)}`);
  }
  if (bunny.ghostDash) parts.push(powerName('ghost-dash', locale));
  if (bunny.timers.dizzy > 0)
    parts.push(`${powerName('dizzy', locale)} ${seconds(bunny.timers.dizzy)}`);
  if (bunny.timers.reverseShot > 0) {
    parts.push(`${powerName('reverse-shot', locale)} ${seconds(bunny.timers.reverseShot)}`);
  }
  if (bunny.timers.slow > 0)
    parts.push(`${powerName('slow', locale)} ${seconds(bunny.timers.slow)}`);
  return parts.join(' · ').slice(0, STATUS_MAX_LENGTH);
}

export function ghostStatus(match: Match, playerId: string, locale: Locale): string {
  const ghost = match.ghosts.get(playerId);
  if (!ghost) return TEXT[locale].eliminated;
  const voted = ghost.vote === null ? undefined : match.voteOptions[ghost.vote];
  const vote = match.rules.ghostVotes && voted ? powerName(voted, locale) : null;
  const trap = match.rules.ghostTraps ? Math.ceil(ghost.cooldown) : null;
  return TEXT[locale].ghostStatus(vote, trap);
}
