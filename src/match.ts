import { CONFIG } from './config.ts';
import type { GameMap } from './map.ts';
import {
  aliveBunnies,
  createWorld,
  emptyIntent,
  removeFromRound,
  step,
  type Intent,
  type World,
  type WorldEvent,
} from './world.ts';

// Mode manches (GDD, section 3.1) : le dernier lapin debout gagne la manche ; 5 manches gagnent le match.
export type Phase = 'intro' | 'play' | 'round-end' | 'scores' | 'over';

export interface MatchPlayer {
  id: string;
  name: string;
  // Index de couleur (0 à 7) et de forme (chapeau) donnés par la plateforme.
  color: number;
  hat: number;
  connected: boolean;
}

export interface MatchResult {
  playerId: string;
  score: number;
  rank: number;
}

export type MatchEvent =
  WorldEvent | { type: 'phase'; phase: Phase } | { type: 'over'; results: MatchResult[] };

export class Match {
  readonly players = new Map<string, MatchPlayer>();
  readonly wins = new Map<string, number>();
  readonly #map: GameMap;
  readonly #intents = new Map<string, Intent>();
  phase: Phase = 'intro';
  timer: number = CONFIG.introSeconds;
  round = 0;
  // Gagnant de la dernière manche ; null : manche nulle (M-03).
  roundWinner: string | null = null;
  world: World;

  constructor(map: GameMap, players: readonly MatchPlayer[]) {
    this.#map = map;
    for (const player of players) this.addPlayer(player);
    this.world = createWorld(map, []);
    this.#startRound();
  }

  addPlayer(player: MatchPlayer): void {
    this.players.set(player.id, player);
    if (!this.wins.has(player.id)) this.wins.set(player.id, 0);
  }

  // Départ définitif : le lapin quitte la manche et le classement.
  removePlayer(playerId: string): MatchEvent[] {
    this.players.delete(playerId);
    this.wins.delete(playerId);
    return removeFromRound(this.world, playerId);
  }

  // Déconnexion : le lapin meurt ; le joueur revient à la manche suivante avec son score (N-07, N-08).
  setConnected(playerId: string, connected: boolean): MatchEvent[] {
    const player = this.players.get(playerId);
    if (!player) return [];
    player.connected = connected;
    return connected ? [] : removeFromRound(this.world, playerId);
  }

  // Intention du prochain pas d'un joueur : les entrées de sa manette la remplissent.
  intentOf(playerId: string): Intent {
    let intent = this.#intents.get(playerId);
    if (!intent) {
      intent = emptyIntent();
      this.#intents.set(playerId, intent);
    }
    return intent;
  }

  update(dt: number): MatchEvent[] {
    const events: MatchEvent[] = [];
    if (this.phase === 'play') {
      events.push(...step(this.world, this.#intents, dt));
      this.#checkRoundEnd(events);
    } else if (this.phase !== 'over') {
      this.timer -= dt;
      if (this.timer <= 0) this.#nextPhase(events);
    }
    // Les commandes ponctuelles ne durent qu'un pas ; le déplacement tenu reste.
    for (const intent of this.#intents.values()) {
      intent.jump = false;
      intent.shoot = null;
    }
    return events;
  }

  results(): MatchResult[] {
    const sorted = [...this.wins].sort((a, b) => b[1] - a[1]);
    return sorted.map(([playerId, score]) => ({
      playerId,
      score,
      rank: 1 + sorted.filter(([, other]) => other > score).length,
    }));
  }

  #startRound(): void {
    this.round += 1;
    const ids = [...this.players.values()].filter((p) => p.connected).map((p) => p.id);
    this.world = createWorld(this.#map, ids);
    this.roundWinner = null;
    this.phase = 'intro';
    this.timer = CONFIG.introSeconds;
  }

  #checkRoundEnd(events: MatchEvent[]): void {
    const inRound = this.world.bunnies.size;
    const alive = aliveBunnies(this.world);
    // Seul dans la manche (entraînement) : elle finit seulement quand le lapin meurt.
    const over = inRound >= 2 ? alive.length <= 1 : alive.length === 0;
    if (!over) return;
    this.roundWinner = alive[0]?.id ?? null;
    if (this.roundWinner !== null) {
      this.wins.set(this.roundWinner, (this.wins.get(this.roundWinner) ?? 0) + 1);
    }
    this.phase = 'round-end';
    this.timer = CONFIG.roundEndSeconds;
    events.push({ type: 'phase', phase: this.phase });
  }

  #nextPhase(events: MatchEvent[]): void {
    if (this.phase === 'intro') {
      this.phase = 'play';
    } else if (this.phase === 'round-end') {
      this.phase = 'scores';
      this.timer = CONFIG.scoresSeconds;
    } else if (this.phase === 'scores') {
      if (Math.max(0, ...this.wins.values()) >= CONFIG.roundsToWin) {
        this.phase = 'over';
        events.push({ type: 'phase', phase: this.phase });
        events.push({ type: 'over', results: this.results() });
        return;
      }
      this.#startRound();
    }
    events.push({ type: 'phase', phase: this.phase });
  }
}
