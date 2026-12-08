// ============================================================
//  Anki personal: sesiones por tiempo (núcleo puro)
// ============================================================
//
// Sin DOM ni red. Antes de estudiar se elige una duración T ∈ {10, 15, 20, 30} minutos y aquí se
// decide CUÁNTAS y CUÁLES unidades entran en la sesión, con lo que tardas de verdad en cada una.
//
// 1. Tiempo por respuesta. Cada repaso guarda d (ms que tardaste, dentro de repasos.enc, cifrado).
//    Por categoría c ∈ {nueva, aprendiendo, repaso} (según la fase ANTES de responder; reaprender
//    cuenta como aprendiendo) se estima la media con contracción hacia un valor inicial τ_c:
//
//        t̂_c = (n₀·τ_c + Σ min(d_i, D)) / (n₀ + n_c)
//
//    con las últimas W respuestas medidas de c, n₀ = 5 pseudoobservaciones y D = 5 min (una
//    respuesta más larga es que te distrajiste). Se usa la media y no la mediana porque lo que se
//    quiere predecir es una SUMA de tiempos. Sin historial, t̂_c = τ_c.
//
// 2. Respuestas por unidad. Una unidad no se ve una sola vez: la nueva pasa por los pasos de
//    aprendizaje y el repaso olvidado (lapso) por los de reaprendizaje. Con la misma contracción:
//
//        a = (n₀·1,5 + #aprendiendo) / (n₀ + #nueva)        respuestas extra por nueva
//        p = (n₀·0,1 + #lapsos) / (n₀ + #repaso)              probabilidad de olvidar un repaso
//        r = (n₀·1,3 + #reaprendiendo) / (n₀ + #lapsos)       respuestas por lapso
//
// 3. Costo esperado de cada unidad que entra en la sesión:
//
//        C_rep = t̂_rep + p·r·t̂_apr      C_nueva = t̂_nueva + a·t̂_apr      C_apr = t̂_apr·max(1, a)
//
// 4. Nuevas sostenibles. Cada nueva de hoy trae repasos en los días siguientes. Si k es el número
//    de repasos que genera una nueva en su primer año (camino «Bien» del propio planificador,
//    corregido por los lapsos: k = K_bien / (1 − p)), aprender n nuevas cada día lleva, en régimen,
//    a n·(C_nueva + k·C_rep) de trabajo diario. Para que T alcance también dentro de unas semanas:
//
//        ν = T / (C_nueva + k·C_rep)        (nuevas por día, número real)
//
//    Redondear ν hacia abajo cada día pierde hasta una nueva diaria (ν = 3,5 daría 3 siempre; en
//    la simulación eso dejaba sin usar el 15 % del tiempo). Se reparte el error entre días: el día
//    de estudio j admite n_j = ⌊ν(j + 1)⌋ − ⌊νj⌋, así Σ n_j = ⌊νJ⌋ y la media es exactamente ν.
//    Hoy entran a lo más n_j − (nuevas ya vistas hoy).
//
// 5. Plan (orden de la cola): todo el aprendizaje vencido; luego repasos por vencimiento mientras
//    Σ C ≤ T; luego nuevas mientras Σ C ≤ T y no pasen del límite. Si nada cabe pero hay algo
//    pendiente, entra la primera unidad (una sesión nunca queda vacía por redondeo).

import * as S from "./scheduler.mjs";

export const DURACIONES = Object.freeze([10, 15, 20, 30]); // minutos; 30 es el máximo
export const DURACION_INICIAL = 15;

export const AJUSTE = Object.freeze({
  tiempos: Object.freeze({ nueva: 30_000, aprendiendo: 15_000, repaso: 15_000 }), // τ_c (ms)
  extraNueva: 1.5, // a₀: respuestas de aprendizaje después de la primera
  pLapso: 0.1, // p₀
  vistasLapso: 1.3, // r₀
  peso: 5, // n₀
  tope: 5 * S.MIN, // D
  ventana: 300, // W
  horizonte: 365, // días para contar los repasos que trae una nueva
});

export const categoria = (fase) => (fase === "nueva" ? "nueva" : fase === "repaso" ? "repaso" : "aprendiendo");

const contraer = (prior, peso, suma, n) => (peso * prior + suma) / (peso + n);

// Repasos que una nueva genera en `horizonte` días respondiendo siempre «Bien» (K_bien)
export function repasosPorNueva(cfg = S.CONFIG, horizonte = AJUSTE.horizonte) {
  const t0 = 0;
  let e = S.estadoNuevo();
  let t = t0;
  let repasos = 0;
  for (let i = 0; i < 200; i++) {
    if (e.fase === "repaso") repasos++;
    e = S.siguiente(e, 3, t, cfg);
    t = Math.max(t, e.vence);
    if (t - t0 >= horizonte * S.DIA) break;
  }
  return repasos;
}

// Estimación a partir de los eventos de S.reproducir (con antes, despues y d)
export function estimar(eventos = [], cfg = S.CONFIG, ajuste = AJUSTE) {
  const n0 = ajuste.peso;
  const conteo = { nueva: 0, aprendiendo: 0, reaprendiendo: 0, repaso: 0, lapsos: 0 };
  const medidas = { nueva: [], aprendiendo: [], repaso: [] };
  for (const ev of eventos) {
    if (ev.antes in conteo) conteo[ev.antes]++;
    if (ev.antes === "repaso" && ev.g === 1) conteo.lapsos++;
    if (Number.isFinite(ev.d) && ev.d > 0) medidas[categoria(ev.antes)].push(Math.min(ev.d, ajuste.tope));
  }
  const ms = {};
  const n = {};
  for (const c of Object.keys(medidas)) {
    const recientes = medidas[c].slice(-ajuste.ventana); // los eventos vienen en orden de tiempo
    n[c] = recientes.length;
    ms[c] = contraer(ajuste.tiempos[c], n0, recientes.reduce((s, x) => s + x, 0), recientes.length);
  }
  const extraNueva = contraer(ajuste.extraNueva, n0, conteo.aprendiendo, conteo.nueva);
  const pLapso = Math.min(0.5, contraer(ajuste.pLapso, n0, conteo.lapsos, conteo.repaso));
  const vistasLapso = contraer(ajuste.vistasLapso, n0, conteo.reaprendiendo, conteo.lapsos);
  const costo = {
    repaso: ms.repaso + pLapso * vistasLapso * ms.aprendiendo,
    nueva: ms.nueva + extraNueva * ms.aprendiendo,
    aprendiendo: ms.aprendiendo * Math.max(1, extraNueva),
  };
  const k = repasosPorNueva(cfg, ajuste.horizonte) / (1 - pLapso);
  return { ms, n, extraNueva, pLapso, vistasLapso, costo, k };
}

// ν = T / (C_nueva + k·C_rep), con T en minutos
export const nuevasPorDia = (minutos, est) => (minutos * S.MIN) / (est.costo.nueva + est.k * est.costo.repaso);

// n_j = ⌊ν(j + 1)⌋ − ⌊νj⌋ para el día de estudio j (entero)
export const nuevasDelDia = (minutos, est, j) => {
  const nu = nuevasPorDia(minutos, est);
  return Math.floor(nu * (j + 1)) - Math.floor(nu * j);
};

// Índice del día de estudio que contiene `ahora` (corte a la hora de cfg)
export const diaDeEstudio = (ahora, cfg = S.CONFIG, desfaseMin = 0) => Math.round(S.finDelDia(ahora, desfaseMin, cfg.horaCorte) / S.DIA);

export const duracionValida = (m) => (DURACIONES.includes(Number(m)) ? Number(m) : DURACION_INICIAL);

// Plan de una sesión de `minutos`. `cola` y `eventos` son los de estudio.prepararEstudio (sin plan).
// → { uids, estimado (ms), cuentas: { aprendizaje, repaso, nuevas }, limiteNuevas, sostenibles (n_j), hechasHoy, est }
export function planificar({ cola, eventos = [], ahora, cfg = S.CONFIG, desfaseMin = 0, minutos, est = estimar(eventos, cfg) }) {
  const T = duracionValida(minutos) * S.MIN;
  const uids = [];
  let usado = 0;
  const cuentas = { aprendizaje: 0, repaso: 0, nuevas: 0 };
  const poner = (uid, costo, clave) => {
    uids.push(uid);
    usado += costo;
    cuentas[clave]++;
  };
  const cabe = (costo) => !uids.length || usado + costo <= T;

  for (const uid of cola.aprendizaje) poner(uid, est.costo.aprendiendo, "aprendizaje");
  for (const uid of cola.repaso) {
    if (!cabe(est.costo.repaso)) break;
    poner(uid, est.costo.repaso, "repaso");
  }
  const sostenibles = nuevasDelDia(duracionValida(minutos), est, diaDeEstudio(ahora, cfg, desfaseMin));
  const hechasHoy = S.cuentasDelDia(eventos, ahora, cfg, desfaseMin).nuevas;
  const limiteNuevas = Math.max(0, sostenibles - hechasHoy);
  for (const uid of cola.nuevas) {
    if (cuentas.nuevas >= limiteNuevas || !cabe(est.costo.nueva)) break;
    poner(uid, est.costo.nueva, "nuevas");
  }
  // Solo queda aprendizaje que vence pronto: se adelanta, como en la cola normal
  if (!uids.length && !cola.repaso.length && !cola.nuevas.length) {
    for (const uid of cola.adelantadas) poner(uid, est.costo.aprendiendo, "aprendizaje");
  }
  return { uids, estimado: usado, cuentas, limiteNuevas, sostenibles, hechasHoy, est };
}

// «7 min», «45 s»
export function etiquetaDuracion(ms) {
  if (ms < 60_000) return `${Math.max(1, Math.round(ms / 1000))} s`;
  return `${Math.round(ms / 60_000)} min`;
}

// Reloj de la sesión: «4:07»
export function reloj(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
