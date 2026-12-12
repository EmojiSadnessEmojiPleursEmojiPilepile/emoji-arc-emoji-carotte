import { DASH_BUTTON, JUMP_BUTTON, MOVE_STICK, SHOOT_PAD } from './gestures.ts';
import { HAT_NAMES } from './hats.ts';
import type { Lobby } from './lobby.ts';
import type { Match } from './match.ts';
import { TEXT, powerName, type Locale } from './text.ts';

// Manettes déclaratives (ADR-0018 de la plateforme). Les libellés sont donnés dans les deux langues :
// la manette choisit la sienne. Une seule grille, en paysage : la plateforme verrouille l'orientation.
export const STATUS = 'quiver';
export const NAV_PAD = 'nav';
export const CONFIRM_BUTTON = 'confirm';
export const AIM_PAD = 'aim';
export const TRAP_BUTTON = 'trap';
export const VOTE_PREFIX = 'vote-';
export const BLOCK_PAD = 'block';
export const PLACE_BUTTON = 'place';
export const ERASE_BUTTON = 'erase';
export const TEST_BUTTON = 'test';
export const QUIT_BUTTON = 'quit';
export const BACK_TO_EDITOR_BUTTON = 'back-to-editor';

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
  };
}

// Éditeur de cartes : joystick pour bouger, ◀ ▶ pour le bloc, « Poser » et « Effacer ».
// L'hôte a aussi « Tester » et « Quitter ».
export function editorLayout(isHost: boolean) {
  const hostButtons = isHost
    ? [
        { id: TEST_BUTTON, kind: 'button' as const, label: both('testLabel') },
        { id: QUIT_BUTTON, kind: 'button' as const, label: both('quitLabel') },
      ]
    : [];
  // Pas de statut : le bloc choisi est écrit sur la télé, près du curseur.
  return {
    id: isHost ? 'editor-host' : 'editor',
    components: [
      ...hostButtons,
      { id: MOVE_STICK, kind: 'joystick' as const, label: both('moveLabel') },
      {
        id: BLOCK_PAD,
        kind: 'dpad' as const,
        axes: 'horizontal' as const,
        label: both('blockLabel'),
      },
      { id: PLACE_BUTTON, kind: 'button' as const, label: both('placeLabel') },
      { id: ERASE_BUTTON, kind: 'button' as const, label: both('eraseLabel') },
    ],
    landscape: {
      columns: 4,
      rows: 3,
      positions: {
        ...(isHost
          ? { [TEST_BUTTON]: { x: 0, y: 0, w: 1, h: 1 }, [QUIT_BUTTON]: { x: 1, y: 0, w: 1, h: 1 } }
          : {}),
        [MOVE_STICK]: isHost ? { x: 0, y: 1, w: 2, h: 2 } : { x: 0, y: 0, w: 2, h: 3 },
        [BLOCK_PAD]: { x: 2, y: 0, w: 2, h: 1 },
        [PLACE_BUTTON]: { x: 2, y: 1, w: 1, h: 2 },
        [ERASE_BUTTON]: { x: 3, y: 1, w: 1, h: 2 },
      },
    },
  };
}

// Partie de test, hôte éliminé : un bouton à côté du statut ramène à l'éditeur.
export function withBackToEditor<T extends ReturnType<typeof ghostLayout>>(layout: T): T {
  const shrink = (box: Box | undefined, columns: number) =>
    box ? { ...box, w: box.w - Math.max(1, Math.floor(columns / 4)) } : box;
  const button = (columns: number, box: Box | undefined) => {
    const w = Math.max(1, Math.floor(columns / 4));
    return { x: (box?.x ?? 0) + (box?.w ?? columns) - w, y: box?.y ?? 0, w, h: 1 };
  };
  const landscape = layout.landscape.positions as Record<string, Box>;
  return {
    ...layout,
    id: `${layout.id}-test`,
    components: [
      ...layout.components,
      { id: BACK_TO_EDITOR_BUTTON, kind: 'button' as const, label: both('backToEditorLabel') },
    ],
    landscape: {
      ...layout.landscape,
      positions: {
        ...landscape,
        [STATUS]: shrink(landscape[STATUS], layout.landscape.columns),
        [BACK_TO_EDITOR_BUTTON]: button(layout.landscape.columns, landscape[STATUS]),
      },
    },
  };
}

// En jeu : le joystick sous le pouce gauche, la zone de tir, « Sauter » et « Dash » sous le pouce droit.
// Pas de statut : flèches, power-ups et points sont sur la télé, en bas de l'écran.
// testing : partie de test de l'éditeur, l'hôte a un bouton de retour au-dessus du joystick.
export function arenaLayout(testing = false) {
  return {
    id: testing ? 'arena-test' : 'arena',
    components: [
      ...(testing
        ? [
            {
              id: BACK_TO_EDITOR_BUTTON,
              kind: 'button' as const,
              label: both('backToEditorLabel'),
            },
          ]
        : []),
      { id: MOVE_STICK, kind: 'joystick' as const, label: both('moveLabel') },
      { id: SHOOT_PAD, kind: 'touchpad' as const, label: both('shootLabel') },
      { id: JUMP_BUTTON, kind: 'button' as const, label: both('jumpLabel') },
      { id: DASH_BUTTON, kind: 'button' as const, label: both('dashLabel') },
    ],
    landscape: {
      columns: 4,
      rows: 3,
      positions: {
        ...(testing ? { [BACK_TO_EDITOR_BUTTON]: { x: 0, y: 0, w: 2, h: 1 } } : {}),
        [MOVE_STICK]: testing ? { x: 0, y: 1, w: 2, h: 2 } : { x: 0, y: 0, w: 2, h: 3 },
        [SHOOT_PAD]: { x: 2, y: 0, w: 2, h: 2 },
        [JUMP_BUTTON]: { x: 2, y: 2, w: 1, h: 1 },
        [DASH_BUTTON]: { x: 3, y: 2, w: 1, h: 1 },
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
  const voteColumn = ghostTraps ? 2 : 0;
  votes.forEach((_, index) => {
    landscape[`${VOTE_PREFIX}${index}`] = { x: voteColumn, y: 1 + index, w: 4 - voteColumn, h: 1 };
  });
  if (ghostTraps) {
    const width = votes.length > 0 ? 2 : 4;
    landscape[AIM_PAD] = { x: 0, y: 1, w: width, h: 2 };
    landscape[TRAP_BUTTON] = { x: 0, y: 3, w: width, h: 1 };
  }
  return {
    id: `ghost-${match.voteRound}`,
    components,
    landscape: { columns: 4, rows: 4, positions: landscape },
  };
}

export function lobbyStatus(lobby: Lobby, playerId: string, isHost: boolean, locale: Locale) {
  const text = TEXT[locale];
  const hat = HAT_NAMES[lobby.hatOf(playerId)]?.[locale] ?? '?';
  if (isHost) return text.hostHint(hat);
  return lobby.ready.has(playerId) ? text.readyWith(hat) : text.hatChoice(hat);
}

export function ghostStatus(match: Match, playerId: string, locale: Locale): string {
  const ghost = match.ghosts.get(playerId);
  if (!ghost) return TEXT[locale].eliminated;
  const voted = ghost.vote === null ? undefined : match.voteOptions[ghost.vote];
  const vote = match.rules.ghostVotes && voted ? powerName(voted, locale) : null;
  const trap = match.rules.ghostTraps ? Math.ceil(ghost.cooldown) : null;
  return TEXT[locale].ghostStatus(vote, trap);
}
