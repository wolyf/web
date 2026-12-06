# Calculadoras de ingeniería

Proyecto `calculadoras` del sitio Wolfgang Reséndiz. Entorno de Claude Code: `WEB_PROYECTO=calculadoras`.

## Zona

- Este proyecto solo edita `calculadoras/`. Todo lo demás se puede leer, pero no se modifica desde aquí.
- Lo común (`../css/styles.css`, la portada `../index.html`) es de la zona general. Si algo de ahí no sirve, se sobrescribe en un CSS propio (`calculadoras/css/`) o se le pide el cambio al entorno general.
- La tarjeta del proyecto en la portada sale de `proyectos.json` (`npm run proyectos -- portada`, entorno general): una calculadora nueva solo se enlaza desde el proyecto y no necesita tarjeta propia. Si cambia su descripción, icono o página de inicio, pídele el cambio al entorno general.

## Estructura

| Ruta | Qué es |
|---|---|
| `calculadoras/index.html` | Portada del proyecto: enlaza la calculadora de caudal y HCanales. |
| `calculadoras/caudal.html` | Calculadora de caudal en tuberías: $Q = \frac{\pi}{4} d^2 v$, con gráfica $V$ vs $Q$. |
| `calculadoras/hcanales/` | Aplicación Hidráulica de canales (HCanales) en JavaScript puro (`Float64`, ES Modules), KaTeX y gráficos `<canvas>` para flujo uniforme y cauces naturales, flujo crítico, secciones óptimas, resalto hidráulico, curvas de remanso (5 métodos), estructuras hidráulicas y pérdidas. |
| `calculadoras/js/units.js` | Motor de unidades compartido por las calculadoras clásicas: magnitudes, conversiones a la base SI, barra de unidades y preferencias guardadas. |
| `calculadoras/js/caudal.js` | Declara entradas, magnitudes y cálculo de la calculadora de caudal. |
| `calculadoras/js/grafica-caudal.js` | Gráfica SVG interactiva con los límites de velocidad de referencia (IWA, CONAGUA). |
| `calculadoras/herramientas/pruebas/` | Pruebas en Node del motor de unidades, cálculo de caudal y motor hidráulico de HCanales (`npm test`). |

## Cómo se hace una calculadora

- Cada calculadora clásica es un HTML en `calculadoras/` que carga, con `defer` y en este orden, `js/units.js`, sus scripts propios y su script principal.
- Todo se calcula en unidades base (SI). La calculadora solo declara sus entradas (`magnitud`, `positivo`) y su función de cálculo en `crearCalculadora`; el motor arma la barra de unidades y convierte.
- Una magnitud nueva se agrega en `MAGNITUDES` de `units.js` con su unidad base y factores.
- Las ecuaciones se escriben en LaTeX (`data-latex`, con `data-display` en bloque) y las renderiza KaTeX (copia local en `../js/vendor/katex/`, 0.16.11; `../js/tema.js` y `units.js` las renderizan automáticamente), con texto de respaldo.
- Los scripts de las calculadoras simples son clásicos (IIFE y `window`), no módulos, para que funcionen también abiertos como archivo (`file://`). HCanales (`calculadoras/hcanales/`) usa módulos ES y se integra con `../../js/tema.js`, `../../js/darwin.js`, `../../js/vendor/katex/`, `../../../css/fuentes.css` y `../../../css/ajustes.css`.
- Al terminar, abre la página en el navegador (Playwright) y comprueba un cálculo conocido, p. ej. $d = 100\ \text{mm}$, $v = 1\ \text{m/s} \Rightarrow Q \approx 7.85\ \text{L/s}$.
- Cada página HTML sigue el encabezado de `../herramientas/plantilla/index.html`: marca «Wolfgang Reséndiz», bloque `.ajustes` (botones de acento y tema), favicon `../img/darwin-cara.svg` y enlace `← Inicio` o `← Calculadoras`. Las fuentes las trae `../css/styles.css` (o `../../../css/fuentes.css` desde `hcanales/`).
- Cada página HTML carga `tema.js` en el `<head>`, **sin** `defer` y antes de los demás scripts, para aplicar tema y acento antes de pintar (script de la zona general). Fuera de la gráfica de caudal, los colores salen de las variables del sitio (`--accent`, `--text`, …); la gráfica de caudal se queda en tema claro a propósito y los `<canvas>` de HCanales siguen `data-tema` y `data-acento`.
- Cada página HTML incluye a Darwin, la gatita del sitio, con `darwin.js` (`defer`) en el `<head>` (script de la zona general, no se edita desde aquí).

## Reglas heredadas del sitio

- Español; no usar el guion largo (U+2014) en textos, interfaz, comentarios ni mensajes. Notación formal cuando aporte.
- El repositorio es **público**: nada privado en claro. Nunca pidas contraseñas ni llaves en el chat.
- Solo HTML, CSS y JavaScript sin build; `npm test` en verde antes de cada commit.

## Sesión del sitio y partes privadas

El sitio es estático y el repositorio público, así que lo privado se publica **cifrado** con la llave de la sesión del sitio (`../js/sesion.mjs`, que `../js/tema.js` carga en cada página). Detalles en el `CLAUDE.md` de la raíz, «Sesión y partes privadas».

- `<div data-privado="calculadoras/notas.enc" data-lineas="3"></div>`: sin sesión se ve tachado; con sesión se descifra e inserta. El texto en claro vive en `.privado/` (ignorado por git) y se sella con `npm run sesion -- sellar calculadoras`.
- Desde JavaScript: `import { sesion } from "../js/sesion.mjs"` (`activa()`, `llaveProyecto(id)`, `descifrar(bytes)`, `alCambiar(fn)`).
- Las credenciales `SITIO_USUARIO` y `SITIO_CONTRASENA` van en el entorno de Claude Code, nunca en el chat.
