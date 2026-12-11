// Textes du jeu, en français et en anglais (langue du salon).
export type Locale = 'fr' | 'en';

export const TEXT = {
  fr: {
    round: (n: number) => `Manche ${n}`,
    roundWinner: (name: string) => `${name} gagne la manche !`,
    draw: 'Manche nulle',
    scores: 'Scores',
    target: (n: number) => `Premier à ${n} manches`,
    matchWinner: (name: string) => `${name} gagne le match !`,
    arrows: (n: number, max: number) => `Flèches : ${n} / ${max}`,
    emptyQuiver: 'Carquois vide !',
    eliminated: 'Éliminé : attends la manche suivante.',
    getReady: 'Prépare-toi…',
    waiting: 'Tu joues à la prochaine manche.',
    moveLabel: 'Courir',
    jumpLabel: 'Sauter',
    shootLabel: 'Tirer : glisser dans une direction',
    statusLabel: 'Ton carquois',
  },
  en: {
    round: (n: number) => `Round ${n}`,
    roundWinner: (name: string) => `${name} wins the round!`,
    draw: 'Draw',
    scores: 'Scores',
    target: (n: number) => `First to ${n} rounds`,
    matchWinner: (name: string) => `${name} wins the match!`,
    arrows: (n: number, max: number) => `Arrows: ${n} / ${max}`,
    emptyQuiver: 'Empty quiver!',
    eliminated: 'Out: wait for the next round.',
    getReady: 'Get ready…',
    waiting: 'You play in the next round.',
    moveLabel: 'Run',
    jumpLabel: 'Jump',
    shootLabel: 'Shoot: swipe a direction',
    statusLabel: 'Your quiver',
  },
} satisfies Record<Locale, Record<string, unknown>>;
