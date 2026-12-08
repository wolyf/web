// ============================================================
//  Anki personal: panel de estadísticas (interfaz)
// ============================================================
//
// pintarPanel(ctx, datos) → nodos. `datos` sale de estadisticas.calcular; `ctx` trae el ayudante
// h() de app.mjs, el selector de etiqueta y las acciones. Las gráficas son HTML y CSS (barras con
// altura en porcentaje): se adaptan al ancho sin deformar el texto, y cada barra lleva su valor en
// `title` y `aria-label`. Todo el texto entra con textContent (h no interpreta HTML).

import * as X from "./estadisticas.mjs";
import * as S from "./scheduler.mjs";

const DIAS_SEMANA = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const NOMBRES_ESTADO = { nueva: "Nuevas", aprendiendo: "Aprendiendo", joven: "Jóvenes", madura: "Maduras" };
const NOMBRES_CATEGORIA = { nueva: "Nueva", aprendiendo: "Aprendiendo", repaso: "Repaso" };
const BOTONES = ["Otra vez", "Difícil", "Bien", "Fácil"];

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function pintarPanel(ctx, d) {
  const { h, selector, alVolver, alEditar, resumenTexto, pintarTexto, fechaDeDia } = ctx;
  const sinUnidades = !d.totales.unidades;
  const seccion = (titulo, ...hijos) => h("section", { clase: "anki-panel-seccion" }, h("h2", { clase: "anki-subtitulo" }, titulo), ...hijos);
  const nota = (texto) => h("p", { clase: "anki-nota" }, texto);

  // ---- Fichas de arriba ----
  const ficha = (clave, titulo, valor, detalle, extra = null) =>
    h("div", { clase: "anki-ficha", "data-ficha": clave }, h("span", { clase: "anki-ficha-titulo" }, titulo), h("strong", {}, valor), extra, h("span", { clase: "anki-ficha-detalle" }, detalle));

  const p = d.pendientesHoy;
  const partesHoy = [p.aprendizaje && `${p.aprendizaje} aprendiendo`, p.repaso && plural(p.repaso, "repaso", "repasos"), p.nuevas && plural(p.nuevas, "nueva", "nuevas")].filter(Boolean);
  const msHoy = d.deHoy.ms;
  const meta = d.minutos * S.MIN;
  const medidor = h("span", { clase: "anki-medidor", role: "img", "aria-label": `${Math.round((100 * msHoy) / meta)} % de ${d.minutos} min` }, h("span", { clase: "anki-medidor-relleno" }));
  medidor.firstChild.style.width = `${Math.min(100, (100 * msHoy) / meta)}%`;
  const r = d.racha;
  const ret = d.retencion.total;

  const fichas = h(
    "div",
    { clase: "anki-fichas" },
    ficha("pendientes", "Para hoy", String(p.total), partesHoy.length ? partesHoy.join(", ") : "nada pendiente"),
    ficha("hoy", "Estudiado hoy", msHoy ? X.etiquetaTiempo(msHoy) : "0 min", `de ${d.minutos} min elegidos · ${plural(d.deHoy.respuestas, "respuesta", "respuestas")}`, medidor),
    ficha("racha", "Racha", plural(r.actual, "día", "días"), r.actual && !r.hoy ? "estudia hoy para no perderla" : `mejor: ${plural(r.mejor, "día", "días")}`),
    ficha("retencion", "Retención, 30 d", ret ? X.porcentaje(ret.p) : "sin datos", ret ? `IC 95 %: ${X.porcentaje(ret.inf)} a ${X.porcentaje(ret.sup)} (n = ${ret.n})` : "aún no hay repasos de tarjetas graduadas"),
  );

  // ---- Barras ----
  // valores: [{ v, titulo, rotulo?, marca? }]; referencia: valor de una línea horizontal (meta)
  function barras(valores, { clase = "", referencia = null, rotuloReferencia = "", etiquetaValor = null, descripcion }) {
    const max = Math.max(1, referencia ?? 0, ...valores.map((x) => x.v));
    const cols = valores.map((x) => {
      const barra = h("span", { clase: "anki-barra-valor" });
      barra.style.height = x.v ? `max(3px, ${(100 * x.v) / max}%)` : "0";
      return h(
        "span",
        { clase: `anki-barras-col${x.marca ? " anki-barras-col--marca" : ""}`, title: x.titulo, "aria-label": x.titulo, role: "img" },
        h("span", { clase: "anki-barras-area" }, etiquetaValor && x.v ? h("span", { clase: "anki-barras-num" }, etiquetaValor(x.v)) : null, barra),
        h("span", { clase: "anki-barras-rotulo", "aria-hidden": "true" }, x.rotulo ?? ""),
      );
    });
    const grafica = h("div", { clase: `anki-barras ${clase}`, role: "group", "aria-label": descripcion }, cols);
    if (referencia != null) {
      const linea = h("span", { clase: "anki-barras-meta", "aria-hidden": "true" }, h("span", {}, rotuloReferencia));
      linea.style.bottom = `calc(var(--rotulo) + (100% - var(--rotulo) - var(--arriba)) * ${referencia / max})`;
      grafica.append(linea);
    }
    return grafica;
  }

  const fechaCorta = (dia) => {
    const f = fechaDeDia(dia);
    return `${DIAS_SEMANA[f.getDay()]} ${f.getDate()} ${MESES[f.getMonth()]}`;
  };

  // Próximos días
  const pendientesProx = d.prevision.reduce((s, x) => s + x.repaso + x.aprendizaje, 0);
  const prevision = barras(
    d.prevision.map((x, j) => {
      const v = x.repaso + x.aprendizaje;
      const f = fechaDeDia(x.dia);
      return { v, marca: j === 0, rotulo: j === 0 ? "hoy" : String(f.getDate()), titulo: `${j === 0 ? "Hoy" : fechaCorta(x.dia)}: ${plural(v, "tarjeta", "tarjetas")}` };
    }),
    { clase: "anki-barras--prevision", etiquetaValor: String, descripcion: "Tarjetas que vencen cada día" },
  );

  // Estado del mazo: una barra segmentada (de nueva a madura, en tonos del acento)
  const c = d.composicion;
  const segmentos = Object.keys(NOMBRES_ESTADO).filter((k) => c[k]);
  const segmentada = h(
    "div",
    { clase: "anki-segmentos", role: "img", "aria-label": Object.keys(NOMBRES_ESTADO).map((k) => `${NOMBRES_ESTADO[k]}: ${c[k]}`).join(", ") },
    segmentos.map((k) => {
      const s = h("span", { clase: "anki-segmento", "data-estado": k, title: `${NOMBRES_ESTADO[k]}: ${c[k]}` });
      s.style.flexGrow = String(c[k]);
      return s;
    }),
  );
  const leyenda = h(
    "ul",
    { clase: "anki-leyenda" },
    Object.keys(NOMBRES_ESTADO).map((k) => h("li", { "data-estado": k }, h("span", { clase: "anki-muestra", "data-estado": k, "aria-hidden": "true" }), `${NOMBRES_ESTADO[k]} `, h("strong", {}, String(c[k])))),
  );

  // Actividad
  const actividad = barras(
    d.actividad.map((x, i) => {
      const f = fechaDeDia(x.dia);
      const ultimo = i === d.actividad.length - 1;
      return {
        v: x.ms / S.MIN,
        marca: ultimo,
        rotulo: ultimo ? "hoy" : (d.actividad.length - 1 - i) % 7 === 0 ? String(f.getDate()) : "",
        titulo: `${ultimo ? "Hoy" : fechaCorta(x.dia)}: ${x.respuestas ? `${X.etiquetaTiempo(x.medidas ? x.ms : null)}, ${plural(x.respuestas, "respuesta", "respuestas")}` : "sin estudiar"}`,
      };
    }),
    { clase: "anki-barras--actividad", referencia: d.minutos, rotuloReferencia: `${d.minutos} min`, descripcion: "Minutos estudiados por día" },
  );

  // Retención por madurez
  const filaRetencion = (nombre, w) => h("tr", {}, h("th", { scope: "row" }, nombre), h("td", {}, w ? X.porcentaje(w.p) : "sin datos"), h("td", {}, w ? `${X.porcentaje(w.inf)} a ${X.porcentaje(w.sup)}` : ""), h("td", {}, w ? `${w.aciertos} / ${w.n}` : "0"));
  const tablaRetencion = h(
    "table",
    { clase: "anki-tabla" },
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, ""), h("th", { scope: "col" }, "Retención"), h("th", { scope: "col" }, "IC 95 %"), h("th", { scope: "col" }, "Aciertos"))),
    h("tbody", {}, filaRetencion("Jóvenes", d.retencion.joven), filaRetencion("Maduras", d.retencion.madura), filaRetencion("Todas", d.retencion.total)),
  );
  const totalBotones = d.botones.reduce((s, x) => s + x, 0);
  const botones = h(
    "div",
    { clase: "anki-botones" },
    d.botones.map((n, i) => {
      const relleno = h("span", { clase: `anki-botones-relleno anki-g${i + 1}` });
      relleno.style.width = totalBotones ? `${(100 * n) / totalBotones}%` : "0";
      return h(
        "div",
        { clase: "anki-botones-fila" },
        h("span", { clase: "anki-botones-nombre" }, BOTONES[i]),
        h("span", { clase: "anki-botones-pista", "aria-hidden": "true" }, relleno),
        h("span", { clase: "anki-botones-n" }, totalBotones ? `${n} (${X.porcentaje(n / totalBotones)})` : "0"),
      );
    }),
  );

  // Tiempo por respuesta
  const tablaTiempos = h(
    "table",
    { clase: "anki-tabla" },
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, ""), h("th", { scope: "col" }, "Medido"), h("th", { scope: "col" }, "Estimado"), h("th", { scope: "col" }, "Inicial"))),
    h(
      "tbody",
      {},
      Object.entries(d.tiempos).map(([cat, t]) =>
        h("tr", {}, h("th", { scope: "row" }, NOMBRES_CATEGORIA[cat]), h("td", {}, t.n ? `${X.etiquetaTiempo(t.media)} (n = ${t.n})` : "sin medir"), h("td", {}, X.etiquetaTiempo(t.estimado)), h("td", {}, X.etiquetaTiempo(t.inicial))),
      ),
    ),
  );

  // Sesiones
  const sesiones = d.sesiones.length
    ? h(
        "ul",
        { clase: "anki-sesiones" },
        d.sesiones.map((s) => {
          const f = new Date(s.inicio);
          const hora = `${f.getHours()}:${String(f.getMinutes()).padStart(2, "0")}`;
          const partes = [plural(s.unidades, "tarjeta", "tarjetas"), plural(s.respuestas, "respuesta", "respuestas")];
          if (s.nuevas) partes.push(plural(s.nuevas, "nueva", "nuevas"));
          if (s.repasos) partes.push(`${X.porcentaje(s.aciertos / s.repasos)} de aciertos en repaso`);
          return h(
            "li",
            {},
            h("span", { clase: "anki-sesion-fecha" }, `${DIAS_SEMANA[f.getDay()]} ${f.getDate()} ${MESES[f.getMonth()]}, ${hora}`),
            h("strong", {}, s.medidas ? X.etiquetaTiempo(s.ms) : "sin medir"),
            h("span", { clase: "anki-sesion-detalle" }, partes.join(" · ")),
          );
        }),
      )
    : nota("Todavía no hay sesiones.");

  // Difíciles (el resumen del frente con sus fórmulas, como en la tarjeta)
  const textoConFormulas = (texto) => {
    const el = h("span", { clase: "anki-fila-texto" });
    pintarTexto(el, texto);
    return el;
  };
  const dificiles = d.dificiles.length
    ? h(
        "ol",
        { clase: "anki-dificiles" },
        d.dificiles.map((x) =>
          h(
            "li",
            {},
            h(
              "button",
              { type: "button", clase: "anki-fila-boton", "data-id": x.id, al: { click: () => alEditar(x.id) } },
              textoConFormulas(x.tarjeta ? `${resumenTexto(x.tarjeta.frente)}${x.n != null ? ` (c${x.n})` : ""}` : x.uid),
              h(
                "span",
                { clase: "anki-fila-meta" },
                h("span", { clase: "pastilla" }, `fallo ${X.porcentaje(x.f)}`),
                h("span", {}, `Otra vez ${x.otra}, Difícil ${x.dificil} de ${x.respuestas}`),
                x.lapsos ? h("span", {}, plural(x.lapsos, "lapso", "lapsos")) : null,
                x.mediaMs != null ? h("span", {}, `${X.etiquetaTiempo(x.mediaMs)} por respuesta`) : null,
              ),
            ),
          ),
        ),
      )
    : nota("Ninguna tarjeta te ha costado todavía: aquí aparecen las que respondes con «Otra vez» o «Difícil».");

  // Por etiqueta
  const miniBarra = (comp) => {
    const total = Object.values(comp).reduce((s, x) => s + x, 0);
    return h(
      "span",
      { clase: "anki-segmentos anki-segmentos--mini", role: "img", "aria-label": Object.keys(NOMBRES_ESTADO).map((k) => `${NOMBRES_ESTADO[k]}: ${comp[k]}`).join(", ") },
      Object.keys(NOMBRES_ESTADO)
        .filter((k) => comp[k])
        .map((k) => {
          const s = h("span", { clase: "anki-segmento", "data-estado": k, title: `${NOMBRES_ESTADO[k]}: ${comp[k]} de ${total}` });
          s.style.flexGrow = String(comp[k]);
          return s;
        }),
    );
  };
  const tablaEtiquetas = d.porEtiqueta.length
    ? h(
        "div",
        { clase: "anki-tabla-envoltura" },
        h(
          "table",
          { clase: "anki-tabla anki-tabla--etiquetas" },
          h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Etiqueta"), h("th", { scope: "col" }, "Tarjetas"), h("th", { scope: "col" }, "Hoy"), h("th", { scope: "col" }, "Estado"), h("th", { scope: "col" }, "Retención"))),
          h(
            "tbody",
            {},
            d.porEtiqueta.map((f) => {
              const nombre = f.etiqueta ? f.etiqueta.split("::").at(-1) : "(sin etiqueta)";
              const celda = h("th", { scope: "row", title: f.etiqueta.replaceAll("::", " › ") }, nombre);
              celda.style.paddingLeft = `${0.5 + f.nivel * 1}rem`;
              return h(
                "tr",
                { "data-nivel": f.nivel },
                celda,
                h("td", {}, String(f.tarjetas)),
                h("td", {}, String(f.pendientes)),
                h("td", {}, miniBarra(f.composicion)),
                h("td", {}, f.retencion ? `${X.porcentaje(f.retencion.p)} (n = ${f.retencion.n})` : "sin datos"),
              );
            }),
          ),
        ),
      )
    : nota("Las tarjetas no tienen etiquetas.");

  const nu = d.nuevasPorDia;
  return [
    h("div", { clase: "anki-encabezado" }, h("h1", {}, "Panel"), h("button", { type: "button", clase: "anki-enlace", al: { click: alVolver } }, "Volver")),
    selector,
    sinUnidades ? nota("No hay tarjetas con esta etiqueta.") : null,
    fichas,
    seccion(
      "Próximos 14 días",
      prevision,
      nota(
        `${plural(pendientesProx, "tarjeta vence", "tarjetas vencen")} en estos 14 días${d.masTarde ? ` y ${d.masTarde} más adelante` : ""}. ${c.nueva ? `Además quedan ${plural(c.nueva, "nueva", "nuevas")} por aprender: con ${d.minutos} min diarios caben unas ${nu.toFixed(1).replace(".", ",")} por día sin que los repasos se acumulen.` : ""}`.trim(),
      ),
    ),
    seccion("Estado del mazo", segmentada, leyenda, nota(`${plural(d.totales.unidades, "unidad", "unidades")} de estudio en ${plural(d.totales.tarjetas, "tarjeta", "tarjetas")} (cada hueco de un cloze es una unidad). Madura: intervalo de 21 días o más.`)),
    seccion(
      "Actividad, 30 días",
      actividad,
      nota(
        d.estudiados30
          ? `Estudiaste ${plural(d.estudiados30, "día", "días")} de 30${d.promedioMs != null ? `, con ${X.etiquetaTiempo(d.promedioMs)} de media en los días con tiempo medido` : ""}. La línea marca los ${d.minutos} min que elegiste.`
          : "Aún no hay actividad en estos 30 días.",
      ),
    ),
    seccion("Retención y respuestas, 30 días", d.retencion.total ? tablaRetencion : nota("Aún no hay repasos de tarjetas graduadas en estos 30 días: la retención aparece cuando una tarjeta sale del aprendizaje y vuelve a tocarte."), totalBotones ? botones : null, nota("Retención: fracción de repasos (tarjetas ya graduadas) que no respondiste con «Otra vez»; joven si el intervalo era menor de 21 días, madura si era de 21 o más. Con pocos datos el intervalo de confianza (Wilson, 95 %) es ancho; la meta habitual de Anki es cerca del 90 %.")),
    seccion("Tiempo por respuesta", tablaTiempos, nota("Medido: media de tus respuestas (cada una tope de 5 min). Estimado: lo que usa el plan de la sesión, que mezcla lo medido con el valor inicial y converge a lo medido.")),
    seccion("Últimas sesiones", sesiones),
    seccion("Más difíciles", dificiles),
    seccion("Por etiqueta", tablaEtiquetas),
  ];
}
