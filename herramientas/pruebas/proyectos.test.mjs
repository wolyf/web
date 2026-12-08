// Pruebas de las zonas del sitio: node --test herramientas/pruebas/  (o npm test)

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { zonaDe, motivoBloqueo, revisarCambio, leerRegistro, leerSitio, leerAreas, agruparPorArea, actualizarPortada, tarjetaProyecto, generarSitemap, GENERAL } from "../proyectos.mjs";

const proyectos = {
  calculadoras: { nombre: "Calculadoras", carpetas: ["calculadoras"] },
  catalogo: { nombre: "Catálogo", carpetas: ["catalogo", ".catalogo"] },
};
const RAIZ = path.resolve("/repo");

test("cada ruta pertenece a su proyecto o a la zona general", () => {
  assert.equal(zonaDe("calculadoras/caudal.html", proyectos), "calculadoras");
  assert.equal(zonaDe("catalogo/js/app.js", proyectos), "catalogo");
  assert.equal(zonaDe(".catalogo/fuente/config.json", proyectos), "catalogo");
  assert.equal(zonaDe("catalogo", proyectos), "catalogo");
  assert.equal(zonaDe("css/styles.css", proyectos), GENERAL);
  assert.equal(zonaDe("index.html", proyectos), GENERAL);
  // Un prefijo parecido no es la misma carpeta
  assert.equal(zonaDe("catalogos-viejos/x.html", proyectos), GENERAL);
});

test("el registro real tiene proyectos con carpetas", () => {
  const real = leerRegistro();
  assert.ok(Object.keys(real).length > 0);
  for (const p of Object.values(real)) assert.ok(p.nombre && p.carpetas.length);
  assert.ok(!Object.hasOwn(real, GENERAL));
});

test("sin WEB_PROYECTO no se bloquea nada", () => {
  assert.equal(motivoBloqueo("/repo/catalogo/js/app.js", "", proyectos, RAIZ), null);
});

test("un proyecto solo escribe en sus carpetas", () => {
  assert.equal(motivoBloqueo("/repo/calculadoras/js/caudal.js", "calculadoras", proyectos, RAIZ), null);
  assert.match(motivoBloqueo("/repo/catalogo/js/app.js", "calculadoras", proyectos, RAIZ), /proyecto «catalogo»/);
  assert.match(motivoBloqueo("/repo/css/styles.css", "calculadoras", proyectos, RAIZ), /zona general/);
  assert.equal(motivoBloqueo("/repo/.catalogo/fuente/x.json", "catalogo", proyectos, RAIZ), null);
  // Fuera del repositorio (scratchpad, /tmp) no aplica
  assert.equal(motivoBloqueo("/tmp/notas.md", "calculadoras", proyectos, RAIZ), null);
});

test("la zona general no escribe en los proyectos", () => {
  assert.equal(motivoBloqueo("/repo/index.html", GENERAL, proyectos, RAIZ), null);
  assert.equal(motivoBloqueo("/repo/.claude/settings.json", GENERAL, proyectos, RAIZ), null);
  assert.match(motivoBloqueo("/repo/catalogo/index.html", GENERAL, proyectos, RAIZ), /catalogo/);
});

test("un WEB_PROYECTO desconocido bloquea todo dentro del repo", () => {
  assert.match(motivoBloqueo("/repo/index.html", "bombas", proyectos, RAIZ), /no es "general" ni un proyecto/);
});

test("un cambio de una sola zona pasa la revisión", () => {
  const { zonas, errores } = revisarCambio(["catalogo/datos/catalogo.enc", "catalogo/datos/acceso.json"], proyectos);
  assert.deepEqual(zonas, ["catalogo"]);
  assert.deepEqual(errores, []);
});

test("un cambio que mezcla zonas falla, salvo con «varias-zonas»", () => {
  const archivos = ["calculadoras/js/caudal.js", "catalogo/js/app.js"];
  assert.ok(revisarCambio(archivos, proyectos).errores.length > 0);
  assert.deepEqual(revisarCambio(archivos, proyectos, { varias: true }).errores, []);
});

test("una rama con prefijo de zona solo toca esa zona", () => {
  assert.deepEqual(revisarCambio(["catalogo/js/app.js"], proyectos, { rama: "catalogo/arreglo" }).errores, []);
  const { errores } = revisarCambio(["css/styles.css"], proyectos, { rama: "calculadoras/estilos" });
  assert.match(errores.join("\n"), /es de «calculadoras» pero toca general/);
  // Ramas sin prefijo de zona (p. ej. claude/…) solo exigen una zona
  assert.deepEqual(revisarCambio(["css/styles.css"], proyectos, { rama: "claude/x" }).errores, []);
});

test("el entorno local solo puede cambiar su zona", () => {
  const { errores } = revisarCambio(["catalogo/js/app.js"], proyectos, { zona: "calculadoras" });
  assert.match(errores.join("\n"), /Este entorno es «calculadoras»/);
});

// ---- Portada generada desde proyectos.json ----

const RAIZ_REAL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const BASE = [
  "<nav>",
  "  <!-- proyectos:menu -->",
  "  <!-- /proyectos:menu -->",
  "</nav>",
  "<span><!-- proyectos:total --><!-- /proyectos:total --></span>",
  "<div>",
  "    <!-- proyectos:tarjetas -->",
  "    <!-- /proyectos:tarjetas -->",
  "</div>",
].join("\n");

test("la portada genera menú, tarjetas y total con la sangría del marcador", () => {
  const html = actualizarPortada(BASE, proyectos, { repositorio: "https://github.com/x/web" });
  assert.match(html, /\n {2}<a href="calculadoras\/">.*Calculadoras<\/a>\n/);
  assert.match(html, /<!-- proyectos:total -->2 proyectos<!-- \/proyectos:total -->/);
  assert.match(html, /\n {4}<article class="proyecto">\n {6}<p class="proyecto__meta">/);
  assert.match(html, /href="https:\/\/github.com\/x\/web\/tree\/main\/catalogo">Código</);
  // Es idempotente
  assert.equal(actualizarPortada(html, proyectos, { repositorio: "https://github.com/x/web" }), html);
});

test("la portada respeta inicio, privado, codigo y oculto, y escapa el HTML", () => {
  const varios = {
    a: { nombre: "A <b>", carpetas: ["a"], inicio: "a/x.html", privado: true, etiquetas: ["t&t"] },
    b: { nombre: "B", carpetas: ["b"], codigo: false },
    c: { nombre: "C", carpetas: ["c"], oculto: true },
  };
  const html = actualizarPortada(BASE, varios, { repositorio: "https://r" });
  assert.match(html, /2 proyectos/);
  assert.doesNotMatch(html, /href="c\/"/);
  assert.match(html, /href="a\/x.html">A &#60;b&#62;</);
  assert.match(html, /#t&#38;t/);
  assert.match(html, /privado/);
  assert.equal(tarjetaProyecto("b", varios.b, { repositorio: "https://r" }).join("").includes("Código"), false);
});

test("sin marcadores la portada avisa en vez de escribir mal", () => {
  assert.throws(() => actualizarPortada("<html></html>", proyectos), /marcadores/);
});

test("index.html está al día con proyectos.json", () => {
  const html = fs.readFileSync(path.join(RAIZ_REAL, "index.html"), "utf8");
  assert.equal(actualizarPortada(html, leerRegistro(), leerSitio(), leerAreas()), html, "Corre «npm run proyectos -- portada».");
});

test("el sitemap lleva la portada y los proyectos públicos y visibles", () => {
  const varios = {
    a: { nombre: "A", carpetas: ["a"], inicio: "a/x.html" },
    b: { nombre: "B", carpetas: ["b"], privado: true },
    c: { nombre: "C", carpetas: ["c"], oculto: true },
    d: { nombre: "D", carpetas: ["d"] },
  };
  const xml = generarSitemap(varios, { url: "https://x.github.io/web", paginas: ["sobre-mi.html"] });
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(urls, ["https://x.github.io/web/", "https://x.github.io/web/sobre-mi.html", "https://x.github.io/web/a/x.html", "https://x.github.io/web/d/"]);
  assert.throws(() => generarSitemap(varios, {}), /sitio.url/);
});

test("sitemap.xml está al día con proyectos.json", () => {
  const xml = fs.readFileSync(path.join(RAIZ_REAL, "sitemap.xml"), "utf8");
  assert.equal(generarSitemap(leerRegistro(), leerSitio()), xml, "Corre «npm run proyectos -- portada».");
});

test("la portada agrupa por área en el orden declarado", () => {
  const areas = { b: { nombre: "Segunda", orden: 2 }, a: { nombre: "Primera", orden: 1 } };
  const varios = {
    x: { nombre: "X", carpetas: ["x"], area: "b" },
    y: { nombre: "Y", carpetas: ["y"], area: "a" },
    z: { nombre: "Z", carpetas: ["z"] },
  };
  assert.deepEqual(agruparPorArea(varios, areas).map((g) => g.nombre), ["Primera", "Segunda", "Otros"]);
  const html = actualizarPortada(BASE, varios, {}, areas);
  assert.ok(html.indexOf("Primera") < html.indexOf("Segunda"));
  assert.match(html, /<h3 class="area__titulo">Primera<\/h3>/);
  assert.match(html, /3 proyectos/);
  assert.equal(actualizarPortada(html, varios, {}, areas), html);
});

test("los proyectos privados solo se muestran con sesión, salvo visibleSinSesion", () => {
  const areas = { a: { nombre: "Abierta", orden: 1 }, p: { nombre: "Privada", orden: 2 } };
  const varios = {
    pub: { nombre: "Pub", carpetas: ["pub"], area: "a" },
    vis: { nombre: "Vis", carpetas: ["vis"], area: "a", privado: true, visibleSinSesion: true },
    pri: { nombre: "Pri", carpetas: ["pri"], area: "p", privado: true },
  };
  const html = actualizarPortada(BASE, varios, {}, areas);
  assert.match(html, /<article class="proyecto" data-solo-sesion>[\s\S]*?Pri</);
  assert.match(html, /<a href="pri\/" data-solo-sesion>/);
  assert.match(html, /<a href="vis\/">/);
  assert.match(html, /<a href="pub\/">/);
  // El área con solo proyectos ocultos se oculta; la que tiene alguno visible, no
  assert.match(html, /<div class="area" data-area="p" data-solo-sesion>/);
  assert.match(html, /<div class="area" data-area="a">/);
  assert.match(html, /<p class="lateral__titulo" data-solo-sesion>Privada<\/p>/);
  assert.match(html, /<span data-sin-sesion>2 proyectos<\/span><span data-solo-sesion>3 proyectos<\/span>/);
  assert.equal(actualizarPortada(html, varios, {}, areas), html);
});

test("los subproyectos se muestran anidados en tarjeta y menú sin alterar el total", () => {
  const areas = { a: { nombre: "Ingeniería", orden: 1 } };
  const varios = {
    calc: {
      nombre: "Calculadoras",
      carpetas: ["calc"],
      area: "a",
      subproyectos: [
        { nombre: "Caudal <Q>", corto: "Caudal", inicio: "calc/caudal.html", descripcion: "Desc & uno" },
        { nombre: "Oculto", inicio: "calc/oculto.html", oculto: true },
        { nombre: "Privado", inicio: "calc/priv.html", privado: true },
      ],
    },
    otro: { nombre: "Otro", carpetas: ["otro"], area: "a" },
  };
  const html = actualizarPortada(BASE, varios, {}, areas);
  assert.match(html, /<a href="calc\/">.*Calculadoras<\/a>\n\s+<a class="lateral__sub" href="calc\/caudal\.html">Caudal<\/a>\n\s+<a class="lateral__sub" href="calc\/priv\.html" data-solo-sesion>Privado<\/a>/);
  assert.doesNotMatch(html, /calc\/oculto\.html/);
  assert.match(html, /<ul class="proyecto__subproyectos">/);
  assert.match(html, /<h4 class="proyecto__subproyecto-titulo"><a href="calc\/caudal\.html">Caudal &#60;Q&#62;<\/a><\/h4>/);
  assert.match(html, /<p class="proyecto__subproyecto-desc">Desc &#38; uno<\/p>/);
  assert.match(html, /<li class="proyecto__subproyecto" data-solo-sesion>/);
  assert.match(html, /<!-- proyectos:total -->2 proyectos<!-- \/proyectos:total -->/);
  assert.equal(actualizarPortada(html, varios, {}, areas), html);

  const soloPrivados = {
    p: {
      nombre: "Padre privado",
      carpetas: ["p"],
      privado: true,
      subproyectos: [{ nombre: "Hijo", inicio: "p/h.html" }],
    },
    q: {
      nombre: "Padre público",
      carpetas: ["q"],
      subproyectos: [{ nombre: "Solo sesión", inicio: "q/s.html", privado: true }],
    },
  };
  const htmlPriv = actualizarPortada(BASE, soloPrivados, {});
  assert.match(htmlPriv, /<a class="lateral__sub" href="p\/h\.html" data-solo-sesion>Hijo<\/a>/);
  assert.match(htmlPriv, /<ul class="proyecto__subproyectos" data-solo-sesion>/);
});

test("el sitemap incluye subproyectos públicos y visibles sin duplicar rutas", () => {
  const varios = {
    a: {
      nombre: "A",
      carpetas: ["a"],
      subproyectos: [
        { nombre: "S1", inicio: "a/s1.html" },
        { nombre: "S2", inicio: "a/s1.html" },
        { nombre: "S3", inicio: "a/oculto.html", oculto: true },
        { nombre: "S4", inicio: "a/priv.html", privado: true },
      ],
    },
    b: {
      nombre: "B",
      carpetas: ["b"],
      privado: true,
      subproyectos: [{ nombre: "B1", inicio: "b/s1.html" }],
    },
  };
  const xml = generarSitemap(varios, { url: "https://x.github.io/web" });
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(urls, ["https://x.github.io/web/", "https://x.github.io/web/a/", "https://x.github.io/web/a/s1.html"]);
});

test("cada proyecto usa un area y un tipo declarados", () => {
  const registro = JSON.parse(fs.readFileSync(path.join(RAIZ_REAL, "proyectos.json"), "utf8"));
  const areas = Object.keys(registro.areas ?? {});
  const tipos = registro.tipos ?? [];
  assert.ok(areas.length > 0 && tipos.length > 0, "Declara «areas» y «tipos» en proyectos.json.");
  for (const [id, p] of Object.entries(registro.proyectos)) {
    assert.ok(areas.includes(p.area), `«${id}» usa el area «${p.area}», que no está declarada.`);
    assert.ok(tipos.includes(p.tipo), `«${id}» usa el tipo «${p.tipo}», que no está declarado.`);
    for (const s of p.subproyectos ?? []) {
      assert.ok(s.nombre && s.inicio, `Subproyecto inválido en «${id}»: falta nombre o inicio.`);
      const destino = s.inicio.endsWith("/") ? `${s.inicio}index.html` : s.inicio;
      assert.ok(fs.existsSync(path.join(RAIZ_REAL, destino)), `No existe ${destino} para el subproyecto «${s.nombre}» de «${id}».`);
    }
  }
});

test("cada proyecto aparece en la tabla de zonas del CLAUDE.md raíz", () => {
  const md = fs.readFileSync(path.join(RAIZ_REAL, "CLAUDE.md"), "utf8");
  const tabla = md.split("\n").filter((l) => /^\|\s*`/.test(l));
  for (const id of Object.keys(leerRegistro())) {
    assert.ok(tabla.some((l) => l.startsWith(`| \`${id}\``)), `Falta «${id}» en la tabla de zonas de CLAUDE.md.`);
  }
});

test("toda página HTML carga js/tema.js (sesión y subrayados), también las plantillas", () => {
  const paginas = [];
  const recorrer = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if ([".git", "node_modules", ".catalogo", ".privado"].includes(e.name)) continue;
      const ruta = path.join(dir, e.name);
      if (e.isDirectory()) recorrer(ruta);
      else if (e.name.endsWith(".html")) paginas.push(ruta);
    }
  };
  recorrer(RAIZ_REAL);
  assert.ok(paginas.length > 5);
  for (const ruta of paginas) {
    const html = fs.readFileSync(ruta, "utf8");
    const nombre = path.relative(RAIZ_REAL, ruta);
    const origenes = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]*tema\.js)"[^>]*>/g)];
    assert.ok(origenes.length, `${nombre} no carga js/tema.js.`);
    const [, src] = origenes[0];
    // Las plantillas se copian a <id>/index.html: su ruta se resuelve desde ahí
    const esPlantilla = nombre.startsWith(`herramientas${path.sep}plantilla`);
    const carpeta = esPlantilla ? path.join(RAIZ_REAL, "proyecto-nuevo") : path.dirname(ruta);
    assert.equal(path.resolve(carpeta, src), path.join(RAIZ_REAL, "js", "tema.js"), `${nombre}: la ruta de tema.js no llega a js/tema.js.`);
    assert.doesNotMatch(origenes[0][0], /\b(defer|async)\b/, `${nombre}: tema.js va sin defer ni async.`);
  }
  for (const plantilla of ["plantilla", "plantilla-notas"]) {
    assert.ok(paginas.some((r) => r.includes(`herramientas${path.sep}${plantilla}${path.sep}`)), `Falta la plantilla ${plantilla}.`);
  }
});

test("cada página HTML lleva la política de contenido y no carga recursos externos", () => {
  const paginas = [];
  const recorrer = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if ([".git", "node_modules", ".catalogo", ".privado"].includes(e.name)) continue;
      const ruta = path.join(dir, e.name);
      if (e.isDirectory()) recorrer(ruta);
      else if (e.name.endsWith(".html")) paginas.push(ruta);
    }
  };
  recorrer(RAIZ_REAL);
  assert.ok(paginas.length > 5);
  for (const ruta of paginas) {
    const html = fs.readFileSync(ruta, "utf8");
    const politica = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
    const nombre = path.relative(RAIZ_REAL, ruta);
    assert.ok(politica, `${nombre} no tiene la política de contenido.`);
    assert.match(politica, /script-src 'self'(;|$)/, `${nombre}: script-src debe ser solo 'self'.`);
    // Único host externo permitido: la API de GitHub, solo para connect-src (subrayados sincronizados)
    assert.match(politica, /connect-src 'self' https:\/\/api\.github\.com(;|$)/, `${nombre}: connect-src debe ser 'self' https://api.github.com.`);
    assert.doesNotMatch(politica.replace("https://api.github.com", ""), /https?:/, `${nombre}: la política no debe abrir otros hosts externos.`);
    assert.doesNotMatch(politica, /script-src[^;]*'unsafe-(inline|eval)'/, `${nombre}: sin scripts en línea.`);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/, `${nombre} tiene un script en línea.`);
    assert.doesNotMatch(html, /<(?:script|link)\b[^>]*(?:src|href)="https?:\/\/(?!(?:www\.)?(?:linkedin|researchgate|github))[^"]*"[^>]*(?:rel="stylesheet"|<script)/, `${nombre} carga un recurso externo.`);
  }
});

test("cada canonical apunta a su propia página (sitio.url + ruta) y está en el <head>", () => {
  const base = leerSitio().url;
  const paginas = [];
  const recorrer = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if ([".git", "node_modules", ".catalogo", ".privado"].includes(e.name)) continue;
      const ruta = path.join(dir, e.name);
      if (e.isDirectory()) recorrer(ruta);
      else if (e.name.endsWith(".html")) paginas.push(ruta);
    }
  };
  recorrer(RAIZ_REAL);
  let con = 0;
  for (const ruta of paginas) {
    const html = fs.readFileSync(ruta, "utf8");
    const nombre = path.relative(RAIZ_REAL, ruta).split(path.sep).join("/");
    const todos = [...html.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map((m) => m[1]);
    if (!todos.length) continue;
    con++;
    // Las plantillas se copian a varias páginas: un canonical fijo las marcaría como duplicadas
    assert.ok(!nombre.startsWith("herramientas/plantilla"), `${nombre}: las plantillas no llevan canonical.`);
    assert.equal(todos.length, 1, `${nombre}: más de un canonical.`);
    const propia = new URL(nombre.replace(/(^|\/)index\.html$/, "$1"), base).href;
    assert.equal(todos[0], propia, `${nombre}: el canonical debe ser ${propia} (¿cambió sitio.url?).`);
    assert.ok(html.indexOf("rel=\"canonical\"") < html.indexOf("</head>"), `${nombre}: el canonical va en el <head>.`);
  }
  assert.ok(con >= 3, "Se esperaban páginas con canonical (portada, manuales, calculadora).");
});

test("Person y Thesis son iguales en la portada y en «Sobre mí» (ProfilePage solo en «Sobre mí»)", () => {
  const nodos = (archivo) => {
    const html = fs.readFileSync(path.join(RAIZ_REAL, archivo), "utf8");
    const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ld, `${archivo}: falta JSON-LD`);
    return Object.fromEntries(JSON.parse(ld[1])["@graph"].map((n) => [n["@type"], n]));
  };
  const portada = nodos("index.html");
  const perfil = nodos("sobre-mi.html");
  assert.deepEqual(perfil.Person, portada.Person, "Actualiza Person en los dos archivos.");
  assert.deepEqual(perfil.Thesis, portada.Thesis, "Actualiza Thesis en los dos archivos.");
  assert.equal(perfil.ProfilePage.mainEntity["@id"], portada.Person["@id"]);
  assert.equal(portada.ProfilePage, undefined, "La página de perfil es sobre-mi.html.");
});
