import { describe, expect, it } from 'vitest';
import { GestureReader, directionOf } from './gestures.ts';
import { emptyIntent } from './world.ts';

function reader() {
  const gestures = new GestureReader();
  const intent = emptyIntent();
  const send = (c: string, k: string, d?: unknown, now = 0) =>
    gestures.read({ c, k, d }, intent, now);
  return { gestures, intent, send };
}

describe('directions de tir', () => {
  it.each([
    [1, 0, 0],
    [1, 0.4, 1],
    [1, 1, 2],
    [0, 1, 4],
    [-1, 0.1, 8],
    [-1, -0.4, 9],
    [-1, -1, 10],
    [0, -1, 12],
    [0.4, -1, 13],
    [1, -0.9, 14],
    [1, -0.4, 15],
  ])('(%d, %d) donne le secteur %d', (dx, dy, direction) => {
    expect(directionOf(dx, dy)).toBe(direction);
  });
});

describe('joystick et boutons', () => {
  it('lance un dash à l’appui du bouton', () => {
    const { intent, send } = reader();
    send('dash', 'down');
    expect(intent.dash).toBe(true);
  });

  it('court selon l’inclinaison du joystick, sauf dans la zone morte', () => {
    const { intent, send } = reader();
    send('move', 'move', [-0.8, 0.1]);
    expect(intent.move).toBe(-1);
    send('move', 'move', [0.2, -0.9]);
    expect(intent.move).toBe(0);
    send('move', 'move', [0.5, 0.5]);
    expect(intent.move).toBe(1);
    send('move', 'release');
    expect(intent.move).toBe(0);
  });

  it('saute à l’appui du bouton, pas au relâchement', () => {
    const { intent, send } = reader();
    send('jump', 'up');
    expect(intent.jump).toBe(false);
    send('jump', 'down');
    expect(intent.jump).toBe(true);
  });

  it('garde la course pendant un tir', () => {
    const { intent, send } = reader();
    send('move', 'move', [1, 0]);
    send('shoot', 'start', [0.5, 0.5]);
    expect(intent.move).toBe(1);
  });
});

describe('zone de tir', () => {
  it('tire dans la direction du glissement dès le seuil', () => {
    const { intent, send } = reader();
    send('shoot', 'start', [0.5, 0.5]);
    send('shoot', 'move', [0.55, 0.5]);
    expect(intent.shoot).toBeNull();
    send('shoot', 'move', [0.6, 0.6]);
    expect(intent.shoot).toBe(2);
  });

  it('tire devant soi sur un simple toucher', () => {
    const { intent, send } = reader();
    send('shoot', 'start', [0.5, 0.5]);
    send('shoot', 'end');
    expect(intent.shoot).toBe('facing');
  });

  it.each([
    ['up', 12],
    ['up-right', 14],
    ['down-left', 6],
  ])('tire avec le bouton « %s »', (swipe, direction) => {
    const { intent, send } = reader();
    send('shoot', 'swipe', swipe, 1000);
    expect(intent.shoot).toBe(direction);
  });

  it('ignore le « swipe » qui suit un glissement du doigt', () => {
    const { intent, send } = reader();
    send('shoot', 'start', [0.5, 0.5], 0);
    send('shoot', 'move', [0.5, 0.3], 10);
    send('shoot', 'end', undefined, 20);
    intent.shoot = null;
    send('shoot', 'swipe', 'up', 25);
    expect(intent.shoot).toBeNull();
  });
});
