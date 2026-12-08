// ============================================================
//  Anki personal: estadísticas del panel (núcleo puro)
// ============================================================
//
// Sin DOM ni red: toma una FOTO de las tarjetas y los repasos y devuelve lo que muestra el panel
// (app.mjs lo pinta con panel.mjs). Todo se deriva del registro de repasos, como el resto del
// proyecto: nada de esto se guarda.
//
// Definiciones (U = unidades vivas que pasan el filtro de etiqueta; día = día de estudio, con
// corte a las 4:00, ver scheduler.finDelDia):
//
//   Estado de una unidad    nueva | aprendiendo (incluye reaprender) | joven (repaso con I < 21 d)
//                           | madura (repaso con I ≥ 21 d). El umbral de 21 días es el de Anki.
//   Retención               de los repasos con la unidad en repaso (no cuentan los pasos de
//                           aprendizaje) en los últimos 30 días, la fracción p̂ = aciertos / n con
//                           acierto = no «Otra vez». Se separa por el intervalo ANTES de responder
//                           (joven o madura). Con n pequeño se da el intervalo de Wilson al 95 %:
//                             (p̂ + z²/2n ± z·√(p̂(1 − p̂)/n + z²/4n²)) / (1 + z²/n),  z = 1,96.
//   Pendientes por día      unidades en repaso o aprendizaje cuyo `vence` cae en ese día de
//                           estudio (lo atrasado cuenta en hoy). Las nuevas no vencen: van aparte.
//   Tiempo estudiado        Σ min(d, 5 min) de las respuestas medidas (d: ms desde que se muestra
//                           la unidad hasta que se califica, sin la pestaña oculta).
//   Sesión                  respuestas seguidas sin un hueco de más de 30 min entre ellas.
//   Racha                   días de estudio seguidos con al menos una respuesta, terminando hoy (o
//                           ayer, si hoy todavía no estudias: la racha sigue viva hasta el corte).
//   Dificultad              f = (#Otra vez + ½·#Difícil + 1) / (n + 2), una tasa de fallo con
//                           corrección de Laplace: con una sola respuesta no salta al 100 %.

import * as M from "./modelo.mjs";
import * as S from "./scheduler.mjs";
import * as E from "./estudio.mjs";
import * as T from "./tiempo.mjs";

export const MADURA = 21; // días
export const VENTANA_RETENCION = 30; // días
export const HUECO_SESION = 30 * S.MIN;
const Z = 1.96;

// Intervalo de Wilson para una proporción (aciertos de n), al 95 %
export function wilson(aciertos, n, z = Z) {
  if (!n) return null;
  const p = aciertos / n;
  const z2 = z * z;
  const centro = (p + z2 / (2 * n)) / (1 + z2 / n);
  const medio = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return { p, n, aciertos, inf: Math.max(0, centro - medio), sup: Math.min(1, centro + medio) };
}

export function estadoDe(e) {
  if (!e || e.fase === "nueva") return "nueva";
  if (e.fase === "repaso") return e.intervalo >= MADURA ? "madura" : "joven";
  return "aprendiendo";
}

// Reproduce el registro (igual que S.reproducir) guardando además el intervalo ANTES de responder
export function historial(repasos, cfg = S.CONFIG) {
  const estados = new Map();
  const eventos = [];
  for (const r of [...repasos].sort(S.ordenRepasos)) {
    const previo = estados.get(r.u) ?? S.estadoNuevo(r.u);
    const nuevo = S.siguiente(previo, r.g, r.t, cfg);
    const ev = { u: r.u, t: r.t, g: r.g, antes: previo.fase, despues: nuevo.fase, iv: previo.intervalo };
    if (r.d != null) ev.d = r.d;
    eventos.push(ev);
    estados.set(r.u, nuevo);
  }
  return { estados, eventos };
}

const medido = (ev) => (Number.isFinite(ev.d) && ev.d > 0 ? Math.min(ev.d, T.AJUSTE.tope) : 0);

// Racha de días seguidos (índices de día de estudio) que termina en `hoy` o en `hoy − 1`
export function racha(dias, hoy) {
  const set = dias instanceof Set ? dias : new Set(dias);
  let fin = set.has(hoy) ? hoy : set.has(hoy - 1) ? hoy - 1 : null;
  let actual = 0;
  if (fin != null) while (set.has(fin - actual)) actual++;
  let mejor = 0;
  for (const d of set) {
    if (set.has(d - 1)) continue;
    let n = 1;
    while (set.has(d + n)) n++;
    mejor = Math.max(mejor, n);
  }
  return { actual, mejor, hoy: set.has(hoy), dias: set.size };
}

// Sesiones: respuestas con huecos ≤ HUECO_SESION. → [{ inicio, fin, respuestas, unidades, ms, medidas, aciertos, repasos }]
export function sesiones(eventos, hueco = HUECO_SESION) {
  const lista = [];
  let s = null;
  for (const ev of eventos) {
    if (!s || ev.t - s.fin > hueco) {
      s = { inicio: ev.t, fin: ev.t, respuestas: 0, uids: new Set(), ms: 0, medidas: 0, aciertos: 0, repasos: 0, nuevas: 0 };
      lista.push(s);
    }
    s.fin = ev.t;
    s.respuestas++;
    s.uids.add(ev.u);
    const d = medido(ev);
    if (d) {
      s.ms += d;
      s.medidas++;
    }
    if (ev.antes === "nueva") s.nuevas++;
    if (ev.antes === "repaso") {
      s.repasos++;
      if (ev.g > 1) s.aciertos++;
    }
  }
  return lista.map(({ uids, ...x }) => ({ ...x, unidades: uids.size }));
}

function retencionDe(eventos, desde) {
  const c = { joven: [0, 0], madura: [0, 0], total: [0, 0] };
  for (const ev of eventos) {
    if (ev.antes !== "repaso" || ev.t < desde) continue;
    const clase = ev.iv >= MADURA ? "madura" : "joven";
    const ok = ev.g > 1 ? 1 : 0;
    c[clase][0] += ok;
    c[clase][1]++;
    c.total[0] += ok;
    c.total[1]++;
  }
  return { joven: wilson(...c.joven), madura: wilson(...c.madura), total: wilson(...c.total) };
}

const vacioComposicion = () => ({ nueva: 0, aprendiendo: 0, joven: 0, madura: 0 });

// Todo lo del panel. `minutos` es la duración elegida (T); `dias` la ventana de actividad y
// `prevision` cuántos días de pendientes se muestran.
export function calcular({ tarjetas, repasos, ahora, cfg = S.CONFIG, desfaseMin = 0, filtro = "", minutos = T.DURACION_INICIAL, dias = 30, prevision = 14 }) {
  const vivas = tarjetas.filter((t) => !t.b && E.coincideEtiqueta(t.etiquetas, filtro));
  const unidades = M.unidadesDeTodas(vivas);
  const enFiltro = new Set(unidades.map((u) => u.uid));
  const porId = new Map(vivas.map((t) => [t.id, t]));
  const { estados, eventos: todos } = historial(repasos, cfg);
  const eventos = todos.filter((ev) => enFiltro.has(ev.u));
  const dia = (t) => T.diaDeEstudio(t, cfg, desfaseMin);
  const hoy = dia(ahora);
  const inicioHoy = S.finDelDia(ahora, desfaseMin, cfg.horaCorte) - S.DIA;

  // ---- Estado del mazo ----
  const composicion = vacioComposicion();
  for (const u of unidades) composicion[estadoDe(estados.get(u.uid))]++;

  // ---- Lo de hoy (la misma cola que la pantalla de inicio, con sus topes diarios) ----
  const cola = S.cola({ unidades: unidades.map((u) => u.uid), estados, eventos: todos, ahora, cfg, desfaseMin });
  const pendientesHoy = { aprendizaje: cola.aprendizaje.length, repaso: cola.repaso.length, nuevas: cola.nuevas.length, total: cola.orden.length };

  // ---- Previsión: lo que vence en cada uno de los próximos días ----
  const previsionDias = Array.from({ length: prevision }, (_, j) => ({ dia: hoy + j, repaso: 0, aprendizaje: 0 }));
  for (const u of unidades) {
    const e = estados.get(u.uid);
    if (!e || e.fase === "nueva") continue;
    const j = Math.max(0, dia(e.vence) - hoy);
    if (j >= prevision) continue;
    previsionDias[j][e.fase === "repaso" ? "repaso" : "aprendizaje"]++;
  }
  const masTarde = unidades.filter((u) => {
    const e = estados.get(u.uid);
    return e && e.fase !== "nueva" && dia(e.vence) - hoy >= prevision;
  }).length;

  // ---- Actividad por día (últimos `dias`) ----
  const porDia = new Map();
  for (const ev of eventos) {
    const d = dia(ev.t);
    let x = porDia.get(d);
    if (!x) porDia.set(d, (x = { dia: d, respuestas: 0, ms: 0, medidas: 0, nuevas: 0, aciertos: 0, repasos: 0 }));
    x.respuestas++;
    const m = medido(ev);
    if (m) {
      x.ms += m;
      x.medidas++;
    }
    if (ev.antes === "nueva") x.nuevas++;
    if (ev.antes === "repaso") {
      x.repasos++;
      if (ev.g > 1) x.aciertos++;
    }
  }
  const actividad = Array.from({ length: dias }, (_, i) => porDia.get(hoy - dias + 1 + i) ?? { dia: hoy - dias + 1 + i, respuestas: 0, ms: 0, medidas: 0, nuevas: 0, aciertos: 0, repasos: 0 });
  const deHoy = actividad[actividad.length - 1];
  const estudiados = actividad.filter((x) => x.respuestas);
  const conTiempo = actividad.filter((x) => x.medidas);
  const promedioMs = conTiempo.length ? conTiempo.reduce((s, x) => s + x.ms, 0) / conTiempo.length : null;

  // ---- Tiempo por respuesta: medido frente a la estimación del planificador ----
  const est = T.estimar(todos, cfg);
  const tiempos = {};
  for (const c of ["nueva", "aprendiendo", "repaso"]) {
    const ms = todos.filter((ev) => T.categoria(ev.antes) === c).map(medido).filter(Boolean).slice(-T.AJUSTE.ventana);
    tiempos[c] = { n: ms.length, media: ms.length ? ms.reduce((s, x) => s + x, 0) / ms.length : null, estimado: est.ms[c], inicial: T.AJUSTE.tiempos[c] };
  }

  // ---- Botones (últimos `dias`) ----
  const desde = inicioHoy - (dias - 1) * S.DIA;
  const botones = [0, 0, 0, 0];
  for (const ev of eventos) if (ev.t >= desde) botones[ev.g - 1]++;

  // ---- Unidades difíciles ----
  const porUnidad = new Map();
  for (const ev of eventos) {
    let x = porUnidad.get(ev.u);
    if (!x) porUnidad.set(ev.u, (x = { n: 0, otra: 0, dificil: 0, ms: 0, medidas: 0 }));
    x.n++;
    if (ev.g === 1) x.otra++;
    if (ev.g === 2) x.dificil++;
    const m = medido(ev);
    if (m) {
      x.ms += m;
      x.medidas++;
    }
  }
  const unidadPorUid = new Map(unidades.map((u) => [u.uid, u]));
  const dificiles = [...porUnidad]
    .filter(([, x]) => x.otra + x.dificil > 0)
    .map(([uid, x]) => {
      const u = unidadPorUid.get(uid);
      const e = estados.get(uid);
      return { uid, id: u.id, n: u.n, tarjeta: porId.get(u.id), respuestas: x.n, otra: x.otra, dificil: x.dificil, lapsos: e?.lapsos ?? 0, facilidad: e?.facilidad ?? 0, estado: estadoDe(e), mediaMs: x.medidas ? x.ms / x.medidas : null, f: (x.otra + 0.5 * x.dificil + 1) / (x.n + 2) };
    })
    .sort((a, b) => b.f - a.f || b.otra - a.otra || b.respuestas - a.respuestas || (a.uid < b.uid ? -1 : 1))
    .slice(0, 5);

  // ---- Por etiqueta (con sus ancestros; «a::b» cuenta también en «a») ----
  const enCola = new Set(cola.orden);
  const filas = E.etiquetasConPadres(vivas).map((etiqueta) => ({ etiqueta, tarjetas: 0, composicion: vacioComposicion(), pendientes: 0, aciertos: 0, repasos: 0 }));
  const sinEtiqueta = { etiqueta: "", tarjetas: 0, composicion: vacioComposicion(), pendientes: 0, aciertos: 0, repasos: 0 };
  const filasDe = (t) => {
    const r = filas.filter((f) => E.coincideEtiqueta(t.etiquetas, f.etiqueta));
    return r.length ? r : [sinEtiqueta];
  };
  const filasPorId = new Map(vivas.map((t) => [t.id, filasDe(t)]));
  for (const t of vivas) for (const f of filasPorId.get(t.id)) f.tarjetas++;
  for (const u of unidades) {
    for (const f of filasPorId.get(u.id)) {
      f.composicion[estadoDe(estados.get(u.uid))]++;
      if (enCola.has(u.uid)) f.pendientes++;
    }
  }
  for (const ev of eventos) {
    if (ev.antes !== "repaso" || ev.t < inicioHoy - (VENTANA_RETENCION - 1) * S.DIA) continue;
    for (const f of filasPorId.get(unidadPorUid.get(ev.u).id)) {
      f.repasos++;
      if (ev.g > 1) f.aciertos++;
    }
  }
  const porEtiqueta = [...filas, ...(sinEtiqueta.tarjetas ? [sinEtiqueta] : [])].map((f) => ({ ...f, nivel: f.etiqueta ? f.etiqueta.split("::").length - 1 : 0, retencion: wilson(f.aciertos, f.repasos) }));

  const listaSesiones = sesiones(eventos);
  return {
    hoy,
    totales: { tarjetas: vivas.length, unidades: unidades.length, respuestas: eventos.length },
    composicion,
    pendientesHoy,
    prevision: previsionDias,
    masTarde,
    actividad,
    deHoy,
    promedioMs,
    racha: racha(new Set(eventos.map((ev) => dia(ev.t))), hoy),
    estudiados30: estudiados.length,
    retencion: retencionDe(eventos, inicioHoy - (VENTANA_RETENCION - 1) * S.DIA),
    botones,
    tiempos,
    minutos: T.duracionValida(minutos),
    nuevasPorDia: T.nuevasPorDia(T.duracionValida(minutos), est),
    dificiles,
    porEtiqueta,
    sesiones: listaSesiones.slice(-5).reverse(),
    totalSesiones: listaSesiones.length,
  };
}

// «18 s», «1,5 min», «2 h 5 min»
export function etiquetaTiempo(ms) {
  if (ms == null) return "sin medir";
  if (ms < 60_000) return `${Math.max(0, Math.round(ms / 1000))} s`;
  const min = ms / 60_000;
  if (min < 10) return `${(Math.round(min * 10) / 10).toString().replace(".", ",")} min`;
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const resto = Math.round(min - h * 60);
  return resto ? `${h} h ${resto} min` : `${h} h`;
}

// «92 %»
export const porcentaje = (x) => `${Math.round(x * 100)} %`;
