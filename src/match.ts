import { CONFIG } from './config.ts';
import { MAPS, wrapX, type GameMap } from './map.ts';
import { pick, pickMany, type PowerId } from './powerups.ts';
import { defaultRules, enabledBuffs, type Rules } from './settings.ts';
import {
  aliveBunnies,
  createWorld,
  emptyIntent,
  givePower,
  removeFromRound,
  step,
  warn,
  type Intent,
  type World,
  type WorldEvent,
} from './world.ts';

// Enchaînement des manches et scores (sections 3 et 4), en mode manches ou en mode points.
export type Phase = 'intro' | 'play' | 'round-end' | 'scores' | 'over';

export interface MatchPlayer {
  id: string;
  name: string;
  // Index de couleur donné par la plateforme (0 à 7) et chapeau choisi avant la partie.
  color: number;
  hat: number;
  connected: boolean;
}

export interface MatchResult {
  playerId: string;
  score: number;
  rank: number;
}

// Lapin éliminé pendant la manche : il vote pour le prochain objet et pose des pièges (section 11).
export interface Ghost {
  x: number;
  move: -1 | 0 | 1;
  cooldown: number;
  vote: number | null;
}

export type MatchEvent =
  | WorldEvent
  | { type: 'phase'; phase: Phase }
  | { type: 'catch-up'; player: string; power: PowerId }
  | { type: 'over'; results: MatchResult[] };

export class Match {
  readonly players = new Map<string, MatchPlayer>();
  // Manches gagnées en mode manches, points en mode points.
  readonly scores = new Map<string, number>();
  readonly ghosts = new Map<string, Ghost>();
  readonly rules: Rules;
  readonly #random: () => number;
  readonly #intents = new Map<string, Intent>();
  phase: Phase = 'intro';
  timer: number = CONFIG.introSeconds;
  round = 0;
  // Gagnant de la dernière manche ; null : manche nulle (M-03).
  roundWinner: string | null = null;
  world: World;
  // Power-ups proposés au vote ; le numéro change à chaque nouveau vote.
  voteOptions: PowerId[] = [];
  voteRound = 0;

  constructor(
    players: readonly MatchPlayer[],
    rules: Rules = defaultRules(),
    random: () => number = Math.random,
  ) {
    this.rules = rules;
    this.#random = random;
    for (const player of players) this.addPlayer(player);
    this.world = createWorld(MAPS[0]!, [], rules, random);
    this.#startRound([]);
  }

  get map(): GameMap {
    return this.world.map;
  }

  addPlayer(player: MatchPlayer): void {
    this.players.set(player.id, player);
    if (!this.scores.has(player.id)) this.scores.set(player.id, 0);
  }

  // Départ définitif : le lapin quitte la manche et le classement.
  removePlayer(playerId: string): MatchEvent[] {
    this.players.delete(playerId);
    this.scores.delete(playerId);
    this.ghosts.delete(playerId);
    return removeFromRound(this.world, playerId);
  }

  // Déconnexion : le lapin meurt ; le joueur revient à la manche suivante avec son score (N-07, N-08).
  setConnected(playerId: string, connected: boolean): MatchEvent[] {
    const player = this.players.get(playerId);
    if (!player) return [];
    player.connected = connected;
    if (connected) return [];
    this.ghosts.delete(playerId);
    return removeFromRound(this.world, playerId);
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

  ghostMove(playerId: string, move: -1 | 0 | 1): void {
    const ghost = this.ghosts.get(playerId);
    if (ghost) ghost.move = move;
  }

  // Piège : une flèche tombe du plafond au-dessus du curseur, après l'alerte.
  ghostTrap(playerId: string): boolean {
    const ghost = this.ghosts.get(playerId);
    if (!ghost || !this.rules.ghostTraps || this.phase !== 'play' || ghost.cooldown > 0) {
      return false;
    }
    warn(this.world, ghost.x, playerId);
    ghost.cooldown = CONFIG.ghostTrapCooldownSeconds;
    return true;
  }

  ghostVote(playerId: string, option: number): void {
    const ghost = this.ghosts.get(playerId);
    if (ghost && this.rules.ghostVotes && option >= 0 && option < this.voteOptions.length) {
      ghost.vote = option;
    }
  }

  // Nombre de votes de chaque power-up proposé.
  voteCounts(): number[] {
    const counts = this.voteOptions.map(() => 0);
    for (const ghost of this.ghosts.values()) {
      if (ghost.vote !== null) counts[ghost.vote] = (counts[ghost.vote] ?? 0) + 1;
    }
    return counts;
  }

  update(dt: number): MatchEvent[] {
    const events: MatchEvent[] = [];
    if (this.phase === 'play') {
      const worldEvents = step(this.world, this.#intents, dt);
      events.push(...worldEvents);
      this.#score(worldEvents);
      this.#updateGhosts(worldEvents, dt);
      this.#checkRoundEnd(events);
    } else if (this.phase !== 'over') {
      this.timer -= dt;
      if (this.timer <= 0) this.#nextPhase(events);
    }
    // Les commandes ponctuelles ne durent qu'un pas ; le déplacement tenu reste.
    for (const intent of this.#intents.values()) {
      intent.jump = false;
      intent.dash = false;
      intent.shoot = null;
    }
    return events;
  }

  results(): MatchResult[] {
    const sorted = [...this.scores].sort((a, b) => b[1] - a[1]);
    return sorted.map(([playerId, score]) => ({
      playerId,
      score,
      rank: 1 + sorted.filter(([, other]) => other > score).length,
    }));
  }

  #add(playerId: string, points: number): void {
    if (this.rules.mode !== 'points' || !this.scores.has(playerId)) return;
    this.scores.set(playerId, (this.scores.get(playerId) ?? 0) + points);
  }

  // Mode points (M-05). Les bordures, les flèches du plafond et les pièges ne donnent rien (SD-04).
  #score(events: readonly WorldEvent[]): void {
    const { points } = CONFIG;
    for (const event of events) {
      if (event.type === 'death' && event.killer !== null) {
        if (event.killer === event.victim) {
          this.#add(event.killer, points.selfKill);
        } else {
          const bonus = (event.bounce ? 1 : 0) + (event.air ? 1 : 0);
          this.#add(event.killer, points.kill + bonus * points.bonus);
        }
      } else if (event.type === 'multi-kill') {
        this.#add(event.player, points.bonus);
      }
    }
  }

  #updateGhosts(events: readonly WorldEvent[], dt: number): void {
    if (this.rules.ghostVotes || this.rules.ghostTraps) {
      for (const event of events) {
        if (event.type !== 'death' || event.cause === 'left') continue;
        const bunny = this.world.bunnies.get(event.victim);
        if (bunny && this.players.get(event.victim)?.connected) {
          this.ghosts.set(event.victim, { x: bunny.x, move: 0, cooldown: 0, vote: null });
        }
      }
    }
    for (const ghost of this.ghosts.values()) {
      const x = wrapX(this.map, ghost.x + ghost.move * CONFIG.ghostCursorSpeed * dt);
      // Sur une carte qui boucle de haut en bas, le curseur reste entre les deux côtés.
      ghost.x = Math.min(this.map.width - 0.5, Math.max(0.5, x));
      ghost.cooldown = Math.max(0, ghost.cooldown - dt);
    }
  }

  // Le power-up le plus voté devient le prochain objet ; sans vote, il reste au hasard.
  #votedPower(): PowerId | null {
    if (!this.rules.ghostVotes) return null;
    const counts = this.voteCounts();
    const best = Math.max(0, ...counts);
    let power: PowerId | null = null;
    if (best > 0) {
      const top = this.voteOptions.filter((_, index) => counts[index] === best);
      power = pick(top, this.#random);
    }
    this.#newVote();
    return power;
  }

  #newVote(): void {
    this.voteOptions = pickMany(this.rules.powers, CONFIG.voteOptions, this.#random);
    this.voteRound += 1;
    for (const ghost of this.ghosts.values()) ghost.vote = null;
  }

  #mapForRound(round: number): GameMap {
    const choice = this.rules.map;
    if (choice === 'random') return pick(MAPS, this.#random);
    if (choice === 'rotation') return MAPS[(round - 1) % MAPS.length]!;
    if (typeof choice === 'object') return choice;
    return MAPS[choice] ?? MAPS[0]!;
  }

  #startRound(events: MatchEvent[]): void {
    this.round += 1;
    const ids = [...this.players.values()].filter((p) => p.connected).map((p) => p.id);
    this.world = createWorld(this.#mapForRound(this.round), ids, this.rules, this.#random);
    this.world.choosePower = () => this.#votedPower();
    this.ghosts.clear();
    this.#newVote();
    this.roundWinner = null;
    this.phase = 'intro';
    this.timer = CONFIG.introSeconds;
    this.#catchUp(ids, events);
  }

  // Rattrapage (P-08) : les joueurs au score le plus bas reçoivent un buff, sauf égalité générale.
  #catchUp(ids: readonly string[], events: MatchEvent[]): void {
    const buffs = enabledBuffs(this.rules);
    if (!this.rules.catchUp || buffs.length === 0 || ids.length < 2) return;
    const scores = ids.map((id) => this.scores.get(id) ?? 0);
    const lowest = Math.min(...scores);
    if (scores.every((score) => score === lowest)) return;
    ids.forEach((id, index) => {
      const bunny = this.world.bunnies.get(id);
      if (scores[index] !== lowest || !bunny) return;
      const power = pick(buffs, this.#random);
      givePower(this.world, bunny, power, []);
      events.push({ type: 'catch-up', player: id, power });
    });
  }

  #checkRoundEnd(events: MatchEvent[]): void {
    const inRound = this.world.bunnies.size;
    const alive = aliveBunnies(this.world);
    // Seul dans la manche (entraînement) : elle finit seulement quand le lapin meurt.
    const over = inRound >= 2 ? alive.length <= 1 : alive.length === 0;
    if (!over) return;
    this.roundWinner = alive[0]?.id ?? null;
    if (this.roundWinner !== null) {
      const gain = this.rules.mode === 'points' ? CONFIG.points.roundWin : 1;
      this.scores.set(this.roundWinner, (this.scores.get(this.roundWinner) ?? 0) + gain);
    }
    this.ghosts.clear();
    this.phase = 'round-end';
    this.timer = CONFIG.roundEndSeconds;
    events.push({ type: 'phase', phase: this.phase });
  }

  // Le match finit quand un seul joueur a le meilleur score et atteint l'objectif (M-02, M-07).
  #matchOver(): boolean {
    const scores = [...this.scores.values()];
    const best = Math.max(0, ...scores);
    return best >= this.rules.target && scores.filter((score) => score === best).length === 1;
  }

  #nextPhase(events: MatchEvent[]): void {
    if (this.phase === 'intro') {
      this.phase = 'play';
    } else if (this.phase === 'round-end') {
      this.phase = 'scores';
      this.timer = CONFIG.scoresSeconds;
    } else if (this.phase === 'scores') {
      if (this.#matchOver()) {
        this.phase = 'over';
        events.push({ type: 'phase', phase: this.phase });
        events.push({ type: 'over', results: this.results() });
        return;
      }
      this.#startRound(events);
    }
    events.push({ type: 'phase', phase: this.phase });
  }
}
