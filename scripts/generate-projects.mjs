#!/usr/bin/env node
/* ============================================================
   Genera data/projects.json a partir de los repositorios de GitHub
   y de data/overrides.json.

   Uso:  node scripts/generate-projects.mjs
   Requiere: gh CLI autenticado (gh auth login)

   El JSON se commitea en el repo: la web es estática y no hace
   ninguna llamada a la API de GitHub desde el navegador.
   ============================================================ */

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OVERRIDES_PATH = resolve(ROOT, 'data/overrides.json');
const OUTPUT_PATH = resolve(ROOT, 'data/projects.json');

const overrides = JSON.parse(readFileSync(OVERRIDES_PATH, 'utf8'));
const OWNER = overrides.owner || 'canodelacuadra';

/* ---------- Utilidades ---------- */

function gh(args) {
  return execFileSync('gh', args, {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
}

// Normaliza una URL: https, sin espacios y sin puntos/slas finales.
function normalizarUrl(url) {
  if (!url) return '';
  let limpia = String(url).trim().replace(/^http:\/\//i, 'https://');
  limpia = limpia.replace(/[.,;]+$/, '');
  limpia = limpia.replace(/\/+$/, '');
  return limpia ? limpia + '/' : '';
}

// Convierte lenguaje y topics a identificadores que usa la nube de tags.
const ALIASES = {
  node: 'nodejs',
  'node-js': 'nodejs',
  'node.js': 'nodejs',
  next: 'nextjs',
  'next-js': 'nextjs',
  'next.js': 'nextjs',
  three: '3d',
  threejs: '3d',
  'three-js': '3d',
  'three.js': '3d',
  webgl: '3d',
  html5: 'html',
  css3: 'css',
  'css-grid': 'css',
  api: 'api-rest',
  apis: 'api-rest',
  rest: 'api-rest',
  'api-rest': 'api-rest',
  'web-audio': 'web-audio',
  webaudio: 'web-audio',
  audio: 'web-audio',
  'github-actions': 'github-actions',
  actions: 'github-actions',
  'github-pages': 'github-pages',
  ghpages: 'github-pages',
  'gh-pages': 'github-pages',
  'realidad-aumentada': 'ar',
  augmentedreality: 'ar',
  'ar-js': 'ar',
};

const LANG_SLUG = {
  HTML: 'html',
  CSS: 'css',
  JavaScript: 'javascript',
  TypeScript: 'typescript',
  PHP: 'php',
  Astro: 'astro',
  Python: 'python',
  Shell: 'shell',
  Hack: 'php',
  Ruby: 'ruby',
  Java: 'java',
};

function canonizar(valor) {
  const slug = String(valor).toLowerCase().trim().replace(/\s+/g, '-');
  return ALIASES[slug] || slug;
}

function calcularTech(language, topics) {
  const tech = new Set();
  if (language && LANG_SLUG[language]) tech.add(LANG_SLUG[language]);
  if (language) tech.add(canonizar(language));
  for (const topic of topics) tech.add(canonizar(topic));
  return [...tech].filter(Boolean).sort();
}

/* ---------- Datos de GitHub ---------- */

console.log(`· Consultando repositorios de ${OWNER}…`);

const raw = gh([
  'repo', 'list', OWNER,
  '--limit', '200',
  '--json',
  [
    'name',
    'nameWithOwner',
    'description',
    'homepageUrl',
    'url',
    'primaryLanguage',
    'repositoryTopics',
    'updatedAt',
    'pushedAt',
    'isArchived',
    'isFork',
    'visibility',
  ].join(','),
]);

const repos = JSON.parse(raw);
const excluidos = new Set(overrides.exclude || []);
const categorias = overrides.categories || [];
const ordenCategoria = new Map(categorias.map((c, i) => [c.id, i]));

const proyectos = [];
const avisos = [];

for (const repo of repos) {
  if (excluidos.has(repo.name)) continue;
  if (repo.isArchived || repo.isFork) continue;

  const extra = overrides.repos?.[repo.name] || {};
  const language = extra.language || repo.primaryLanguage?.name || '';
  const topics = (repo.repositoryTopics || []).map((t) => t.name);

  if (!extra.category) {
    avisos.push(`sin categoría en overrides.json: ${repo.name}`);
  }

  const demo = normalizarUrl(extra.demo || repo.homepageUrl);

  proyectos.push({
    name: repo.name,
    title: extra.title || repo.name,
    description: (extra.description || repo.description || '').trim(),
    category: extra.category || 'otros',
    demo,
    repo: repo.url,
    language,
    topics,
    tech: calcularTech(language, topics),
    links: extra.links || [],
    unit: extra.unit || '',
    unitTitle: extra.unitTitle || '',
    screenshotManual: Boolean(extra.screenshotManual),
    updatedAt: repo.updatedAt,
    pushedAt: repo.pushedAt,
  });
}

// Orden: categoría (según overrides) y, dentro de cada una, lo más reciente.
proyectos.sort((a, b) => {
  const ca = ordenCategoria.has(a.category) ? ordenCategoria.get(a.category) : 99;
  const cb = ordenCategoria.has(b.category) ? ordenCategoria.get(b.category) : 99;
  if (ca !== cb) return ca - cb;
  return (b.pushedAt || '').localeCompare(a.pushedAt || '');
});

const nombres = new Set(proyectos.map((p) => p.name));
const featured = (overrides.featured || []).filter((name) => {
  if (!nombres.has(name)) {
    avisos.push(`destacado inexistente: ${name}`);
    return false;
  }
  return true;
});

const salida = {
  generatedAt: new Date().toISOString(),
  owner: OWNER,
  categories: categorias,
  featured,
  projects: proyectos,
};

writeFileSync(OUTPUT_PATH, JSON.stringify(salida, null, 2) + '\n', 'utf8');

/* ---------- Resumen ---------- */

console.log(`· ${proyectos.length} proyectos escritos en data/projects.json`);
for (const categoria of categorias) {
  const total = proyectos.filter((p) => p.category === categoria.id).length;
  console.log(`  - ${categoria.label}: ${total}`);
}
const sinDemo = proyectos.filter((p) => !p.demo).length;
console.log(`  - con demo: ${proyectos.length - sinDemo} · sin demo: ${sinDemo}`);
console.log(`  - destacados: ${featured.length}`);

if (avisos.length) {
  console.log('\nAvisos:');
  for (const aviso of [...new Set(avisos)]) console.log(`  ! ${aviso}`);
}
