# Mecánica de fluidos (`guia-fluidos`)

Proyecto `guia-fluidos` del sitio de Wolfgang Reséndiz. Entorno de Claude Code: `WEB_PROYECTO=guia-fluidos`.

## Reglas heredadas del sitio

Español; sin guion largo (U+2014) en textos, interfaz, comentarios ni mensajes; repositorio **público** (nada privado en claro, nunca contraseñas en el chat); solo HTML, CSS y JavaScript sin build; ecuaciones en LaTeX con KaTeX (copia local en `../js/vendor/katex/`, 0.16.11) usando `data-latex` y `data-display`, renderizadas automáticamente por `../js/tema.js`; `npm test` en verde antes de cada commit. Detalle en el `CLAUDE.md` de la raíz, «Reglas que heredan todos los proyectos».

## Zona

- Este proyecto solo edita `guia-fluidos/`. Todo lo demás se puede leer, pero no se modifica desde aquí.
- Lo común (`../css/fuentes.css`, `../css/base.css`, `../css/ajustes.css`, `../js/tema.js`, `../js/darwin.js`, `../js/vendor/katex/`, `../img/`, el `index.html` de la raíz, `herramientas/`, `proyectos.json`) es de la zona general. Si algo de ahí no sirve, se sobrescribe en `guia-fluidos/css/fluidos.css` o se le pide el cambio al entorno general.
- Rutas relativas: los recursos propios van en `guia-fluidos/css/` y `guia-fluidos/js/`; los comunes con `../`.
- La tarjeta del proyecto en la portada (descripción, icono, etiquetas, página de inicio) sale de `proyectos.json`: si cambia, pídele al entorno general que la actualice.

## Qué es

Notas de estudio de mecánica de fluidos en quince capítulos basadas en *Fluid Mechanics: Fundamentals and Applications* (Yunus A. Çengel y John M. Cimbala, 1.ª ed., 2006), con simulaciones interactivas en SVG y `<canvas>` en JavaScript puro (`G`).

- **Aclaración de la fuente solo al principio**: la nota explícita de que son notas del libro vive únicamente en `guia-fluidos/index.html` (recuadro `.aviso-notas`). Los capítulos (`cap01.html` a `cap15.html`) se mantienen como notas autónomas sin menciones repetitivas al libro ni citas de ejemplos, figuras o secciones numeradas del texto original.
- **No se sube al repositorio**: el texto extraído del PDF original, borradores obsoletos ni copias locales de KaTeX o fuentes redundantes.
- **Una página por capítulo** (`cap01.html` a `cap15.html`): permite el funcionamiento directo de los subrayados sincronizados del sitio (`../js/subrayados.mjs`), el historial por capítulo y el enlazado SEO, conservando compatibilidad de enlaces `#cap-N` desde `index.html` en `js/core.js`.

## Diseño e integración con el sitio

- Cada página (`index.html` y `cap01.html` a `cap15.html`) lleva la política de contenido estricta del sitio, enlaza `../js/vendor/katex/katex.min.css`, `../js/vendor/katex/katex.min.js` (`defer`), `../js/tema.js` (sin `defer`, en el `<head>`) y `../js/darwin.js` (`defer`).
- `guia-fluidos/css/fluidos.css` importa `../../css/fuentes.css`, `../../css/base.css` y `../../css/ajustes.css`, usando las variables del sitio (`--bg`, `--surface`, `--surface-2`, `--text`, `--text-strong`, `--muted`, `--border`, `--border-card`, `--border-strong`, `--border-control`, `--accent`, `--accent-soft`, `--sobre-acento`, `--radius`, `--font-texto`, `--font-titulo`, `--font-mono`) más los tokens de gráficas técnicas (`--mar`, `--agua`, `--acento`, `--ok`) en tema claro y oscuro.
- `guia-fluidos/js/core.js` observa cambios de `data-tema`, `data-acento` y `prefers-color-scheme` para redibujar de inmediato los gráficos y simulaciones registrados mediante `G.fig(...)`.
- La barra superior, el índice lateral, el mini índice de secciones, los controles de simulación (`.ctls`) y la barra de navegación inferior llevan `data-no-subrayar` para que los subrayados se limiten al cuerpo de estudio.

## Estructura

| Ruta | Qué es |
|---|---|
| `guia-fluidos/index.html` | Portada del proyecto con simulación de cilindro con circulación, aviso de fuente y lista de 15 capítulos |
| `guia-fluidos/cap01.html` .. `cap15.html` | Los 15 capítulos de notas con ecuaciones en `data-latex` y simulaciones interactivas |
| `guia-fluidos/css/fluidos.css` | Hoja de estilos integrada al diseño ar5iv + Inter y Google Sans Code del sitio |
| `guia-fluidos/js/core.js` | Navegación, marcado de avance en `localStorage`, redibujo por tema y utilidades `window.G` |
| `guia-fluidos/js/cap01.js` .. `cap15.js` | Simulaciones interactivas en SVG y `<canvas>` registradas con `G.registrar(n, fn)` |
| `guia-fluidos/herramientas/pruebas/guia-fluidos.test.mjs` | Pruebas de estructura, KaTeX, sintaxis JS, ausencia de guion largo y regla de menciones |
