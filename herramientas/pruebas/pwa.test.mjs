// Pruebas de la PWA del sitio completo: manifiesto, iconos, precarga ligera del service worker y respaldo en tema.js
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const leer = (ruta) => fs.readFileSync(path.join(RAIZ, ruta), "utf8");
const manifiesto = JSON.parse(leer("manifest.webmanifest"));
const sw = leer("sw.js");
const precarga = [...sw.match(/const PRECARGA = \[([\s\S]*?)\n\];/)[1].matchAll(/"([^"]+)"/g)]
  .map((m) => m[1])
  .filter((u) => !u.startsWith("//"));
const resolver = (url) => path.normalize(path.join(RAIZ, url.replace(/^\.\/$/, "./index.html")));

function dimensionesPNG(ruta) {
  const b = fs.readFileSync(ruta);
  assert.equal(b.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${ruta} no es PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test("el manifiesto declara lo necesario para instalarse y apunta a iconos reales del tamaño correcto", () => {
  for (const campo of [
    "name",
    "short_name",
    "description",
    "lang",
    "id",
    "start_url",
    "scope",
    "display",
    "background_color",
    "theme_color",
    "icons",
  ]) {
    assert.ok(manifiesto[campo], `falta ${campo}`);
  }
  assert.equal(manifiesto.display, "standalone");
  assert.equal(manifiesto.scope, "./");
  assert.equal(manifiesto.start_url, "./");
  assert.equal(manifiesto.id, "./");
  const propositos = manifiesto.icons.map((i) => `${i.sizes}:${i.purpose}`);
  for (const necesario of ["192x192:any", "512x512:any", "512x512:maskable"]) {
    assert.ok(propositos.includes(necesario), `falta el icono ${necesario}`);
  }
  for (const icono of manifiesto.icons) {
    const [ancho, alto] = dimensionesPNG(path.join(RAIZ, icono.src));
    assert.equal(`${ancho}x${alto}`, icono.sizes, `${icono.src} no mide lo que declara`);
  }
  assert.equal(dimensionesPNG(path.join(RAIZ, "img/apple-touch-icon.png")).join("x"), "180x180");
});

test("las páginas y plantillas de la zona general enlazan el manifiesto, iconos y theme-color", () => {
  const casos = [
    { archivo: "index.html", prefijo: "" },
    { archivo: "sobre-mi.html", prefijo: "" },
    { archivo: "herramientas/plantilla/index.html", prefijo: "../" },
    { archivo: "herramientas/plantilla-notas/index.html", prefijo: "../" },
  ];
  for (const { archivo, prefijo } of casos) {
    const html = leer(archivo);
    const prefijoEsc = prefijo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(html, new RegExp(`<link rel="manifest" href="${prefijoEsc}manifest\\.webmanifest">`), `${archivo}: falta manifest`);
    assert.match(html, new RegExp(`<link rel="apple-touch-icon" href="${prefijoEsc}img/apple-touch-icon\\.png">`), `${archivo}: falta apple-touch-icon`);
    assert.match(html, /<meta name="theme-color" content="#fafbfd" media="\(prefers-color-scheme: light\)">/, `${archivo}: falta theme-color claro`);
    assert.match(html, /<meta name="theme-color" content="#14161a" media="\(prefers-color-scheme: dark\)">/, `${archivo}: falta theme-color oscuro`);
    assert.match(html, /<meta name="mobile-web-app-capable" content="yes">/, `${archivo}: falta mobile-web-app-capable`);
    assert.match(html, /<meta name="apple-mobile-web-app-title" content="Wolfgang">/, `${archivo}: falta apple-mobile-web-app-title`);
  }
});

test("todo lo que lista PRECARGA existe y no hay duplicados", () => {
  assert.ok(precarga.length >= 30, `la lista parece incompleta (${precarga.length})`);
  assert.equal(new Set(precarga).size, precarga.length, "hay archivos repetidos en PRECARGA");
  for (const url of precarga) {
    assert.ok(fs.existsSync(resolver(url)), `PRECARGA lista un archivo inexistente: ${url}`);
  }
});

test("PRECARGA cubre las páginas base, estilos comunes, fuentes, scripts comunes e iconos base", () => {
  const enLista = (url) => assert.ok(precarga.includes(url), `falta en PRECARGA: ${url}`);
  for (const u of ["./", "./index.html", "./sobre-mi.html", "./manifest.webmanifest"]) enLista(u);
  for (const m of leer("css/styles.css").matchAll(/@import url\("([^"]+)"\)/g)) enLista(`./css/${m[1]}`);
  enLista("./css/styles.css");
  enLista("./css/ajustes-aislado.css");
  for (const f of fs.readdirSync(path.join(RAIZ, "css/fuentes"))) {
    if (f.endsWith(".woff2")) enLista(`./css/fuentes/${f}`);
  }
  for (const e of fs.readdirSync(path.join(RAIZ, "js"), { withFileTypes: true })) {
    if (e.isFile() && (e.name.endsWith(".js") || e.name.endsWith(".mjs"))) enLista(`./js/${e.name}`);
  }
  for (const img of ["darwin-cara.svg", "darwin.svg", "icono-192.png", "icono-512.png", "apple-touch-icon.png"]) {
    enLista(`./img/${img}`);
  }
  enLista("./datos/acceso.json");
});

test("PRECARGA sigue siendo ligera y segura: sin .enc, sin orígenes externos y sin carpetas de proyectos", () => {
  const proyectos = JSON.parse(leer("proyectos.json")).proyectos ?? {};
  const carpetasProyectos = Object.values(proyectos).flatMap((p) => p.carpetas ?? []);
  for (const url of precarga) {
    assert.ok(!url.endsWith(".enc"), `no se precargan fragmentos cifrados: ${url}`);
    assert.ok(!/^https?:/.test(url), `solo recursos del propio origen: ${url}`);
    const limpia = url.replace(/^\.\//, "");
    for (const carpeta of carpetasProyectos) {
      assert.ok(limpia !== carpeta && !limpia.startsWith(`${carpeta}/`), `PRECARGA no debe incluir archivos de proyectos (${url})`);
    }
  }
});

test("el service worker solo atiende GET del mismo origen y deja pasar anki/, la API y los .enc", () => {
  assert.match(sw, /pedido\.method !== "GET"\) return/);
  assert.match(sw, /url\.origin !== self\.location\.origin\) return/);
  assert.match(sw, /endsWith\("\.enc"\)\) return/);
  assert.match(sw, /startsWith\(`\$\{BASE\}anki\/`\)\) return/);
  const codigo = sw
    .split("\n")
    .map((l) => l.replace(/\/\/.*$/, ""))
    .join("\n");
  assert.ok(!codigo.includes("api.github.com"), "el código del worker no debe nombrar la API de GitHub");
  assert.match(sw, /cache: "no-cache"/, "con red debe revalidar para no mezclar versiones");
  assert.match(sw, /respuesta\.type === "basic"/, "solo se guardan respuestas del propio origen");
  assert.match(sw, /startsWith\("wr-sitio-"\) && nombre !== CACHE/, "al actualizar solo borra cachés wr-sitio-*");
  assert.doesNotMatch(sw, /caches\.delete.*wr-anki/, "no debe tocar cachés de anki/");
});

test("el manejador de fetch extiende la vida del evento de forma síncrona y hay modo lento", () => {
  const manejador = sw.slice(sw.indexOf('addEventListener("fetch"'));
  assert.match(manejador, /evento\.respondWith\(respuesta\);\s*evento\.waitUntil\(fin\)/, "waitUntil junto a respondWith");
  assert.ok(!manejador.includes("await"), "nada asíncrono antes de extender el evento");
  assert.match(sw, /const VENTANA_LENTA_MS = \d/);
  assert.match(sw, /lentaHasta = Date\.now\(\) \+ VENTANA_LENTA_MS/);
  assert.match(sw, /Date\.now\(\) < lentaHasta/);
});

test("tema.js respeta páginas con manifiesto propio y registra sw.js solo en contextos seguros", () => {
  const tema = leer("js/tema.js");
  assert.match(tema, /esPwaPropia/);
  assert.match(tema, /manifest\.webmanifest/);
  assert.match(tema, /serviceWorker\s*\.register\(/);
  assert.match(tema, /sw\.js/);
  assert.match(tema, /https:/);
  assert.match(tema, /localhost/);
  assert.match(tema, /127\.0\.0\.1/);
  assert.match(tema, /\.catch\(/);
});

test("los archivos de la PWA no usan el guion largo (U+2014)", () => {
  for (const archivo of [
    "manifest.webmanifest",
    "sw.js",
    "herramientas/iconos.mjs",
    "herramientas/pruebas/pwa.test.mjs",
    "js/tema.js",
  ]) {
    assert.ok(!leer(archivo).includes("\u2014"), `${archivo} contiene un guion largo (U+2014)`);
  }
});
