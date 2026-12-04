import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

// Uso: node scripts/optimize-image.mjs <entrada> [salida.webp] [calidad]
// Ejemplo: npm run optimize -- assets/screenshots/blog-desarrollo.jpg

const [input, outputArg, qualityArg] = process.argv.slice(2);

if (!input) {
  console.error('Uso: node scripts/optimize-image.mjs <entrada> [salida.webp] [calidad]');
  process.exit(1);
}

const output =
  outputArg ?? fileURLToPath(new URL(input.replace(/\.[^.]+$/, '.webp'), `file://${process.cwd()}/`));
const quality = Number(qualityArg) || 80;

const info = await sharp(input)
  .webp({ quality, effort: 6 })
  .toFile(output);

console.log(
  `OK ${input} -> ${output} (${info.width}x${info.height}, ${info.size} bytes, calidad ${quality})`
);
