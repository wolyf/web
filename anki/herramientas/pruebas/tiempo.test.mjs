// Pruebas de las sesiones por tiempo (anki/js/tiempo.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../../js/tiempo.mjs";
import * as S from "../../js/scheduler.mjs";
import * as E from "../../js/estudio.mjs";

const { MIN, DIA } = S;
const T0 = Date.UTC(2026, 11, 8, 15, 0, 0);
const cerca = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test("sin historial se usan los valores iniciales", () => {
  const est = T.estimar([]);
  assert.deepEqual(est.ms, { ...T.AJUSTE.tiempos });
  assert.deepEqual(est.n, { nueva: 0, aprendiendo: 0, repaso: 0 });
  cerca(est.extraNueva, T.AJUSTE.extraNueva);
  cerca(est.pLapso, T.AJUSTE.pLapso);
  // C_rep = 15 + 0,1·1,3·15 s; C_nueva = 30 + 1,5·15 s
  cerca(est.costo.repaso, 15_000 + 0.1 * 1.3 * 15_000);
  cerca(est.costo.nueva, 30_000 + 1.5 * 15_000);
});

test("K_bien: con la configuración por omisión una nueva trae 6 repasos en su primer año (días 1, 4, 12, 32, 82, 207)", () => {
  assert.equal(T.repasosPorNueva(), 6);
});

test("la media se contrae hacia el valor inicial y converge a lo medido", () => {
  const eventos = (n, d) => Array.from({ length: n }, (_, i) => ({ u: `x${i}`, t: i, g: 3, antes: "repaso", despues: "repaso", d }));
  // n₀ = 5 con τ = 15 s; 5 respuestas de 5 s → (5·15 + 5·5)/10 = 10 s
  cerca(T.estimar(eventos(5, 5_000)).ms.repaso, 10_000);
  // muchas respuestas: domina lo medido (ventana W = 300)
  cerca(T.estimar(eventos(1000, 5_000)).ms.repaso, (5 * 15_000 + 300 * 5_000) / 305);
});

test("una respuesta eterna (pestaña olvidada) se recorta a 5 min y las sin medir no cuentan", () => {
  const est = T.estimar([
    { u: "a", t: 1, g: 3, antes: "repaso", despues: "repaso", d: 3_600_000 },
    { u: "b", t: 2, g: 3, antes: "repaso", despues: "repaso" },
  ]);
  assert.equal(est.n.repaso, 1);
  cerca(est.ms.repaso, (5 * 15_000 + 5 * MIN) / 6);
});

test("reaprender cuenta como aprendiendo; lapsos y respuestas extra salen del registro", () => {
  const { eventos } = S.reproducir([
    { u: "a", t: T0, g: 3, d: 40_000 },
    { u: "a", t: T0 + 10 * MIN, g: 3, d: 10_000 },
    { u: "a", t: T0 + DIA + 10 * MIN, g: 1, d: 20_000 },
    { u: "a", t: T0 + DIA + 25 * MIN, g: 3, d: 8_000 },
  ]);
  const est = T.estimar(eventos);
  assert.deepEqual(est.n, { nueva: 1, aprendiendo: 2, repaso: 1 });
  cerca(est.extraNueva, (5 * 1.5 + 1) / 6); // 1 aprendiendo por 1 nueva
  cerca(est.pLapso, (5 * 0.1 + 1) / 6); // 1 lapso en 1 repaso
  cerca(est.vistasLapso, (5 * 1.3 + 1) / 6); // 1 reaprendiendo por 1 lapso
});

test("nuevas sostenibles: ν = T / (C_nueva + k·C_rep), creciente con T", () => {
  const est = T.estimar([]);
  const ns = T.DURACIONES.map((m) => T.nuevasPorDia(m, est));
  for (const [i, m] of T.DURACIONES.entries()) cerca(ns[i], (m * MIN) / (est.costo.nueva + est.k * est.costo.repaso));
  assert.deepEqual(ns, [...ns].sort((a, b) => a - b));
  assert.ok(ns[0] >= 1 && ns.at(-1) <= 20, `valores sensatos: ${ns}`);
});

test("reparto entre días: n_j = ⌊ν(j+1)⌋ − ⌊νj⌋ promedia exactamente ν y difiere a lo más en 1", () => {
  const est = T.estimar([]);
  for (const m of T.DURACIONES) {
    const nu = T.nuevasPorDia(m, est);
    const dias = Array.from({ length: 100 }, (_, i) => T.nuevasDelDia(m, est, 20_000 + i));
    assert.equal(dias.reduce((s, x) => s + x, 0), Math.floor(nu * 20_100) - Math.floor(nu * 20_000));
    assert.ok(Math.max(...dias) - Math.min(...dias) <= 1);
  }
  // días de estudio consecutivos
  assert.equal(T.diaDeEstudio(T0 + DIA) - T.diaDeEstudio(T0), 1);
});

test("duraciones: solo 10, 15, 20 o 30; cualquier otra cosa da 15", () => {
  assert.deepEqual(T.DURACIONES, [10, 15, 20, 30]);
  assert.equal(T.duracionValida("20"), 20);
  for (const x of [null, "", 45, 60, 0, "abc"]) assert.equal(T.duracionValida(x), 15);
});

const colaVacia = { aprendizaje: [], repaso: [], nuevas: [], adelantadas: [], orden: [] };

test("plan: aprendizaje siempre, repasos mientras quepan y luego nuevas hasta el límite", () => {
  const est = T.estimar([]);
  const repaso = Array.from({ length: 200 }, (_, i) => `r${String(i).padStart(3, "0")}`);
  const nuevas = Array.from({ length: 20 }, (_, i) => `n${i}`);
  const cola = { ...colaVacia, aprendizaje: ["a1", "a2"], repaso, nuevas };
  for (const minutos of T.DURACIONES) {
    const p = T.planificar({ cola, ahora: T0, minutos, est });
    assert.deepEqual(p.uids.slice(0, 2), ["a1", "a2"]);
    assert.ok(p.estimado <= minutos * MIN, "no pasa del tiempo elegido");
    assert.equal(p.cuentas.nuevas, 0, "con atraso de repasos no entran nuevas");
    assert.deepEqual(p.uids.slice(2), repaso.slice(0, p.cuentas.repaso), "los repasos en el orden de la cola");
  }
  // Sin repasos: entran nuevas hasta n_j
  const p = T.planificar({ cola: { ...colaVacia, nuevas }, ahora: T0, minutos: 15, est });
  assert.equal(p.cuentas.nuevas, T.nuevasDelDia(15, est, T.diaDeEstudio(T0)));
});

test("plan: las nuevas ya vistas hoy descuentan del límite diario", () => {
  const est = T.estimar([]);
  const nstar = T.nuevasDelDia(10, est, T.diaDeEstudio(T0));
  const hoy = Array.from({ length: nstar }, (_, i) => ({ u: `h${i}`, t: T0 - i * MIN, g: 3, antes: "nueva", despues: "aprendiendo" }));
  const p = T.planificar({ cola: { ...colaVacia, nuevas: ["n1", "n2"] }, eventos: hoy, ahora: T0, minutos: 10, est });
  assert.equal(p.uids.length, 0);
  assert.equal(p.hechasHoy, nstar);
});

test("plan: nunca queda vacío por redondeo si hay un repaso pendiente, y adelanta el aprendizaje próximo si no hay otra cosa", () => {
  const lento = { ...T.estimar([]), costo: { repaso: 40 * MIN, nueva: 40 * MIN, aprendiendo: MIN } };
  assert.deepEqual(T.planificar({ cola: { ...colaVacia, repaso: ["r"] }, ahora: T0, minutos: 10, est: lento }).uids, ["r"]);
  assert.deepEqual(T.planificar({ cola: { ...colaVacia, adelantadas: ["x"] }, ahora: T0, minutos: 10 }).uids, ["x"]);
});

test("con un plan, la foto de estudio solo trae esas unidades y sus pasos de aprendizaje siguen en la sesión", () => {
  const tarjetas = ["a", "b", "c"].map((id) => ({ id: `00000000000${id}000000`, tipo: "basico", frente: id, reverso: id, t: 1 }));
  const [a, b] = tarjetas.map((t) => t.id);
  const plan = new Set([a, b]);
  let repasos = [];
  const prep0 = E.prepararEstudio({ tarjetas, repasos, ahora: T0, plan });
  assert.deepEqual(prep0.cola.orden, [a, b]);
  repasos = [{ u: a, t: T0, g: 3, d: 9_000 }];
  // a pasó a aprendizaje (vence en 10 min): primero sale b y luego, adelantada, a
  const prep1 = E.prepararEstudio({ tarjetas, repasos, ahora: T0 + 1000, plan });
  assert.deepEqual(prep1.cola.orden, [b]);
  repasos.push({ u: b, t: T0 + 2000, g: 4 });
  const prep2 = E.prepararEstudio({ tarjetas, repasos, ahora: T0 + 3000, plan });
  assert.deepEqual(prep2.cola.orden, [a]);
  assert.equal(prep2.eventos[0].d, 9_000);
});

test("reloj y etiquetas", () => {
  assert.equal(T.reloj(0), "0:00");
  assert.equal(T.reloj(247_900), "4:07");
  assert.equal(T.etiquetaDuracion(45_000), "45 s");
  assert.equal(T.etiquetaDuracion(7 * MIN + 10_000), "7 min");
});
