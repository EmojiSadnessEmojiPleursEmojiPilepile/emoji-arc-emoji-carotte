// Power-ups du GDD (section 8) : 8 buffs pour celui qui ramasse l'objet, 4 debuffs pour ses ennemis.
export const POWER_IDS = [
  'shield',
  'explosive',
  'bouncing',
  'hitscan',
  'multishot',
  'trap',
  'infinite',
  'ghost-dash',
  'dizzy',
  'reverse-shot',
  'slow',
  'strip',
] as const;
export type PowerId = (typeof POWER_IDS)[number];

// Power-ups qui changent les flèches tirées : chacun a son compteur de tirs (P-06).
export const ARROW_POWERS = ['explosive', 'bouncing', 'hitscan', 'multishot', 'trap'] as const;
export type ArrowPower = (typeof ARROW_POWERS)[number];

export const DEBUFFS: readonly PowerId[] = ['dizzy', 'reverse-shot', 'slow', 'strip'];

export function isDebuff(power: PowerId): boolean {
  return DEBUFFS.includes(power);
}

export interface PowerInfo {
  // Icône affichée avec le nom : l'information n'est jamais donnée par l'icône seule (C-10).
  icon: string;
  fr: string;
  en: string;
}

export const POWERS: Record<PowerId, PowerInfo> = {
  shield: { icon: '🛡️', fr: 'Bouclier', en: 'Shield' },
  explosive: { icon: '💥', fr: 'Flèches explosives', en: 'Explosive arrows' },
  bouncing: { icon: '🏀', fr: 'Flèches rebondissantes', en: 'Bouncing arrows' },
  hitscan: { icon: '⚡', fr: 'Flèches éclair', en: 'Lightning arrows' },
  multishot: { icon: '🔱', fr: 'Tir multiple', en: 'Multishot' },
  trap: { icon: '🌀', fr: 'Flèches pièges', en: 'Trap arrows' },
  infinite: { icon: '♾️', fr: 'Munitions infinies', en: 'Infinite ammo' },
  'ghost-dash': { icon: '👻', fr: 'Dash fantôme', en: 'Ghost dash' },
  dizzy: { icon: '😵', fr: 'Vertige', en: 'Dizzy' },
  'reverse-shot': { icon: '🔄', fr: 'Tir inversé', en: 'Reversed aim' },
  slow: { icon: '🐌', fr: 'Lenteur', en: 'Slowness' },
  strip: { icon: '🧹', fr: 'Retrait', en: 'Strip' },
};

// Tire au hasard un élément d'une liste non vide.
export function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))]!;
}

// Tire au hasard au plus n éléments différents d'une liste.
export function pickMany<T>(items: readonly T[], n: number, random: () => number): T[] {
  const pool = [...items];
  const chosen: T[] = [];
  while (chosen.length < n && pool.length > 0) {
    const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
    chosen.push(pool.splice(index, 1)[0]!);
  }
  return chosen;
}
