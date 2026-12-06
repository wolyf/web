# {{NOMBRE}}

Proyecto `{{ID}}` del sitio de Wolfgang Reséndiz. Entorno de Claude Code: `WEB_PROYECTO={{ID}}`.

## Reglas heredadas del sitio

Español; sin guion largo (U+2014) en textos, interfaz, comentarios ni mensajes; repositorio **público** (nada privado en claro, nunca contraseñas en el chat); solo HTML, CSS y JavaScript sin build; `npm test` en verde. Detalle en el `CLAUDE.md` de la raíz, «Reglas que heredan todos los proyectos».

## Zona

- Este proyecto solo edita `{{ID}}/`. Todo lo demás se puede leer, pero no se modifica desde aquí.
- Lo común (`../css/styles.css`, `../js/tema.js`, `../js/darwin.js`, `../img/`, el `index.html` de la raíz, `herramientas/`, `proyectos.json`) es de la zona general. Si algo de ahí no sirve, se sobrescribe en el CSS propio (`{{ID}}/css/`) o se le pide el cambio al entorno general.
- Rutas relativas: los recursos propios van en `{{ID}}/css/`, `{{ID}}/js/`, etc.; los comunes con `../`.
- La tarjeta del proyecto en la portada (descripción, icono, etiquetas, página de inicio) sale de `proyectos.json`: si cambia, pídele al entorno general que la actualice.

## Diseño

Usa los estilos comunes: estética de paper técnico (estilo ar5iv), papel claro frío y grises pizarra, un color de acento, títulos y texto en Inter y detalles en monoespaciada.

- Variables principales: `--bg`, `--surface`, `--surface-2`, `--text`, `--text-strong`, `--muted`, `--border`, `--border-card`, `--border-strong`, `--accent`, `--accent-soft`, `--sobre-acento`, `--radius`, `--font-texto`, `--font-titulo`, `--font-mono`. Usa estas variables en el CSS propio para respetar el tema claro/oscuro y el acento que elija quien visita.
- `<body class="ancho">` da una columna de lectura de 760 px; sin la clase, 480 px (formularios angostos).
- Componentes listos: `.site-header` + `.brand` + `.ajustes`, `.back`, `form`, `.card`, `.pastilla`, `.etiqueta`, `.proyectos` + `.proyecto`.
- Cada página incluye `../js/tema.js` (sin `defer`, en el `<head>`) y `../js/darwin.js` (con `defer`). `tema.js` trae también el botón de inicio de sesión del sitio.

## Partes privadas

El repo es público: lo privado se publica cifrado con la llave de la sesión del sitio (detalles en el `CLAUDE.md` de la raíz, «Sesión y partes privadas»).

- Texto en claro en `.privado/{{ID}}/<nombre>.html` (nunca se sube); `npm run sesion -- sellar {{ID}}` genera `{{ID}}/<nombre>.enc`.
- En la página: `<div data-privado="<nombre>.enc" data-lineas="3"></div>`. Sin sesión se ve tachado; con sesión, el contenido.
- Requiere `SITIO_USUARIO` y `SITIO_CONTRASENA` en el entorno de Claude Code.

## Qué es

Notas de estudio (área `filosofia`, tipo `notas`). Cada nota es un HTML con tipografía de lectura, índice, notas al pie, citas y bibliografía, y un estado `borrador` o `revisado`. Para símbolos simples en prosa puede usarse Unicode directo (∀, ∃, ¬, ⇒, ∈); todas las ecuaciones y expresiones matemáticas se escriben en LaTeX (`data-latex`, con `data-display` en bloque) y las renderiza KaTeX (copia local en `../js/vendor/katex/`, 0.16.11): enlazar `katex.min.css` y `katex.min.js` (`defer`) y `../js/tema.js` las renderiza automáticamente.

## Estructura

| Ruta | Qué es |
|---|---|
| `{{ID}}/index.html` | Nota de ejemplo vacía y esqueleto de página |
| `{{ID}}/css/notas.css` | Estilos propios de lectura (variables del sitio) |
