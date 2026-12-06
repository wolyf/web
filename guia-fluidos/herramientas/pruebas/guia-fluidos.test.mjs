// Pruebas de Mecánica de fluidos (guia-fluidos): npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const RAIZ_PROYECTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const RAIZ_SITIO = path.resolve(RAIZ_PROYECTO, "..");
const pad = (n) => String(n).padStart(2, "0");
const PAGINAS_CAPS = Array.from({ length: 15 }, (_, i) => `cap${pad(i + 1)}.html`);
const TODAS_PAGINAS = ["index.html", ...PAGINAS_CAPS];

test("01. Existen todos los archivos esperados y no se subieron carpetas prohibidas", () => {
  for (const archivo of ["index.html", "CLAUDE.md", "css/fluidos.css", "js/core.js"]) {
    assert.ok(fs.existsSync(path.join(RAIZ_PROYECTO, archivo)), `Falta ${archivo}`);
  }
  for (let n = 1; n <= 15; n++) {
    const nn = pad(n);
    assert.ok(fs.existsSync(path.join(RAIZ_PROYECTO, `cap${nn}.html`)), `Falta cap${nn}.html`);
    assert.ok(fs.existsSync(path.join(RAIZ_PROYECTO, "js", `cap${nn}.js`)), `Falta js/cap${nn}.js`);
  }
  for (const prohibida of ["katex", "fuentes", "fuente", "borradores", "caps"]) {
    assert.equal(fs.existsSync(path.join(RAIZ_PROYECTO, prohibida)), false, `No debe existir guia-fluidos/${prohibida}/`);
  }
});

test("02. Ningún archivo de guia-fluidos contiene el guion largo (U+2014)", () => {
  const raya = "\u2014";
  const archivos = [];
  const recorrer = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const ruta = path.join(dir, e.name);
      if (e.isDirectory()) recorrer(ruta);
      else if (/\.(html|css|js|mjs|md|json)$/.test(e.name)) archivos.push(ruta);
    }
  };
  recorrer(RAIZ_PROYECTO);
  assert.ok(archivos.length >= 34);
  for (const ruta of archivos) {
    assert.ok(!fs.readFileSync(ruta, "utf8").includes(raya), `${path.relative(RAIZ_SITIO, ruta)} contiene un guion largo`);
  }
});

test("03. Todas las páginas enlazan recursos compartidos, sin <style> en body ni $ sin convertir", () => {
  for (const pag of TODAS_PAGINAS) {
    const html = fs.readFileSync(path.join(RAIZ_PROYECTO, pag), "utf8");
    assert.match(html, /href="\.\.\/js\/vendor\/katex\/katex\.min\.css"/, `${pag}: falta katex.min.css`);
    assert.match(html, /src="\.\.\/js\/vendor\/katex\/katex\.min\.js"\s+defer/, `${pag}: falta katex.min.js`);
    assert.match(html, /src="\.\.\/js\/tema\.js"/, `${pag}: falta tema.js`);
    assert.match(html, /src="\.\.\/js\/darwin\.js"\s+defer/, `${pag}: falta darwin.js`);
    assert.match(html, /href="\.\.\/index\.html"/, `${pag}: falta enlace a portada del sitio`);
    const body = html.slice(html.indexOf("<body"));
    assert.doesNotMatch(body, /<style\b/i, `${pag}: no debe llevar <style> en <body>`);
    const sinDataLatex = html.replace(/data-latex="[^"]*"/g, "");
    assert.doesNotMatch(sinDataLatex, /\$/, `${pag}: tiene $ sin convertir a data-latex`);
  }
});

test("04. Todas las ecuaciones data-latex compilan sin error con KaTeX 0.16.11 del sitio", () => {
  const sandbox = { module: { exports: {} }, exports: {}, window: {}, self: {} };
  vm.runInNewContext(fs.readFileSync(path.join(RAIZ_SITIO, "js/vendor/katex/katex.min.js"), "utf8"), sandbox);
  const katex = sandbox.module.exports || sandbox.window.katex;
  assert.ok(katex && typeof katex.renderToString === "function", "KaTeX no cargó");

  const unesc = (s) => s.replace(/&(quot|lt|gt|amp);/g, (_, k) => ({ quot: '"', lt: "<", gt: ">", amp: "&" }[k]));
  let total = 0;

  for (const pag of TODAS_PAGINAS) {
    const html = fs.readFileSync(path.join(RAIZ_PROYECTO, pag), "utf8");
    for (const m of html.matchAll(/<span\b[^>]*\bdata-latex="([^"]*)"([^>]*)>/g)) {
      const tex = unesc(m[1]);
      const displayMode = /\bdata-display\b/.test(m[2]);
      total++;
      assert.doesNotThrow(
        () => katex.renderToString(tex, { displayMode, throwOnError: true, strict: false }),
        `Error KaTeX en ${pag}: ${tex}`
      );
    }
  }
  assert.ok(total > 4400, `Se esperaban > 4400 ecuaciones, encontradas ${total}`);
});

test("05. La aclaración sobre el libro solo aparece al principio (index.html) y no en los capítulos", () => {
  const portada = fs.readFileSync(path.join(RAIZ_PROYECTO, "index.html"), "utf8");
  assert.match(portada, /aviso-notas/, "Falta el recuadro de nota sobre la fuente en index.html");
  assert.match(portada, /Çengel/i, "index.html debe citar a Çengel");
  assert.match(portada, /Cimbala/i, "index.html debe citar a Cimbala");

  const prohibidos = [
    /Çengel/i,
    /Cengel/i,
    /Cimbala/i,
    /\bdel libro\b/i,
    /\bel libro\b/i,
    /\bal libro\b/i,
    /complemento al/i,
    /complemento numérico/i,
    /complemento cuantitativo/i,
    /complemento dinámico/i,
    /complemento analítico/i,
    /complemento matricial/i,
    /sección 1[–-]5/i,
    /sección 8[–-]8/i,
    /sección 13[–-]6/i,
    /secciones 15[–-]2/i,
    /ejemplo 4[–-]2/i,
    /ejemplo 4[–-]5/i,
    /ejemplo 6[–-]2/i,
    /ejemplo 6[–-]5/i,
    /ejemplo 6[–-]9/i,
    /ejemplo 9[–-]19/i,
    /problema 6[–-]51/i,
    /problemas 2[–-]49/i,
    /tabla 8[–-]1/i,
    /Fig\. 14[–-]46/i,
    /p\. 799/i
  ];

  for (const pag of PAGINAS_CAPS) {
    const html = fs.readFileSync(path.join(RAIZ_PROYECTO, pag), "utf8");
    for (const pat of prohibidos) {
      assert.doesNotMatch(html, pat, `${pag} contiene mención prohibida: ${pat}`);
    }
  }
});

test("06. Todos los JS tienen sintaxis válida y cada capNN.js registra su capítulo", () => {
  const coreSrc = fs.readFileSync(path.join(RAIZ_PROYECTO, "js/core.js"), "utf8");
  assert.doesNotThrow(() => new vm.Script(coreSrc, { filename: "core.js" }));
  for (let n = 1; n <= 15; n++) {
    const archivo = `js/cap${pad(n)}.js`;
    const src = fs.readFileSync(path.join(RAIZ_PROYECTO, archivo), "utf8");
    assert.doesNotThrow(() => new vm.Script(src, { filename: archivo }), `Error de sintaxis en ${archivo}`);
    assert.match(src, new RegExp(`G\\.registrar\\(${n},`), `${archivo} no llama G.registrar(${n}, ...)`);
  }
});

test("07. guia-fluidos está registrado en proyectos.json como proyecto público de ingeniería (notas)", () => {
  const registro = JSON.parse(fs.readFileSync(path.join(RAIZ_SITIO, "proyectos.json"), "utf8"));
  const p = registro.proyectos?.["guia-fluidos"];
  assert.ok(p, "Falta guia-fluidos en proyectos.json");
  assert.equal(p.area, "ingenieria");
  assert.equal(p.tipo, "notas");
  assert.equal(p.inicio, "guia-fluidos/");
  assert.deepEqual(p.carpetas, ["guia-fluidos"]);
  assert.notEqual(p.privado, true);
  assert.notEqual(p.oculto, true);
});
