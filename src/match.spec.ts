import { describe, expect, it } from 'vitest';
import { CONFIG } from './config.ts';
import { MAPS } from './map.ts';
import { Match, type MatchEvent, type MatchPlayer } from './match.ts';
import { defaultRules, type Rules } from './settings.ts';

const player = (id: string, hat = 0): MatchPlayer => ({
  id,
  name: id,
  color: 0,
  hat,
  connected: true,
});
const players = (...ids: string[]) => ids.map((id, index) => player(id, index));
const points: Rules = { ...defaultRules(), mode: 'points', target: 10 };

function advance(match: Match, seconds: number): MatchEvent[] {
  const events: MatchEvent[] = [];
  for (let t = 0; t < seconds; t += CONFIG.stepSeconds)
    events.push(...match.update(CONFIG.stepSeconds));
  return events;
}

const nextRound = CONFIG.roundEndSeconds + CONFIG.scoresSeconds + 0.2;

function killAllBut(match: Match, survivor: string | null): void {
  for (const bunny of match.world.bunnies.values()) {
    if (bunny.id !== survivor) match.setConnected(bunny.id, false);
  }
  for (const p of match.players.values()) p.connected = true;
}

// Place le tireur juste à gauche de sa cible, qui ne bouge pas, puis tire sur elle.
function shoot(match: Match, from: string, to: string): MatchEvent[] {
  const shooter = match.world.bunnies.get(from)!;
  const target = match.world.bunnies.get(to)!;
  Object.assign(shooter, { x: target.x - 3, y: target.y, vy: 0 });
  match.intentOf(from).shoot = 0;
  return advance(match, 0.5);
}

describe('match en manches', () => {
  it('bloque les contrôles pendant le compte à rebours', () => {
    const match = new Match(players('a', 'b'));
    const bunny = match.world.bunnies.get('a')!;
    const x = bunny.x;
    match.intentOf('a').move = 1;
    advance(match, CONFIG.introSeconds / 2);
    expect(match.phase).toBe('intro');
    expect(bunny.x).toBe(x);
    advance(match, CONFIG.introSeconds);
    expect(match.phase).toBe('play');
  });

  it('donne la manche au dernier lapin debout, puis en lance une autre', () => {
    const match = new Match(players('a', 'b', 'c'));
    advance(match, CONFIG.introSeconds + 0.1);
    killAllBut(match, 'b');
    advance(match, CONFIG.stepSeconds * 2);
    expect(match.phase).toBe('round-end');
    expect(match.roundWinner).toBe('b');
    expect(match.scores.get('b')).toBe(1);
    advance(match, nextRound);
    expect(match.phase).toBe('intro');
    expect(match.round).toBe(2);
    expect(match.world.bunnies.size).toBe(3);
  });

  it('déclare une manche nulle quand tous les lapins meurent ensemble (M-03)', () => {
    const match = new Match(players('a', 'b'));
    advance(match, CONFIG.introSeconds + 0.1);
    killAllBut(match, null);
    advance(match, CONFIG.stepSeconds * 2);
    expect(match.roundWinner).toBeNull();
    expect([...match.scores.values()]).toEqual([0, 0]);
  });

  it('termine le match à l’objectif choisi, avec le classement', () => {
    const match = new Match(players('a', 'b'), { ...defaultRules(), target: 3 });
    let over: MatchEvent | undefined;
    for (let round = 0; round < 3 && !over; round += 1) {
      advance(match, CONFIG.introSeconds + 0.1);
      killAllBut(match, 'a');
      over = advance(match, nextRound).find((event) => event.type === 'over');
    }
    expect(match.phase).toBe('over');
    expect(over).toEqual({
      type: 'over',
      results: [
        { playerId: 'a', score: 3, rank: 1 },
        { playerId: 'b', score: 0, rank: 2 },
      ],
    });
  });

  it('un joueur déconnecté revient à la manche suivante avec son score (N-07, N-08)', () => {
    const match = new Match(players('a', 'b', 'c'));
    advance(match, CONFIG.introSeconds + 0.1);
    match.setConnected('c', false);
    expect(match.world.bunnies.get('c')!.alive).toBe(false);
    killAllBut(match, 'a');
    advance(match, nextRound);
    expect(match.world.bunnies.has('c')).toBe(true);
  });

  it('seul dans la manche, elle ne finit qu’à la mort du lapin', () => {
    const match = new Match(players('a'));
    advance(match, CONFIG.introSeconds + 1);
    expect(match.phase).toBe('play');
  });

  it('change de carte à chaque manche en rotation', () => {
    const match = new Match(players('a', 'b'));
    expect(match.map).toBe(MAPS[0]);
    advance(match, CONFIG.introSeconds + 0.1);
    killAllBut(match, 'a');
    advance(match, nextRound);
    expect(match.map).toBe(MAPS[1]);
  });

  it('garde la carte choisie par l’hôte', () => {
    const match = new Match(players('a', 'b'), { ...defaultRules(), map: 2 });
    advance(match, CONFIG.introSeconds + 0.1);
    killAllBut(match, 'a');
    advance(match, nextRound);
    expect(match.map).toBe(MAPS[2]);
  });
});

describe('match en points', () => {
  it('élimination +1 et manche gagnée +2 (M-05)', () => {
    const match = new Match(players('a', 'b'), points);
    advance(match, CONFIG.introSeconds + 0.1);
    shoot(match, 'a', 'b');
    expect(match.roundWinner).toBe('a');
    expect(match.scores.get('a')).toBe(CONFIG.points.kill + CONFIG.points.roundWin);
  });

  it('s’éliminer soi-même coûte 1 point', () => {
    const match = new Match(players('a', 'b', 'c'), points);
    advance(match, CONFIG.introSeconds + 0.1);
    const a = match.world.bunnies.get('a')!;
    a.arrowPowers.explosive = CONFIG.arrowPowerShots;
    // Tir vers le sol, juste sous les pieds : l'explosion touche le tireur.
    match.intentOf('a').shoot = 2;
    advance(match, 0.3);
    expect(a.alive).toBe(false);
    expect(match.scores.get('a')).toBe(CONFIG.points.selfKill);
  });

  it('une mort sur un pic ne donne de point à personne', () => {
    // Les Clapiers ont des pics au sol (ligne 27), colonnes 7 à 10.
    const match = new Match(players('a', 'b'), { ...points, map: 1 });
    advance(match, CONFIG.introSeconds + 0.1);
    Object.assign(match.world.bunnies.get('a')!, { x: 9, y: 26.5, vy: 0 });
    const events = advance(match, 0.3);
    expect(events).toContainEqual(expect.objectContaining({ type: 'death', cause: 'spike' }));
    expect(match.scores.get('a')).toBe(0);
    expect(match.scores.get('b')).toBe(CONFIG.points.roundWin);
  });

  it('égalité à l’objectif : le match continue d’une manche (M-07)', () => {
    const match = new Match(players('a', 'b'), points);
    advance(match, CONFIG.introSeconds + 0.1);
    match.scores.set('a', 10);
    match.scores.set('b', 10);
    killAllBut(match, null);
    advance(match, nextRound);
    expect(match.phase).toBe('intro');
    advance(match, CONFIG.introSeconds + 0.1);
    killAllBut(match, 'b');
    const events = advance(match, nextRound);
    expect(match.phase).toBe('over');
    expect(events).toContainEqual(expect.objectContaining({ type: 'over' }));
  });
});

describe('lapins éliminés', () => {
  function withGhost() {
    const match = new Match(players('a', 'b', 'c'), defaultRules(), () => 0);
    advance(match, CONFIG.introSeconds + 0.1);
    shoot(match, 'a', 'c');
    return match;
  }

  it('un lapin éliminé devient un fantôme jusqu’à la fin de la manche (D-01)', () => {
    const match = withGhost();
    expect(match.ghosts.has('c')).toBe(true);
    killAllBut(match, 'a');
    advance(match, CONFIG.stepSeconds * 2);
    expect(match.ghosts.size).toBe(0);
  });

  it('un piège lâche une flèche au-dessus du curseur, puis attend sa recharge', () => {
    const match = withGhost();
    expect(match.ghostTrap('c')).toBe(true);
    expect(match.world.warnings).toHaveLength(1);
    expect(match.ghostTrap('c')).toBe(false);
    advance(match, CONFIG.ghostTrapCooldownSeconds);
    expect(match.ghostTrap('c')).toBe(true);
  });

  it('le curseur suit la croix', () => {
    const match = withGhost();
    const ghost = match.ghosts.get('c')!;
    const x = ghost.x;
    match.ghostMove('c', 1);
    advance(match, 0.1);
    expect(ghost.x).toBeGreaterThan(x);
  });

  it('le power-up le plus voté devient le prochain objet, puis un nouveau vote commence', () => {
    const match = withGhost();
    const round = match.voteRound;
    const voted = match.voteOptions[1]!;
    match.ghostVote('c', 1);
    expect(match.voteCounts()[1]).toBe(1);
    expect(match.world.choosePower()).toBe(voted);
    expect(match.voteRound).toBe(round + 1);
    expect(match.ghosts.get('c')!.vote).toBeNull();
  });

  it('sans vote, l’objet garde un power-up au hasard', () => {
    const match = withGhost();
    expect(match.world.choosePower()).toBeNull();
  });

  it('ne votent ni ne piègent quand l’hôte le désactive', () => {
    const rules: Rules = { ...defaultRules(), ghostVotes: false, ghostTraps: false };
    const match = new Match(players('a', 'b', 'c'), rules);
    advance(match, CONFIG.introSeconds + 0.1);
    shoot(match, 'a', 'c');
    expect(match.ghosts.size).toBe(0);
  });
});

describe('rattrapage', () => {
  it('les joueurs au score le plus bas reçoivent un buff au début de la manche (P-08)', () => {
    const match = new Match(players('a', 'b', 'c'), defaultRules(), () => 0);
    advance(match, CONFIG.introSeconds + 0.1);
    killAllBut(match, 'a');
    const events = advance(match, nextRound);
    const catchUps = events.filter((event) => event.type === 'catch-up');
    expect(catchUps.map((event) => event.type === 'catch-up' && event.player)).toEqual(['b', 'c']);
    expect(match.world.bunnies.get('b')!.shield).toBe(true);
    expect(match.world.bunnies.get('a')!.shield).toBe(false);
  });

  it('personne n’en reçoit quand tous les scores sont égaux', () => {
    const match = new Match(players('a', 'b'));
    advance(match, CONFIG.introSeconds + 0.1);
    killAllBut(match, null);
    const events = advance(match, nextRound);
    expect(events.some((event) => event.type === 'catch-up')).toBe(false);
  });
});
