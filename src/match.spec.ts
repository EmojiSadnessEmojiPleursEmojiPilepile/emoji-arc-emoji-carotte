import { describe, expect, it } from 'vitest';
import { CONFIG } from './config.ts';
import { parseMap } from './map.ts';
import { Match, type MatchEvent, type MatchPlayer } from './match.ts';

const map = parseMap();
const player = (id: string): MatchPlayer => ({ id, name: id, color: 0, hat: 0, connected: true });

function advance(match: Match, seconds: number): MatchEvent[] {
  const events: MatchEvent[] = [];
  for (let t = 0; t < seconds; t += CONFIG.stepSeconds)
    events.push(...match.update(CONFIG.stepSeconds));
  return events;
}

function killAllBut(match: Match, survivor: string | null): void {
  for (const bunny of match.world.bunnies.values()) {
    if (bunny.id !== survivor) match.setConnected(bunny.id, false);
  }
  for (const p of match.players.values()) p.connected = true;
}

describe('match en manches', () => {
  it('bloque les contrôles pendant le compte à rebours', () => {
    const match = new Match(map, [player('a'), player('b')]);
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
    const match = new Match(map, [player('a'), player('b'), player('c')]);
    advance(match, CONFIG.introSeconds + 0.1);
    killAllBut(match, 'b');
    advance(match, CONFIG.stepSeconds * 2);
    expect(match.phase).toBe('round-end');
    expect(match.roundWinner).toBe('b');
    expect(match.wins.get('b')).toBe(1);
    advance(match, CONFIG.roundEndSeconds + CONFIG.scoresSeconds + 0.1);
    expect(match.phase).toBe('intro');
    expect(match.round).toBe(2);
    expect(match.world.bunnies.size).toBe(3);
  });

  it('déclare une manche nulle quand tous les lapins meurent ensemble (M-03)', () => {
    const match = new Match(map, [player('a'), player('b')]);
    advance(match, CONFIG.introSeconds + 0.1);
    killAllBut(match, null);
    advance(match, CONFIG.stepSeconds * 2);
    expect(match.roundWinner).toBeNull();
    expect([...match.wins.values()]).toEqual([0, 0]);
  });

  it('termine le match à 5 manches gagnées, avec le classement', () => {
    const match = new Match(map, [player('a'), player('b')]);
    let over: MatchEvent | undefined;
    for (let round = 0; round < CONFIG.roundsToWin && !over; round += 1) {
      advance(match, CONFIG.introSeconds + 0.1);
      killAllBut(match, 'a');
      over = advance(match, CONFIG.roundEndSeconds + CONFIG.scoresSeconds + 0.2).find(
        (event) => event.type === 'over',
      );
    }
    expect(match.phase).toBe('over');
    expect(over).toEqual({
      type: 'over',
      results: [
        { playerId: 'a', score: 5, rank: 1 },
        { playerId: 'b', score: 0, rank: 2 },
      ],
    });
  });

  it('un joueur déconnecté revient à la manche suivante avec son score (N-07, N-08)', () => {
    const match = new Match(map, [player('a'), player('b'), player('c')]);
    advance(match, CONFIG.introSeconds + 0.1);
    match.setConnected('c', false);
    expect(match.world.bunnies.get('c')!.alive).toBe(false);
    killAllBut(match, 'a');
    advance(match, CONFIG.roundEndSeconds + CONFIG.scoresSeconds + 0.2);
    expect(match.world.bunnies.has('c')).toBe(true);
  });

  it('seul dans la manche, elle ne finit qu’à la mort du lapin', () => {
    const match = new Match(map, [player('a')]);
    advance(match, CONFIG.introSeconds + 1);
    expect(match.phase).toBe('play');
  });
});
