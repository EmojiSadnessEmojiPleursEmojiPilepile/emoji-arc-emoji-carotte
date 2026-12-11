import { connect, type Sdk } from '/sdk/v1/sdk-screen.js';
import { CONFIG } from './config.ts';
import { STATUS, arenaLayout, statusText } from './controller.ts';
import { GestureReader } from './gestures.ts';
import { parseMap } from './map.ts';
import { Match, type MatchEvent, type MatchPlayer } from './match.ts';
import { render } from './render.ts';
import type { Locale } from './text.ts';

type PublicPlayer = ReturnType<Sdk['players']['list']>[number];

const TEXT_SCALES = { normal: 1, large: 1.3, 'x-large': 1.6 } as const;
const EMPTY_QUIVER_MS = 1500;
const HAPTICS = {
  pickup: [30],
  death: [400],
  emptyQuiver: [20, 40, 20],
};

const sdk = await connect();
const locale: Locale = sdk.state.locale === 'en' ? 'en' : 'fr';
const canvas = document.querySelector<HTMLCanvasElement>('#arena')!;
const layout = arenaLayout();

function toMatchPlayer(player: PublicPlayer): MatchPlayer {
  return {
    id: player.playerId,
    name: player.nickname,
    color: player.color,
    hat: player.shape,
    connected: player.status === 'connected',
  };
}

const match = new Match(parseMap(), sdk.players.list().map(toMatchPlayer));
const readers = new Map<string, GestureReader>();
const emptyUntil = new Map<string, number>();
const sentStatus = new Map<string, string>();
let paused = false;
let ended = false;

function readerOf(playerId: string): GestureReader {
  let reader = readers.get(playerId);
  if (!reader) {
    reader = new GestureReader();
    readers.set(playerId, reader);
  }
  return reader;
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
  };
}
let settings = accessibility();

function handle(events: MatchEvent[]): void {
  for (const event of events) {
    if (event.type === 'pickup') sdk.vibrate(event.player, HAPTICS.pickup);
    else if (event.type === 'death') sdk.vibrate(event.victim, HAPTICS.death);
    else if (event.type === 'empty-quiver') {
      sdk.vibrate(event.player, HAPTICS.emptyQuiver);
      emptyUntil.set(event.player, performance.now() + EMPTY_QUIVER_MS);
    } else if (event.type === 'over' && !ended) {
      ended = true;
      void sdk.match.end(event.results);
    }
  }
}

// Le carquois de chaque téléphone, envoyé seulement quand le texte change.
function sendStatuses(): void {
  // Le jeu suit lui-même les connexions : après une reprise, le SDK peut encore marquer le joueur déconnecté.
  for (const player of match.players.values()) {
    if (!player.connected) continue;
    const value = statusText(match, player.id, locale, emptyUntil.get(player.id));
    if (sentStatus.get(player.id) === value) continue;
    sentStatus.set(player.id, value);
    sdk.sendPrivate(player.id, { component: STATUS, value });
  }
}

sdk.onPlayerJoin((player) => {
  match.addPlayer(toMatchPlayer(player));
  return { accept: true, layout };
});
sdk.onPlayerResume((player) => {
  readerOf(player.playerId).reset();
  sentStatus.delete(player.playerId);
  match.setConnected(player.playerId, true);
  return { layout };
});
sdk.on('input', (playerId, input) => {
  if (!paused) readerOf(playerId).read(input, match.intentOf(playerId));
});
sdk.on('player-disconnected', (player) => {
  readerOf(player.playerId).reset();
  handle(match.setConnected(player.playerId, false));
});
sdk.on('player-left', (player) => {
  readers.delete(player.playerId);
  handle(match.removePlayer(player.playerId));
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
await sdk.controllers.set(layout);

let last = performance.now();
let accumulator = 0;
function frame(now: number): void {
  // Après un onglet caché, le jeu ne rattrape pas plus d'un quart de seconde.
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!paused && !ended) {
    accumulator += elapsed * settings.speed;
    while (accumulator >= CONFIG.stepSeconds) {
      handle(match.update(CONFIG.stepSeconds));
      accumulator -= CONFIG.stepSeconds;
    }
    sendStatuses();
  }
  render(canvas, match, { locale, textScale: settings.textScale });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
