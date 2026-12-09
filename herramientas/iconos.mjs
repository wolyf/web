#!/usr/bin/env node
// Genera los iconos PNG de la PWA del sitio a partir de img/darwin-cara.svg.
// Uso: node herramientas/iconos.mjs   (Node.js puro; los PNG se versionan en img/)
//
// Pixel art: cada celda del SVG (11 x 10) se escala por un entero sobre el fondo
// #fafbfd (--bg del tema claro) para que quede nítida sin bordes borrosos.
//   icono-192.png, icono-512.png        propósito «any» (con margen)
//   icono-maskable-512.png              propósito «maskable» (dentro de la zona segura del 80 %)
//   apple-touch-icon.png (180)          iOS no admite SVG ni transparencia
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FONDO = [250, 251, 253]; // #fafbfd (--bg del tema claro en css/base.css)
const COLUMNAS = 11;
const FILAS = 10;

const ICONOS = [
  { archivo: "icono-192.png", lado: 192, celda: 15 },
  { archivo: "icono-512.png", lado: 512, celda: 40 },
  { archivo: "icono-maskable-512.png", lado: 512, celda: 27 },
  { archivo: "apple-touch-icon.png", lado: 180, celda: 14 },
];

const TABLA_CRC = (() => {
  const tabla = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tabla[n] = c >>> 0;
  }
  return tabla;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABLA_CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function bloquePNG(tipo, datos) {
  const firmaTipo = Buffer.from(tipo, "ascii");
  const cuerpo = Buffer.concat([firmaTipo, datos]);
  const cabecera = Buffer.allocUnsafe(4);
  cabecera.writeUInt32BE(datos.length, 0);
  const crc = Buffer.allocUnsafe(4);
  crc.writeUInt32BE(crc32(cuerpo), 0);
  return Buffer.concat([cabecera, cuerpo, crc]);
}

function codificarPNG(ancho, alto, crudo) {
  const firma = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = 8; // profundidad: 8 bits
  ihdr[9] = 2; // tipo de color: RGB
  ihdr[10] = 0; // compresión
  ihdr[11] = 0; // filtro
  ihdr[12] = 0; // sin entrelazado
  const idat = zlib.deflateSync(crudo, { level: 9 });
  return Buffer.concat([
    firma,
    bloquePNG("IHDR", ihdr),
    bloquePNG("IDAT", idat),
    bloquePNG("IEND", Buffer.alloc(0)),
  ]);
}

function hexARGB(hex) {
  const limpio = hex.replace(/^#/, "");
  return [
    parseInt(limpio.slice(0, 2), 16),
    parseInt(limpio.slice(2, 4), 16),
    parseInt(limpio.slice(4, 6), 16),
  ];
}

function leerRectangulos(svg) {
  const rects = [];
  for (const m of svg.matchAll(/<rect\b([^>]+)\/?>/g)) {
    const attrs = m[1];
    const leerNum = (nombre) => Number(attrs.match(new RegExp(`\\b${nombre}="(\\d+)"`))?.[1]);
    const fill = attrs.match(/\bfill="(#[0-9a-fA-F]{6})"/)?.[1];
    const x = leerNum("x");
    const y = leerNum("y");
    const width = leerNum("width");
    const height = leerNum("height");
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(width) || !Number.isFinite(height) || !fill) {
      throw new Error(`Rectángulo inválido en darwin-cara.svg: ${m[0]}`);
    }
    rects.push({ x, y, width, height, rgb: hexARGB(fill) });
  }
  return rects;
}

function dibujarIcono(lado, celda, rects) {
  const anchoFila = 1 + lado * 3;
  const crudo = Buffer.allocUnsafe(lado * anchoFila);
  const [fr, fg, fb] = FONDO;
  for (let py = 0; py < lado; py++) {
    const base = py * anchoFila;
    crudo[base] = 0; // filtro None
    for (let px = 0; px < lado; px++) {
      const idx = base + 1 + px * 3;
      crudo[idx] = fr;
      crudo[idx + 1] = fg;
      crudo[idx + 2] = fb;
    }
  }

  const ox = Math.floor((lado - COLUMNAS * celda) / 2);
  const oy = Math.floor((lado - FILAS * celda) / 2);

  for (const { x, y, width, height, rgb } of rects) {
    const [r, g, b] = rgb;
    const x0 = ox + x * celda;
    const y0 = oy + y * celda;
    const x1 = x0 + width * celda;
    const y1 = y0 + height * celda;
    for (let py = y0; py < y1; py++) {
      if (py < 0 || py >= lado) continue;
      const base = py * anchoFila;
      for (let px = x0; px < x1; px++) {
        if (px < 0 || px >= lado) continue;
        const idx = base + 1 + px * 3;
        crudo[idx] = r;
        crudo[idx + 1] = g;
        crudo[idx + 2] = b;
      }
    }
  }

  return codificarPNG(lado, lado, crudo);
}

const svg = fs.readFileSync(path.join(RAIZ, "img", "darwin-cara.svg"), "utf8");
const rects = leerRectangulos(svg);
if (!rects.length) throw new Error("No se encontraron rectángulos en img/darwin-cara.svg.");

fs.mkdirSync(path.join(RAIZ, "img"), { recursive: true });
for (const { archivo, lado, celda } of ICONOS) {
  const png = dibujarIcono(lado, celda, rects);
  fs.writeFileSync(path.join(RAIZ, "img", archivo), png);
  console.log(`✓ img/${archivo} (${lado}×${lado})`);
}
