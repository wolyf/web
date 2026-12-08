// ============================================================
//  Anki personal: simulaciones del planificador y de las sesiones por tiempo
// ============================================================
//
// No forma parte de `npm test` (tarda ~1 min). Uso:
//
//   node anki/herramientas/simular.mjs [--dias 365] [--semilla 1] [--comparar ruta/a/scheduler.mjs]
//
// 1. Propiedades: 20 000 unidades con calificaciones al azar; revisa cotas, monotonía de los
//    botones, que la vista previa coincida con lo aplicado y que la reproducción sea determinista.
// 2. Alumno sintético: una memoria «verdadera» independiente de SM-2 (estabilidad S en días,
//    P(recordar tras t días) = 0,9^(t/S)) estudia todos los días con el plan por tiempo. Mide la
//    retención real en repasos, el tiempo real de cada sesión contra el elegido, el atraso y si
//    la estimación de tiempos converge a los tiempos verdaderos.
// 3. Contraste: lo mismo sin el límite de nuevas sostenibles (llenar el tiempo con nuevas).
//
// Modelo del alumno (supuesto, solo para probar el planificador):
//   dificultad b ~ U(0, 1); crecimiento por repaso exitoso a R = 0,9: κ = 1,8 + 2,2·(1 − b);
//   éxito con recuperabilidad R: S ← S·(1 + (κ − 1)·min(2, (1 − R)/0,1))  (efecto del espaciado);
//   fallo: S ← max(0,3; 0,3·S); tras aprender: S₀ = 0,5 + 2·(1 − b) días;
//   pasos de (re)aprendizaje: acierta con probabilidad 0,8;
//   éxito: Difícil si R < 0,8 (p = 0,5), Fácil si R > 0,95 y b < 0,3 (p = 0,5), si no Bien.
//   Tiempos: lognormales con medias 45 s (nueva), 20 s (aprendiendo), 22 s (repaso), σ = 0,5,
//   y un 2 % de distracciones de 10 min (la estimación las recorta a 5; --distracciones 0 las quita).

import * as Sbase from "../js/scheduler.mjs";
import * as T from "../js/tiempo.mjs";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, x, i, a) => (x.startsWith("--") ? [...acc, [x.slice(2), a[i + 1] ?? ""]] : acc), []),
);
const DIAS = Number(args.dias ?? 365);
const SEMILLA = Number(args.semilla ?? 1);
const DISTRACCION = Number(args.distracciones ?? 0.02); // probabilidad de una distracción de 10 min por respuesta
const { MIN, DIA } = Sbase;
const T0 = Date.UTC(2026, 11, 9, 12, 0, 0); // mediodía UTC: lejos del corte de las 4:00

function prng(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
const normal = (azar) => Math.sqrt(-2 * Math.log(1 - azar())) * Math.cos(2 * Math.PI * azar());
const lognormal = (azar, media, sigma = 0.5) => media * Math.exp(sigma * normal(azar) - (sigma * sigma) / 2);
const pct = (xs, p) => {
  const a = [...xs].sort((x, y) => x - y);
  return a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : NaN;
};
const media = (xs) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const f0 = (x) => String(Math.round(x));

// ---- 1. Propiedades ----

function propiedades(S) {
  const azar = prng(SEMILLA * 7919);
  const cfg = S.CONFIG;
  let fallas = 0;
  let pasos = 0;
  const fallar = (msg) => {
    if (fallas++ < 5) console.error("  ✗", msg);
  };
  for (let i = 0; i < 20_000; i++) {
    let e = S.estadoNuevo(`p${i}`);
    let t = T0;
    const registro = [];
    for (let k = 0; k < 25; k++) {
      // a veces a tiempo, a veces tarde, a veces antes
      t = Math.max(t + MIN, e.vence + Math.floor((azar() * 3 - 0.5) * (e.fase === "repaso" ? e.intervalo * DIA : 10 * MIN)));
      const g = 1 + Math.floor(azar() ** 0.7 * 4);
      if (e.fase === "repaso" && t > e.vence - cfg.margenAdelanto) {
        const previa = S.vistaPrevia(e, t);
        if (!(previa[0] < previa[1] || previa[0] <= 15 * MIN)) fallar(`Otra vez no es lo más corto: ${previa}`);
        if (!(previa[1] < previa[2] && previa[2] < previa[3]) && previa[3] < cfg.intervaloMax * DIA) fallar(`botones no crecientes: ${previa.map((x) => x / DIA)}`);
        const d = S.siguiente(e, 2, t);
        if (d.intervalo < Math.min(cfg.intervaloMax, e.intervalo + 1)) fallar(`Difícil no avanzó: ${e.intervalo} → ${d.intervalo}`);
      }
      const antes = S.vistaPrevia(e, t)[g - 1];
      const n = S.siguiente(e, g, t);
      if (n.vence - t !== antes && n.vence !== e.vence) fallar(`vista previa ≠ aplicado (${antes} ≠ ${n.vence - t})`);
      if (n.fase === "repaso" && (n.intervalo < 1 || n.intervalo > cfg.intervaloMax)) fallar(`intervalo fuera de cotas: ${n.intervalo}`);
      if (n.fase === "repaso" && n.facilidad < cfg.facilidadMin) fallar(`facilidad bajo el mínimo: ${n.facilidad}`);
      if (n.vence <= t && n.vence !== e.vence) fallar("vence en el pasado");
      registro.push({ u: `p${i}`, t, g });
      e = n;
      pasos++;
    }
    const r = S.reproducir([...registro].reverse()).estados.get(`p${i}`);
    if (JSON.stringify(r) !== JSON.stringify(e)) fallar("la reproducción no es determinista");
  }
  return { pasos, fallas };
}

// ---- 2 y 3. Alumno sintético con sesiones por tiempo ----

function alumno(S, { minutos, sostenible = true, nuevasDisponibles = 3000 }) {
  const azar = prng(SEMILLA * 104729 + minutos);
  const cfg = S.CONFIG;
  const cartas = new Map(); // uid → { b, S, ultimo }
  const uids = [];
  for (let i = 0; i < nuevasDisponibles; i++) {
    const uid = `c${String(i).padStart(5, "0")}`;
    uids.push(uid);
    cartas.set(uid, { b: azar(), S: 0, ultimo: 0 });
  }
  const estados = new Map();
  const eventos = [];
  const verdad = { nueva: 45_000, aprendiendo: 20_000, repaso: 22_000 };
  const diario = [];
  let aciertos = 0;
  let repasosR = 0;
  const retencionPorMes = [];

  for (let dia = 0; dia < DIAS; dia++) {
    let ahora = T0 + dia * DIA;
    const inicio = ahora;
    // Foto y plan (como en la página)
    const colaHoy = S.cola({ unidades: uids, estados, eventos, ahora, cfg });
    const est = T.estimar(eventos, cfg);
    let plan = T.planificar({ cola: colaHoy, eventos, ahora, cfg, minutos, est });
    if (!sostenible) {
      // Contraste: llenar el tiempo con nuevas hasta el tope diario de Anki (20)
      const usado = plan.cuentas.aprendizaje * est.costo.aprendiendo + plan.cuentas.repaso * est.costo.repaso;
      const libres = Math.max(0, Math.floor((minutos * MIN - usado) / est.costo.nueva));
      const nuevas = colaHoy.nuevas.slice(0, libres);
      plan = { ...plan, uids: [...plan.uids.filter((u) => !colaHoy.nuevas.includes(u)), ...nuevas], cuentas: { ...plan.cuentas, nuevas: nuevas.length } };
    }
    const enPlan = new Set(plan.uids);
    const pendientesAntes = colaHoy.repaso.length;
    let respuestas = 0;
    for (let guarda = 0; guarda < 5000; guarda++) {
      const c = S.cola({ unidades: plan.uids, estados, eventos, ahora, cfg });
      const uid = c.orden[0];
      if (!uid) break;
      const e = estados.get(uid) ?? S.estadoNuevo(uid);
      const carta = cartas.get(uid);
      // ¿recuerda?
      let recuerda;
      let R = 1;
      if (e.fase === "repaso") {
        R = 0.9 ** ((ahora - carta.ultimo) / DIA / carta.S);
        recuerda = azar() < R;
        repasosR++;
        if (recuerda) aciertos++;
        const mes = Math.floor(dia / 30);
        retencionPorMes[mes] ??= [0, 0];
        retencionPorMes[mes][0] += recuerda ? 1 : 0;
        retencionPorMes[mes][1]++;
      } else recuerda = e.fase === "nueva" ? azar() < 0.6 : azar() < 0.8;
      let g = 1;
      if (recuerda) {
        g = 3;
        if (e.fase === "repaso" && R < 0.8 && azar() < 0.5) g = 2;
        else if (R > 0.95 && carta.b < 0.3 && azar() < 0.5) g = 4;
      }
      // tiempo que tarda
      const cat = T.categoria(e.fase);
      const d = Math.round(azar() < DISTRACCION ? 10 * MIN : lognormal(azar, verdad[cat]));
      ahora += d;
      const n = S.siguiente(e, g, ahora, cfg);
      // memoria verdadera
      if (e.fase === "repaso") {
        const kappa = 1.8 + 2.2 * (1 - carta.b);
        if (recuerda) carta.S *= 1 + (kappa - 1) * Math.min(2, (1 - R) / 0.1);
        else carta.S = Math.max(0.3, 0.3 * carta.S);
        carta.ultimo = ahora;
      } else if (n.fase === "repaso") {
        if (e.fase === "nueva" || e.fase === "aprendiendo") carta.S = 0.5 + 2 * (1 - carta.b);
        carta.ultimo = ahora;
      }
      eventos.push({ u: uid, t: ahora, g, d, antes: e.fase, despues: n.fase });
      estados.set(uid, n);
      respuestas++;
      // si lo que queda es aprendizaje que vence más tarde, se espera (el reloj de la sesión corre)
      if (!S.cola({ unidades: plan.uids, estados, eventos, ahora, cfg }).orden.length) {
        const proximos = plan.uids.map((u) => estados.get(u)).filter((x) => x && x.fase !== "repaso" && x.vence < inicio + 2 * 3600_000);
        if (!proximos.length) break;
        ahora = Math.max(ahora, Math.min(...proximos.map((x) => x.vence)) - cfg.adelanto);
      }
    }
    const atraso = S.cola({ unidades: uids, estados, eventos, ahora: T0 + dia * DIA + 15 * 3600_000, cfg }).repaso.length; // 3:00, antes del corte
    diario.push({ dia, minutos: (ahora - inicio) / MIN, respuestas, nuevas: plan.cuentas.nuevas ?? 0, plan: enPlan.size, estimado: plan.estimado / MIN, pendientesAntes, atraso, est });
  }
  const ultimoMes = diario.slice(-30);
  const est = diario.at(-1).est;
  const conocidas = [...estados.values()].filter((e) => e.fase === "repaso");
  return {
    minutos,
    sostenible,
    retencion: aciertos / Math.max(1, repasosR),
    retencionPorMes: retencionPorMes.map(([a, n]) => a / n),
    minutosUltimoMes: ultimoMes.map((d) => d.minutos),
    estimadoUltimoMes: ultimoMes.map((d) => d.estimado),
    nuevasPorDia: media(diario.map((d) => d.nuevas)),
    nuevasUltimoMes: media(ultimoMes.map((d) => d.nuevas)),
    aprendidas: conocidas.length,
    atrasoFinal: diario.at(-1).atraso,
    atrasoMax: Math.max(...diario.map((d) => d.atraso)),
    atrasoPorMes: Array.from({ length: Math.ceil(diario.length / 30) }, (_, m) => Math.round(media(diario.slice(m * 30, m * 30 + 30).map((d) => d.atraso)))),
    repasosPorMes: Array.from({ length: Math.ceil(diario.length / 30) }, (_, m) => Math.round(media(diario.slice(m * 30, m * 30 + 30).map((d) => d.pendientesAntes)))),
    est,
    verdad,
    facilidades: conocidas.map((e) => e.facilidad),
    intervalos: conocidas.map((e) => e.intervalo),
  };
}

// ---- Informe ----

async function principal() {
  const S = Sbase;
  console.log(`# Simulación del planificador (${DIAS} días, semilla ${SEMILLA}, distracciones ${100 * DISTRACCION} %)\n`);
  const p = propiedades(S);
  console.log(`## 1. Propiedades\n\n${p.pasos} respuestas al azar en 20 000 unidades: ${p.fallas ? `**${p.fallas} fallas**` : "0 fallas"}.\n`);

  console.log("## 2. Alumno sintético con sesiones por tiempo\n");
  console.log("| T (min) | Minutos reales, último mes: media · p90 | Estimado: media | Nuevas/día (último mes) | Aprendidas | Retención en repasos | Atraso al final |");
  console.log("|---|---|---|---|---|---|---|");
  const resultados = [];
  for (const minutos of T.DURACIONES) {
    const r = alumno(S, { minutos });
    resultados.push(r);
    console.log(`| ${minutos} | ${f1(media(r.minutosUltimoMes))} · ${f1(pct(r.minutosUltimoMes, 0.9))} | ${f1(media(r.estimadoUltimoMes))} | ${f1(r.nuevasUltimoMes)} | ${r.aprendidas} | ${f1(100 * r.retencion)} % | ${r.atrasoFinal} |`);
  }
  const r15 = resultados[1];
  // Lo que la estimación debe recuperar: E[min(d, 5 min)] = 0,98·m + 0,02·5 min
  const esperado = (m) => f1(((1 - DISTRACCION) * m + DISTRACCION * 5 * MIN) / 1000);
  console.log(`\nEstimación de tiempos al final (T = 15), contra E[min(d, 5 min)] del modelo: nueva ${f1(r15.est.ms.nueva / 1000)} s (${esperado(45_000)}), aprendiendo ${f1(r15.est.ms.aprendiendo / 1000)} s (${esperado(20_000)}), repaso ${f1(r15.est.ms.repaso / 1000)} s (${esperado(22_000)}); p(lapso) = ${f1(100 * r15.est.pLapso)} % (real ${f1(100 * (1 - r15.retencion))} %).`);
  console.log(`Repasos vencidos al empezar, media por mes (T = 15): ${r15.repasosPorMes.join(", ")}; sin hacer al terminar: ${r15.atrasoPorMes.join(", ")}.`);
  console.log(`Retención por mes (T = 15): ${r15.retencionPorMes.map((x) => f0(100 * x)).join(", ")} %.`);
  console.log(`Facilidad final (T = 15): p10 ${pct(r15.facilidades, 0.1)}, mediana ${pct(r15.facilidades, 0.5)}, p90 ${pct(r15.facilidades, 0.9)}; en el mínimo (1300): ${f1((100 * r15.facilidades.filter((f) => f <= 1300).length) / r15.facilidades.length)} %.`);
  console.log(`Intervalo final (T = 15): mediana ${pct(r15.intervalos, 0.5)} d, p90 ${pct(r15.intervalos, 0.9)} d.\n`);

  console.log("## 3. Contraste: llenar el tiempo con nuevas (sin n*)\n");
  console.log("| T (min) | Minutos reales, último mes: media · p90 | Nuevas/día (media) | Atraso máximo | Atraso al final |");
  console.log("|---|---|---|---|---|");
  for (const minutos of [15, 30]) {
    const r = alumno(S, { minutos, sostenible: false });
    console.log(`| ${minutos} | ${f1(media(r.minutosUltimoMes))} · ${f1(pct(r.minutosUltimoMes, 0.9))} | ${f1(r.nuevasPorDia)} | ${r.atrasoMax} | ${r.atrasoFinal} |`);
  }

  if (args.comparar) {
    const viejo = await import(new URL(args.comparar, `file://${process.cwd()}/`).href);
    const q = propiedades(viejo);
    console.log(`\n## Comparación con ${args.comparar}\n\nPropiedades: ${q.fallas} fallas en ${q.pasos} respuestas.`);
    const r = alumno(viejo, { minutos: 15 });
    console.log(`T = 15: retención ${f1(100 * r.retencion)} %, minutos reales ${f1(media(r.minutosUltimoMes))}, aprendidas ${r.aprendidas}, facilidad en el mínimo ${f1((100 * r.facilidades.filter((f) => f <= 1300).length) / r.facilidades.length)} %.`);
  }
}

principal();
