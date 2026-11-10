/* ============================================================
   Portfolio — JavaScript
   1) Botón de tema claro / oscuro (con memoria)
   2) Menú hamburguesa en móvil
   3) Año actual del pie
   4) Nube de tags en esfera 3D (habilidades)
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

menuToggle.addEventListener('click', () => {
  const abierto = menu.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', abierto);
  menuToggle.textContent = abierto ? '✕' : '☰';
});

// Al pulsar un enlace del menú, lo cerramos (la navegación
// con anclas no recarga la página, así que hay que cerrarlo a mano).
menu.querySelectorAll('a').forEach((enlace) => {
  enlace.addEventListener('click', () => {
    menu.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.textContent = '☰';
  });
});

/* ---------- 3) Año del pie ---------- */
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- 4) Nube de tags en esfera 3D ----------
   Sin librerías: cada etiqueta vive en un punto de una esfera
   (espiral de Fibonacci), se proyecta con perspectiva y la
   esfera rota sola — o con el ratón / el dedo.
   Al pulsar una etiqueta se resaltan los proyectos que la usan.
   */
const cloud = document.getElementById('tag-cloud');
const tagStatus = document.getElementById('tag-status');
const projectsGrid = document.querySelector('.projects');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

// Resaltado de proyectos según la etiqueta pulsada.
function limpiarFiltro() {
  cloud.querySelectorAll('.tag-cloud__tag.is-active')
    .forEach((t) => t.classList.remove('is-active'));
  projectsGrid.classList.remove('is-filtering');
  document.querySelectorAll('.projects .card.is-match')
    .forEach((c) => c.classList.remove('is-match'));
  tagStatus.textContent = '';
}

function aplicarFiltro(tag) {
  limpiarFiltro();
  tag.classList.add('is-active');

  const tech = tag.dataset.tech;
  const nombre = tag.textContent.trim();
  const encontrados = [];

  document.querySelectorAll('.projects .card').forEach((card) => {
    const techs = (card.dataset.tech || '').split(/\s+/).filter(Boolean);
    if (techs.includes(tech)) {
      card.classList.add('is-match');
      encontrados.push(card.querySelector('h3').textContent.trim());
    }
  });

  if (encontrados.length) {
    projectsGrid.classList.add('is-filtering');
    tagStatus.textContent =
      '🔎 «' + nombre + '» aparece en: ' + encontrados.join(' · ');
  } else {
    tagStatus.textContent =
      '💤 «' + nombre + '» todavía no protagoniza ningún proyecto publicado.';
  }

  // Llevamos al usuario hasta las tarjetas resaltadas.
  document.getElementById('proyectos').scrollIntoView({
    behavior: reduceMotion ? 'auto' : 'smooth',
    block: 'start',
  });
}

cloud.addEventListener('click', (e) => {
  if (dragMoved) { dragMoved = false; return; } // era un arrastre, no un clic
  const tag = e.target.closest('.tag-cloud__tag');
  if (!tag) { limpiarFiltro(); return; } // clic en el fondo: limpiar
  if (tag.classList.contains('is-active')) { limpiarFiltro(); return; }
  aplicarFiltro(tag);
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
