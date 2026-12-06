# Manuales de agua potable, alcantarillado y saneamiento

Proyecto `manuales-conagua` del sitio de Wolfgang Reséndiz. Entorno de Claude Code: `WEB_PROYECTO=manuales-conagua`.

## Zona

- Este proyecto solo edita `manuales-conagua/`. Todo lo demás se puede leer, pero no se modifica desde aquí.
- Lo común (`../css/styles.css`, `../js/tema.js`, `../js/darwin.js`, `../img/`, el `index.html` de la raíz, `herramientas/`, `proyectos.json`) es de la zona general. Si algo de ahí no sirve, se sobrescribe en el CSS propio (`manuales-conagua/css/`) o se le pide el cambio al entorno general.
- Rutas relativas: los recursos propios van en `manuales-conagua/css/`, `manuales-conagua/js/`, etc.; los comunes con `../`.
- La tarjeta del proyecto en la portada (descripción, icono, etiquetas, página de inicio) sale de `proyectos.json`: si cambia, pídele al entorno general que la actualice.

## Diseño

Usa los estilos comunes: estética de paper técnico (estilo ar5iv), papel claro frío y grises pizarra, un color de acento, títulos y texto en Inter y detalles en monoespaciada.

- Variables principales: `--bg`, `--surface`, `--surface-2`, `--text`, `--text-strong`, `--muted`, `--border`, `--border-card`, `--border-strong`, `--accent`, `--accent-soft`, `--sobre-acento`, `--radius`, `--font-texto`, `--font-titulo`, `--font-mono`. Usa estas variables en el CSS propio para respetar el tema claro/oscuro y el acento que elija quien visita.
- `<body class="ancho">` da una columna de lectura de 760 px; sin la clase, 480 px (formularios angostos).
- Componentes listos: `.site-header` + `.brand` + `.ajustes`, `.back`, `form`, `.card`, `.pastilla`, `.etiqueta`, `.proyectos` + `.proyecto`.
- Cada página incluye `../js/tema.js` (sin `defer`, en el `<head>`) y `../js/darwin.js` (con `defer`).

## Qué es

Recopilación de los libros del *Manual de Agua Potable, Alcantarillado y Saneamiento* (MAPAS) de la Conagua, convertidos de PDF a HTML. Son documentos públicos del gobierno federal.

- Cada libro es un HTML autocontenido (su propio CSS; algunas páginas del original van como imagen JPEG en base64). Se conservan tal como se convirtieron; el sitio solo les agrega en el `<head>` el ícono, `darwin.js` y `<script type="module" src="../js/libro.js">` (búsqueda dentro del libro), una barra de navegación al inicio del `<body>`, y cambia el guion largo del `<title>` por «·».
- **Edición de lectura continua** (libros **1 al 55**, sin el 35; cada uno puede tener `css/diagramas-libroNN.css`, `css/graficas-libroNN.css` y `js/graficas-libroNN.js` propios): usa `css/libro.css` y `js/lectura.js` en lugar del CSS propio del libro (además de `js/libro.js` para la búsqueda). Los renglones del PDF se unieron en párrafos (sin guion de fin de renglón), las ilustraciones y tablas que cortaban una frase van al terminar el párrafo, los rótulos de esquemas y organigramas están dentro de su `<figure>` (`<details class="rotulos">`), las marcas de página son `.pag` con `data-p` (bloque `div` o en línea `span`, id `pdf-N`) y el índice y las referencias («Ilustración 2.3», «Tabla 2.9», «ecuación 2.1») son enlaces (`ilustracion-2-3`, `tabla-2-9`, `ecuacion-2-1`). Negritas y cursivas salen de las fuentes del PDF. Ilustraciones (meta: el libro completo pesa menos de 0.2 MB): los diagramas y organigramas están recreados en HTML (`css/diagramas.css` y `diagramas-2/3/4.css`, `<div class="diagrama …">`), las gráficas son interactivas (`js/graficas.js` o `graficas-libroNN.js`, `<div class="grafica-libro" data-grafica="…">`; no usar la clase `grafica`, que es de las calculadoras), y las fotos y mapas van a pedido (`<div class="a-pedido" data-base=…>` con botón; `js/lectura.js` carga `-400`/`-760` en AVIF con respaldo WebP desde `libros/img/libro-NN/`). Ecuaciones en LaTeX con KaTeX (`data-latex` y `data-display`, copia local en `../../js/vendor/katex/`, 0.16.11; `../../js/tema.js` las renderiza automáticamente al cargar); los posibles errores del original van en `.posible-error` (rojo). La barra de lectura (progreso, sección actual, panel del índice, botón «Páginas», enlaces a inicio y manuales) la arma `js/lectura.js` dentro de un `<nav class="lectura-raiz">`: la búsqueda ignora los `nav`, así que el texto que la barra pone al vuelo no cambia la numeración de bloques. Las palabras del texto no cambian; la nota de transcripción del libro detalla las correcciones.
- **Reflujo automático** (los demás libros): `node manuales-conagua/herramientas/reflujo.mjs [NN …] [--revisar]` une los `<p>` sin atributos que son renglones partidos de una misma frase (segundo renglón en minúscula, guion de fin de renglón, o coma/palabra de enlace entre renglones largos); una marca de página entre ellos pasa a quedar después del párrafo. Ya se aplicó a todos (unas 35 000 uniones); no cambia caracteres, solo espacios y guiones de corte. Lo demás (rótulos sueltos, figuras que cortan frases, pies con texto ajeno) queda para revisión libro por libro, como se hizo con el Libro 1. Después de aplicarlo, regenera el índice de búsqueda.
- Falta el **Libro 35** (no venía en la conversión). Para agregarlo: copiar el HTML como `libros/libro-35.html`, aplicar los mismos agregados, sumarlo a la lista y al grupo correspondiente en `index.html` y regenerar el índice de búsqueda (`node manuales-conagua/herramientas/indice.mjs`) y los datos para buscadores (`node manuales-conagua/herramientas/seo.mjs`).
- El cuerpo de los libros conserva el guion largo de la transcripción (fidelidad al texto); la interfaz propia del proyecto no lo usa.
- `index.html` agrupa los libros por tema y tiene la búsqueda (ver abajo).

## Búsqueda

- **En el índice** (`js/buscador.js`): filtra la lista por título y busca en el texto completo de todos los libros. Cada resultado enlaza al párrafo exacto: `libros/libro-NN.html?q=<búsqueda>&b=<bloque>`.
- **Dentro del libro** (`js/libro.js`): con `?q=` resalta las coincidencias, lleva al bloque `b` (o al más cercano que coincida) y muestra una barra con anterior/siguiente (Intro, Mayús+Intro), «Todos» (vuelve al índice con la búsqueda) y cerrar (Esc). Sin `?q=`, un botón y la tecla «/» abren la barra.
- **Lenguaje** (`js/consulta.js`, compartido): palabras en el mismo bloque, desde el inicio de palabra y sin acentos; `"frase exacta"`; `a|b`; `-excluir`; `libro:20,26`. Los números van completos; un número solo, sin comillas, busca el libro con ese número.
- **Bloques** (`js/texto.js`): párrafo, renglón de tabla, encabezado, elemento de lista, etc., numerados en postorden y saltando los vacíos. `herramientas/bloques.mjs` (lector de HTML sin dependencias) y `bloquesDOM()` de `js/libro.js` aplican las mismas reglas: si cambias una, cambia la otra y comprueba en Chromium que coincidan los 54 libros.
- **Datos** (`datos/`, generados, no se editan a mano): `vocabulario.json` (palabra → libros, para descargar solo los libros que pueden coincidir) y `libros/libro-NN.json` (bloques y encabezados). Tras cambiar un libro o las reglas: `node manuales-conagua/herramientas/indice.mjs`. La prueba `herramientas/pruebas/busqueda.test.mjs` (en `npm test`) falla si no están al día.

## Buscadores (SEO)

`node manuales-conagua/herramientas/seo.mjs` (con `--revisar` solo revisa) mantiene, a partir de la lista de `index.html` (número, nombre y grupo de cada libro) y de `sitio.url` de `proyectos.json`:

- En cada libro: el `<title>` (si no sigue ya el patrón `Libro N · … (MAPAS, Conagua)`, lo arma con el nombre de la lista), el nombre del sitio con acento (en la `<nav class="ajustes-barra">` o en la marca `.brand` del encabezado) y un bloque al final del `<head>` entre `<!-- seo:inicio … -->` y `<!-- seo:fin -->` con la descripción (solo si el libro no trae la suya), `canonical` (neutraliza las URL con `?q=&b=`), Open Graph y JSON-LD (`Book` de la serie MAPAS, con la Conagua como autora y editora, Wolfgang Reséndiz como editor de la edición HTML con el `@id` de la portada, y `BreadcrumbList`).
- En `index.html`: el mismo tipo de bloque (`CollectionPage` + `BookSeries` con los 54 libros).
- `manuales-conagua/sitemap.xml`: índice y libros (se envía aparte en Search Console).

No toca el cuerpo, así que la numeración de bloques y los subrayados no cambian. **Al reconstruir o agregar un libro, vuelve a correrla**: la prueba `herramientas/pruebas/seo.test.mjs` falla si algo no está al día. El bloque no se edita a mano.

## Estructura

| Ruta | Qué es |
|---|---|
| `manuales-conagua/index.html` | Índice de libros por tema, con búsqueda |
| `manuales-conagua/css/manuales-conagua.css` | Estilos del índice (usa las variables comunes) |
| `manuales-conagua/css/libro.css`, `manuales-conagua/js/lectura.js` | Estilos y barra de lectura de los libros en edición continua |
| `manuales-conagua/css/diagramas*.css`, `manuales-conagua/css/graficas.css`, `manuales-conagua/js/graficas.js` | Ilustraciones recreadas y gráficas interactivas |
| `manuales-conagua/libros/img/libro-NN/` | Fotos y mapas del PDF original (AVIF/WebP, 400 y 760 px) |
| `manuales-conagua/libros/libro-NN.html` | Cada libro convertido (NN = número de libro, dos dígitos) |
| `manuales-conagua/js/` | Búsqueda: `texto.js` (reglas de texto y bloques), `consulta.js` (lenguaje), `buscador.js` (índice), `libro.js` (dentro del libro) |
| `manuales-conagua/datos/` | Índice de búsqueda generado |
| `manuales-conagua/herramientas/` | `indice.mjs` (genera `datos/`), `bloques.mjs`, `reflujo.mjs` (une renglones partidos), `seo.mjs` (datos para buscadores y `sitemap.xml`) y pruebas |
| `manuales-conagua/sitemap.xml` | Mapa del sitio de los manuales (generado por `seo.mjs`) |

## Reglas heredadas del sitio

- Español; no usar el guion largo (U+2014) en la interfaz propia, comentarios ni mensajes (el cuerpo de los libros lo conserva por fidelidad). Notación formal cuando aporte.
- El repositorio es **público**: nada privado en claro. Nunca pidas contraseñas ni llaves en el chat.
- Solo HTML, CSS y JavaScript sin build; `npm test` en verde antes de cada commit.

## Sesión del sitio y partes privadas

El sitio es estático y el repositorio público, así que lo privado se publica **cifrado** con la llave de la sesión del sitio (`../js/sesion.mjs`, que `../js/tema.js` carga en cada página). Detalles en el `CLAUDE.md` de la raíz, «Sesión y partes privadas».

- `<div data-privado="manuales-conagua/notas.enc" data-lineas="3"></div>`: sin sesión se ve tachado; con sesión se descifra e inserta. El texto en claro vive en `.privado/` (ignorado por git) y se sella con `npm run sesion -- sellar manuales-conagua`.
- Desde JavaScript: `import { sesion } from "../js/sesion.mjs"` (`activa()`, `llaveProyecto(id)`, `descifrar(bytes)`, `alCambiar(fn)`).
- Las credenciales `SITIO_USUARIO` y `SITIO_CONTRASENA` van en el entorno de Claude Code, nunca en el chat.
