#!/usr/bin/env node
/* ============================================================
   Comprueba que las demos publicadas responden.
   Uso: node scripts/check-links.mjs
   ============================================================ */

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(resolve(ROOT, 'data/projects.json'), 'utf8'));

const demos = data.projects
  .filter((p) => p.demo)
  .map((p) => ({ name: p.name, url: p.demo }));

const CONCURRENCIA = 6;
const TIMEOUT_MS = 20000;
const fallos = [];
let indice = 0;

async function comprueba({ name, url }) {
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), TIMEOUT_MS);

  try {
    let respuesta = await fetch(url, {
      redirect: 'follow',
      signal: control.signal,
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; portfolio-link-checker)' },
    });

    // Algunos servidores no aceptan HEAD; probamos GET como respaldo.
    if (respuesta.status === 405) {
      respuesta = await fetch(url, {
        redirect: 'follow',
        signal: control.signal,
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; portfolio-link-checker)' },
      });
    }

    if (respuesta.ok) {
      console.log(`OK   ${respuesta.status}  ${name}`);
    } else {
      fallos.push(`${name} → ${respuesta.status} ${url}`);
      console.log(`FAIL ${respuesta.status}  ${name}`);
    }
  } catch (error) {
    fallos.push(`${name} → ${error.name} ${url}`);
    console.log(`FAIL ${error.name}  ${name}`);
  } finally {
    clearTimeout(temporizador);
  }
}

async function trabajador() {
  while (indice < demos.length) {
    const demo = demos[indice++];
    await comprueba(demo);
  }
}

console.log(`· Comprobando ${demos.length} demos…\n`);
await Promise.all(Array.from({ length: CONCURRENCIA }, trabajador));

console.log(
  `\n· Resultado: ${demos.length - fallos.length}/${demos.length} correctas`
);

if (fallos.length) {
  console.log('\nFallos:');
  for (const fallo of fallos) console.log(`  ! ${fallo}`);
  process.exitCode = 1;
}
