import { connect, type Sdk } from '/sdk/v1/sdk-screen.js';
import { CONFIG } from './config.ts';
import {
  AIM_PAD,
  CONFIRM_BUTTON,
  NAV_PAD,
  STATUS,
  TRAP_BUTTON,
  VOTE_PREFIX,
  arenaLayout,
  arenaStatus,
  ghostLayout,
  ghostStatus,
  lobbyLayout,
  lobbyStatus,
} from './controller.ts';
import { GestureReader, type PadInput } from './gestures.ts';
import { HAT_NAMES } from './hats.ts';
import { Lobby, type LobbyAction } from './lobby.ts';
import { Match, type MatchEvent, type MatchPlayer } from './match.ts';
import { isDebuff } from './powerups.ts';
import { renderLobby, renderMatch, type Caption } from './render.ts';
import { rulesOf } from './settings.ts';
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

const sdk = await connect();
const locale: Locale = sdk.state.locale === 'en' ? 'en' : 'fr';
const text = TEXT[locale];
const canvas = document.querySelector<HTMLCanvasElement>('#arena')!;

// Avant la partie, puis le match : un seul des deux existe à la fois.
let lobby: Lobby | null = new Lobby();
let match: Match | null = null;
// Le jeu suit lui-même les connexions : après une reprise, le SDK peut encore marquer le joueur déconnecté.
const connected = new Set<string>();
const names = new Map<string, PublicPlayer>();
const readers = new Map<string, GestureReader>();
const emptyUntil = new Map<string, number>();
const sentStatus = new Map<string, string>();
const sentLayout = new Map<string, string>();
const sentStates = new Map<string, string>();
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
  if (lobby || !match) return lobbyLayout();
  const { ghostVotes, ghostTraps } = match.rules;
  if (match.ghosts.has(playerId) && (ghostVotes || ghostTraps)) return ghostLayout(match);
  return arenaLayout();
}

// Envoie la bonne manette à chaque joueur quand elle change (salon, arène, éliminé).
function syncLayouts(): void {
  for (const playerId of connected) {
    const layout = layoutFor(playerId);
    if (sentLayout.get(playerId) === layout.id) continue;
    sentLayout.set(playerId, layout.id);
    sentStatus.delete(playerId);
    sentStates.delete(playerId);
    readerOf(playerId).reset();
    if (match) match.intentOf(playerId).move = 0;
    sdk.controllers.set(layout, { to: [playerId] }).catch(() => sentLayout.delete(playerId));
  }
}

function statusOf(playerId: string): string {
  if (lobby) return lobbyStatus(lobby, playerId, playerId === hostId(), locale);
  if (!match) return '';
  if (match.ghosts.has(playerId)) return ghostStatus(match, playerId, locale);
  return arenaStatus(match, playerId, locale, emptyUntil.get(playerId));
}

// Le texte de chaque téléphone, envoyé seulement quand il change.
function sendStatuses(): void {
  for (const playerId of connected) {
    const value = statusOf(playerId);
    if (sentStatus.get(playerId) === value) continue;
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
    else if (event.type === 'over' && !ended) {
      ended = true;
      void sdk.match.end(event.results);
    }
  }
}

function startMatch(current: Lobby): void {
  const players = sdk.players
    .list()
    .map((player) => toMatchPlayer(player, current.hatOf(player.playerId)));
  match = new Match(players, rulesOf(current.settings));
  lobby = null;
  captions = [];
  syncLayouts();
}

function lobbyInput(current: Lobby, playerId: string, input: PadInput): void {
  let action: LobbyAction | null = null;
  if (input.c === NAV_PAD && input.k === 'down' && LOBBY_ACTIONS.includes(String(input.d))) {
    action = input.d as LobbyAction;
  } else if (input.c === CONFIRM_BUTTON && input.k === 'down') {
    action = 'confirm';
  }
  if (action && current.input(playerId, action, hostId(), [...connected])) startMatch(current);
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
  else if (match) match.addPlayer(toMatchPlayer(player, freeHat(match, player.shape)));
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
  if (lobby) lobbyInput(lobby, playerId, input);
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
  }
  if (lobby) {
    const players = [...connected].map((id) => ({
      id,
      name: names.get(id)?.nickname ?? '?',
      color: names.get(id)?.color ?? 0,
    }));
    renderLobby(canvas, lobby, players, hostId(), options);
  } else if (match) {
    renderMatch(canvas, match, options);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
