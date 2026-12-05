/* ============================================================
   Portfolio — JavaScript
   1) Botón de tema claro / oscuro (con memoria)
   2) Menú hamburguesa en móvil
   3) Año actual del pie
   4) Catálogo de proyectos (data/projects.json)
   5) Nube de tags en esfera 3D conectada al catálogo
   ============================================================ */

/* ---------- 1) Tema claro / oscuro ---------- */
const themeToggle = document.getElementById('theme-toggle');
const root = document.documentElement;

// Aplica un tema y actualiza el icono y el texto del botón.
function aplicarTema(tema) {
  root.dataset.theme = tema;

  // Mostramos el icono del tema al que CAMBIARÍAS al pulsar.
  const esOscuro = tema === 'dark';
  themeToggle.textContent = esOscuro ? '☀️' : '🌙';
  themeToggle.setAttribute(
    'aria-label',
    esOscuro ? 'Activar modo claro' : 'Activar modo oscuro'
  );
}

// Al cargar la página: tema guardado del usuario o oscuro por defecto.
// (try/catch porque localStorage puede estar bloqueado en algunos navegadores)
try {
  aplicarTema(localStorage.getItem('theme') || 'dark');
} catch {
  aplicarTema('dark');
}

themeToggle.addEventListener('click', () => {
  const nuevoTema = root.dataset.theme === 'dark' ? 'light' : 'dark';
  aplicarTema(nuevoTema);

  // Guardamos la elección para futuras visitas.
  try {
    localStorage.setItem('theme', nuevoTema);
  } catch {
    /* si no se puede guardar, seguimos funcionando igual */
  }
});

/* ---------- 2) Menú hamburguesa (móvil) ---------- */
const menuToggle = document.getElementById('menu-toggle');
const menu = document.getElementById('menu');

function cierraMenu() {
  menu.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Abrir menú de navegación');
  menuToggle.textContent = '☰';
}

menuToggle.addEventListener('click', () => {
  const abierto = menu.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(abierto));
  menuToggle.setAttribute('aria-label', abierto ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
  menuToggle.textContent = abierto ? '✕' : '☰';
});

// Al pulsar un enlace del menú, lo cerramos (la navegación
// con anclas no recarga la página, así que hay que cerrarlo a mano).
menu.querySelectorAll('a').forEach((enlace) => enlace.addEventListener('click', cierraMenu));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    cierraMenu();
    menuToggle.focus();
  }
});

/* ---------- 3) Año del pie ---------- */
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- 4) Catálogo de proyectos ---------- */

const featuredGrid = document.getElementById('featured');
const catalogGrid = document.getElementById('catalog');
const catalogStatus = document.getElementById('catalog-status');
const catalogEmpty = document.getElementById('catalog-empty');
const searchInput = document.getElementById('catalog-search');
const languageSelect = document.getElementById('catalog-language');
const sortSelect = document.getElementById('catalog-sort');
const categoriesBox = document.getElementById('catalog-categories');
const resetButton = document.getElementById('catalog-reset');
const featuredPrev = document.getElementById('featured-prev');
const featuredNext = document.getElementById('featured-next');
const featuredStatus = document.getElementById('featured-status');
const featuredDots = document.getElementById('featured-dots');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const estado = {
  proyectos: [],
  categorias: [],
  categoria: 'todas',
  lenguaje: '',
  texto: '',
  tech: '',
  orden: 'reciente',
};

const categoriaPorId = new Map();

// Quita acentos para que "peliculas" encuentre "Películas".
function normaliza(texto) {
  return String(texto)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Escapa texto antes de inyectarlo como HTML.
function escapa(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

// Los topics se muestran en legible: "desarrollo-web" → "desarrollo web".
function legibleTopic(topic) {
  return String(topic).replace(/-/g, ' ');
}

// Degradado distinto para cada tarjeta, derivado del nombre del repo.
function tonos(nombre) {
  let hash = 0;
  for (let i = 0; i < nombre.length; i++) {
    hash = (hash * 31 + nombre.charCodeAt(i)) >>> 0;
  }
  const h1 = hash % 360;
  const h2 = (h1 + 35 + (hash % 90)) % 360;
  return [h1, h2];
}

function tarjeta(proyecto, destacada = false) {
  const categoria = categoriaPorId.get(proyecto.category) || {};
  const [h1, h2] = tonos(proyecto.name);

  const topics = proyecto.topics
    .slice(0, destacada ? 4 : 3)
    .map((t) => `<li>${escapa(legibleTopic(t))}</li>`)
    .join('');

  const demo = proyecto.demo
    ? `<a class="btn btn--small btn--primary" href="${escapa(proyecto.demo)}"
          target="_blank" rel="noopener">Demo ↗</a>`
    : '<span class="card__nodemo">Sin demo</span>';

  const enlacesExtra = proyecto.links
    .map((enlace) => `<a class="btn btn--small btn--ghost" href="${escapa(enlace.url)}"
        target="_blank" rel="noopener">${escapa(enlace.label)} ↗</a>`)
    .join('');

  const lenguaje = proyecto.language
    ? `<span class="card__lang">${escapa(proyecto.language)}</span>`
    : '';

  return `
    <article class="card">
      <div class="card__body">
        <div class="card__top">
          <span class="card__icon" style="--hue1:${h1};--hue2:${h2}"
                aria-hidden="true">${categoria.emoji || '📦'}</span>
          ${lenguaje}
        </div>
        <h4>${escapa(proyecto.title)}</h4>
        <p>${escapa(proyecto.description || 'Sin descripción.')}</p>
        ${topics ? `<ul class="tags">${topics}</ul>` : ''}
        <div class="card__links">
          ${demo}
          <a class="btn btn--small btn--ghost" href="${escapa(proyecto.repo)}"
             target="_blank" rel="noopener">Código ↗</a>
          ${enlacesExtra}
        </div>
      </div>
    </article>`;
}

function tarjetaDestacada(proyecto) {
  const categoria = categoriaPorId.get(proyecto.category) || {};
  const preview = `
    <img class="featured-card__shot" src="assets/screenshots/${escapa(proyecto.name)}.webp"
         alt="${escapa(proyecto.title)} — vista de la web" width="1440" height="900"
         loading="lazy" decoding="async"
         onerror="this.hidden=true; this.parentElement.querySelector('.featured-card__fallback').hidden=false" />
    <div class="featured-card__fallback" aria-hidden="true" hidden>${categoria.emoji || '📦'}</div>`;
  const demo = proyecto.demo
    ? `<a class="btn btn--small btn--primary" href="${escapa(proyecto.demo)}"
          target="_blank" rel="noopener">Ver proyecto ↗</a>`
    : '';
  const enlacesExtra = (proyecto.links || [])
    .map((l) => `<a class="btn btn--small btn--ghost" href="${escapa(l.url)}"
       target="_blank" rel="noopener">${escapa(l.label)} ↗</a>`)
    .join('');

  return `
    <article class="featured-card">
      ${preview}
      <div class="featured-card__overlay">
        ${proyecto.unit ? `<p class="featured-card__unit">${escapa(proyecto.unit)}</p>` : ''}
        <p class="featured-card__category">${escapa(categoria.label || proyecto.category)}</p>
        <h4>${escapa(proyecto.title)}</h4>
        <p>${escapa(proyecto.description || 'Sin descripción.')}</p>
        <div class="card__links">
          ${demo}
          <a class="btn btn--small btn--ghost" href="${escapa(proyecto.repo)}"
             target="_blank" rel="noopener">Código ↗</a>
          ${enlacesExtra}
        </div>
      </div>
    </article>`;
}

// Distancia de una tarjeta a la siguiente (ancho + separación).
function pasoDestacado() {
  const card = featuredGrid.firstElementChild;
  if (!card) return featuredGrid.clientWidth;
  const estilos = getComputedStyle(featuredGrid);
  const gap = parseFloat(estilos.columnGap || estilos.gap || '0') || 0;
  return card.getBoundingClientRect().width + gap;
}

function actualizaFlechasDestacados() {
  const maxScroll = featuredGrid.scrollWidth - featuredGrid.clientWidth;
  const total = featuredGrid.children.length;
  const paso = pasoDestacado();
  let actual;
  if (!total) actual = 0;
  else if (featuredGrid.scrollLeft >= maxScroll - 1) actual = total;
  else actual = Math.min(total, Math.max(1, Math.round(featuredGrid.scrollLeft / paso) + 1));

  featuredPrev.disabled = featuredGrid.scrollLeft <= 1;
  featuredNext.disabled = featuredGrid.scrollLeft >= maxScroll - 1;
  featuredStatus.textContent = `${actual} / ${total}`;
  featuredDots.querySelectorAll('.featured-dot').forEach((dot, index) => {
    dot.setAttribute('aria-current', String(index + 1 === actual));
  });
}

function pintaDestacados() {
  const porNombre = new Map(estado.proyectos.map((p) => [p.name, p]));
  const destacados = estado.featured
    .map((nombre) => porNombre.get(nombre))
    .filter(Boolean);

  featuredGrid.innerHTML = destacados.map((p) => tarjetaDestacada(p)).join('');
  featuredDots.innerHTML = destacados
    .map((_, index) => `<button class="featured-dot" type="button" data-index="${index}" aria-label="Ver destacado ${index + 1}"></button>`)
    .join('');
  actualizaFlechasDestacados();
}

function pintaCategorias() {
  const total = estado.proyectos.length;
  const botones = [
    `<button class="chip is-active" type="button" aria-pressed="true"
      data-categoria="todas">
      Todas <span class="chip__count">${total}</span>
    </button>`,
  ];

  for (const categoria of estado.categorias) {
    const cuenta = estado.proyectos.filter((p) => p.category === categoria.id).length;
    if (!cuenta) continue;
    botones.push(`
      <button class="chip" type="button" aria-pressed="false"
        data-categoria="${escapa(categoria.id)}">
        ${escapa(categoria.label)} <span class="chip__count">${cuenta}</span>
      </button>`);
  }

  categoriesBox.innerHTML = botones.join('');

  categoriesBox.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      estado.categoria = chip.dataset.categoria;
      sincronizaControles();
      pintaCatalogo();
    });
  });
}

function pintaLenguajes() {
  const cuenta = new Map();
  for (const proyecto of estado.proyectos) {
    if (!proyecto.language) continue;
    cuenta.set(proyecto.language, (cuenta.get(proyecto.language) || 0) + 1);
  }

  const lenguajes = [...cuenta.keys()].sort((a, b) => a.localeCompare(b, 'es'));
  languageSelect.innerHTML =
    '<option value="">Todos los lenguajes</option>' +
    lenguajes
      .map(
        (lenguaje) =>
          `<option value="${escapa(lenguaje)}">${escapa(lenguaje)} (${cuenta.get(lenguaje)})</option>`
      )
      .join('');
}

function etiquetasActivas() {
  const filtros = [];

  if (estado.tech) filtros.push(`tecnología «${legibleTopic(estado.tech)}»`);
  if (estado.categoria !== 'todas') {
    const categoria = categoriaPorId.get(estado.categoria);
    filtros.push(`categoría «${categoria ? categoria.label : estado.categoria}»`);
  }
  if (estado.lenguaje) filtros.push(`lenguaje «${estado.lenguaje}»`);
  if (estado.texto.trim()) filtros.push(`búsqueda «${estado.texto.trim()}»`);

  return filtros;
}

function pintaCatalogo({ replace = false, syncURL = true } = {}) {
  const consulta = normaliza(estado.texto.trim());

  const lista = estado.proyectos.filter((proyecto) => {
    if (estado.categoria !== 'todas' && proyecto.category !== estado.categoria) {
      return false;
    }
    if (estado.lenguaje && proyecto.language !== estado.lenguaje) return false;
    if (estado.tech && !proyecto.tech.includes(estado.tech)) return false;

    if (consulta) {
      const texto = normaliza(
        [
          proyecto.title,
          proyecto.description,
          proyecto.language,
          proyecto.topics.join(' '),
        ].join(' ')
      );
      if (!texto.includes(consulta)) return false;
    }

    return true;
  });

  const collator = new Intl.Collator('es', { sensitivity: 'base' });
  lista.sort((a, b) => {
    if (estado.orden === 'nombre') return collator.compare(a.title, b.title);
    const fechaA = a.pushedAt || a.updatedAt || '';
    const fechaB = b.pushedAt || b.updatedAt || '';
    return fechaB.localeCompare(fechaA) || collator.compare(a.title, b.title);
  });

  catalogGrid.innerHTML = lista.map((p) => tarjeta(p)).join('');
  catalogEmpty.hidden = lista.length > 0;

  const filtros = etiquetasActivas();
  catalogStatus.textContent =
    `Mostrando ${lista.length} de ${estado.proyectos.length} proyectos` +
    (filtros.length ? ` · ${filtros.join(' · ')}` : '');

  if (syncURL) guardaFiltrosEnURL({ replace });
}

function guardaFiltrosEnURL({ replace = false } = {}) {
  const url = new URL(window.location.href);
  const filtros = {
    q: estado.texto.trim(),
    categoria: estado.categoria === 'todas' ? '' : estado.categoria,
    lenguaje: estado.lenguaje,
    tech: estado.tech,
    orden: estado.orden === 'reciente' ? '' : estado.orden,
  };

  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor) url.searchParams.set(clave, valor);
    else url.searchParams.delete(clave);
  }

  const metodo = replace ? 'replaceState' : 'pushState';
  window.history[metodo]({}, '', url);
}

function aplicaFiltrosDesdeURL() {
  const params = new URLSearchParams(window.location.search);
  estado.texto = params.get('q') || '';
  estado.categoria = params.get('categoria') || 'todas';
  estado.lenguaje = params.get('lenguaje') || '';
  estado.tech = params.get('tech') || '';
  estado.orden = params.get('orden') === 'nombre' ? 'nombre' : 'reciente';
}

function sincronizaControles() {
  categoriesBox.querySelectorAll('.chip').forEach((chip) => {
    const activa = chip.dataset.categoria === estado.categoria;
    chip.classList.toggle('is-active', activa);
    chip.setAttribute('aria-pressed', String(activa));
  });
  languageSelect.value = estado.lenguaje;
  sortSelect.value = estado.orden;
  if (searchInput.value !== estado.texto) searchInput.value = estado.texto;
  document.querySelectorAll('.tag-cloud__tag').forEach((tag) => {
    const activa = tag.dataset.tech === estado.tech;
    tag.classList.toggle('is-active', activa);
    tag.setAttribute('aria-pressed', String(activa));
  });
}

function limpiaFiltros() {
  estado.categoria = 'todas';
  estado.lenguaje = '';
  estado.texto = '';
  estado.tech = '';
  estado.orden = 'reciente';
  document
    .querySelectorAll('.tag-cloud__tag.is-active')
    .forEach((tag) => tag.classList.remove('is-active'));
  sincronizaControles();
  pintaCatalogo();
}

function desplazaDestacados(direccion) {
  featuredGrid.scrollBy({
    left: direccion * pasoDestacado(),
    behavior: reduceMotion ? 'auto' : 'smooth',
  });
}

featuredPrev.addEventListener('click', () => desplazaDestacados(-1));
featuredNext.addEventListener('click', () => desplazaDestacados(1));
featuredGrid.addEventListener('scroll', actualizaFlechasDestacados, { passive: true });
featuredGrid.addEventListener('scrollend', actualizaFlechasDestacados);
window.addEventListener('resize', actualizaFlechasDestacados);
featuredDots.addEventListener('click', (event) => {
  const dot = event.target.closest('.featured-dot');
  if (!dot) return;
  const index = Number(dot.dataset.index);
  featuredGrid.scrollTo({
    left: index * pasoDestacado(),
    behavior: reduceMotion ? 'auto' : 'smooth',
  });
});
featuredGrid.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    desplazaDestacados(-1);
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    desplazaDestacados(1);
  }
  if (event.key === 'Home') {
    event.preventDefault();
    featuredGrid.scrollTo({ left: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }
  if (event.key === 'End') {
    event.preventDefault();
    featuredGrid.scrollTo({ left: featuredGrid.scrollWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
  }
});

searchInput.addEventListener('input', () => {
  estado.texto = searchInput.value;
  pintaCatalogo({ replace: true });
});

languageSelect.addEventListener('change', () => {
  estado.lenguaje = languageSelect.value;
  pintaCatalogo();
});

sortSelect.addEventListener('change', () => {
  estado.orden = sortSelect.value;
  pintaCatalogo();
});

window.addEventListener('popstate', () => {
  aplicaFiltrosDesdeURL();
  sincronizaControles();
  pintaCatalogo({ syncURL: false });
});

resetButton.addEventListener('click', () => {
  limpiaFiltros();
  searchInput.focus();
});

// Carga el catálogo generado por scripts/generate-projects.mjs
async function cargaCatalogo() {
  try {
    catalogGrid.setAttribute('aria-busy', 'true');
    // Ruta absoluta respecto a la raíz del sitio: funciona aunque la
    // página se abra con o sin barra final o desde una subruta.
    const url = new URL('/data/projects.json', window.location.origin);
    const respuesta = await fetch(url, { cache: 'no-store' });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);

    const datos = await respuesta.json();
    if (!datos || !Array.isArray(datos.projects)) {
      throw new Error('El catálogo no tiene una lista de proyectos válida');
    }

    // Normaliza campos para que un proyecto incompleto no rompa todo el catálogo.
    estado.proyectos = datos.projects.map((p) => ({
      ...p,
      topics: Array.isArray(p.topics) ? p.topics : [],
      tech: Array.isArray(p.tech) ? p.tech : [],
      links: Array.isArray(p.links) ? p.links : [],
      language: p.language || '',
      demo: p.demo || '',
      description: p.description || '',
    }));
    estado.categorias = Array.isArray(datos.categories) ? datos.categories : [];
    estado.featured = Array.isArray(datos.featured) ? datos.featured : [];

    for (const categoria of estado.categorias) {
      categoriaPorId.set(categoria.id, categoria);
    }

    pintaDestacados();
    pintaCategorias();
    pintaLenguajes();
    aplicaFiltrosDesdeURL();

    const categoriasValidas = new Set(['todas', ...estado.categorias.map((c) => c.id)]);
    if (!categoriasValidas.has(estado.categoria)) estado.categoria = 'todas';
    if (estado.lenguaje && ![...languageSelect.options].some((o) => o.value === estado.lenguaje)) {
      estado.lenguaje = '';
    }

    sincronizaControles();
    pintaCatalogo({ replace: true });
  } catch (error) {
    console.error('No se pudo cargar el catálogo:', error);
    catalogStatus.textContent =
      'No se pudo cargar el catálogo. Abre la web con un servidor local ' +
      '(por ejemplo: python -m http.server) o visita GitHub para ver los repositorios.';
  } finally {
    catalogGrid.setAttribute('aria-busy', 'false');
  }
}

cargaCatalogo();

/* ---------- 5) Nube de tags en esfera 3D ----------
   Sin librerías: cada etiqueta vive en un punto de una esfera
   (espiral de Fibonacci), se proyecta con perspectiva y la
   esfera rota sola — o con el ratón / el dedo.
   Al pulsar una etiqueta se filtra el catálogo por esa tecnología.
   */
const cloud = document.getElementById('tag-cloud');

// Ángulos de rotación actuales de la esfera.
let angleX = 0.25;
let angleY = 0;
let needsRender = true;
let dragging = false;
let dragMoved = false; // ¿el "clic" terminó siendo un arrastre?
let resumeAt = 0;      // momento en que se reanuda la auto-rotación
let cloudVisible = true;
let lastX = 0, lastY = 0;

// Centro y radio del contenedor, en píxeles.
let cx = 0, cy = 0, R = 150;

// Reparto de las etiquetas sobre la esfera: la espiral de Fibonacci
// coloca puntos casi equidistantes, sin acumularlos en los polos.
const items = [...cloud.querySelectorAll('.tag-cloud__tag')].map((el, i, arr) => {
  const n = arr.length;
  const y = 1 - (i / (n - 1)) * 2; // de 1 (arriba) a -1 (abajo)
  const radio = Math.sqrt(Math.max(0, 1 - y * y));
  const angulo = i * 2.399963229728653; // ángulo áureo
  return {
    el,
    x: Math.cos(angulo) * radio,
    y,
    z: Math.sin(angulo) * radio,
    peso: parseFloat(el.dataset.weight || '1'),
  };
});

// Medir el contenedor y fijar el tamaño de letra de cada etiqueta.
function medir() {
  cx = cloud.clientWidth / 2;
  cy = cloud.clientHeight / 2;
  R = Math.min(cloud.clientWidth, cloud.clientHeight) / 2 - 35;
  const base = Math.max(11, Math.min(20, R * 0.08));
  for (const t of items) {
    t.el.style.fontSize = Math.round(base * t.peso) + 'px';
  }
  needsRender = true;
}

// Dibujar un fotograma: rotar, proyectar y colocar cada etiqueta.
function render() {
  const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
  const cosX = Math.cos(angleX), sinX = Math.sin(angleX);

  for (const t of items) {
    // Rotación en el eje Y y después en el eje X.
    const x1 = t.x * cosY + t.z * sinY;
    const z1 = -t.x * sinY + t.z * cosY;
    const y2 = t.y * cosX - z1 * sinX;
    const z2 = t.y * sinX + z1 * cosX;

    const cerca = (z2 + 1) / 2; // 0 = fondo de la esfera, 1 = frente
    const s = 0.7 + 0.3 * cerca; // escala según profundidad
    const px = cx + x1 * R * s;
    const py = cy - y2 * R * s;

    t.el.style.transform =
      'translate(' + px + 'px, ' + py + 'px) translate(-50%, -50%) scale(' + s + ')';
    t.el.style.opacity = 0.35 + 0.65 * cerca;
    t.el.style.zIndex = Math.round(cerca * 100);
  }
}

// Bucle de animación. Se pausa si la pestaña no está visible o la
// nube salió de pantalla, y no gira sola si el usuario prefiere
// menos movimiento (prefers-reduced-motion).
let ultimoT = 0;
function bucle(ahora) {
  requestAnimationFrame(bucle);
  if (document.hidden || !cloudVisible) { ultimoT = ahora; return; }

  const dt = Math.min(50, ahora - ultimoT) / 16.67; // ~1 a 60 fps
  ultimoT = ahora;

  const girar = !reduceMotion && !dragging && ahora >= resumeAt;
  if (girar) { angleY += 0.0035 * dt; needsRender = true; }
  if (needsRender) { render(); needsRender = false; }
}

// Arrastre con Pointer Events: mismo código para ratón y dedo.
// Los move/up se escuchan en window para no perder el arrastre
// aunque el puntero salga de la nube. Importante: NO usar
// setPointerCapture aquí, porque el click posterior quedaría
// dirigido al contenedor y nunca llegaría a la etiqueta.
cloud.addEventListener('pointerdown', (e) => {
  dragging = true;
  dragMoved = false;
  lastX = e.clientX;
  lastY = e.clientY;
  cloud.classList.add('is-dragging');
});

window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  // Umbral pequeño para distinguir clic de arrastre.
  if (Math.abs(dx) + Math.abs(dy) < 4) return;
  dragMoved = true;
  lastX = e.clientX;
  lastY = e.clientY;
  angleY += dx * 0.005;
  angleX = Math.max(-0.9, Math.min(0.9, angleX + dy * 0.003));
  needsRender = true;
});

function soltar() {
  if (!dragging) return;
  dragging = false;
  cloud.classList.remove('is-dragging');
  resumeAt = performance.now() + 2000; // la rotación se reanuda tras 2 s
}
window.addEventListener('pointerup', soltar);
window.addEventListener('pointercancel', soltar);

// Con el ratón encima la esfera se queda quieta: así es más fácil
// leer las etiquetas y acertar al clicarlas. Al salir, vuelve a girar.
cloud.addEventListener('pointerenter', (e) => {
  if (e.pointerType === 'mouse') resumeAt = Number.POSITIVE_INFINITY;
});
cloud.addEventListener('pointerleave', () => {
  if (!dragging) resumeAt = performance.now() + 1000;
});

// Filtra el catálogo por la tecnología pulsada.
function aplicaFiltro(tag) {
  const yaActiva = tag.classList.contains('is-active');

  cloud
    .querySelectorAll('.tag-cloud__tag.is-active')
    .forEach((t) => t.classList.remove('is-active'));

  if (yaActiva) {
    estado.tech = '';
  } else {
    tag.classList.add('is-active');
    estado.tech = tag.dataset.tech;
    // El resto de filtros se reinician para no mezclar criterios.
    estado.categoria = 'todas';
    estado.lenguaje = '';
    estado.texto = '';
  }

  sincronizaControles();
  pintaCatalogo();

  if (!yaActiva) {
    document.getElementById('catalogo').scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }
}

cloud.addEventListener('click', (e) => {
  if (dragMoved) { dragMoved = false; return; } // era un arrastre, no un clic
  const tag = e.target.closest('.tag-cloud__tag');
  if (!tag) {
    // Clic en el fondo: quitar solo el filtro de tecnología.
    cloud
      .querySelectorAll('.tag-cloud__tag.is-active')
      .forEach((t) => t.classList.remove('is-active'));
    if (estado.tech) {
      estado.tech = '';
      pintaCatalogo();
    }
    return;
  }
  aplicaFiltro(tag);
});

// Arrancar: medir, vigilar tamaño y visibilidad, y animar.
if ('ResizeObserver' in window) {
  new ResizeObserver(medir).observe(cloud);
} else {
  window.addEventListener('resize', medir);
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver((entradas) => {
    cloudVisible = entradas[0].isIntersecting;
  }).observe(cloud);
}
medir();
requestAnimationFrame(bucle);
