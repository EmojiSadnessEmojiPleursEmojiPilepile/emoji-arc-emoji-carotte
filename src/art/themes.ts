import { dark, seeded, type Defs, type Stop } from './svg.ts';

// Quatre thèmes visuels « gummy » : matières des lapins, décor et surfaces.
// Coordonnées en unités : 1 tuile = 100.

export const THEME_IDS = ['aero', 'synthwave', 'evil', 'candy'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

type Text = { fr: string; en: string };

export interface Theme {
  name: Text;
  // Lapins.
  outline: boolean;
  outlineColor: (color: string) => string;
  outlineWidth: number;
  top: number;
  bottom: number;
  core: number;
  gloss: number;
  belly: number;
  eye: string;
  eyeGlint: string;
  iris: string | null;
  rim: string | null;
  nose: string;
  blush: string;
  innerEar: string;
  fang: boolean;
  bow: [light: string, mid: string, dark: string];
  string: string;
  grip: string;
  bowGlow: string | null;
  carrotGlow: string | null;
  // Décor et surfaces.
  bg: (d: Defs, w: number, h: number) => string;
  // Murs : les murs voisins forment un seul bloc (voir walls() dans pieces.ts).
  wall: {
    fill: Stop[];
    stroke: string;
    width: number;
    gloss: { color: string; opacity: number };
    // Détails d'un rectangle de murs ; openBelow(i) : rien sous sa i-ème colonne.
    deco: (x: number, y: number, w: number, h: number, openBelow: (i: number) => boolean) => string;
  };
  spike: { fill: Stop[]; stroke: string | null; glow: string | null };
  bounce: {
    fill: Stop[];
    stroke: string | null;
    chevron: string | null;
    glow: string | null;
    eye: boolean;
  };
  slow: {
    fill: string;
    opacity: number;
    wave: string;
    bubble: string;
    glow: string | null;
    scan: string | null;
    eyes: boolean;
    stroke: string | null;
  };
  crumble: {
    base: [string, string, string];
    stroke: string | null;
    dots: string;
    crack: string;
    glow: string | null;
    wafer: boolean;
  };
  item: { ring: string; tint: string };
  mesh: { frame: string; wire: string; glow: string | null };
  // Murs de mort subite : motif d'une tuile (100 × 100), répété, et couleur du bord.
  border: { pattern: (d: Defs) => string; edge: string };
}

// --- Éléments de décor ---------------------------------------------------------------------------

function cloud(x: number, y: number, s: number, color: string, opacity: number): string {
  return `<g opacity="${opacity}" fill="${color}"><circle cx="${x}" cy="${y}" r="${34 * s}"/><circle cx="${x + 40 * s}" cy="${y - 18 * s}" r="${42 * s}"/><circle cx="${x + 86 * s}" cy="${y}" r="${32 * s}"/><rect x="${x}" y="${y - 6 * s}" width="${86 * s}" height="${38 * s}" rx="${18 * s}"/></g>`;
}

function bubbles(
  w: number,
  h: number,
  n: number,
  seed: number,
  k: number,
  color: string,
  fillOpacity = 0.08,
  shine = '#fff',
): string {
  const rnd = seeded(seed);
  let out = '';
  for (let i = 0; i < n; i += 1) {
    const r = (6 + rnd() * 22) * k;
    const x = rnd() * w;
    const y = rnd() * h * 0.8;
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity="${fillOpacity}" stroke="${color}" stroke-opacity=".55" stroke-width="${2 * k}"/><ellipse cx="${x - r * 0.35}" cy="${y - r * 0.4}" rx="${r * 0.3}" ry="${r * 0.18}" fill="${shine}" opacity=".7"/>`;
  }
  return out;
}

function stars(w: number, h: number, n: number, seed: number, k: number): string {
  const rnd = seeded(seed);
  let out = '';
  for (let i = 0; i < n; i += 1) {
    out += `<circle cx="${rnd() * w}" cy="${rnd() * h}" r="${(0.8 + rnd() * 2.2) * k}" fill="#fff" opacity="${0.3 + rnd() * 0.6}"/>`;
  }
  return out;
}

function palm(x: number, base: number, s: number, color: string): string {
  const frond = (a: number) => {
    const c = Math.cos(a);
    const n = Math.sin(a);
    return `<path d="M0 0 C${30 * c} ${-30 + 30 * n} ${80 * c} ${-10 + 70 * n} ${120 * c} ${30 + 90 * n} C${70 * c} ${10 + 50 * n} ${30 * c} ${-10 + 20 * n} 0 6Z" fill="${color}"/>`;
  };
  return `<g transform="translate(${x} ${base}) scale(${s} ${Math.abs(s)})"><path d="M-6 0 C-2 -120 18 -220 40 -300 L52 -298 C32 -220 14 -120 8 0Z" fill="${color}"/><g transform="translate(46 -300)">${[-2.8, -2.2, -1.6, -0.9, -0.3, 0.3].map(frond).join('')}</g></g>`;
}

function deadTree(x: number, base: number, s: number): string {
  return `<g transform="translate(${x} ${base}) scale(${s})" stroke="#000" stroke-linecap="round" fill="none"><path d="M0 0 C4 -60 -6 -120 6 -180" stroke-width="22"/><path d="M4 -110 C30 -130 46 -150 70 -150" stroke-width="10"/><path d="M58 -150 C66 -170 64 -184 76 -196" stroke-width="5"/><path d="M2 -150 C-26 -170 -40 -190 -66 -196" stroke-width="9"/><path d="M-46 -188 C-52 -206 -48 -220 -58 -232" stroke-width="4"/><path d="M6 -180 C10 -200 4 -214 14 -236" stroke-width="7"/><path d="M-66 -196 L-84 -192" stroke-width="4"/></g>`;
}

function bat(x: number, y: number, s: number): string {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 q-10 -12 -24 -6 q8 3 10 9 q5 -7 14 -5 q9 -2 14 5 q2 -6 10 -9 q-14 -6 -24 6Z" fill="#000"/><circle cx="${x - 2 * s}" cy="${y - s}" r="${1.1 * s}" fill="#ff2030"/><circle cx="${x + 2 * s}" cy="${y - s}" r="${1.1 * s}" fill="#ff2030"/>`;
}

// Bandes en diagonale qui se raccordent d'une tuile à l'autre (période 50).
function stripes(color: string, opacity = 1): string {
  let out = '';
  for (let k = -2; k <= 2; k += 1) {
    const x = k * 50;
    out += `<path d="M${x} 0 L${x + 25} 0 L${x + 125} 100 L${x + 100} 100Z" fill="${color}" opacity="${opacity}"/>`;
  }
  return out;
}

// --- Thèmes --------------------------------------------------------------------------------------

const aero: Theme = {
  name: { fr: 'Gelée Aero', en: 'Aero Jelly' },
  outline: true,
  outlineColor: (c) => dark(c, 0.45),
  outlineWidth: 4,
  top: 0.42,
  bottom: 0.28,
  core: 0.5,
  gloss: 0.8,
  belly: 0.24,
  eye: '#1d1430',
  eyeGlint: '#ffffff',
  iris: null,
  rim: null,
  nose: '#ff6f9f',
  blush: '#ff6f9f',
  innerEar: '#ffb3cf',
  fang: false,
  bow: ['#ffe0a8', '#d98a3a', '#8a4e18'],
  string: '#ffffff',
  grip: '#7a3fa0',
  bowGlow: null,
  carrotGlow: null,
  bg(d, w, h) {
    const k = h / 900;
    const sky = d.lin([
      [0, '#2aa3ec'],
      [0.55, '#9be3ff'],
      [1, '#e9fbff'],
    ]);
    const sun = d.rad([
      [0, '#ffffff', 1],
      [0.25, '#fff8d0', 0.85],
      [1, '#fff8d0', 0],
    ]);
    const hillA = d.lin([
      [0, '#9ef27a'],
      [1, '#1f9a3b'],
    ]);
    const hillB = d.lin([
      [0, '#c8ff9a'],
      [1, '#3cb94a'],
    ]);
    return `<rect width="${w}" height="${h}" fill="${sky}"/><circle cx="${w * 0.82}" cy="${h * 0.16}" r="${h * 0.42}" fill="${sun}"/>${cloud(w * 0.08, h * 0.2, 1.3 * k, '#fff', 0.9)}${cloud(w * 0.42, h * 0.12, 0.9 * k, '#fff', 0.75)}${cloud(w * 0.6, h * 0.32, 1.1 * k, '#fff', 0.6)}<ellipse cx="${w * 0.25}" cy="${h * 1.02}" rx="${w * 0.45}" ry="${h * 0.42}" fill="${hillB}"/><ellipse cx="${w * 0.78}" cy="${h * 1.08}" rx="${w * 0.5}" ry="${h * 0.45}" fill="${hillA}"/><path d="M${w * 0.42} ${h * 0.7} Q${w * 0.72} ${h * 0.6} ${w} ${h * 0.68}" fill="none" stroke="#fff" stroke-width="${10 * k}" opacity=".35" stroke-linecap="round"/>${bubbles(w, h, Math.round((14 * w) / 2000), 7, k, '#ffffff')}`;
  },
  wall: {
    fill: [
      [0, '#8fe8ff'],
      [0.45, '#2bb0e8'],
      [1, '#0a64a3'],
    ],
    stroke: '#064b7c',
    width: 4,
    gloss: { color: '#ffffff', opacity: 0.55 },
    deco: (x, y, w, h) =>
      `<circle cx="${x + w - 22}" cy="${y + h - 20}" r="5" fill="#fff" opacity=".35"/>`,
  },
  spike: {
    fill: [
      [0, '#ffd0da'],
      [0.35, '#ff5a78'],
      [1, '#c0102e'],
    ],
    stroke: '#8a0a20',
    glow: null,
  },
  bounce: {
    fill: [
      [0, '#eaffa0'],
      [0.5, '#8ee23a'],
      [1, '#3a9a1c'],
    ],
    stroke: '#2a7414',
    chevron: '#ffffff',
    glow: null,
    eye: false,
  },
  slow: {
    fill: '#ffb21f',
    opacity: 0.42,
    wave: '#fff3c4',
    bubble: '#fff6d8',
    glow: null,
    scan: null,
    eyes: false,
    stroke: null,
  },
  crumble: {
    base: ['#ffe0a8', '#e2a35a', '#a96a2b'],
    stroke: '#7a4a1c',
    dots: '#8a5a2b',
    crack: '#5a3412',
    glow: null,
    wafer: false,
  },
  item: { ring: '#ffffff', tint: '#7fdcff' },
  mesh: { frame: '#0a64a3', wire: '#d8f8ff', glow: null },
  border: {
    pattern: () =>
      `<rect width="100" height="100" fill="#d8142e"/>${stripes('#ff6a7e', 0.7)}<circle cx="30" cy="62" r="9" fill="#fff" opacity=".35"/><circle cx="72" cy="24" r="5" fill="#fff" opacity=".45"/><circle cx="78" cy="80" r="3" fill="#fff" opacity=".4"/>`,
    edge: '#ffffff',
  },
};

const synthwave: Theme = {
  name: { fr: 'Synthwave', en: 'Synthwave' },
  outline: true,
  outlineColor: (c) => dark(c, 0.45),
  outlineWidth: 4,
  top: 0.38,
  bottom: 0.4,
  core: 0.45,
  gloss: 0.85,
  belly: 0.16,
  eye: '#0c0818',
  eyeGlint: '#ff4fd8',
  iris: null,
  rim: '#7ff6ff',
  nose: '#ff4fd8',
  blush: '#ff4fd8',
  innerEar: '#ff9be6',
  fang: false,
  bow: ['#ffffff', '#ff4fd8', '#6a0a5a'],
  string: '#7ff6ff',
  grip: '#36e0ff',
  bowGlow: '#ff4fd8',
  carrotGlow: '#ff8a3d',
  bg(d, w, h) {
    const k = h / 900;
    const horizon = h * 0.64;
    const sky = d.lin([
      [0, '#0d0221'],
      [0.45, '#3b0a57'],
      [0.8, '#a3195b'],
      [1, '#ff6a3d'],
    ]);
    const sunFill = d.lin([
      [0, '#ffe46b'],
      [0.5, '#ff8a3d'],
      [1, '#ff2f8e'],
    ]);
    const sunR = 200 * k;
    const sx = w * 0.5;
    const sy = horizon - 40 * k;
    let gaps = '';
    for (let i = 0; i < 7; i += 1) {
      gaps += `<rect x="${sx - sunR}" y="${sy + (-10 + i * 30) * k}" width="${sunR * 2}" height="${(4 + i * 3.5) * k}" fill="#3b0a57"/>`;
    }
    const sunClip = d.clip(`<circle cx="${sx}" cy="${sy}" r="${sunR}"/>`);
    const mountains = (points: [number, number][]) =>
      `<path d="M0 ${horizon} ${points.map(([x, y]) => `L${x * w} ${horizon - y * k}`).join(' ')} L${w} ${horizon}Z" fill="#1a0533" stroke="#36e0ff" stroke-width="${3 * k}" stroke-linejoin="round"/>`;
    let grid = '';
    const step = w / 60;
    for (let i = -30; i <= 30; i += 1) {
      grid += `<line x1="${w / 2 + i * step}" y1="${horizon}" x2="${w / 2 + i * step * 7}" y2="${h}" stroke="#ff4fd8" stroke-opacity=".6" stroke-width="${2.5 * k}"/>`;
    }
    for (let i = 0; i < 8; i += 1) {
      const y = horizon + (h - horizon) * Math.pow(i / 7, 1.8);
      grid += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#ff4fd8" stroke-opacity=".55" stroke-width="${2.5 * k}"/>`;
    }
    return `<rect width="${w}" height="${h}" fill="${sky}"/>${stars(w, h * 0.45, Math.round((60 * w) / 2000), 3, k)}<circle cx="${sx}" cy="${sy}" r="${sunR + 60 * k}" fill="#ff2f8e" opacity=".25" filter="${d.blur(40 * k)}"/><g clip-path="${sunClip}"><circle cx="${sx}" cy="${sy}" r="${sunR}" fill="${sunFill}"/>${gaps}</g>${mountains(
      [
        [0.05, 60],
        [0.12, 140],
        [0.2, 80],
        [0.28, 170],
        [0.36, 90],
        [0.4, 30],
      ],
    )}${mountains([
      [0.6, 40],
      [0.68, 150],
      [0.75, 70],
      [0.84, 190],
      [0.92, 100],
      [0.98, 50],
    ])}<rect y="${horizon}" width="${w}" height="${h - horizon}" fill="#12032a"/>${grid}<line x1="0" y1="${horizon}" x2="${w}" y2="${horizon}" stroke="#ff9be6" stroke-width="${4 * k}"/>${palm(w * 0.06, horizon + 10 * k, 0.9 * k, '#0d0221')}${palm(w * 0.94, horizon + 10 * k, -0.8 * k, '#0d0221')}`;
  },
  wall: {
    fill: [
      [0, '#4a2a8a'],
      [0.5, '#22104a'],
      [1, '#0d0624'],
    ],
    stroke: '#ff4fd8',
    width: 3.5,
    gloss: { color: '#7ff6ff', opacity: 0.35 },
    deco: (x, y, w, h) =>
      `<circle cx="${x + w - 22}" cy="${y + h - 20}" r="4" fill="#7ff6ff" opacity=".7"/>`,
  },
  spike: {
    fill: [
      [0, '#ffffff'],
      [0.4, '#c3c8e8'],
      [0.7, '#5a5288'],
      [1, '#1c1438'],
    ],
    stroke: '#ff4fd8',
    glow: '#ff2fa8',
  },
  bounce: {
    fill: [
      [0, '#efffb0'],
      [0.5, '#b6ff3d'],
      [1, '#4a9a0a'],
    ],
    stroke: '#e4ff9a',
    chevron: '#16300a',
    glow: '#b6ff3d',
    eye: false,
  },
  slow: {
    fill: '#2f7bff',
    opacity: 0.42,
    wave: '#bfe0ff',
    bubble: '#d8ecff',
    glow: '#2f7bff',
    scan: '#bfe0ff',
    eyes: false,
    stroke: null,
  },
  crumble: {
    base: ['#6a3a9a', '#3a1a5e', '#1a0a30'],
    stroke: '#ff4fd8',
    dots: '#9a6ad0',
    crack: '#7ff6ff',
    glow: '#7ff6ff',
    wafer: false,
  },
  item: { ring: '#7ff6ff', tint: '#ff4fd8' },
  mesh: { frame: '#ff4fd8', wire: '#7ff6ff', glow: '#36e0ff' },
  border: {
    pattern: () =>
      '<rect width="100" height="100" fill="#2a0640"/><path d="M50 0 V100 M0 50 H100" stroke="#7ff6ff" stroke-width="2" opacity=".35"/><path d="M0 0 H100 M0 100 H100 M0 0 V100 M100 0 V100" stroke="#ff4fd8" stroke-width="6"/><circle cx="50" cy="50" r="4" fill="#ff9be6"/>',
    edge: '#7ff6ff',
  },
};

const evil: Theme = {
  name: { fr: 'Evil', en: 'Evil' },
  outline: true,
  outlineColor: (c) => dark(c, 0.75),
  outlineWidth: 4.5,
  top: 0.22,
  bottom: 0.6,
  core: 0.3,
  gloss: 0.7,
  belly: 0.1,
  eye: '#07000a',
  eyeGlint: '#ff2030',
  iris: '#ff2030',
  // Liseré pâle façon clair de lune : il détache les lapins du décor rouge.
  rim: '#ffd2c2',
  nose: '#3a0010',
  blush: '#8a0020',
  innerEar: '#5a0a1a',
  fang: true,
  bow: ['#6a1a24', '#2a060c', '#000000'],
  string: '#ff2030',
  grip: '#ff2030',
  bowGlow: '#ff0020',
  carrotGlow: '#ff2030',
  bg(d, w, h) {
    const k = h / 900;
    const sky = d.lin([
      [0, '#030001'],
      [0.5, '#2a0006'],
      [0.85, '#6a000e'],
      [1, '#9a0a14'],
    ]);
    const mx = w * 0.8;
    const my = h * 0.28;
    const r = 120 * k;
    const moon = d.rad(
      [
        [0, '#ffd2b0'],
        [0.45, '#ff4a2a'],
        [0.8, '#a00010'],
        [1, '#4a0006'],
      ],
      0.45,
      0.45,
      0.6,
    );
    let veins = '';
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      veins += `<path d="M${mx + Math.cos(a) * r} ${my + Math.sin(a) * r} Q${mx + Math.cos(a + 0.2) * r * 0.75} ${my + Math.sin(a + 0.2) * r * 0.75} ${mx + Math.cos(a) * r * 0.45} ${my + Math.sin(a) * r * 0.45}" fill="none" stroke="#5a0008" stroke-width="${3 * k}" opacity=".7"/>`;
    }
    const fog = d.lin([
      [0, '#ff0020', 0],
      [1, '#ff0020', 0.35],
    ]);
    return `<rect width="${w}" height="${h}" fill="${sky}"/>${stars(w, h * 0.4, Math.round((25 * w) / 2000), 9, k)}<circle cx="${mx}" cy="${my}" r="${r + 80 * k}" fill="#ff0020" opacity=".3" filter="${d.blur(40 * k)}"/><circle cx="${mx}" cy="${my}" r="${r}" fill="${moon}"/>${veins}<ellipse cx="${mx}" cy="${my}" rx="${16 * k}" ry="${88 * k}" fill="#000"/><ellipse cx="${mx - 30 * k}" cy="${my - 50 * k}" rx="${26 * k}" ry="${12 * k}" transform="rotate(-30 ${mx - 30 * k} ${my - 50 * k})" fill="#fff" opacity=".35"/>${bat(w * 0.32, h * 0.18, 2.2 * k)}${bat(w * 0.45, h * 0.1, 1.6 * k)}${bat(w * 0.58, h * 0.22, 1.9 * k)}<path d="M0 ${h * 0.7} C${w * 0.15} ${h * 0.6} ${w * 0.3} ${h * 0.66} ${w * 0.45} ${h * 0.62} C${w * 0.62} ${h * 0.57} ${w * 0.8} ${h * 0.66} ${w} ${h * 0.6} L${w} ${h} L0 ${h}Z" fill="#120003"/>${deadTree(w * 0.06, h * 0.72, 1.6 * k)}${deadTree(w * 0.56, h * 0.64, 1.1 * k)}${deadTree(w * 0.93, h * 0.66, 1.3 * k)}<rect y="${h * 0.55}" width="${w}" height="${h * 0.45}" fill="${fog}"/>${bubbles(w, h, Math.round((10 * w) / 2000), 13, k, '#1a0006', 0.75, '#ff3050')}`;
  },
  wall: {
    fill: [
      [0, '#3a1218'],
      [0.5, '#150407'],
      [1, '#050102'],
    ],
    stroke: '#8a0a1a',
    width: 4,
    gloss: { color: '#ff3050', opacity: 0.22 },
    deco(x, y, w, h, openBelow) {
      // Du goudron coule sous les murs, seulement là où rien ne les soutient.
      let drips = '';
      for (let i = 0; i < w / 100; i += 1) {
        if ((Math.round(x / 100) + i) % 3 === 1 || !openBelow(i)) continue;
        const dx = x + i * 100 + 30 + ((i * 37) % 40);
        const len = 10 + ((i * 53 + x) % 18);
        drips += `<path d="M${dx - 6} ${y + h - 2} Q${dx - 5} ${y + h + len - 4} ${dx} ${y + h + len} Q${dx + 5} ${y + h + len - 4} ${dx + 6} ${y + h - 2}Z" fill="#150407"/><circle cx="${dx - 1.5}" cy="${y + h + len - 5}" r="1.8" fill="#ff3050" opacity=".6"/>`;
      }
      return `${drips}<path d="M${x + 20} ${y + h * 0.6} q${w * 0.15} -10 ${w * 0.3} 4 t${w * 0.3} -2" fill="none" stroke="#ff2030" stroke-width="2" opacity=".35"/>`;
    },
  },
  spike: {
    fill: [
      [0, '#ff4050'],
      [0.22, '#8a0010'],
      [0.5, '#1a0306'],
      [1, '#050102'],
    ],
    stroke: '#ff2030',
    glow: '#ff0020',
  },
  bounce: {
    fill: [
      [0, '#ff8a8a'],
      [0.5, '#c0182a'],
      [1, '#5a0010'],
    ],
    stroke: '#ff5a6a',
    chevron: null,
    glow: '#ff0020',
    eye: true,
  },
  slow: {
    fill: '#050002',
    opacity: 0.62,
    wave: '#5a0a14',
    bubble: '#ff3050',
    glow: null,
    scan: null,
    eyes: true,
    stroke: null,
  },
  crumble: {
    base: ['#6a6068', '#3a3238', '#1a1418'],
    stroke: '#0a0608',
    dots: '#2a2228',
    crack: '#ff6a1f',
    glow: '#ff3a00',
    wafer: false,
  },
  item: { ring: '#ff2030', tint: '#3a0008' },
  mesh: { frame: '#2a060c', wire: '#b01428', glow: '#ff0020' },
  border: {
    pattern: () =>
      '<rect width="100" height="100" fill="#4a000c"/><circle cx="26" cy="70" r="18" fill="#2a0006"/><circle cx="76" cy="28" r="12" fill="#2a0006"/><path d="M0 34 C30 20 60 48 100 34 M42 0 C30 30 56 66 42 100" fill="none" stroke="#a0101e" stroke-width="4"/><path d="M62 66 L70 52 L78 66Z M14 18 L20 6 L26 18Z" fill="#000"/><circle cx="26" cy="70" r="5" fill="#ff2030"/><circle cx="26" cy="70" r="2" fill="#000"/>',
    edge: '#ff2030',
  },
};

const candy: Theme = {
  name: { fr: 'Bonbon pastel', en: 'Pastel Candy' },
  outline: true,
  outlineColor: (c) => dark(c, 0.38),
  outlineWidth: 3.5,
  top: 0.5,
  bottom: 0.2,
  core: 0.45,
  gloss: 0.65,
  belly: 0.3,
  eye: '#3a2450',
  eyeGlint: '#ffd6ec',
  iris: null,
  rim: null,
  nose: '#ff6f9f',
  blush: '#ff6f9f',
  innerEar: '#ffc2d8',
  fang: false,
  bow: ['#ffffff', '#ff7fb0', '#c0306a'],
  string: '#ffffff',
  grip: '#7fd8ff',
  bowGlow: null,
  carrotGlow: null,
  bg(d, w, h) {
    const k = h / 900;
    const sky = d.lin([
      [0, '#e4ebff'],
      [0.5, '#fbe4f7'],
      [1, '#fff0e8'],
    ]);
    const fog = d.lin([
      [0, '#ffffff', 0],
      [1, '#ffffff', 0.55],
    ]);
    return `<rect width="${w}" height="${h}" fill="${sky}"/>${cloud(w * 0.12, h * 0.22, 1.2 * k, '#ffffff', 0.9)}${cloud(w * 0.55, h * 0.15, k, '#ffffff', 0.85)}<path d="M0 ${h * 0.62} C${w * 0.2} ${h * 0.5} ${w * 0.35} ${h * 0.58} ${w * 0.5} ${h * 0.52} C${w * 0.68} ${h * 0.45} ${w * 0.85} ${h * 0.56} ${w} ${h * 0.5} L${w} ${h} L0 ${h}Z" fill="#eadcfb"/><path d="M0 ${h * 0.74} C${w * 0.25} ${h * 0.64} ${w * 0.45} ${h * 0.76} ${w * 0.65} ${h * 0.66} C${w * 0.8} ${h * 0.6} ${w * 0.9} ${h * 0.7} ${w} ${h * 0.66} L${w} ${h} L0 ${h}Z" fill="#dcf5ea"/><rect y="${h * 0.45}" width="${w}" height="${h * 0.55}" fill="${fog}"/>`;
  },
  wall: {
    fill: [
      [0, '#9ff0d2'],
      [0.5, '#45c79e'],
      [1, '#1f8f6f'],
    ],
    stroke: '#14644e',
    width: 4,
    gloss: { color: '#ffffff', opacity: 0.7 },
    deco: () => '',
  },
  spike: {
    fill: [
      [0, '#fff6d6'],
      [0.35, '#ffc23d'],
      [0.7, '#ff8a2d'],
      [1, '#e8503a'],
    ],
    stroke: '#a83a1a',
    glow: null,
  },
  bounce: {
    fill: [
      [0, '#ffd0ea'],
      [0.5, '#ff6fb5'],
      [1, '#c8307e'],
    ],
    stroke: '#8a1a56',
    chevron: '#ffffff',
    glow: null,
    eye: false,
  },
  slow: {
    fill: '#c06a1a',
    opacity: 0.5,
    wave: '#fff0d8',
    bubble: '#fff0dc',
    glow: null,
    scan: null,
    eyes: false,
    stroke: '#8a4a10',
  },
  crumble: {
    base: ['#ffe7b0', '#e8b45e', '#b8802e'],
    stroke: '#7a4e14',
    dots: '#9a6a20',
    crack: '#5a3608',
    glow: null,
    wafer: true,
  },
  item: { ring: '#c0306a', tint: '#ff9fd0' },
  mesh: { frame: '#c0306a', wire: '#ffffff', glow: null },
  border: {
    pattern: () =>
      `<rect width="100" height="100" fill="#ffffff"/>${stripes('#ff2f62')}<rect width="100" height="100" fill="#fff" opacity=".12"/>`,
    edge: '#ff2f62',
  },
};

export const THEMES: Record<ThemeId, Theme> = { aero, synthwave, evil, candy };
