# Hidráulica de canales (HCanales)

Proyecto `hcanales` del sitio de Wolfgang Reséndiz. Entorno de Claude Code: `WEB_PROYECTO=hcanales`.

## Reglas heredadas del sitio

Español; sin guion largo (U+2014) en textos, interfaz, comentarios ni mensajes; repositorio **público** (nada privado en claro, nunca contraseñas en el chat); solo HTML, CSS y JavaScript sin build; ecuaciones en LaTeX con KaTeX (copia local en `../js/vendor/katex/`); `npm test` en verde antes de cada commit. Detalle en el `CLAUDE.md` de la raíz, «Reglas que heredan todos los proyectos».

## Zona

- Este proyecto solo edita `hcanales/`. Todo lo demás se puede leer, pero no se modifica desde aquí.
- Lo común (`../css/fuentes.css`, `../css/ajustes.css`, `../js/tema.js`, `../js/darwin.js`, `../js/vendor/katex/`, `../img/`, el `index.html` de la raíz, `herramientas/`, `proyectos.json`) es de la zona general. Si algo de ahí no sirve, se sobrescribe en `hcanales/css/styles.css` o se le pide el cambio al entorno general.
- Rutas relativas: los recursos propios van en `hcanales/css/` y `hcanales/js/`; los comunes con `../` (o `../../` desde `hcanales/css/`).
- La tarjeta del proyecto en la portada (descripción, icono, etiquetas, página de inicio) sale de `proyectos.json`: si cambia, pídele al entorno general que la actualice.

## Qué es

Aplicación web de hidráulica de canales abiertos (HCanales) en JavaScript puro (`Float64`, ES Modules) con gráficos interactivos en `<canvas>` y Modo Estudio con fórmulas en KaTeX y explicación paso a paso. Incluye seis módulos principales:

1. **Flujo uniforme y secciones** (`js/engine/uniform.js`, `js/engine/geometry.js`, `js/ui/mod_uniform.js`): ecuaciones de Manning en secciones prismáticas (trapezoidal, rectangular, triangular, parabólica, circular) y cauces naturales (Horton-Einstein y conductividades).
2. **Flujo crítico y energía específica** (`js/engine/critical.js`, `js/ui/mod_critical.js`): tirante crítico, curva $E(y)$ y tirantes alternos.
3. **Secciones óptimas** (`js/engine/optimal.js`, `js/ui/mod_optimal.js`): SMEH, SMI, relación intermedia de Villón y sección circular óptima ($Q_{\text{máx}}$, $V_{\text{máx}}$).
4. **Resalto hidráulico** (`js/engine/jump.js`, `js/ui/mod_jump.js`): fuerza específica, ecuación de Belanger, clasificación USBR y fórmulas empíricas de longitud.
5. **Curvas de remanso (FGV)** (`js/engine/backwater.js`, `js/ui/mod_backwater.js`): perfiles $M, S, C, H, A$ con 5 métodos (directo por tramos, tramos fijos, Simpson compuesto, Bresse y Bakhmeteff).
6. **Estructuras hidráulicas y pérdidas** (`js/engine/structures.js`, `js/ui/mod_structures.js`): orificios, compuertas planas, vertederos (Francis, Thomson, Cipolletti, Creager) y Parshall, vertedero lateral, transiciones alabeadas y pérdidas por fricción e infiltración.

## Diseño e integración con el sitio

- `hcanales/index.html` carga `../js/tema.js` (sin `defer`), `../js/darwin.js` (`defer`) y `../js/vendor/katex/` (CSS y JS locales).
- `hcanales/css/styles.css` importa `../../css/fuentes.css` y `../../css/ajustes.css`, y usa las variables de tema claro/oscuro (`data-tema="claro|oscuro"` y preferencia del sistema) y los 5 acentos (`data-acento`) con la estética de paper técnico del sitio (`Inter` y `Google Sans Code`).
- `hcanales/js/app.js` observa cambios de `data-tema`, `data-acento` y `prefers-color-scheme` para redibujar de inmediato los gráficos `<canvas>` mediante `hcanales/js/canvas/renderer.js`.
- La barra lateral incluye el enlace `.marca` de regreso a `../index.html` y la barra superior integra `.ajustes` (acento, tema, sesión, subrayados y Darwin). La navegación, barra superior, barra de estado y modal llevan `data-no-subrayar`.

## Estructura

| Ruta | Qué es |
|---|---|
| `hcanales/index.html` | Página principal y cascarón de la aplicación |
| `hcanales/css/styles.css` | Estilos del proyecto integrados con las variables y fuentes del sitio |
| `hcanales/js/app.js` | Orquestador de módulos, tabla de Manning, exportación CSV y redibujo por tema |
| `hcanales/js/engine/` | Motor numérico hidráulico (`index.js`, `solvers.js`, `geometry.js` y los 6 módulos) |
| `hcanales/js/ui/` | Vistas interactivas, kit didáctico (`didactic_kit.js`) y controles por módulo |
| `hcanales/js/canvas/renderer.js` | Gráficos HDPI en `<canvas>` adaptados al tema claro y oscuro |
| `hcanales/js/data/` | Tabla de rugosidades de Manning y base teórica en LaTeX |
| `hcanales/herramientas/pruebas/hcanales.test.mjs` | Pruebas numéricas del motor y de integración con el sitio (`npm test`) |
