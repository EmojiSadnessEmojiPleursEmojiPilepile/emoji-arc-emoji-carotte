// Télécharge les types du SDK écran depuis une console CAPSLOCK (ADR-0021 de la plateforme).
// Adresse de la console : variable CAPSLOCK_URL, par défaut le serveur local.
import { writeFile } from 'node:fs/promises';

const base = process.env.CAPSLOCK_URL ?? 'http://localhost:8080';
const url = new URL('/sdk/v1/sdk-screen.d.ts', base);
const response = await fetch(url);
if (!response.ok) {
  console.error(`Types introuvables à ${url} (${response.status}). La console tourne-t-elle ?`);
  process.exit(1);
}
await writeFile(new URL('../sdk/sdk-screen.d.ts', import.meta.url), await response.text());
console.info(`Types du SDK écrits dans sdk/sdk-screen.d.ts (source : ${url}).`);
