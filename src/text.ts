// Textes du jeu, en français et en anglais (langue du salon).
import { POWERS, type PowerId } from './powerups.ts';

export type Locale = 'fr' | 'en';

export function powerName(power: PowerId, locale: Locale): string {
  const info = POWERS[power];
  return `${info.icon} ${info[locale]}`;
}

export const TEXT = {
  fr: {
    title: 'Emoji ARC Emoji CAROTTE',
    round: (n: number) => `Manche ${n}`,
    roundWinner: (name: string) => `${name} gagne la manche !`,
    draw: 'Manche nulle',
    scores: 'Scores',
    targetRounds: (n: number) => `Premier à ${n} manches`,
    targetPoints: (n: number) => `Premier à ${n} points`,
    matchWinner: (name: string) => `${name} gagne le match !`,
    suddenDeathIn: (s: number) => `Mort subite dans ${s} s`,
    eliminated: 'Éliminé : attends la manche suivante.',
    moveLabel: 'Courir',
    jumpLabel: 'Sauter',
    dashLabel: 'Dash',
    shootLabel: 'Tirer : glisser dans une direction',

    lobbyStatusLabel: 'Ton lapin',
    navLabel: 'Choisir',
    confirmLabel: 'Valider',
    hatChoice: (hat: string) => `Chapeau : ${hat}. ◀ ▶ pour changer, Valider quand tu es prêt.`,
    readyWith: (hat: string) => `Prêt avec : ${hat}. Valider pour changer de chapeau.`,
    hostHint: (hat: string) =>
      `Tu es l'hôte (${hat}). Sur la TV : ▲ ▼ choisir, ◀ ▶ changer, Valider sur « Lancer ».`,
    lobbyTitle: 'Avant la partie',
    settingsTitle: 'Réglages',
    powersTitle: 'Power-ups',
    yourHat: 'Chapeau de l’hôte',
    on: 'Oui',
    off: 'Non',
    ready: 'Prêt',
    choosing: 'Choisit…',
    host: 'Hôte',
    start: 'Lancer la partie',
    waitReady: (n: number) => `En attente de ${n} joueur${n > 1 ? 's' : ''}`,
    hostHelp: (name: string) =>
      `${name} règle la partie : ▲ ▼ choisir · ◀ ▶ changer · Valider sur « Lancer »`,
    playersHelp: 'Joueurs : ◀ ▶ changer de chapeau · Valider = prêt',

    ghostLabel: 'Tu es éliminé',
    aimLabel: 'Déplacer le piège',
    trapLabel: 'Lâcher une flèche',
    voteLabel: (power: string) => `Voter : ${power}`,
    ghostStatus: (vote: string | null, trap: number | null) =>
      [
        'Éliminé jusqu’à la manche suivante.',
        vote === null ? null : `Ton vote : ${vote}.`,
        trap === null ? null : trap > 0 ? `Piège dans ${trap} s.` : 'Piège prêt !',
      ]
        .filter(Boolean)
        .join(' '),
    votePanel: 'Vote des éliminés : prochain objet',
    nobodyVoted: 'Personne n’a voté',

    itemSpawned: 'Un objet est apparu !',
    suddenDeath: 'Mort subite ! Les bords avancent, des flèches tombent.',
    shieldBroken: (name: string) => `Bouclier brisé : ${name}`,
    gotPower: (name: string, power: string) => `${name} prend ${power}`,
    debuffFor: (name: string, power: string) => `${name} lance ${power} sur ses ennemis !`,
    catchUp: (name: string, power: string) => `Rattrapage : ${power} pour ${name}`,
    multiKill: (name: string) => `${name} : élimination multiple !`,

    editor: '✏️ Éditeur',
    editorTitle: (map: string) => `Éditeur de cartes · ${map}`,
    editorHelp: 'Joystick : se déplacer · ◀ ▶ : bloc · Poser / Effacer (tenir pour peindre)',
    editorHostHelp: (name: string) =>
      `${name} : « Tester » lance une partie sur la carte, « Quitter » revient au salon`,
    blockLabel: 'Bloc',
    placeLabel: 'Poser',
    eraseLabel: 'Effacer',
    testLabel: 'Tester',
    quitLabel: 'Quitter',
    backToEditorLabel: '✏️ Éditeur',
    editorProblems: {
      spawns: 'Il faut au moins 2 points d’apparition (S) pour tester.',
      items: 'Il faut au moins 1 point d’objet (P) pour tester.',
    },
    blocks: {
      '#': 'Mur',
      '^': 'Pics vers le haut',
      v: 'Pics vers le bas',
      '<': 'Pics vers la gauche',
      '>': 'Pics vers la droite',
      B: 'Rebond',
      '~': 'Zone lente',
      '=': 'Bloc friable',
      H: 'Grillage',
      S: 'Apparition d’un lapin',
      P: 'Apparition d’un objet',
    },
  },
  en: {
    title: 'Emoji ARC Emoji CAROTTE',
    round: (n: number) => `Round ${n}`,
    roundWinner: (name: string) => `${name} wins the round!`,
    draw: 'Draw',
    scores: 'Scores',
    targetRounds: (n: number) => `First to ${n} rounds`,
    targetPoints: (n: number) => `First to ${n} points`,
    matchWinner: (name: string) => `${name} wins the match!`,
    suddenDeathIn: (s: number) => `Sudden death in ${s} s`,
    eliminated: 'Out: wait for the next round.',
    moveLabel: 'Run',
    jumpLabel: 'Jump',
    dashLabel: 'Dash',
    shootLabel: 'Shoot: swipe a direction',

    lobbyStatusLabel: 'Your bunny',
    navLabel: 'Choose',
    confirmLabel: 'Confirm',
    hatChoice: (hat: string) => `Hat: ${hat}. ◀ ▶ to change, Confirm when you are ready.`,
    readyWith: (hat: string) => `Ready with: ${hat}. Confirm to change your hat.`,
    hostHint: (hat: string) =>
      `You are the host (${hat}). On the TV: ▲ ▼ choose, ◀ ▶ change, Confirm on “Start”.`,
    lobbyTitle: 'Before the match',
    settingsTitle: 'Settings',
    powersTitle: 'Power-ups',
    yourHat: 'Host’s hat',
    on: 'Yes',
    off: 'No',
    ready: 'Ready',
    choosing: 'Choosing…',
    host: 'Host',
    start: 'Start the match',
    waitReady: (n: number) => `Waiting for ${n} player${n > 1 ? 's' : ''}`,
    hostHelp: (name: string) =>
      `${name} sets up the match: ▲ ▼ choose · ◀ ▶ change · Confirm on “Start”`,
    playersHelp: 'Players: ◀ ▶ change hat · Confirm = ready',

    ghostLabel: 'You are out',
    aimLabel: 'Move the trap',
    trapLabel: 'Drop an arrow',
    voteLabel: (power: string) => `Vote: ${power}`,
    ghostStatus: (vote: string | null, trap: number | null) =>
      [
        'Out until the next round.',
        vote === null ? null : `Your vote: ${vote}.`,
        trap === null ? null : trap > 0 ? `Trap in ${trap} s.` : 'Trap ready!',
      ]
        .filter(Boolean)
        .join(' '),
    votePanel: 'Eliminated players vote: next item',
    nobodyVoted: 'Nobody voted',

    itemSpawned: 'An item appeared!',
    suddenDeath: 'Sudden death! The edges close in, arrows fall.',
    shieldBroken: (name: string) => `Shield broken: ${name}`,
    gotPower: (name: string, power: string) => `${name} gets ${power}`,
    debuffFor: (name: string, power: string) => `${name} casts ${power} on the others!`,
    catchUp: (name: string, power: string) => `Catch-up: ${power} for ${name}`,
    multiKill: (name: string) => `${name}: multi-kill!`,

    editor: '✏️ Editor',
    editorTitle: (map: string) => `Map editor · ${map}`,
    editorHelp: 'Stick: move · ◀ ▶: block · Place / Erase (hold to paint)',
    editorHostHelp: (name: string) =>
      `${name}: “Test” plays the map, “Quit” goes back to the lobby`,
    blockLabel: 'Block',
    placeLabel: 'Place',
    eraseLabel: 'Erase',
    testLabel: 'Test',
    quitLabel: 'Quit',
    backToEditorLabel: '✏️ Editor',
    editorProblems: {
      spawns: 'At least 2 bunny spawns (S) are needed to test.',
      items: 'At least 1 item spawn (P) is needed to test.',
    },
    blocks: {
      '#': 'Wall',
      '^': 'Spikes up',
      v: 'Spikes down',
      '<': 'Spikes left',
      '>': 'Spikes right',
      B: 'Bounce',
      '~': 'Slow zone',
      '=': 'Crumbling block',
      H: 'Mesh',
      S: 'Bunny spawn',
      P: 'Item spawn',
    },
  },
} satisfies Record<Locale, Record<string, unknown>>;
