import { describe, expect, it } from 'vitest';
import { Lobby } from './lobby.ts';
import { MAPS } from './map.ts';
import { POWER_IDS } from './powerups.ts';
import {
  SETTINGS,
  defaultRules,
  defaultSettings,
  rulesOf,
  valueOf,
  visibleSettings,
} from './settings.ts';

describe('réglages', () => {
  it('reprennent les valeurs par défaut du GDD', () => {
    expect(defaultRules()).toMatchObject({
      mode: 'rounds',
      target: 5,
      map: 'rotation',
      suddenDeathSeconds: 60,
      startArrows: 3,
      runSpeed: 9,
      jumpScale: 1,
      gameSpeed: 1,
      itemIntervalSeconds: 20,
      catchUp: true,
      ghostVotes: true,
      ghostTraps: true,
    });
    expect(defaultRules().powers).toEqual([...POWER_IDS]);
  });

  it('montrent l’objectif du mode choisi seulement', () => {
    const settings = defaultSettings();
    expect(visibleSettings(settings)).toContain('roundsTarget');
    expect(visibleSettings(settings)).not.toContain('pointsTarget');
    settings.choices.mode = 1;
    expect(visibleSettings(settings)).toContain('pointsTarget');
    expect(rulesOf(settings)).toMatchObject({ mode: 'points', target: 10 });
  });

  it('sans power-up, aucun objet ni vote', () => {
    const settings = defaultSettings();
    for (const id of POWER_IDS) settings.powers[id] = false;
    expect(rulesOf(settings)).toMatchObject({ itemIntervalSeconds: Infinity, ghostVotes: false });
  });

  it('la hauteur de saut change la vitesse du saut comme une racine carrée', () => {
    const settings = defaultSettings();
    settings.choices.jumpHeight = 3;
    expect(valueOf(settings, 'jumpHeight')).toBe(150);
    expect(rulesOf(settings).jumpScale).toBeCloseTo(Math.sqrt(1.5), 5);
  });
});

describe('thèmes', () => {
  it('chaque carte a son thème, que l’hôte peut remplacer', () => {
    expect(MAPS.map((map) => map.theme)).toEqual(['aero', 'candy', 'synthwave', 'aero', 'evil']);
    const settings = defaultSettings();
    expect(rulesOf(settings).theme).toBe('map');
    settings.choices.theme = SETTINGS.theme.options.findIndex((option) => option.value === 'evil');
    expect(rulesOf(settings).theme).toBe('evil');
  });
});

describe('avant la partie', () => {
  const connected = ['host', 'b', 'c'];

  function lobby() {
    const value = new Lobby();
    value.join('host', 0);
    value.join('b', 0);
    value.join('c', 5);
    return value;
  }

  it('donne un chapeau différent à chaque joueur (AV-01)', () => {
    const value = lobby();
    expect([value.hatOf('host'), value.hatOf('b'), value.hatOf('c')]).toEqual([0, 1, 5]);
  });

  it('saute les chapeaux déjà pris', () => {
    const value = lobby();
    value.input('b', 'left', 'host', connected);
    expect(value.hatOf('b')).toBe(7);
    // De 7 vers la droite : 0 est pris par l’hôte, b revient à 1.
    value.input('b', 'right', 'host', connected);
    expect(value.hatOf('b')).toBe(1);
  });

  it('un joueur prêt garde son chapeau ; Valider annule', () => {
    const value = lobby();
    value.input('b', 'confirm', 'host', connected);
    expect(value.ready.has('b')).toBe(true);
    value.input('b', 'right', 'host', connected);
    expect(value.hatOf('b')).toBe(1);
    value.input('b', 'confirm', 'host', connected);
    expect(value.ready.has('b')).toBe(false);
  });

  it('seul l’hôte change les réglages', () => {
    const value = lobby();
    value.input('b', 'down', 'host', connected);
    expect(value.cursor).toBe(0);
    value.input('host', 'down', 'host', connected);
    value.input('host', 'right', 'host', connected);
    expect(value.settings.choices.mode).toBe(1);
  });

  it('l’hôte active ou désactive un power-up', () => {
    const value = lobby();
    value.cursor = value.rows().findIndex((row) => row.type === 'power');
    value.input('host', 'confirm', 'host', connected);
    expect(value.settings.powers.shield).toBe(false);
  });

  it('l’hôte lance la partie quand tous les autres joueurs sont prêts', () => {
    const value = lobby();
    value.cursor = value.rows().length - 1;
    expect(value.input('host', 'confirm', 'host', connected)).toBe(null);
    value.input('b', 'confirm', 'host', connected);
    value.input('c', 'confirm', 'host', connected);
    expect(value.input('host', 'confirm', 'host', connected)).toBe('start');
  });

  it('l’hôte ouvre l’éditeur de cartes', () => {
    const value = lobby();
    value.cursor = value.rows().findIndex((row) => row.type === 'editor');
    expect(value.input('b', 'confirm', 'host', connected)).toBe(null);
    expect(value.input('host', 'confirm', 'host', connected)).toBe('editor');
  });

  it('un joueur parti libère son chapeau', () => {
    const value = lobby();
    value.leave('c');
    value.join('d', 5);
    expect(value.hatOf('d')).toBe(5);
  });
});
