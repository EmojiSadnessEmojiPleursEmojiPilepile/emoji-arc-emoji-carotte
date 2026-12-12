import { HAT_NAMES } from './hats.ts';
import { POWER_IDS, type PowerId } from './powerups.ts';
import {
  defaultSettings,
  shiftSetting,
  visibleSettings,
  type SettingId,
  type Settings,
} from './settings.ts';

// Écran d'avant-partie (S-01) : chaque joueur choisit son chapeau, l'hôte règle la partie.
// Tous les joueurs ont une croix et un bouton « Valider ».

export type LobbyRow =
  | { type: 'hat' }
  | { type: 'setting'; id: SettingId }
  | { type: 'power'; id: PowerId }
  | { type: 'editor' }
  | { type: 'start' };

export type LobbyAction = 'up' | 'down' | 'left' | 'right' | 'confirm';
// Ce que l'hôte demande en validant : lancer la partie ou ouvrir l'éditeur de cartes.
export type LobbyResult = 'start' | 'editor' | null;

const HAT_COUNT = HAT_NAMES.length;

export class Lobby {
  readonly settings: Settings = defaultSettings();
  // Chapeau de chaque joueur : deux joueurs n'ont jamais le même (AV-01, AV-02).
  readonly hats = new Map<string, number>();
  readonly ready = new Set<string>();
  // Ligne choisie par l'hôte.
  cursor = 0;

  rows(): LobbyRow[] {
    return [
      { type: 'hat' },
      ...visibleSettings(this.settings).map((id) => ({ type: 'setting' as const, id })),
      ...POWER_IDS.map((id) => ({ type: 'power' as const, id })),
      { type: 'editor' },
      { type: 'start' },
    ];
  }

  // Le joueur garde le chapeau demandé s'il est libre, sinon il prend le premier libre.
  join(playerId: string, preferredHat: number): void {
    if (this.hats.has(playerId)) return;
    this.hats.set(playerId, this.#freeHat(playerId, preferredHat, 1));
  }

  leave(playerId: string): void {
    this.hats.delete(playerId);
    this.ready.delete(playerId);
  }

  hatOf(playerId: string): number {
    return this.hats.get(playerId) ?? 0;
  }

  // Tous les autres joueurs connectés sont prêts : l'hôte peut lancer.
  canStart(connected: readonly string[], hostId: string | null): boolean {
    return connected.every((id) => id === hostId || this.ready.has(id));
  }

  // Renvoie la demande de l'hôte quand il valide « Lancer » ou « Éditeur ».
  input(
    playerId: string,
    action: LobbyAction,
    hostId: string | null,
    connected: readonly string[],
  ): LobbyResult {
    if (playerId !== hostId) {
      if (action === 'confirm') {
        if (this.ready.has(playerId)) this.ready.delete(playerId);
        else this.ready.add(playerId);
      } else if ((action === 'left' || action === 'right') && !this.ready.has(playerId)) {
        this.#shiftHat(playerId, action === 'left' ? -1 : 1);
      }
      return null;
    }
    const rows = this.rows();
    if (action === 'up' || action === 'down') {
      const delta = action === 'up' ? -1 : 1;
      this.cursor = (this.cursor + delta + rows.length) % rows.length;
      return null;
    }
    const row = rows[Math.min(this.cursor, rows.length - 1)]!;
    const delta = action === 'left' ? -1 : 1;
    if (row.type === 'hat' && action !== 'confirm') this.#shiftHat(playerId, delta);
    else if (row.type === 'setting' && action !== 'confirm')
      shiftSetting(this.settings, row.id, delta);
    else if (row.type === 'power') this.settings.powers[row.id] = !this.settings.powers[row.id];
    else if (row.type === 'editor' && action === 'confirm') return 'editor';
    else if (row.type === 'start' && action === 'confirm') {
      return this.canStart(connected, hostId) ? 'start' : null;
    }
    return null;
  }

  #taken(playerId: string, hat: number): boolean {
    for (const [id, other] of this.hats) if (id !== playerId && other === hat) return true;
    return false;
  }

  #freeHat(playerId: string, from: number, delta: number): number {
    for (let i = 0; i < HAT_COUNT; i += 1) {
      const hat = (((from + i * delta) % HAT_COUNT) + HAT_COUNT) % HAT_COUNT;
      if (!this.#taken(playerId, hat)) return hat;
    }
    return from;
  }

  #shiftHat(playerId: string, delta: number): void {
    const current = this.hatOf(playerId);
    this.hats.set(playerId, this.#freeHat(playerId, current + delta, delta));
  }
}
