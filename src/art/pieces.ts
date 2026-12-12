import { dark, light, seeded, type Defs } from './svg.ts';
import type { Theme } from './themes.ts';

// Pièces dessinées en SVG. Unités : 1 tuile = 100.
// Lapin : origine sous les pieds, regard vers la droite.

const BODY =
  'M-29 -6 C-39 -22 -37 -50 -14 -59 C4 -65 26 -58 32 -40 C38 -22 30 -4 14 -2 L-14 -2 C-22 -2 -26 -3 -29 -6Z';
const EAR = 'M-11 6 C-14 -28 -10 -62 0 -77 C10 -62 14 -28 11 6Z';

function gum(d: Defs, color: string, t: Theme): string {
  return d.lin([
    [0, light(color, t.top)],
    [0.55, color],
    [1, dark(color, t.bottom)],
  ]);
}

function hat(d: Defs, index: number, t: Theme): string {
  const fill = (c: string) => gum(d, c, t);
  const s = (c: string) =>
    t.outline ? `stroke="${t.outlineColor(c)}" stroke-width="3.5" stroke-linejoin="round"` : '';
  const shine = (x: number, y: number, rx: number, ry: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${t.gloss * 0.6}"/>`;
  switch (index) {
    case 0: {
      const c = '#2b2540';
      return `<ellipse cx="0" cy="-90" rx="40" ry="9" fill="${fill(c)}" ${s(c)}/><rect x="-25" y="-142" width="50" height="54" rx="11" fill="${fill(c)}" ${s(c)}/><rect x="-24" y="-106" width="48" height="11" fill="#e8455a"/>${shine(-12, -128, 5, 10)}`;
    }
    case 1: {
      const c = '#2e86de';
      return `<ellipse cx="32" cy="-90" rx="30" ry="7.5" fill="${fill(c)}" ${s(c)}/><path d="M-35 -88 C-35 -126 35 -126 35 -88Z" fill="${fill(c)}" ${s(c)}/><circle cx="0" cy="-116" r="5" fill="${light(c, 0.3)}"/>${shine(-14, -106, 8, 5)}`;
    }
    case 2: {
      const c = '#ffc928';
      return `<path d="M-32 -88 L-35 -126 L-16 -106 L0 -134 L16 -106 L35 -126 L32 -88Z" fill="${fill(c)}" ${s(c)}/><circle cx="-35" cy="-128" r="6.5" fill="${fill(c)}" ${s(c)}/><circle cx="0" cy="-136" r="6.5" fill="${fill(c)}" ${s(c)}/><circle cx="35" cy="-128" r="6.5" fill="${fill(c)}" ${s(c)}/><circle cx="0" cy="-100" r="7" fill="#ff4f7a" ${s('#ff4f7a')}/>${shine(-18, -100, 4, 8)}`;
    }
    case 3: {
      const c = '#2fb35a';
      return `<path d="M-35 -86 C-38 -130 38 -130 35 -86Z" fill="${fill(c)}" ${s(c)}/><rect x="-37" y="-98" width="74" height="16" rx="8" fill="${fill('#f4f6ff')}" ${s('#c9cde0')}/><circle cx="0" cy="-130" r="11" fill="${fill('#f4f6ff')}" ${s('#c9cde0')}/>${shine(-16, -114, 7, 4)}`;
    }
    case 4: {
      const c = '#a8642e';
      return `<path d="M-28 -94 C-30 -122 -20 -132 -10 -125 C-4 -119 4 -119 10 -125 C20 -132 30 -122 28 -94Z" fill="${fill(c)}" ${s(c)}/><path d="M-60 -92 C-42 -80 42 -80 60 -92 C58 -102 40 -98 30 -96 L-30 -96 C-40 -98 -58 -102 -60 -92Z" fill="${fill(c)}" ${s(c)}/><rect x="-27" y="-104" width="54" height="8" rx="4" fill="${dark(c, 0.35)}"/>${shine(-14, -116, 4, 7)}`;
    }
    case 5: {
      const c = '#ff5fb8';
      return `<path d="M-28 -88 L0 -146 L28 -88 Q0 -80 -28 -88Z" fill="${fill(c)}" ${s(c)}/><circle cx="-9" cy="-104" r="4.5" fill="#ffe14d"/><circle cx="9" cy="-118" r="4.5" fill="#ffe14d"/><circle cx="6" cy="-96" r="4.5" fill="#5fd8ff"/><circle cx="-2" cy="-130" r="3.5" fill="#5fd8ff"/><circle cx="0" cy="-148" r="8" fill="${fill('#ffe14d')}" ${s('#ffe14d')}/>`;
    }
    case 6: {
      const c = '#8a49e0';
      return `<rect x="4" y="-118" width="7" height="12" rx="3.5" fill="${dark(c, 0.2)}"/><ellipse cx="6" cy="-98" rx="41" ry="14" transform="rotate(-9 6 -98)" fill="${fill(c)}" ${s(c)}/>${shine(-14, -102, 10, 4)}`;
    }
    default: {
      const c = '#f5f6fa';
      return `<circle cx="-19" cy="-124" r="18" fill="${fill(c)}" ${s('#c9cde0')}/><circle cx="19" cy="-124" r="18" fill="${fill(c)}" ${s('#c9cde0')}/><circle cx="0" cy="-136" r="21" fill="${fill(c)}" ${s('#c9cde0')}/><rect x="-28" y="-114" width="56" height="26" rx="7" fill="${fill(c)}" ${s('#c9cde0')}/>${shine(-10, -142, 8, 5)}`;
    }
  }
}

// Arc tenu devant le lapin : poignée en (61, -46), corde côté lapin.
function bow(d: Defs, t: Theme): string {
  const [hi, mid, lo] = t.bow;
  const wood = d.linU(
    [
      [0, hi],
      [0.5, mid],
      [1, lo],
    ],
    47,
    -92,
    62,
    -2,
  );
  const filter = t.bowGlow ? `filter="${d.glow(t.bowGlow, 4)}"` : '';
  const limb = 'M47 -92 Q76 -46 47 0';
  const edge = dark(mid, 0.55);
  return `<g ${filter}><line x1="47" y1="-92" x2="47" y2="0" stroke="${t.string}" stroke-width="2.2" stroke-linecap="round"/><path d="${limb}" fill="none" stroke="${edge}" stroke-width="12" stroke-linecap="round"/><path d="${limb}" fill="none" stroke="${wood}" stroke-width="7.5" stroke-linecap="round"/><path d="M50 -84 Q66 -62 62 -48" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/><circle cx="47" cy="-92" r="5" fill="${mid}" stroke="${edge}" stroke-width="2.5"/><circle cx="47" cy="0" r="5" fill="${mid}" stroke="${edge}" stroke-width="2.5"/><rect x="56.5" y="-55" width="10" height="18" rx="4" fill="${t.grip}"/></g>`;
}

// Boîte du lapin en unités : [x, y, largeur, hauteur], pieds en (0, 0).
export const BUNNY_BOX = [-75, -185, 160, 200] as const;

export function bunny(d: Defs, t: Theme, color: string, hatIndex: number, blink: boolean): string {
  const fill = d.linU(
    [
      [0, light(color, t.top)],
      [0.5, color],
      [1, dark(color, t.bottom)],
    ],
    0,
    -110,
    0,
    0,
  );
  const pale = gum(d, light(color, 0.62), t);
  const foot = dark(color, 0.12);
  const oc = t.outlineColor(color);
  const ear = (x: number, y: number, rot: number, inner: string) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})">${inner}</g>`;
  // Silhouette dessinée deux fois : un contour épais d'abord, puis les remplissages par-dessus.
  const silhouette = (a: string, aPale: string, aFoot: string) =>
    `<ellipse cx="-10" cy="-6" rx="23" ry="8.5" ${aFoot}/>${ear(-8, -96, -28, `<path d="${EAR}" ${a}/>`)}${ear(12, -100, -10, `<path d="${EAR}" ${a}/>`)}<circle cx="-38" cy="-27" r="11" ${aPale}/><circle cx="-44" cy="-17" r="9" ${aPale}/><circle cx="-31" cy="-15" r="9" ${aPale}/><path d="${BODY}" ${a}/><ellipse cx="8" cy="-80" rx="33" ry="28" ${a}/><ellipse cx="24" cy="-67" rx="19" ry="14" ${a}/><ellipse cx="15" cy="-6" rx="24" ry="8.5" ${aFoot}/>`;
  const stroke = `fill="${oc}" stroke="${oc}" stroke-width="${t.outlineWidth * 2}" stroke-linejoin="round"`;
  const outline = t.outline ? silhouette(stroke, stroke, stroke) : '';
  const fills = silhouette(`fill="${fill}"`, `fill="${pale}"`, `fill="${foot}"`);
  const innerEar = (x: number, y: number, rot: number) =>
    ear(
      x,
      y,
      rot,
      `<path d="${EAR}" transform="scale(.5 .78)" fill="${t.innerEar}" opacity=".8"/><ellipse cx="-5" cy="-52" rx="3" ry="10" fill="#fff" opacity="${t.gloss * 0.7}"/>`,
    );
  const headCore = d.rad(
    [
      [0, '#fff', t.core],
      [0.75, '#fff', 0],
    ],
    0.32,
    0.28,
    0.7,
  );
  const eye = (x: number, rx: number, ry: number) =>
    blink
      ? `<path d="M${x - rx} -83 Q${x} ${-83 + ry * 0.5} ${x + rx} -83" fill="none" stroke="${t.eye}" stroke-width="3" stroke-linecap="round"/>`
      : `<ellipse cx="${x}" cy="-84" rx="${rx}" ry="${ry}" fill="${t.eye}"/>${t.iris ? `<ellipse cx="${x}" cy="-84" rx="${rx * 0.62}" ry="${ry * 0.62}" fill="none" stroke="${t.iris}" stroke-width="2.4"/>` : ''}<circle cx="${x + rx * 0.3}" cy="${-84 - ry * 0.4}" r="${rx * 0.42}" fill="#fff"/><circle cx="${x - rx * 0.3}" cy="${-84 + ry * 0.45}" r="${rx * 0.2}" fill="${t.eyeGlint}"/>`;
  const armStroke = t.outline
    ? `stroke="${oc}" stroke-width="${t.outlineWidth}" stroke-linejoin="round"`
    : '';
  const rim = t.rim
    ? `<path d="M32 -102 C44 -92 46 -76 42 -62 M30 -52 C36 -40 36 -24 30 -10" fill="none" stroke="${t.rim}" stroke-width="5" stroke-linecap="round" opacity=".85"/>`
    : '';
  const whisker = dark(color, 0.5);
  return `<ellipse cx="4" cy="2" rx="44" ry="7" fill="#000" opacity=".25"/>${outline}${fills}${innerEar(-8, -96, -28)}${innerEar(12, -100, -10)}<ellipse cx="8" cy="-80" rx="33" ry="28" fill="${headCore}"/><ellipse cx="10" cy="-28" rx="15" ry="19" fill="#fff" opacity="${t.belly}"/><ellipse cx="31" cy="-68" rx="13" ry="9.5" fill="${light(color, 0.7)}" opacity=".9"/><path d="M36.5 -76.5 Q40.5 -80.5 44.5 -76.5 Q43 -71.5 40.5 -70.5 Q38 -71.5 36.5 -76.5Z" fill="${t.nose}"/><path d="M40.5 -70.5 L40.5 -66.5 M40.5 -66.5 q-4 4 -8 1 M40.5 -66.5 q4 4 8 1" fill="none" stroke="${dark(color, 0.6)}" stroke-width="2.2" stroke-linecap="round"/>${t.fang ? '<path d="M35 -64.5 L38 -58 L41 -64.5Z" fill="#fff" stroke="#00000055" stroke-width="1"/>' : ''}<circle cx="26" cy="-70" r="1.6" fill="${whisker}" opacity=".6"/><circle cx="29" cy="-65" r="1.6" fill="${whisker}" opacity=".6"/><circle cx="24" cy="-65" r="1.6" fill="${whisker}" opacity=".6"/>${eye(17, 8, 11)}${eye(35, 5.5, 9.5)}<ellipse cx="9" cy="-66" rx="7.5" ry="4.5" fill="${t.blush}" opacity=".55"/><ellipse cx="-8" cy="-96" rx="13" ry="6.5" transform="rotate(-30 -8 -96)" fill="#fff" opacity="${t.gloss}"/><circle cx="-18" cy="-83" r="3.5" fill="#fff" opacity="${t.gloss * 0.8}"/><ellipse cx="-20" cy="-40" rx="5.5" ry="10" transform="rotate(20 -20 -40)" fill="#fff" opacity="${t.gloss * 0.55}"/>${rim}${bow(d, t)}<ellipse cx="38" cy="-46" rx="17" ry="7" transform="rotate(-6 38 -46)" fill="${fill}" ${armStroke}/><circle cx="58" cy="-46" r="8.5" fill="${fill}" ${armStroke}/><ellipse cx="55" cy="-49" rx="3" ry="2" fill="#fff" opacity="${t.gloss * 0.7}"/><g transform="translate(7 -12)">${hat(d, hatIndex, t)}</g>`;
}

// Flèche-carotte : pointe en (0, 0), longueur 1 tuile. Une lueur signale son type.
export const CARROT_BOX = [-110, -25, 120, 50] as const;

export function carrot(d: Defs, t: Theme, glowColor: string | null): string {
  const body = d.lin([
    [0, '#ffb15c'],
    [0.5, '#ff7a1a'],
    [1, '#d4520a'],
  ]);
  const leaf = d.lin([
    [0, '#9dff7a'],
    [1, '#2f9e3a'],
  ]);
  const color = glowColor ?? t.carrotGlow;
  const filter = color ? `filter="${d.glow(color, glowColor ? 6 : 4)}"` : '';
  return `<g ${filter}><path d="M-80 -6 C-96 -20 -104 -14 -98 -4" fill="${leaf}"/><path d="M-80 6 C-96 20 -104 14 -98 4" fill="${leaf}"/><path d="M-82 0 C-98 -6 -106 0 -98 2Z" fill="${leaf}"/><path d="M0 0 C-18 -6 -58 -10 -80 -9 Q-86 0 -80 9 C-58 10 -18 6 0 0Z" fill="${body}" ${t.outline ? 'stroke="#a8400a" stroke-width="3"' : ''}/><path d="M-30 -5 l-4 4 M-48 -7 l-5 5 M-62 4 l-4 4" stroke="#c94f0c" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="-50" cy="-4" rx="18" ry="2.4" fill="#fff" opacity=".45"/></g>`;
}

// Rectangle aux coins arrondis un par un : [haut gauche, haut droit, bas droit, bas gauche].
function roundRect(x: number, y: number, w: number, h: number, [tl, tr, br, bl]: number[]): string {
  const arc = (r: number, ex: number, ey: number) => (r ? `A${r} ${r} 0 0 1 ${ex} ${ey}` : '');
  return `M${x + tl!} ${y}H${x + w - tr!}${arc(tr!, x + w, y + tr!)}V${y + h - br!}${arc(br!, x + w - br!, y + h)}H${x + bl!}${arc(bl!, x, y + h - bl!)}V${y + tl!}${arc(tl!, x + tl!, y)}Z`;
}

export type Rect = [x: number, y: number, w: number, h: number];

// Murs, en tuiles : les rectangles se touchent sans espace et forment un seul bloc.
// Seuls les coins extérieurs (aucun mur sur les deux côtés) sont arrondis ; un contour unique entoure le tout.
export function walls(
  d: Defs,
  t: Theme,
  rects: readonly Rect[],
  wallAt: (x: number, y: number) => boolean,
): string {
  const w = t.wall;
  const radius = 20;
  const round = (cx: number, cy: number, dx: number, dy: number) =>
    !wallAt(cx + dx, cy) && !wallAt(cx, cy + dy) ? radius : 0;
  const shapes = rects.map(([x, y, cw, ch]) => {
    const corners = [
      round(x, y, -1, -1),
      round(x + cw - 1, y, 1, -1),
      round(x + cw - 1, y + ch - 1, 1, 1),
      round(x, y + ch - 1, -1, 1),
    ];
    return roundRect(x * 100, y * 100, cw * 100, ch * 100, corners);
  });
  const outline = `<path d="${shapes.join('')}" fill="${w.stroke}" stroke="${w.stroke}" stroke-width="${w.width * 2}" stroke-linejoin="round"/>`;
  const fills = shapes.map((shape) => `<path d="${shape}" fill="${d.lin(w.fill)}"/>`).join('');
  const details = rects
    .map(([x, y, cw, ch]) => {
      const px = x * 100;
      const py = y * 100;
      const gloss = wallAt(x, y - 1)
        ? ''
        : `<rect x="${px + 14}" y="${py + 9}" width="${cw * 100 - 28}" height="${Math.min(18, ch * 20)}" rx="9" fill="${w.gloss.color}" opacity="${w.gloss.opacity}"/>`;
      return gloss + w.deco(px, py, cw * 100, ch * 100, (i) => !wallAt(x + i, y + ch));
    })
    .join('');
  return outline + fills + details;
}

const SPIKE_TURN = { 'spike-up': 0, 'spike-right': 90, 'spike-down': 180, 'spike-left': 270 };
export type SpikeKind = keyof typeof SPIKE_TURN;

// Pics sur la moitié de la case côté socle (CONFIG.spikeDepth).
export function spikes(d: Defs, t: Theme, x: number, y: number, kind: SpikeKind): string {
  const fill = d.lin(t.spike.fill);
  const stroke = t.spike.stroke
    ? `stroke="${t.spike.stroke}" stroke-width="3" stroke-linejoin="round"`
    : '';
  const filter = t.spike.glow ? `filter="${d.glow(t.spike.glow, 5)}"` : '';
  let cones = '';
  // Les pointes partent du bord de la case, collées au mur voisin : pas de socle.
  for (let i = 0; i < 3; i += 1) {
    const a = i * 33.3 + 0.5;
    const b = a + 32.3;
    const m = (a + b) / 2;
    cones += `<path d="M${a} 100 C${a + 8} 80 ${m - 5} 50 ${m} 50 C${m + 5} 50 ${b - 8} 80 ${b} 100Z" fill="${fill}" ${stroke}/><ellipse cx="${m - 3.5}" cy="76" rx="2.5" ry="9" fill="#fff" opacity=".45"/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${SPIKE_TURN[kind]} 50 50)"><g ${filter}>${cones}</g></g>`;
}

// Grillage : un cadre et des fils croisés. Les flèches passent, pas les lapins.
export function mesh(d: Defs, t: Theme, x: number, y: number, w: number, h: number): string {
  const m = t.mesh;
  const clip = d.clip(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/>`);
  let wires = '';
  for (let k = -h; k < w; k += 25) {
    wires += `<line x1="${x + k}" y1="${y}" x2="${x + k + h}" y2="${y + h}"/><line x1="${x + k}" y1="${y + h}" x2="${x + k + h}" y2="${y}"/>`;
  }
  const filter = m.glow ? `filter="${d.glow(m.glow, 4)}"` : '';
  return `<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="12" fill="${m.frame}" opacity=".15"/><g clip-path="${clip}" ${filter}><g stroke="${m.wire}" stroke-width="3.5" stroke-linecap="round" opacity=".9">${wires}</g></g><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="12" fill="none" stroke="${m.frame}" stroke-width="8"/><rect x="${x + 9}" y="${y + 8}" width="${w - 18}" height="${h - 16}" rx="9" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>`;
}

export function bounce(d: Defs, t: Theme, x: number, y: number, w: number): string {
  const b = t.bounce;
  const stroke = b.stroke ? `stroke="${b.stroke}" stroke-width="4"` : '';
  const filter = b.glow ? `filter="${d.glow(b.glow, 7)}"` : '';
  let marks = '';
  for (let i = 0; i < w / 100; i += 1) {
    const cx = x + i * 100 + 50;
    if (b.eye) {
      marks += `<ellipse cx="${cx}" cy="${y + 56}" rx="24" ry="20" fill="#fff4ea" stroke="#5a0010" stroke-width="3"/><path d="M${cx - 22} ${y + 50} q8 2 12 -4 M${cx + 22} ${y + 62} q-8 0 -12 4 M${cx - 18} ${y + 66} q6 -4 10 0" fill="none" stroke="#d0203a" stroke-width="1.8"/><circle cx="${cx + 3}" cy="${y + 56}" r="11" fill="#d0101e"/><ellipse cx="${cx + 3}" cy="${y + 56}" rx="3" ry="9" fill="#000"/><circle cx="${cx - 2}" cy="${y + 51}" r="2.6" fill="#fff"/>`;
    } else if (b.chevron) {
      marks += `<path d="M${cx - 18} ${y + 62} L${cx} ${y + 46} L${cx + 18} ${y + 62}" fill="none" stroke="${b.chevron}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/><path d="M${cx - 18} ${y + 82} L${cx} ${y + 66} L${cx + 18} ${y + 82}" fill="none" stroke="${b.chevron}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/>`;
    }
  }
  return `<g ${filter}><path d="M${x + 3} ${y + 97} L${x + 3} ${y + 24} Q${x + 3} ${y + 8} ${x + 20} ${y + 8} Q${x + w / 2} ${y - 4} ${x + w - 20} ${y + 8} Q${x + w - 3} ${y + 8} ${x + w - 3} ${y + 24} L${x + w - 3} ${y + 97}Z" fill="${d.lin(b.fill)}" ${stroke}/></g><ellipse cx="${x + w * 0.3}" cy="${y + 22}" rx="${w * 0.18}" ry="6" fill="#fff" opacity=".6"/>${marks}`;
}

// Zone lente : un voile par-dessus les lapins et les flèches qui la traversent.
export function slow(d: Defs, t: Theme, x: number, y: number, w: number, h: number): string {
  const s = t.slow;
  const rnd = seeded(11 + x + y);
  let wave = `M${x} ${y + 14}`;
  for (let i = 0; i < w / 50; i += 1) wave += ' q12.5 -10 25 0 q12.5 10 25 0';
  let inner = '';
  for (let i = 0; i < (w / 100) * (h / 100) * 1.5; i += 1) {
    const r = 4 + rnd() * 8;
    inner += `<circle cx="${x + 10 + rnd() * (w - 20)}" cy="${y + 30 + rnd() * (h - 40)}" r="${r}" fill="none" stroke="${s.bubble}" stroke-width="2.5" opacity=".75"/>`;
  }
  if (s.scan) {
    for (let yy = y + 24; yy < y + h; yy += 12) {
      inner += `<line x1="${x + 4}" y1="${yy}" x2="${x + w - 4}" y2="${yy}" stroke="${s.scan}" stroke-width="1.5" opacity=".25"/>`;
    }
  }
  if (s.eyes) {
    for (let i = 0; i < Math.max(1, w / 150); i += 1) {
      const ex = x + 30 + rnd() * (w - 60);
      const ey = y + 40 + rnd() * Math.max(0, h - 60);
      inner += `<ellipse cx="${ex}" cy="${ey}" rx="5" ry="3.5" fill="#ff2030"/><ellipse cx="${ex + 16}" cy="${ey}" rx="5" ry="3.5" fill="#ff2030"/>`;
    }
  }
  const filter = s.glow ? `filter="${d.glow(s.glow, 10)}"` : '';
  const border = s.stroke
    ? `<rect x="${x + 1.5}" y="${y + 10}" width="${w - 3}" height="${h - 11.5}" rx="10" fill="none" stroke="${s.stroke}" stroke-width="3" stroke-dasharray="8 6" opacity=".6"/>`
    : '';
  return `<rect x="${x}" y="${y + 10}" width="${w}" height="${h - 10}" rx="10" fill="${s.fill}" opacity="${s.opacity}" ${filter}/>${border}<path d="${wave}" fill="none" stroke="${s.wave}" stroke-width="5" stroke-linecap="round" opacity=".9"/>${inner}`;
}

export type CrumbleState = 'intact' | 'cracking' | 'broken';

export function crumble(d: Defs, t: Theme, state: CrumbleState): string {
  const c = t.crumble;
  const f = d.lin([
    [0, c.base[0]],
    [0.5, c.base[1]],
    [1, c.base[2]],
  ]);
  if (state === 'broken') {
    return `<rect x="6" y="6" width="88" height="88" rx="18" fill="none" stroke="${c.base[0]}" stroke-width="4" stroke-dasharray="10 10" opacity=".8"/><circle cx="30" cy="86" r="7" fill="${f}"/><circle cx="60" cy="90" r="5" fill="${f}"/><circle cx="74" cy="84" r="4" fill="${f}"/>`;
  }
  const stroke = c.stroke ? `stroke="${c.stroke}" stroke-width="3.5"` : '';
  const rnd = seeded(5);
  let dots = '';
  if (c.wafer) {
    for (let i = 1; i < 4; i += 1) {
      dots += `<line x1="6" y1="${i * 25}" x2="94" y2="${i * 25}" stroke="${c.dots}" stroke-width="3" opacity=".5"/><line x1="${i * 25}" y1="6" x2="${i * 25}" y2="94" stroke="${c.dots}" stroke-width="3" opacity=".5"/>`;
    }
  } else {
    for (let i = 0; i < 7; i += 1) {
      dots += `<circle cx="${18 + rnd() * 64}" cy="${26 + rnd() * 56}" r="${3 + rnd() * 3}" fill="${c.dots}" opacity=".8"/>`;
    }
  }
  const cracking = state === 'cracking';
  const filter = c.glow && cracking ? `filter="${d.glow(c.glow, 4)}"` : '';
  const cracks = cracking
    ? `<path d="M34 6 L46 40 L32 62 L40 94 M46 40 L70 52 L82 94" fill="none" stroke="${c.crack}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" ${filter}/>`
    : '';
  return `<rect x="3" y="3" width="94" height="94" rx="18" fill="${f}" ${stroke} opacity="${cracking ? 0.92 : 1}"/>${dots}<rect x="14" y="10" width="72" height="12" rx="6" fill="#fff" opacity=".35"/>${cracks}`;
}

// Bulle d'un objet, centrée en (0, 0). L'icône du power-up est écrite par-dessus.
export function orb(d: Defs, t: Theme): string {
  const f = d.rad(
    [
      [0, '#ffffff', 0.9],
      [0.55, t.item.tint, 0.45],
      [1, t.item.tint, 0.8],
    ],
    0.38,
    0.32,
    0.7,
  );
  return `<circle cx="0" cy="0" r="36" fill="${f}" stroke="${t.item.ring}" stroke-width="4" stroke-opacity=".9"/><ellipse cx="-13" cy="-17" rx="11" ry="6" transform="rotate(-30 -13 -17)" fill="#fff" opacity=".85"/>`;
}
