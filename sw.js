// ============================================================
//  Service worker ligero del sitio
// ============================================================
//
// Alcance: raíz del sitio (./). Permite instalar el sitio completo como PWA
// y conserva en caché los recursos comunes (portada, estilos, fuentes y scripts
// compartidos) junto con las páginas que se visiten en línea. Los proyectos
// grandes y las páginas de subproyectos no se precargan por adelantado; el
// proyecto anki/ conserva su propio worker (anki/sw.js) y sus cachés aparte.
//
// Estrategia «red primero con respaldo en caché»:
//   · Con red se pide siempre lo más reciente (cache: "no-cache" revalida con ETag)
//     y se guarda copia si la respuesta es completa y del mismo origen.
//   · Si la red falla o tarda más de LIMITE_RED_MS y hay copia, se sirve la copia.
//   · Modo lento: tras un primer tope, durante VENTANA_LENTA_MS se sirve primero
//     la copia en caché y se refresca en segundo plano para evitar esperas en cascada.
//   · La vida del evento se extiende de forma síncrona (waitUntil junto a respondWith).
//   · Solo GET del mismo origen. Nada de otros orígenes ni de fragmentos cifrados (.enc).

const CACHE = "wr-sitio-v1";
const LIMITE_RED_MS = 4000;
const VENTANA_LENTA_MS = 30_000;
const BASE = new URL("./", self.location.href).pathname;
let lentaHasta = 0;

const PRECARGA = [
  // páginas base y manifiesto
  "./",
  "./index.html",
  "./sobre-mi.html",
  "./manifest.webmanifest",
  // estilos comunes y fuentes
  "./css/styles.css",
  "./css/fuentes.css",
  "./css/base.css",
  "./css/ajustes.css",
  "./css/ajustes-aislado.css",
  "./css/componentes.css",
  "./css/portada.css",
  "./css/calculadoras.css",
  "./css/fuentes/google-sans-code-latin-20c3fa.woff2",
  "./css/fuentes/google-sans-code-latin-ext-83a19c.woff2",
  "./css/fuentes/inter-latin-567244.woff2",
  "./css/fuentes/inter-latin-ext-395290.woff2",
  "./css/fuentes/outfit-latin-357083.woff2",
  "./css/fuentes/outfit-latin-ext-35e12d.woff2",
  // scripts comunes del sitio
  "./js/tema.js",
  "./js/darwin.js",
  "./js/sesion.mjs",
  "./js/llaves.mjs",
  "./js/subrayados.mjs",
  "./js/subrayados-nucleo.mjs",
  "./js/subrayados-sync.mjs",
  "./js/subrayados-coord.mjs",
  "./js/accesos.mjs",
  "./js/accesos-nucleo.mjs",
  // imágenes e iconos base
  "./img/darwin-cara.svg",
  "./img/darwin.svg",
  "./img/icono-192.png",
  "./img/icono-512.png",
  "./img/apple-touch-icon.png",
  // público: llaves de acceso cifradas
  "./datos/acceso.json",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Mejor esfuerzo: un archivo que falle no bloquea la instalación
      await Promise.allSettled(PRECARGA.map((url) => cache.add(new Request(url, { cache: "reload" }))));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    (async () => {
      for (const nombre of await caches.keys()) {
        if (nombre.startsWith("wr-sitio-") && nombre !== CACHE) await caches.delete(nombre);
      }
      await self.clients.claim();
    })(),
  );
});

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

function respuestaSinRed() {
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sin conexión · Wolfgang Reséndiz</title>
  <style>
    :root { color-scheme: light dark; --bg: #fafbfd; --text: #1c2128; --muted: #4f5866; --accent: #a1235a; --border: #dce2ea; }
    @media (prefers-color-scheme: dark) {
      :root { --bg: #14161a; --text: #d9dfe8; --muted: #9aa4b4; --accent: #f386a0; --border: #282e38; }
    }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: var(--bg); color: var(--text); font-family: system-ui, -apple-system, sans-serif; }
    main { max-width: 440px; border: 1px solid var(--border); border-radius: 2px; padding: 24px; }
    h1 { margin: 0 0 8px; font-size: 1.25rem; }
    p { margin: 0 0 16px; color: var(--muted); line-height: 1.5; }
    .acciones { display: flex; gap: 16px; flex-wrap: wrap; }
    a { color: var(--accent); text-decoration: none; font-weight: 500; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <main>
    <h1>Sin conexión</h1>
    <p>Esta página aún no se ha guardado en este dispositivo. Conéctate a internet para abrirla o vuelve a la portada.</p>
    <div class="acciones">
      <a href="${BASE}">Volver al inicio</a>
      <a href="">Reintentar</a>
    </div>
  </main>
</body>
</html>`;
  return new Response(html, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

// -> { respuesta, fin }: `respuesta` es lo que ve la página; `fin` termina cuando la red respondió y la
// copia se guardó (no rechaza nunca), para extender con ella la vida del evento.
function atender(pedido) {
  const red = fetch(pedido, { cache: "no-cache" }).then((respuesta) => {
    // Solo respuestas completas y del propio origen (basic): nada de errores ni parciales
    const copia = respuesta.ok && respuesta.status === 200 && respuesta.type === "basic" ? respuesta.clone() : null;
    return { respuesta, copia };
  });
  const fin = red
    .then(async ({ copia }) => {
      if (copia) await (await caches.open(CACHE)).put(pedido, copia);
    })
    .catch(() => {});
  const buscar = async () => (await caches.open(CACHE)).match(pedido, { ignoreSearch: pedido.mode === "navigate" });

  const respuesta = (async () => {
    if (Date.now() < lentaHasta) {
      const copia = await buscar();
      if (copia) return copia;
    }
    try {
      const rapida = await Promise.race([red, esperar(LIMITE_RED_MS).then(() => null)]);
      if (rapida) return rapida.respuesta;
      lentaHasta = Date.now() + VENTANA_LENTA_MS;
      return (await buscar()) ?? (await red).respuesta;
    } catch {
      const copia = await buscar();
      if (copia) return copia;
      if (pedido.mode === "navigate") {
        const cache = await caches.open(CACHE);
        const url = new URL(pedido.url);
        let alternativa = null;
        if (url.pathname.endsWith("/")) {
          alternativa = await cache.match(new URL("index.html", url).href, { ignoreSearch: true });
        } else if (url.pathname.endsWith("/index.html")) {
          alternativa = await cache.match(new URL("./", url).href, { ignoreSearch: true });
        }
        if (alternativa) return alternativa;
        return respuestaSinRed();
      }
      return Response.error();
    }
  })();
  return { respuesta, fin };
}

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;
  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith(".enc")) return;
  if (url.pathname === `${BASE}anki` || url.pathname.startsWith(`${BASE}anki/`)) return;
  const { respuesta, fin } = atender(pedido);
  evento.respondWith(respuesta);
  evento.waitUntil(fin);
});
