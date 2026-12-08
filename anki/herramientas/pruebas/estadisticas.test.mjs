// Pruebas del panel de estadísticas (anki/js/estadisticas.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import * as X from "../../js/estadisticas.mjs";
import * as S from "../../js/scheduler.mjs";
import * as T from "../../js/tiempo.mjs";

const { MIN, HORA, DIA } = S;
const T0 = Date.UTC(2026, 11, 8, 15, 0, 0); // 15:00 UTC, desfase 0: día de estudio de 4:00 a 4:00
const cerca = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

const tarjeta = (id, etiquetas = [], extra = {}) => ({ id, t: 1, tipo: "basico", frente: `F ${id}`, reverso: "R", etiquetas, ...extra });

test("Wilson: valores de referencia y casos extremos", () => {
  assert.equal(X.wilson(0, 0), null);
  const w = X.wilson(9, 10); // p̂ = 0,9, IC 95 % ≈ [0,596; 0,982]
  cerca(w.p, 0.9);
  cerca(w.inf, 0.5958, 1e-4);
  cerca(w.sup, 0.9821, 1e-4);
  const todo = X.wilson(3, 3);
  assert.equal(todo.p, 1);
  assert.ok(todo.sup <= 1 && todo.inf > 0.4 && todo.inf < 0.5);
  assert.equal(X.wilson(0, 4).inf, 0);
});

test("racha: termina hoy o ayer; la mejor se cuenta aparte", () => {
  assert.deepEqual(X.racha(new Set(), 10), { actual: 0, mejor: 0, hoy: false, dias: 0 });
  assert.deepEqual(X.racha(new Set([8, 9, 10]), 10), { actual: 3, mejor: 3, hoy: true, dias: 3 });
  assert.deepEqual(X.racha(new Set([8, 9]), 10), { actual: 2, mejor: 2, hoy: false, dias: 2 }); // sigue viva
  assert.deepEqual(X.racha(new Set([1, 2, 3, 4, 8]), 10), { actual: 0, mejor: 4, hoy: false, dias: 5 });
});

test("sesiones: un hueco de más de 30 min parte la sesión", () => {
  const ev = (u, t, g = 3, d = 10_000, antes = "nueva") => ({ u, t, g, d, antes });
  const s = X.sesiones([ev("a", 0), ev("b", 20 * MIN), ev("a", 49 * MIN, 1, 3_600_000, "repaso"), ev("c", 90 * MIN, 3, null)]);
  assert.equal(s.length, 2);
  assert.equal(s[0].respuestas, 3);
  assert.equal(s[0].unidades, 2);
  assert.equal(s[0].ms, 20_000 + T.AJUSTE.tope); // una respuesta eterna se recorta a 5 min
  assert.equal(s[0].repasos, 1);
  assert.equal(s[0].aciertos, 0);
  assert.equal(s[1].medidas, 0);
});

test("mazo vacío: todo en cero, sin errores", () => {
  const d = X.calcular({ tarjetas: [], repasos: [], ahora: T0 });
  assert.equal(d.totales.unidades, 0);
  assert.equal(d.pendientesHoy.total, 0);
  assert.equal(d.retencion.total, null);
  assert.equal(d.actividad.length, 30);
  assert.equal(d.prevision.length, 14);
  assert.deepEqual(d.dificiles, []);
  assert.deepEqual(d.porEtiqueta, []);
});

test("pocas tarjetas y un repaso: composición, hoy, previsión y etiquetas", () => {
  const tarjetas = [tarjeta("a", ["mat::alg"]), tarjeta("b", ["mat::alg"]), tarjeta("c", ["mat::geo"]), tarjeta("z", [], { b: true }), { id: "k", t: 1, tipo: "cloze", frente: "{{c1::x}} y {{c2::y}}", reverso: "", etiquetas: [] }];
  const repasos = [
    { u: "a", t: T0 - 2 * HORA, g: 3, d: 20_000 }, // nueva → aprendiendo (10 min)
    { u: "a", t: T0 - HORA, g: 3, d: 10_000 }, // gradúa: repaso, 1 día
  ];
  const d = X.calcular({ tarjetas, repasos, ahora: T0, minutos: 10 });
  assert.equal(d.totales.tarjetas, 4); // la borrada no cuenta
  assert.equal(d.totales.unidades, 5); // el cloze tiene dos huecos
  assert.deepEqual(d.composicion, { nueva: 4, aprendiendo: 0, joven: 1, madura: 0 });
  assert.equal(d.deHoy.respuestas, 2);
  assert.equal(d.deHoy.ms, 30_000);
  assert.deepEqual(d.racha, { actual: 1, mejor: 1, hoy: true, dias: 1 });
  assert.equal(d.prevision[1].repaso, 1); // vence mañana
  assert.equal(d.pendientesHoy.nuevas, 4);
  assert.equal(d.retencion.total, null); // los pasos de aprendizaje no cuentan para la retención
  assert.equal(d.tiempos.nueva.n, 1);
  assert.equal(d.tiempos.nueva.media, 20_000);
  // etiquetas con ancestros; las del cloze sin etiqueta van en su propia fila
  assert.deepEqual(d.porEtiqueta.map((f) => [f.etiqueta, f.nivel, f.tarjetas]), [["mat", 0, 3], ["mat::alg", 1, 2], ["mat::geo", 1, 1], ["", 0, 1]]);
  assert.equal(d.porEtiqueta.at(-1).composicion.nueva, 2);
});

test("retención por madurez, botones y difíciles", () => {
  const tarjetas = [tarjeta("a"), tarjeta("b")];
  // a: llega a repaso y luego se repasa: un acierto y un lapso; b: solo «Difícil» en aprendizaje
  const repasos = [
    { u: "a", t: T0 - 5 * DIA, g: 4 }, // gradúa con Fácil (4 días con dispersión)
    { u: "a", t: T0 - DIA, g: 3 }, // repaso joven, acierto
    { u: "a", t: T0 - 10 * MIN, g: 1 }, // aún no vence: «Otra vez» siempre se aplica → lapso
    { u: "b", t: T0 - 5 * MIN, g: 2 },
  ];
  const d = X.calcular({ tarjetas, repasos, ahora: T0 });
  assert.deepEqual([d.retencion.joven.aciertos, d.retencion.joven.n], [1, 2]);
  assert.equal(d.retencion.madura, null);
  assert.deepEqual(d.botones, [1, 1, 1, 1]);
  // f(b) = (0,5 + 1)/(1 + 2) = 0,5 > f(a) = (1 + 1)/(3 + 2) = 0,4
  assert.deepEqual(d.dificiles.map((x) => x.uid), ["b", "a"]);
  assert.equal(d.dificiles[1].lapsos, 1);
});

test("difíciles: ordenadas por la tasa de fallo con corrección de Laplace", () => {
  const tarjetas = [tarjeta("a"), tarjeta("b"), tarjeta("c")];
  const repasos = [
    { u: "a", t: T0 - 3 * HORA, g: 1 },
    { u: "a", t: T0 - 2 * HORA, g: 1 },
    { u: "b", t: T0 - 3 * HORA, g: 2 },
    { u: "c", t: T0 - 3 * HORA, g: 3 },
  ];
  const d = X.calcular({ tarjetas, repasos, ahora: T0 });
  // f(a) = (2 + 1)/(2 + 2) = 0,75; f(b) = (0,5 + 1)/(1 + 2) = 0,5; c no falló
  assert.deepEqual(d.dificiles.map((x) => [x.uid, x.f]), [["a", 0.75], ["b", 0.5]]);
});

test("el filtro de etiqueta limita tarjetas y respuestas", () => {
  const tarjetas = [tarjeta("a", ["x"]), tarjeta("b", ["y"])];
  const repasos = [{ u: "a", t: T0 - HORA, g: 3, d: 5_000 }, { u: "b", t: T0 - HORA + 1, g: 3, d: 7_000 }];
  const d = X.calcular({ tarjetas, repasos, ahora: T0, filtro: "y" });
  assert.equal(d.totales.unidades, 1);
  assert.equal(d.deHoy.respuestas, 1);
  assert.equal(d.deHoy.ms, 7_000);
});

test("actividad: el último día es hoy y lo atrasado cuenta en la previsión de hoy", () => {
  const tarjetas = [tarjeta("a")];
  const repasos = [
    { u: "a", t: T0 - 10 * DIA, g: 3 },
    { u: "a", t: T0 - 10 * DIA + 10 * MIN, g: 3 }, // repaso a 1 día: vencido hace 9 días
  ];
  const d = X.calcular({ tarjetas, repasos, ahora: T0 });
  assert.equal(d.actividad.at(-1).dia, d.hoy);
  assert.equal(d.actividad.at(-11).respuestas, 2);
  assert.equal(d.prevision[0].repaso, 1);
  assert.equal(d.pendientesHoy.repaso, 1);
  assert.equal(d.racha.actual, 0);
});

test("etiquetaTiempo", () => {
  assert.equal(X.etiquetaTiempo(null), "sin medir");
  assert.equal(X.etiquetaTiempo(18_400), "18 s");
  assert.equal(X.etiquetaTiempo(90_000), "1,5 min");
  assert.equal(X.etiquetaTiempo(25 * MIN), "25 min");
  assert.equal(X.etiquetaTiempo(125 * MIN), "2 h 5 min");
});
