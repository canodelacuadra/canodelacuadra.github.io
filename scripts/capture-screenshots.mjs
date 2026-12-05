import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const projectsUrl = new URL('../data/projects.json', import.meta.url);
const outputDirUrl = new URL('../assets/screenshots/', import.meta.url);
const outputDir = fileURLToPath(outputDirUrl);

const data = JSON.parse(await readFile(projectsUrl, 'utf8'));
const projectsByName = new Map(data.projects.map((project) => [project.name, project]));

const targets = data.featured
  .map((name) => projectsByName.get(name))
  .filter((project) => project?.demo && !project.screenshotManual);

await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch();

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    locale: 'es-ES',
  });

  for (const project of targets) {
    const page = await context.newPage();
    const outputPath = fileURLToPath(new URL(`${project.name}.webp`, outputDirUrl));

    try {
      await page.goto(project.demo, { waitUntil: 'networkidle', timeout: 30_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      await page.screenshot({
        path: outputPath,
        type: 'webp',
        quality: 80,
        fullPage: false,
        animations: 'disabled',
      });
      console.log(`OK ${project.name}`);
    } catch (error) {
      console.warn(`AVISO ${project.name}: ${error.message}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
