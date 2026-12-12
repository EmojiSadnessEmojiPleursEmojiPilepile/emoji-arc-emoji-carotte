import { THEMES, THEME_IDS, type ThemeId } from './art/themes.ts';
import { CONFIG } from './config.ts';
import { MAPS, type GameMap } from './map.ts';
import { DEBUFFS, POWER_IDS, type PowerId } from './powerups.ts';

// Réglages du salon (S-01), choisis par l'hôte avant le match.
type Text = { fr: string; en: string };
const same = (value: string): Text => ({ fr: value, en: value });

export interface SettingOption<T> {
  value: T;
  label: Text;
}

const percent = (value: number): SettingOption<number> => ({ value, label: same(`${value} %`) });
const seconds = (value: number): SettingOption<number> => ({ value, label: same(`${value} s`) });
const count = (value: number): SettingOption<number> => ({ value, label: same(String(value)) });
const toggle: SettingOption<boolean>[] = [
  { value: true, label: { fr: 'Oui', en: 'Yes' } },
  { value: false, label: { fr: 'Non', en: 'No' } },
];

export type Mode = 'rounds' | 'points';
// Carte : un index de MAPS, la rotation (une carte après l'autre), le hasard à chaque manche,
// ou une carte de l'éditeur (jamais proposée dans les réglages).
export type MapChoice = number | 'rotation' | 'random' | GameMap;
export type GhostRule = 'both' | 'vote' | 'traps' | 'off';
// Thème visuel : celui de chaque carte, ou un thème imposé pour toute la partie.
export type ThemeChoice = ThemeId | 'map';

export const SETTINGS = {
  mode: {
    label: { fr: 'Mode', en: 'Mode' },
    options: [
      { value: 'rounds', label: { fr: 'Manches', en: 'Rounds' } },
      { value: 'points', label: { fr: 'Points', en: 'Points' } },
    ] as SettingOption<Mode>[],
    initial: 0,
  },
  roundsTarget: {
    label: { fr: 'Manches pour gagner', en: 'Rounds to win' },
    options: [3, 5, 7].map(count),
    initial: 1,
  },
  pointsTarget: {
    label: { fr: 'Points pour gagner', en: 'Points to win' },
    options: [5, 10, 15, 20].map(count),
    initial: 1,
  },
  map: {
    label: { fr: 'Carte', en: 'Map' },
    options: [
      { value: 'rotation', label: { fr: 'Chacune son tour', en: 'Rotation' } },
      { value: 'random', label: { fr: 'Au hasard', en: 'Random' } },
      ...MAPS.map((map, index) => ({ value: index, label: map.name })),
    ] as SettingOption<MapChoice>[],
    initial: 0,
  },
  theme: {
    label: { fr: 'Thème', en: 'Theme' },
    options: [
      { value: 'map', label: { fr: 'Selon la carte', en: 'Per map' } },
      ...THEME_IDS.map((id) => ({ value: id, label: THEMES[id].name })),
    ] as SettingOption<ThemeChoice>[],
    initial: 0,
  },
  suddenDeath: {
    label: { fr: 'Mort subite après', en: 'Sudden death after' },
    options: [
      ...[30, 45, 60, 90, 120].map(seconds),
      { value: Infinity, label: { fr: 'Jamais', en: 'Never' } },
    ],
    initial: 2,
  },
  startArrows: {
    label: { fr: 'Flèches au départ', en: 'Starting arrows' },
    options: [1, 2, 3, 4, 5, 6].map(count),
    initial: 2,
  },
  runSpeed: {
    label: { fr: 'Vitesse de course', en: 'Running speed' },
    options: [75, 100, 125, 150].map(percent),
    initial: 1,
  },
  jumpHeight: {
    label: { fr: 'Hauteur de saut', en: 'Jump height' },
    options: [75, 100, 125, 150].map(percent),
    initial: 1,
  },
  gameSpeed: {
    label: { fr: 'Vitesse du jeu', en: 'Game speed' },
    options: [100, 75, 50].map(percent),
    initial: 0,
  },
  items: {
    label: { fr: 'Objets', en: 'Items' },
    // Secondes entre deux objets ; Infinity : aucun objet.
    options: [
      { value: 30, label: { fr: 'Rares', en: 'Rare' } },
      { value: CONFIG.itemIntervalSeconds, label: { fr: 'Normaux', en: 'Normal' } },
      { value: 12, label: { fr: 'Fréquents', en: 'Frequent' } },
      { value: Infinity, label: { fr: 'Aucun', en: 'None' } },
    ],
    initial: 1,
  },
  catchUp: {
    label: { fr: 'Rattrapage', en: 'Catch-up buff' },
    options: toggle,
    initial: 0,
  },
  ghosts: {
    label: { fr: 'Lapins éliminés', en: 'Eliminated bunnies' },
    options: [
      { value: 'both', label: { fr: 'Votent et piègent', en: 'Vote and trap' } },
      { value: 'vote', label: { fr: 'Votent', en: 'Vote' } },
      { value: 'traps', label: { fr: 'Piègent', en: 'Trap' } },
      { value: 'off', label: { fr: 'Attendent', en: 'Wait' } },
    ] as SettingOption<GhostRule>[],
    initial: 0,
  },
} as const;

export type SettingId = keyof typeof SETTINGS;
export const SETTING_IDS = Object.keys(SETTINGS) as SettingId[];

// Choix de l'hôte : un index d'option par réglage, et les power-ups activés (P-10).
export interface Settings {
  choices: Record<SettingId, number>;
  powers: Record<PowerId, boolean>;
}

export function defaultSettings(): Settings {
  const choices = Object.fromEntries(SETTING_IDS.map((id) => [id, SETTINGS[id].initial])) as Record<
    SettingId,
    number
  >;
  const powers = Object.fromEntries(POWER_IDS.map((id) => [id, true])) as Record<PowerId, boolean>;
  return { choices, powers };
}

type ValueOf<K extends SettingId> = (typeof SETTINGS)[K]['options'][number]['value'];

export function valueOf<K extends SettingId>(settings: Settings, id: K): ValueOf<K> {
  const options = SETTINGS[id].options as readonly SettingOption<ValueOf<K>>[];
  return options[settings.choices[id]]!.value;
}

// Le réglage d'objectif qui ne correspond pas au mode choisi est caché.
export function visibleSettings(settings: Settings): SettingId[] {
  const mode = valueOf(settings, 'mode');
  return SETTING_IDS.filter(
    (id) =>
      !(id === 'roundsTarget' && mode !== 'rounds') &&
      !(id === 'pointsTarget' && mode !== 'points'),
  );
}

// Change l'option d'un réglage d'un cran ; la liste boucle.
export function shiftSetting(settings: Settings, id: SettingId, delta: number): void {
  const length = SETTINGS[id].options.length;
  settings.choices[id] = (((settings.choices[id] + delta) % length) + length) % length;
}

// Règles d'un match, calculées une fois à partir des réglages.
export interface Rules {
  mode: Mode;
  target: number;
  map: MapChoice;
  theme: ThemeChoice;
  suddenDeathSeconds: number;
  startArrows: number;
  runSpeed: number;
  jumpScale: number;
  gameSpeed: number;
  itemIntervalSeconds: number;
  powers: PowerId[];
  catchUp: boolean;
  ghostVotes: boolean;
  ghostTraps: boolean;
}

export function rulesOf(settings: Settings): Rules {
  const mode = valueOf(settings, 'mode');
  const ghosts = valueOf(settings, 'ghosts');
  const powers = POWER_IDS.filter((id) => settings.powers[id]);
  const itemIntervalSeconds = powers.length > 0 ? valueOf(settings, 'items') : Infinity;
  return {
    mode,
    target:
      mode === 'rounds' ? valueOf(settings, 'roundsTarget') : valueOf(settings, 'pointsTarget'),
    map: valueOf(settings, 'map'),
    theme: valueOf(settings, 'theme'),
    suddenDeathSeconds: valueOf(settings, 'suddenDeath'),
    startArrows: valueOf(settings, 'startArrows'),
    runSpeed: (CONFIG.runSpeed * valueOf(settings, 'runSpeed')) / 100,
    // La vitesse d'un saut varie comme la racine de sa hauteur.
    jumpScale: Math.sqrt(valueOf(settings, 'jumpHeight') / 100),
    gameSpeed: valueOf(settings, 'gameSpeed') / 100,
    itemIntervalSeconds,
    powers,
    catchUp: valueOf(settings, 'catchUp'),
    // Le vote choisit le prochain objet : sans objet, il n'a pas lieu.
    ghostVotes: (ghosts === 'both' || ghosts === 'vote') && Number.isFinite(itemIntervalSeconds),
    ghostTraps: ghosts === 'both' || ghosts === 'traps',
  };
}

export function defaultRules(): Rules {
  return rulesOf(defaultSettings());
}

// Le rattrapage donne un buff, jamais un debuff (P-08).
export function enabledBuffs(rules: Rules): PowerId[] {
  return rules.powers.filter((power) => !DEBUFFS.includes(power));
}
