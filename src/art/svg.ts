// Outils pour écrire des SVG : couleurs, dégradés, filtres.
// Les SVG sont ensuite convertis en images (voir sprites.ts).

export type Stop = [offset: number, color: string, opacity?: number];

function rgb(hex: string): number[] {
  return [0, 2, 4].map((i) => parseInt(hex.slice(1 + i, 3 + i), 16));
}

function toHex(values: number[]): string {
  const part = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return `#${values.map(part).join('')}`;
}

export function mix(a: string, b: string, t: number): string {
  const from = rgb(a);
  const to = rgb(b);
  return toHex(from.map((v, i) => v + (to[i]! - v) * t));
}

export const light = (color: string, t: number): string => mix(color, '#ffffff', t);
export const dark = (color: string, t: number): string => mix(color, '#000000', t);

// Générateur pseudo-aléatoire fixe : un décor est le même à chaque dessin.
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

const stopsOf = (stops: readonly Stop[]) =>
  stops
    .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`)
    .join('');

// Définitions d'un document SVG : chaque dégradé ou filtre reçoit un identifiant unique.
export class Defs {
  #items: string[] = [];
  #count = 0;

  #id(prefix: string): string {
    this.#count += 1;
    return `${prefix}${this.#count}`;
  }

  lin(stops: readonly Stop[], x2 = 0, y2 = 1): string {
    const id = this.#id('l');
    this.#items.push(
      `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stopsOf(stops)}</linearGradient>`,
    );
    return `url(#${id})`;
  }

  // Dégradé dans le repère du dessin : plusieurs formes partagent le même.
  linU(stops: readonly Stop[], x1: number, y1: number, x2: number, y2: number): string {
    const id = this.#id('u');
    this.#items.push(
      `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopsOf(stops)}</linearGradient>`,
    );
    return `url(#${id})`;
  }

  rad(stops: readonly Stop[], cx = 0.5, cy = 0.5, r = 0.5): string {
    const id = this.#id('r');
    this.#items.push(
      `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stopsOf(stops)}</radialGradient>`,
    );
    return `url(#${id})`;
  }

  blur(std: number): string {
    const id = this.#id('f');
    this.#items.push(
      `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${std}"/></filter>`,
    );
    return `url(#${id})`;
  }

  glow(color: string, std: number): string {
    const id = this.#id('g');
    this.#items.push(
      `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="${std}" result="b"/><feFlood flood-color="${color}"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    );
    return `url(#${id})`;
  }

  clip(shape: string): string {
    const id = this.#id('c');
    this.#items.push(`<clipPath id="${id}">${shape}</clipPath>`);
    return `url(#${id})`;
  }

  // Document complet : viewBox en unités (1 tuile = 100), taille en pixels.
  svg(box: readonly [number, number, number, number], width: number, height: number, body: string) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${width}" height="${height}"><defs>${this.#items.join('')}</defs>${body}</svg>`;
  }
}
