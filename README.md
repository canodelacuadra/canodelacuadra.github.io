# canodelacuadra.github.io

Portfolio personal de **José Antonio Cano de la Cuadra**: desarrollo web,
docencia y catálogo de proyectos publicados.

Sitio estático sin build para producción: HTML, CSS y JavaScript puro. Se
publica con GitHub Pages desde la rama `main`. Node se usa **solo** para
scripts de mantenimiento (generar catálogo, capturar capturas, optimizar
imágenes, comprobar enlaces); no hay paso de build.

## Estructura

```
.
├── index.html                  # Página única
├── styles.css                  # Estilos (tema claro/oscuro)
├── script.js                   # Tema, menú, catálogo y nube 3D
├── data/
│   ├── projects.json           # Catálogo generado (no editar a mano)
│   └── overrides.json          # Categorías, destacados y títulos
├── scripts/
│   ├── generate-projects.mjs   # Regenera el catálogo desde GitHub
│   ├── check-links.mjs         # Comprueba que las demos responden
│   ├── capture-screenshots.mjs # Captura demos a WebP con Playwright
│   └── optimize-image.mjs      # Convierte/optimiza imágenes a WebP con sharp
├── assets/
│   ├── jose-cano.jpg           # Foto del CV
│   ├── og.png                  # Tarjeta social (Open Graph / Twitter, 1200×630)
│   ├── screenshots/            # Capturas de los destacados (.webp)
│   └── ...
├── package.json                # Scripts de mantenimiento (no build)
├── favicon.svg
├── robots.txt
└── sitemap.xml
```

## Desarrollo local

```bash
python -m http.server 8000
# o
npm start
```

Abre <http://localhost:8000>. No abras `index.html` como archivo: el catálogo
se carga con `fetch` y el navegador lo bloquea con `file://`.

## Actualizar el catálogo

El catálogo se genera desde la API de GitHub. Necesita el CLI `gh`
autenticado (`gh auth login`).

```bash
node scripts/generate-projects.mjs
# o
npm run projects
```

Después, revisa y commitea `data/projects.json`.

### Cambiar categorías, destacados o títulos

Todo se edita en `data/overrides.json`:

- `exclude`: repos que no aparecen en el catálogo.
- `featured`: repos destacados en la portada (en orden).
- `categories`: categorías visibles y su descripción.
- `repos`: título, categoría, lenguaje, demo o enlaces extra de cada repo.

Los datos que no estén en `overrides.json` se toman de GitHub: descripción,
topics, lenguaje, URL del repositorio y homepage (demo).

## Capturas de pantalla

Los destacados muestran `assets/screenshots/<nombre>.webp`. Regenerar todas
desde la demo en vivo (Playwright + Chromium, calidad 80):

```bash
# npx playwright install chromium   # una vez
npm run screenshots
```

### Optimizar una imagen suelta

Convertir cualquier imagen a WebP optimizado (sharp, calidad 80, sin
metadatos):

```bash
npm i            # instala sharp (devDependency)
npm run optimize -- ruta/imagen.jpg [ruta/salida.webp] [calidad]
# ejemplo: npm run optimize -- assets/screenshots/blog-desarrollo.jpg
```

## Comprobar las demos

```bash
node scripts/check-links.mjs
# o
npm run check
```

## Publicar

GitHub Pages está configurado en modo *legacy* desde `main`:

```bash
git add .
git commit -m "Rediseño del portfolio con catálogo de proyectos"
git push origin main
```

La web se reconstruye sola en <https://canodelacuadra.github.io/>.
