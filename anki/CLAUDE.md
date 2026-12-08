# Anki personal

Proyecto `anki` del sitio de Wolfgang Reséndiz. Entorno de Claude Code: `WEB_PROYECTO=anki`.

## Reglas heredadas del sitio

Español; sin guion largo (U+2014) en textos, interfaz, comentarios ni mensajes; repositorio **público** (nada privado en claro, nunca contraseñas en el chat); solo HTML, CSS y JavaScript sin build; ecuaciones en LaTeX con KaTeX (`data-latex`, copia local en `../js/vendor/katex/`, renderizado automático desde `../js/tema.js`); `npm test` en verde. Detalle en el `CLAUDE.md` de la raíz, «Reglas que heredan todos los proyectos».

## Zona

- Este proyecto solo edita `anki/`. Todo lo demás se puede leer, pero no se modifica desde aquí.
- Lo común (`../css/styles.css`, `../js/tema.js`, `../js/darwin.js`, `../img/`, el `index.html` de la raíz, `herramientas/`, `proyectos.json`) es de la zona general. Si algo de ahí no sirve, se sobrescribe en el CSS propio (`anki/css/`) o se le pide el cambio al entorno general.
- Rutas relativas: los recursos propios van en `anki/css/`, `anki/js/`, etc.; los comunes con `../`.
- La tarjeta del proyecto en la portada (descripción, icono, etiquetas, página de inicio) sale de `proyectos.json`: si cambia, pídele al entorno general que la actualice. Mientras se construye está `oculto` y `privado`.

## Diseño

Usa los estilos comunes: estética de paper técnico (estilo ar5iv), papel claro frío y grises pizarra, un color de acento, títulos y texto en Inter y detalles en monoespaciada.

- Variables principales: `--bg`, `--surface`, `--surface-2`, `--text`, `--text-strong`, `--muted`, `--border`, `--border-card`, `--border-strong`, `--accent`, `--accent-soft`, `--sobre-acento`, `--radius`, `--font-texto`, `--font-titulo`, `--font-mono`. Usa estas variables en el CSS propio para respetar el tema claro/oscuro y el acento que elija quien visita.
- `<body class="ancho">` da una columna de lectura de 760 px; sin la clase, 480 px (formularios angostos).
- Componentes listos: `.site-header` + `.brand` + `.ajustes`, `.back`, `form`, `.card`, `.pastilla`, `.etiqueta`, `.proyectos` + `.proyecto`.
- Cada página incluye `../js/tema.js` (sin `defer`, en el `<head>`) y `../js/darwin.js` (con `defer`). `tema.js` trae también el botón de inicio de sesión del sitio.
- Todo texto de una tarjeta se pinta **escapado** (nunca como HTML). Las fórmulas van en LaTeX con `data-latex`.

## Qué es

Un Anki personal: tarjetas de estudio con repetición espaciada, solo para el dueño, que se integran con los subrayados del sitio. Los datos viven **cifrados** con la llave del sitio $K$ en la rama `anki` del repositorio (público), igual que los subrayados.

Plan por fases (el estado real está en «Estado» al final):

| Fase | Entrega |
|---|---|
| 0 | Modelo, programación, sincronización cifrada, interfaz de estudio y creación manual, PWA con uso sin conexión |
| 1a | Generación por IA desde los subrayados (comando en Claude Code, nunca en el navegador), contexto por página o sección, cita de respaldo verificada por programa, estimación y presupuesto, bandeja de aprobación |
| 1b | Generación desde texto pegado o fuente externa, deduplicación, taxonomía y aprendizaje de las ediciones |
| 2 | Imágenes cifradas, estadísticas, filtros por etiqueta, FSRS |
| 3 | Respaldo cifrado completo, exportación `.apkg` o CSV con historial, modelo de IA en dos niveles |
| 4 | Botón «crear tarjeta» en el menú de subrayados (zona general, PR aparte) |

## Decisiones de diseño

- **La IA nunca corre en el navegador.** La CSP solo permite `connect-src 'self' https://api.github.com` y una llave de API en la web sería pública. La generación es un comando que se lanza a mano en una sesión de Claude Code con `SITIO_USUARIO` y `SITIO_CONTRASENA`; la web solo muestra la bandeja de aprobación. Sin GitHub Actions con credenciales (repo y logs públicos).
- **Un solo mazo** con etiquetas jerárquicas con `::` (por ejemplo `filosofia::logica`); se estudia por filtro de etiqueta. Evidencia: pocas colas, práctica intercalada.
- **Tarjeta frente a unidad.** Una *tarjeta* (nota) es lo que se escribe; una *unidad* es lo que se repasa. `basico` produce una unidad (`uid = id`); `cloze` una por cada número `cN` (`uid = id#cN`).
- **Repasos de solo agregado.** El estado de cada unidad **nunca se guarda**: se deriva reproduciendo su registro de repasos ordenado por $(t, u, g)$. La unión de repasos (clave $(u, t)$) es conmutativa, asociativa e idempotente, así que estudiar sin conexión en dos equipos no pierde nada y cambiar de algoritmo no exige migrar datos.
- **Algoritmo detrás de una interfaz estable:** `siguiente(estado, g, ahora, config) → estado`. Hoy SM-2 **como lo implementa Anki v3** (contrastado el 8 dic 2026 con `rslib/src/scheduler/states/` de ankitects/anki, sus pruebas portadas a `scheduler.test.mjs`, y con el manual): «Difícil» $I' = \max(I + 1, \lfloor 1{,}2\,I \rceil)$ sin retraso (con $\max(I, \cdot)$ los intervalos de 1 y 2 días no crecían nunca), «Bien» $\ge$ Difícil + 1 con $(I + R/2)F$, «Fácil» $\ge$ Bien + 1 con $(I + R)F \cdot 1{,}3$; Difícil en un único paso de (re)aprendizaje da $\min(1{,}5\,p, p + 1\text{ d})$. Incluye la **dispersión («fuzz») de Anki**, determinista porque Anki ya la siembra con (id, repeticiones): aquí $\varphi = h(\text{uid}, \text{reps}) \in [0, 1)$ (FNV-1a + mulberry32), así la reproducción del registro sigue dando siempre lo mismo y la vista previa coincide con lo aplicado. Diferencias que quedan, a propósito: el retraso $R$ se mide en días de 24 h desde `vence` y no en días de calendario (puede contar un día menos), no hay marca de «sanguijuela» (8 lapsos) ni repaso anticipado de mazos filtrados, y los repasos duplicados entre equipos se ignoran. El SM-2 original de Wozniak (1987) usa calificaciones 0 a 5, $I_1 = 1$, $I_2 = 6$ y $EF' = EF + 0{,}1 - (5-q)(0{,}08 + 0{,}02(5-q))$; Anki lo adapta a cuatro botones y pasos de aprendizaje, y aquí se sigue a Anki. `node anki/herramientas/simular.mjs` comprueba propiedades con 500 000 respuestas al azar y simula un año con un alumno sintético (retención ≈ 90 %, la que el manual de Anki espera y la que reportó Wozniak con SM-2). FSRS se acopla después portando la implementación de referencia con versión fija; no se reconstruyen fórmulas ni parámetros de memoria.
- **Repasos duplicados.** Un repaso que no es «Otra vez» hecho más de **un día antes** de que la unidad venza cuenta en el registro pero no mueve la programación: es lo que pasa con el segundo de dos equipos que repasan sin conexión la misma unidad (llega con la unidad ya reprogramada a días de distancia). «Otra vez» siempre se aplica. Invariante probada como propiedad: la cola solo presenta unidades con `vence < fin del día de estudio ≤ ahora + 1 día`, así que responder a lo que se presenta SIEMPRE la reprograma (una versión anterior con ventana de 12 h atascaba tarjetas graduadas por la tarde). Costo asumido: con intervalos de 1 día un duplicado sí se aplica.
- **Texto de tarjeta con fórmulas** (formato persistente, no cambia sin migración): texto plano con `$…$` en línea (reglas de pandoc: sin espacio tras la apertura, sin espacio antes ni dígito después del cierre, así «cuesta $5 y $10» sigue siendo texto), `$$…$$` en bloque, `\(…\)` y `\[…\]` (los de Anki) y `\$` para un dólar literal. Dentro de un hueco cloze las fórmulas van delimitadas: `{{c1::$\frac{a}{b}$}}`. El analizador de huecos cuenta llaves, así que el LaTeX no cierra el hueco antes de tiempo. `aDelimitadoresAnki` convierte al formato de Anki para exportar.
- **Una sola pestaña activa** (Web Lock exclusivo `wr-anki:activa`): la segunda avisa y ofrece «Usar aquí», que le quita el control a la primera, y esta puede recuperarlo igual. Las conexiones se encadenan y no se vuelve a pedir un bloqueo que la pestaña ya tiene (`sesion.entrar()` avisa siempre, y un segundo «activa» la dejaba bloqueada por sí misma). Una pestaña detenida (sin el control o con la sesión cerrada) no escribe más en la caché local compartida y `aplicar` lanza un error en vez de perder el cambio. Sin Web Locks se asume una pestaña.
- **Editar no rompe el historial:** el tipo de una tarjeta queda fijo al editar (cambiarlo cambia los `uid` y dejaría el historial huérfano) y quitar un hueco cloze con historial pide confirmación.
- **Sesiones por tiempo** (`js/tiempo.mjs`): antes de estudiar se elige $T \in \{10, 15, 20, 30\}$ min (preferencia en `localStorage`, `wr-anki:duracion`; 30 es el máximo). Cada repaso guarda `d` (ms desde que se muestra la unidad hasta que se califica, sin contar el tiempo con la pestaña oculta) dentro de `repasos.enc`. Por categoría (nueva, aprendiendo, repaso) $\hat t_c = (n_0\tau_c + \sum \min(d_i, 5\text{ min}))/(n_0 + n_c)$ con las últimas 300, $n_0 = 5$ y $\tau = 30, 15, 15$ s; las respuestas extra por nueva ($a$), la probabilidad de lapso ($p$) y las respuestas por lapso ($r$) se contraen igual hacia 1,5, 0,1 y 1,3. Costos $C_{rep} = \hat t_{rep} + p r \hat t_{apr}$, $C_{nueva} = \hat t_{nueva} + a \hat t_{apr}$. Nuevas sostenibles por día $\nu = T/(C_{nueva} + k C_{rep})$ con $k = K_{bien}/(1-p)$ y $K_{bien}$ los repasos del primer año en el camino «Bien» (6 con la configuración actual): así lo aprendido hoy cabe en el mismo $T$ dentro de semanas (sin historial: 3,6; 5,4; 7,2 y 10,8). El día de estudio $j$ admite $n_j = \lfloor \nu(j+1) \rfloor - \lfloor \nu j \rfloor$ (la media es exactamente $\nu$; redondear siempre hacia abajo dejaba sin usar el 15 % del tiempo en la simulación). El plan toma todo el aprendizaje vencido, repasos por vencimiento mientras $\sum C \le T$ y nuevas hasta $n_j -$ (nuevas de hoy); nunca queda vacío si hay algo pendiente. Durante la sesión solo se ven las unidades del plan (`prepararEstudio({ plan })`), con sus pasos de aprendizaje; el reloj marca el tiempo y el final compara con lo estimado.
- **Panel de estadísticas** (botón «Panel» en el inicio; `js/estadisticas.mjs` calcula, `js/panel.mjs` pinta). Vive en la propia página porque los datos solo se descifran con la sesión: nada se publica aparte. Todo se deriva del registro (nada se guarda) y respeta el filtro de etiqueta. Muestra: lo de hoy (la misma cola con topes de la pantalla de inicio), minutos estudiados hoy frente a los $T$ elegidos, racha (termina hoy o ayer), retención de 30 días, previsión de 14 días (lo atrasado cuenta en hoy), estado del mazo (nueva, aprendiendo, joven con $I < 21$ d, madura con $I \ge 21$ d, el umbral de Anki), actividad diaria con la línea de $T$, botones, tiempo por respuesta medido frente al estimado del plan, últimas sesiones (un hueco de más de 30 min parte la sesión), las 5 más difíciles y una tabla por etiqueta con sus ancestros. Retención: $\hat p$ = aciertos / $n$ de los repasos con la unidad en repaso (acierto = no «Otra vez»), separada por el intervalo antes de responder, con el intervalo de Wilson al 95 % porque con pocos datos $\hat p$ engaña. Dificultad: $f = (\#\text{Otra vez} + \tfrac12\#\text{Difícil} + 1)/(n + 2)$ (Laplace: una sola respuesta no da 100 %). Las gráficas son HTML y CSS (barras con altura en porcentaje, valor en `title` y `aria-label`) y el estado del mazo usa tonos del acento, así siguen el tema y el acento elegidos. Tiempo: Σ min(d, 5 min), así una pestaña olvidada no infla nada.
- **Respuestas sin esperar:** `registrarRepaso` deja el repaso en memoria de forma síncrona (contrato probado) y el guardado local y la subida siguen en segundo plano. Con 20 000 repasos, la parte síncrona de una respuesta cuesta unos 7 ms.
- **Lotes de escritura:** las tarjetas se suben 2 s tras el último cambio; los repasos 2 min tras el último (máximo 5 min con cambios pendientes) y al terminar o salir de una sesión de estudio, al ocultar la pestaña y al cerrarla. Cada commit guarda el archivo completo (crecimiento del repositorio: pendiente, ver «Estado»). La marca de pendiente usa un contador de versión: un cambio que llega con un PUT en vuelo no se pierde.
- **PWA (abrir sin red):** `manifest.webmanifest` + `sw.js` (alcance `anki/`, registrado desde `main.mjs` solo en contextos seguros). Estrategia «red primero con respaldo en caché»: con red se pide siempre lo más reciente (`cache: "no-cache"` revalida con ETag) y se guarda copia, así nunca se mezclan módulos nuevos con viejos tras un cambio; sin red, o si la red tarda más de 4 s y hay copia, se usa la última guardada. **Red lenta:** la carga es en cascada (HTML, `main`, `app`, `sync`…) y un tope por petición se acumularía nivel tras nivel (medido: 28,5 s con respuestas de 10 s); al primer tope se activa un modo lento de 30 s en que las demás peticiones sirven primero la copia y se refrescan en segundo plano (4,1 s medidos; costo asumido: una mezcla de dos versiones solo si el sitio cambió justo entonces, que se corrige con la siguiente carga normal). La vida del evento se extiende de forma síncrona (`waitUntil(fin)` junto a `respondWith`): llamarla tarde lanza `InvalidStateError` y se perdería la copia. Solo GET del mismo origen; la API de GitHub y los `.enc` pasan directo. La lista `PRECARGA` de `sw.js` se mantiene al día con una prueba (`pwa.test.mjs`: cada módulo del Anki, los `@import` de `styles.css`, las fuentes y las de KaTeX). Los datos NO pasan por el worker: viven cifrados en IndexedDB. Si la página arranca sin poder leer el token, al volver la red se reconecta sola. Los iconos salen de `img/darwin-cara.svg` con `node anki/herramientas/iconos.mjs`. En iPhone se instala con Compartir > Añadir a pantalla de inicio (y conviene instalarla por la política de borrado de Safari).
- **Seguridad de la interfaz:** el texto de las tarjetas entra SOLO con `textContent`; las fórmulas con `katex.render` sin `trust`. No hay `innerHTML` ni manejadores en línea (la CSP lo impediría).
- **Origen opcional y tipado:** `subrayado` (id, ruta `p`, cita), `externo` (fuente, `url` solo http o https) o ninguno (manual). La tarjeta sobrevive si el subrayado se borra o queda huérfano.
- **Identificadores** `id = <fecha en ms, 12 hex><3 bytes aleatorios>`: ordenar por id es ordenar por creación (orden de las nuevas).
- **Nada se pierde en silencio.** `guardarTarjeta` y `registrarRepaso` lanzan error si el dato es inválido; con el reloj atrasado, `t` sube a «último conocido + 1» para que la edición, el borrado o el repaso gane de verdad.
- **Alineado con Anki** para poder exportar después: tipos `basico` y `cloze` con `{{c1::respuesta::pista}}`, cuatro calificaciones, marcas de tiempo en ms.

## Estructura

| Ruta | Qué es |
|---|---|
| `anki/index.html`, `anki/css/anki.css` | Página (KaTeX local, sin scripts en línea) y estilos propios |
| `anki/manifest.webmanifest`, `anki/sw.js`, `anki/img/` | PWA: manifiesto, service worker e iconos (generados) |
| `anki/js/main.mjs` | Arranque: pasa a la interfaz la sesión real del sitio |
| `anki/js/app.mjs` | Interfaz (`montar(raiz, deps)`, con sesión, `fetch`, reloj, bloqueos y KaTeX inyectables): inicio, estudio, editor, explorador, pestaña única |
| `anki/js/estudio.mjs` | Núcleo puro: foto de lo que toca estudiar, siguiente unidad (sin hermanos cloze seguidos), búsqueda, validación |
| `anki/js/render.mjs` | Núcleo puro: separa texto y fórmulas; conversión al formato de Anki |
| `anki/js/modelo.mjs` | Núcleo puro: tarjetas, cloze (con llaves de LaTeX), unidades, repasos, mezcla, adición incremental y formato cifrado |
| `anki/js/scheduler.mjs` | Núcleo puro: SM-2, reproducción del registro, día de estudio (corte a las 4:00) y cola con topes diarios |
| `anki/js/tiempo.mjs` | Núcleo puro: duraciones, estimación del tiempo por respuesta con lo medido y plan de la sesión |
| `anki/js/estadisticas.mjs` | Núcleo puro: todo lo del panel (composición, previsión, actividad, racha, retención con Wilson, tiempos, sesiones, difíciles, por etiqueta) |
| `anki/js/panel.mjs` | Interfaz del panel: fichas, barras y tablas (recibe `h` y las acciones de `app.mjs`) |
| `anki/js/sync.mjs` | Sincronización cifrada con la rama `anki` (`crearArchivo` genérico y `crearAnki`); reutiliza `clienteGitHub` de `../js/subrayados-sync.mjs` |
| `anki/herramientas/pruebas/` | `modelo`, `render`, `scheduler`, `estudio`, `tiempo`, `estadisticas` y `sync` (con una API de GitHub simulada), `rama` y `pwa`: corren con `npm test` |
| `anki/herramientas/anki.mjs` | Comandos: `node anki/herramientas/anki.mjs rama` (crea la rama «anki», idempotente) y `estado` (lee y descifra la rama, solo lectura), y `agregar --frente "…" --reverso "…" [--tipo basico|cloze] [--etiquetas "a::b,c"]` (agrega una tarjeta desde Claude Code: lee, mezcla y escribe con reintento ante conflicto; no duplica una tarjeta viva igual). Necesita `SITIO_TOKEN_GITHUB`, `SITIO_USUARIO` y `SITIO_CONTRASENA` |
| `anki/herramientas/simular.mjs` | Simulaciones (no en `npm test`, ~2 s por año): propiedades del planificador y un alumno sintético que estudia con sesiones por tiempo. `--dias 365 --semilla 1 --distracciones 0.02 --comparar ruta/scheduler.mjs` |
| `anki/herramientas/iconos.mjs` | Genera los iconos de la PWA desde la cara de Darwin (Playwright) |
| `anki/herramientas/verificar-ui.mjs` | Verificación en un navegador real (Playwright) sobre el `index.html` real, con acceso desechable y API de GitHub falsa; NO forma parte de `npm test`: `node anki/herramientas/verificar-ui.mjs [--salida dir]` (`ANKI_SOLO=celular|escritorio|rama|sin-sw|instalada`, `ANKI_OSCURO=1`). Ojo: `page.waitForFunction` con una función `async` se da por cumplida al instante; para eso está `esperarEn` |

## Datos cifrados

- Archivos de la rama `anki` (no en `main`, para no disparar Pages): `tarjetas.enc`, `repasos.enc` (y `propuestas.enc` en la fase 1). Formato `"WRF1" ‖ iv ‖ AES-256-GCM(HKDF(K, info), gzip(JSON))` con `info` = `wr-anki-tarjetas` y `wr-anki-repasos` (una llave derivada distinta por colección).
- Sincronización: API de GitHub (no `raw.githubusercontent.com`): `sha` por contenidos, bytes exactos por `git/blobs`, `PUT` con el `sha` previo; 409 o 422 se relee, se mezcla y se reintenta. Se escribe por lotes (cada `PUT` es un commit y reescribe el archivo). Caché y cola de pendientes en IndexedDB, **cifradas** con la llave del sitio.
- Usa el token de sincronización del sitio (el de los subrayados, con permiso *Contents: read and write* sobre `wolyf/web`), que se abre con la sesión. Nunca en el chat ni impreso.
- Pruebas: una prueba debe mantener que no quede texto privado en claro; el texto de trabajo va en `.privado/` (ignorado por git).

## Estado

Hecho (fase 0 completa): modelo, programación, sincronización, interfaz de estudio y creación manual (tarjetas básicas y cloze con LaTeX, etiquetas jerárquicas, explorador con búsqueda, editar y eliminar), pestaña única, PWA, y la **rama `anki` creada en GitHub** (commit sin padres con `tarjetas.enc` y `repasos.enc` vacíos y cifrados).

Verificado contra la **API real de GitHub** en una rama desechable (ya borrada): creación de la rama, subida, bajada con bytes exactos, un conflicto real (409) resuelto sin perder nada y lecturas condicionales (304). La verificación en navegador (celular, escritorio, tema oscuro, sin rama, sin service worker y app instalada con red lenta y sin red; 49 comprobaciones, incluida la elección de duración, el reloj y el panel) usa una API falsa.

Pendiente:

1. **Quitar `oculto` de `proyectos.json`** (zona general) para mostrar el Anki en la portada, cuando se haya probado con datos reales.
2. No verificado en dispositivos reales: solo Chromium. Falta probar la instalación en iPhone (donde la app instalada probablemente no comparte almacenamiento con Safari y puede pedir iniciar sesión de nuevo) y en Android, y que GitHub Pages sirva el manifiesto con un tipo MIME aceptado. Para usarlo en el celular: abrir en línea, entrar con «Recordarme», instalar y abrir la app instalada una vez con red.
3. Crecimiento del repositorio: cada commit guarda `repasos.enc` completo; falta compactar el registro (y podar lápidas).
4. Deshacer la última respuesta (el registro es de solo agregado: haría falta un repaso compensatorio).
5. Fases 1 a 4 del plan (IA, FSRS, exportación, botón en subrayados). De la fase 2, las estadísticas ya están (panel).
