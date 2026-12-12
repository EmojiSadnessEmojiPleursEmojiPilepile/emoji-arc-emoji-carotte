import { connect, type Sdk } from '/sdk/v1/sdk-screen.js';
import { preloadBitmaps } from './art/bitmaps.ts';
import { CONFIG } from './config.ts';
import {
  AIM_PAD,
  BLOCK_PAD,
  CONFIRM_BUTTON,
  ERASE_BUTTON,
  NAV_PAD,
  PLACE_BUTTON,
  QUIT_BUTTON,
  BACK_TO_EDITOR_BUTTON,
  withBackToEditor,
  TEST_BUTTON,
  STATUS,
  TRAP_BUTTON,
  VOTE_PREFIX,
  arenaLayout,
  editorLayout,
  ghostLayout,
  ghostStatus,
  lobbyLayout,
  lobbyStatus,
} from './controller.ts';
import { Editor } from './editor.ts';
import { DASH_BUTTON, GestureReader, MOVE_STICK, type PadInput } from './gestures.ts';
import { HAT_NAMES } from './hats.ts';
import { Lobby, type LobbyAction } from './lobby.ts';
import { MAPS, type GameMap } from './map.ts';
import { Match, type MatchEvent, type MatchPlayer } from './match.ts';
import { isDebuff } from './powerups.ts';
import { renderEditor, renderLobby, renderMatch, type Caption } from './render.ts';
import { rulesOf, valueOf } from './settings.ts';
import { TEXT, powerName, type Locale } from './text.ts';

type PublicPlayer = ReturnType<Sdk['players']['list']>[number];
type Layout = Parameters<Sdk['controllers']['set']>[0];

const TEXT_SCALES = { normal: 1, large: 1.3, 'x-large': 1.6 } as const;
const EMPTY_QUIVER_MS = 1500;
const CAPTION_MS = 3000;
const MAX_CAPTIONS = 4;
const HAPTICS = {
  pickup: [30],
  death: [400],
  emptyQuiver: [20, 40, 20],
  power: [40, 60, 40],
  debuff: [80, 50, 80, 50, 80],
  shieldBroken: [250],
};
const LOBBY_ACTIONS: readonly string[] = ['up', 'down', 'left', 'right'];

preloadBitmaps();
const sdk = await connect();
const locale: Locale = sdk.state.locale === 'en' ? 'en' : 'fr';
const text = TEXT[locale];
const canvas = document.querySelector<HTMLCanvasElement>('#arena')!;

// Avant la partie, l'éditeur de cartes, puis le match : un seul des trois est affiché.
let lobby: Lobby | null = new Lobby();
let match: Match | null = null;
let editor: Editor | null = null;
// Dernière carte de l'éditeur : la rouvrir sur la même carte de départ reprend le travail.
let keptEditor: Editor | null = null;
// Le salon reste en mémoire pendant l'éditeur et ses parties de test (chapeaux, réglages).
let savedLobby: Lobby | null = null;
// Partie lancée par « Tester » : à la fin, on revient à l'éditeur au lieu de terminer.
let testing = false;
// Le jeu suit lui-même les connexions : après une reprise, le SDK peut encore marquer le joueur déconnecté.
const connected = new Set<string>();
const names = new Map<string, PublicPlayer>();
const readers = new Map<string, GestureReader>();
const emptyUntil = new Map<string, number>();
const sentStatus = new Map<string, string>();
const sentLayout = new Map<string, string>();
const sentStates = new Map<string, string>();
// Dernier état envoyé du bouton « Dash » : grisé pendant la recharge.
const sentDash = new Map<string, boolean>();
let captions: Caption[] = [];
let paused = false;
let ended = false;

for (const player of sdk.players.list()) {
  names.set(player.playerId, player);
  if (player.status === 'connected') connected.add(player.playerId);
  lobby.join(player.playerId, player.shape);
}

function readerOf(playerId: string): GestureReader {
  let reader = readers.get(playerId);
  if (!reader) {
    reader = new GestureReader();
    readers.set(playerId, reader);
  }
  return reader;
}

// Sans hôte parmi les joueurs, le premier joueur connecté règle la partie.
function hostId(): string | null {
  const host = sdk.state.hostPlayerId;
  if (host && connected.has(host)) return host;
  return [...connected][0] ?? null;
}

// Pendant le match, un joueur arrivé prend le premier chapeau libre.
function freeHat(current: Match, preferred: number): number {
  const taken = new Set([...current.players.values()].map((player) => player.hat));
  for (let i = 0; i < HAT_NAMES.length; i += 1) {
    const hat = (preferred + i) % HAT_NAMES.length;
    if (!taken.has(hat)) return hat;
  }
  return preferred;
}

function toMatchPlayer(player: PublicPlayer, hat: number): MatchPlayer {
  return {
    id: player.playerId,
    name: player.nickname,
    color: player.color,
    hat,
    connected: connected.has(player.playerId),
  };
}

// Options d'accessibilité : la plus forte du salon s'applique à l'écran partagé.
function accessibility() {
  const all = [
    sdk.accessibility.room(),
    ...sdk.players.list().map((p) => sdk.accessibility.get(p.playerId)),
  ];
  const options = all.filter((option) => option !== undefined);
  return {
    speed: options.some((option) => option.slowMode) ? CONFIG.slowModeSpeed : 1,
    textScale: Math.max(1, ...options.map((option) => TEXT_SCALES[option.textSize])),
    noFlashing: options.some((option) => option.noFlashing),
  };
}
let settings = accessibility();

function layoutFor(playerId: string): Layout {
  if (editor && !match) return editorLayout(playerId === hostId());
  if (lobby || !match) return lobbyLayout();
  const { ghostVotes, ghostTraps } = match.rules;
  const back = testing && playerId === hostId();
  if (match.ghosts.has(playerId) && (ghostVotes || ghostTraps)) {
    return back ? withBackToEditor(ghostLayout(match)) : ghostLayout(match);
  }
  return arenaLayout(back);
}

// Envoie la bonne manette à chaque joueur quand elle change (salon, arène, éliminé).
function syncLayouts(): void {
  for (const playerId of connected) {
    const layout = layoutFor(playerId);
    if (sentLayout.get(playerId) === layout.id) continue;
    sentLayout.set(playerId, layout.id);
    sentStatus.delete(playerId);
    sentStates.delete(playerId);
    sentDash.delete(playerId);
    readerOf(playerId).reset();
    if (match) match.intentOf(playerId).move = 0;
    sdk.controllers.set(layout, { to: [playerId] }).catch(() => sentLayout.delete(playerId));
  }
}

// null : la manette n'a pas de statut (éditeur, arène).
function statusOf(playerId: string): string | null {
  if (lobby) return lobbyStatus(lobby, playerId, playerId === hostId(), locale);
  if (match?.ghosts.has(playerId)) return ghostStatus(match, playerId, locale);
  return null;
}

// Le texte de chaque téléphone, envoyé seulement quand il change.
function sendStatuses(): void {
  for (const playerId of connected) {
    const value = statusOf(playerId);
    if (value === null || sentStatus.get(playerId) === value) continue;
    sentStatus.set(playerId, value);
    sdk.sendPrivate(playerId, { component: STATUS, value });
  }
}

// Manette d'un éliminé : son vote est en surbrillance, le piège est grisé pendant la recharge.
function sendGhostStates(): void {
  if (!match) return;
  for (const [playerId, ghost] of match.ghosts) {
    const layout = sentLayout.get(playerId);
    if (!layout?.startsWith('ghost-')) continue;
    const key = `${layout}:${ghost.vote}:${ghost.cooldown > 0}`;
    if (sentStates.get(playerId) === key) continue;
    sentStates.set(playerId, key);
    const to = [playerId];
    if (match.rules.ghostVotes) {
      match.voteOptions.forEach((_, index) => {
        const state = ghost.vote === index ? 'highlighted' : 'normal';
        void sdk.controllers.state(`${VOTE_PREFIX}${index}`, state, { to }).catch(() => undefined);
      });
    }
    if (match.rules.ghostTraps) {
      const state = ghost.cooldown > 0 ? 'disabled' : 'normal';
      void sdk.controllers.state(TRAP_BUTTON, state, { to }).catch(() => undefined);
    }
  }
}

function sendDashStates(): void {
  if (!match) return;
  for (const playerId of connected) {
    if (!sentLayout.get(playerId)?.startsWith('arena')) continue;
    const bunny = match.world.bunnies.get(playerId);
    const cooling = (bunny?.dashCooldown ?? 0) > 0;
    if (sentDash.get(playerId) === cooling) continue;
    sentDash.set(playerId, cooling);
    const state = cooling ? 'disabled' : 'normal';
    void sdk.controllers.state(DASH_BUTTON, state, { to: [playerId] }).catch(() => undefined);
  }
}

function caption(value: string): void {
  captions = [{ text: value, until: performance.now() + CAPTION_MS }, ...captions].slice(
    0,
    MAX_CAPTIONS,
  );
}

function nameOf(playerId: string): string {
  return match?.players.get(playerId)?.name ?? names.get(playerId)?.nickname ?? '?';
}

function handle(events: MatchEvent[]): void {
  for (const event of events) {
    if (event.type === 'pickup') sdk.vibrate(event.player, HAPTICS.pickup);
    else if (event.type === 'death') sdk.vibrate(event.victim, HAPTICS.death);
    else if (event.type === 'empty-quiver') {
      sdk.vibrate(event.player, HAPTICS.emptyQuiver);
      emptyUntil.set(event.player, performance.now() + EMPTY_QUIVER_MS);
    } else if (event.type === 'power') {
      sdk.vibrate(event.player, HAPTICS.power);
      const power = powerName(event.power, locale);
      caption(
        isDebuff(event.power)
          ? text.debuffFor(nameOf(event.player), power)
          : text.gotPower(nameOf(event.player), power),
      );
    } else if (event.type === 'debuff') sdk.vibrate(event.player, HAPTICS.debuff);
    else if (event.type === 'shield-broken') {
      sdk.vibrate(event.player, HAPTICS.shieldBroken);
      caption(text.shieldBroken(nameOf(event.player)));
    } else if (event.type === 'catch-up') {
      sdk.vibrate(event.player, HAPTICS.power);
      caption(text.catchUp(nameOf(event.player), powerName(event.power, locale)));
    } else if (event.type === 'multi-kill') caption(text.multiKill(nameOf(event.player)));
    else if (event.type === 'item-spawned') caption(text.itemSpawned);
    else if (event.type === 'sudden-death') caption(text.suddenDeath);
    else if (event.type === 'over' && testing) backToEditor();
    else if (event.type === 'over' && !ended) {
      ended = true;
      void sdk.match.end(event.results);
    }
  }
}

// Fin d'une partie de test, ou bouton de l'hôte : retour à l'éditeur, la console n'en sait rien.
function backToEditor(): void {
  testing = false;
  match = null;
  syncLayouts();
}

// map : carte de l'éditeur, pour une partie de test.
function startMatch(current: Lobby, map?: GameMap): void {
  const players = sdk.players
    .list()
    .map((player) => toMatchPlayer(player, current.hatOf(player.playerId)));
  const rules = rulesOf(current.settings);
  match = new Match(players, map ? { ...rules, map } : rules);
  testing = map !== undefined;
  lobby = null;
  captions = [];
  syncLayouts();
}

// L'éditeur part de la carte choisie dans « Carte » (la première pour la rotation ou le hasard).
// Il reprend la carte en cours s'il s'agit de la même carte de départ.
function openEditor(current: Lobby): void {
  const choice = valueOf(current.settings, 'map');
  const source = typeof choice === 'number' ? (MAPS[choice] ?? MAPS[0]!) : MAPS[0]!;
  editor = keptEditor?.source === source ? keptEditor : new Editor(source);
  keptEditor = editor;
  for (const playerId of connected) editor.join(playerId);
  savedLobby = current;
  lobby = null;
  syncLayouts();
}

function closeEditor(): void {
  lobby = savedLobby ?? new Lobby();
  savedLobby = null;
  editor = null;
  syncLayouts();
}

function editorInput(current: Editor, playerId: string, input: PadInput): void {
  const isHost = playerId === hostId();
  if (input.c === MOVE_STICK) {
    const at = Array.isArray(input.d) ? (input.d as number[]) : null;
    if (input.k === 'move' && at) current.steer(playerId, at[0] ?? 0, at[1] ?? 0);
    else if (input.k === 'release') current.steer(playerId, 0, 0);
  } else if (input.c === BLOCK_PAD && input.k === 'down') {
    if (input.d === 'left') current.cycle(playerId, -1);
    if (input.d === 'right') current.cycle(playerId, 1);
  } else if (input.c === PLACE_BUTTON || input.c === ERASE_BUTTON) {
    const mode = input.c === PLACE_BUTTON ? 'place' : 'erase';
    if (input.k === 'down') current.paint(playerId, mode);
    else if (input.k === 'up' && current.cursorOf(playerId).painting === mode) {
      current.paint(playerId, null);
    }
  } else if (isHost && input.c === TEST_BUTTON && input.k === 'down') {
    if (current.problems().length === 0 && savedLobby) startMatch(savedLobby, current.toMap());
  } else if (isHost && input.c === QUIT_BUTTON && input.k === 'down') {
    closeEditor();
  }
}

function lobbyInput(current: Lobby, playerId: string, input: PadInput): void {
  let action: LobbyAction | null = null;
  if (input.c === NAV_PAD && input.k === 'down' && LOBBY_ACTIONS.includes(String(input.d))) {
    action = input.d as LobbyAction;
  } else if (input.c === CONFIRM_BUTTON && input.k === 'down') {
    action = 'confirm';
  }
  if (!action) return;
  const result = current.input(playerId, action, hostId(), [...connected]);
  if (result === 'start') startMatch(current);
  else if (result === 'editor') openEditor(current);
}

function ghostInput(current: Match, playerId: string, input: PadInput): void {
  if (input.c === AIM_PAD && (input.d === 'left' || input.d === 'right')) {
    const move = input.d === 'left' ? -1 : 1;
    if (input.k === 'down') current.ghostMove(playerId, move);
    else if (input.k === 'up' && current.ghosts.get(playerId)?.move === move)
      current.ghostMove(playerId, 0);
  } else if (input.c === TRAP_BUTTON && input.k === 'down') {
    current.ghostTrap(playerId);
  } else if (input.c.startsWith(VOTE_PREFIX) && input.k === 'down') {
    current.ghostVote(playerId, Number(input.c.slice(VOTE_PREFIX.length)));
  }
}

sdk.onPlayerJoin((player) => {
  names.set(player.playerId, player);
  connected.add(player.playerId);
  if (lobby) lobby.join(player.playerId, player.shape);
  savedLobby?.join(player.playerId, player.shape);
  editor?.join(player.playerId);
  if (match) match.addPlayer(toMatchPlayer(player, freeHat(match, player.shape)));
  const layout = layoutFor(player.playerId);
  sentLayout.set(player.playerId, layout.id);
  return { accept: true, layout };
});
sdk.onPlayerResume((player) => {
  connected.add(player.playerId);
  readerOf(player.playerId).reset();
  sentStatus.delete(player.playerId);
  sentStates.delete(player.playerId);
  match?.setConnected(player.playerId, true);
  const layout = layoutFor(player.playerId);
  sentLayout.set(player.playerId, layout.id);
  return { layout };
});
sdk.on('input', (playerId, input) => {
  if (paused) return;
  if (testing && input.c === BACK_TO_EDITOR_BUTTON && input.k === 'down') {
    if (playerId === hostId()) backToEditor();
    return;
  }
  if (lobby) lobbyInput(lobby, playerId, input);
  else if (editor && !match) editorInput(editor, playerId, input);
  else if (match?.ghosts.has(playerId)) ghostInput(match, playerId, input);
  else if (match) readerOf(playerId).read(input, match.intentOf(playerId));
});
sdk.on('player-disconnected', (player) => {
  connected.delete(player.playerId);
  sentLayout.delete(player.playerId);
  readerOf(player.playerId).reset();
  if (match) handle(match.setConnected(player.playerId, false));
});
sdk.on('player-left', (player) => {
  connected.delete(player.playerId);
  sentLayout.delete(player.playerId);
  readers.delete(player.playerId);
  lobby?.leave(player.playerId);
  savedLobby?.leave(player.playerId);
  editor?.leave(player.playerId);
  if (match) handle(match.removePlayer(player.playerId));
});
sdk.on('accessibility-changed', () => {
  settings = accessibility();
});
sdk.on('paused', () => {
  paused = true;
});
sdk.on('resumed', () => {
  paused = false;
});

sdk.match.ready();
await sdk.controllers.set(lobbyLayout());
for (const playerId of connected) sentLayout.set(playerId, 'lobby');

function lobbyPlayers() {
  return [...connected].map((id) => ({
    id,
    name: names.get(id)?.nickname ?? '?',
    color: names.get(id)?.color ?? 0,
  }));
}

let last = performance.now();
let accumulator = 0;
function frame(now: number): void {
  // Après un onglet caché, le jeu ne rattrape pas plus d'un quart de seconde.
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  captions = captions.filter((item) => item.until > now);
  const options = {
    locale,
    textScale: settings.textScale,
    noFlashing: settings.noFlashing,
    captions,
  };
  if (!paused && editor && !match) editor.update(elapsed);
  if (!paused && !ended && match) {
    // La vitesse du jeu du salon et le mode lent : la plus lente s'applique.
    accumulator += elapsed * Math.min(settings.speed, match.rules.gameSpeed);
    while (accumulator >= CONFIG.stepSeconds) {
      handle(match.update(CONFIG.stepSeconds));
      accumulator -= CONFIG.stepSeconds;
    }
  }
  if (!ended) {
    syncLayouts();
    sendStatuses();
    sendGhostStates();
    sendDashStates();
  }
  if (lobby) {
    renderLobby(canvas, lobby, lobbyPlayers(), hostId(), options);
  } else if (editor && !match) {
    renderEditor(canvas, editor, lobbyPlayers(), hostId(), options);
  } else if (match) {
    renderMatch(canvas, match, options, emptyUntil);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
