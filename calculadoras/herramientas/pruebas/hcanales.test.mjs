// Pruebas de Hidráulica de canales (HCanales): npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HCanalesEngine } from "../../hcanales/js/engine/index.js";

const RAIZ_PROYECTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const RAIZ_HCANALES = path.join(RAIZ_PROYECTO, "hcanales");
const RAIZ_SITIO = path.resolve(RAIZ_PROYECTO, "..");

function near(actual, expected, tol = 1e-8, label = "value") {
  assert.ok(Number.isFinite(actual), `${label}: se esperaba número finito, se obtuvo ${actual}`);
  const diff = Math.abs(actual - expected);
  assert.ok(diff <= tol, `${label}: esperado ${expected} ± ${tol}, obtenido ${actual} (diff=${diff})`);
}

function relNear(actual, expected, relTol = 1e-4, label = "value") {
  assert.ok(Number.isFinite(actual), `${label}: se esperaba número finito, se obtuvo ${actual}`);
  const denom = Math.max(Math.abs(expected), 1e-12);
  const rel = Math.abs(actual - expected) / denom;
  assert.ok(rel <= relTol, `${label}: esperado ${expected} (relTol=${relTol}), obtenido ${actual} (rel=${(rel * 100).toFixed(4)}%)`);
}

// ---- Pruebas numéricas del motor hidráulico ----

const engine = new HCanalesEngine();
engine.setGravity(9.81);

test("01. Flujo uniforme trapezoidal yn y residuo de Manning < 1e-8", () => {
  const r = engine.calcUniform({
    mode: 0,
    secType: 0,
    q: 10,
    p1: 3,
    p2: 1.5,
    p3: 1.5,
    n: 0.015,
    s: 0.001,
  });
  const A = (3 + 1.5 * r.y) * r.y;
  const P = 3 + 2 * r.y * Math.sqrt(1 + 1.5 * 1.5);
  const R = A / P;
  const qCheck = (1 / 0.015) * A * Math.pow(R, 2 / 3) * Math.sqrt(0.001);
  near(qCheck, 10, 1e-8, "Manning Q residual");
  near(r.A, A, 1e-10, "Area");
  near(r.P, P, 1e-10, "Wetted perimeter");
  assert.ok(r.F > 0 && r.F < 1, "Pendiente suave debe ser subcrítica");
});

test("02. Flujo uniforme inverso: caudal Q (trapezoidal)", () => {
  const fwd = engine.calcUniform({ mode: 0, secType: 0, q: 10, p1: 3, p2: 1.5, p3: 1.5, n: 0.015, s: 0.001 });
  const r = engine.calcUniform({ mode: 1, secType: 0, y: fwd.y, p1: 3, p2: 1.5, p3: 1.5, n: 0.015, s: 0.001 });
  near(r.q, 10, 1e-8, "Recovered Q");
});

test("03. Flujo uniforme inverso: ancho de solera b (trapezoidal)", () => {
  const fwd = engine.calcUniform({ mode: 0, secType: 0, q: 10, p1: 3, p2: 1.5, p3: 1.5, n: 0.015, s: 0.001 });
  const r = engine.calcUniform({ mode: 2, secType: 0, q: 10, y: fwd.y, p2: 1.5, p3: 1.5, n: 0.015, s: 0.001 });
  near(r.p1, 3, 1e-8, "Recovered b");
});

test("04. Flujo uniforme inverso: pendiente S, rugosidad n y talud Z (trapezoidal)", () => {
  const fwd = engine.calcUniform({ mode: 0, secType: 0, q: 10, p1: 3, p2: 1.5, p3: 1.5, n: 0.015, s: 0.001 });
  const rS = engine.calcUniform({ mode: 3, secType: 0, q: 10, y: fwd.y, p1: 3, p2: 1.5, p3: 1.5, n: 0.015 });
  near(rS.s, 0.001, 1e-10, "Recovered S");

  const rN = engine.calcUniform({ mode: 4, secType: 0, q: 10, y: fwd.y, p1: 3, p2: 1.5, p3: 1.5, s: 0.001 });
  near(rN.n, 0.015, 1e-10, "Recovered n");

  const rZ = engine.calcUniform({ mode: 6, secType: 0, q: 10, y: fwd.y, p1: 3, n: 0.015, s: 0.001 });
  near(rZ.p2, 1.5, 1e-8, "Recovered Z1");
  near(rZ.p3, 1.5, 1e-8, "Recovered Z2");
});

test("05. Flujo uniforme inverso: diámetro circular D (y/D = 0.5)", () => {
  const D = 1.2;
  const rQ = engine.calcUniform({ mode: 1, secType: 4, y: 0.6, p1: D, n: 0.013, s: 0.002 });
  const rD = engine.calcUniform({ mode: 5, secType: 4, q: rQ.q, y: 0.5, n: 0.013, s: 0.002 });
  near(rD.p1, D, 1e-9, "Recovered Circular D");
  near(rD.y, 0.6, 1e-9, "Recovered Circular y");
});

test("06. Circular a medio tubo (D=1.2, y=0.6): A, P exactos y error -2 si Q > Qmax", () => {
  const D = 1.2;
  const r = engine.calcUniform({ mode: 1, secType: 4, y: 0.6, p1: D, n: 0.013, s: 0.002 });
  near(r.A, (Math.PI * D * D) / 8, 1e-12, "Half-full Area");
  near(r.P, (Math.PI * D) / 2, 1e-12, "Half-full Perimeter");
  near(r.T, D, 1e-12, "Half-full Top Width");

  assert.throws(
    () => engine.calcUniform({ mode: 0, secType: 4, q: 100.0, p1: D, n: 0.013, s: 0.002 }),
    (err) => err.code === -2,
  );
});

test("07. Sección parabólica: tirante normal y geometría exacta", () => {
  const k = 2.0;
  const r = engine.calcUniform({ mode: 0, secType: 3, q: 5.0, p1: k, n: 0.014, s: 0.001 });
  near(r.A, (2 / 3) * k * Math.pow(r.y, 1.5), 1e-10, "Parabolic Area");
  near(r.T, k * Math.sqrt(r.y), 1e-10, "Parabolic Top Width");
  const qCheck = (1 / 0.014) * r.A * Math.pow(r.R, 2 / 3) * Math.sqrt(0.001);
  near(qCheck, 5.0, 1e-8, "Parabolic Manning Q");
});

test("08. Cauce natural: ida y vuelta con Horton-Einstein y conductividades", () => {
  const points = [
    { x: 0, z: 4.0, n: 0.045 },
    { x: 4, z: 1.5, n: 0.030 },
    { x: 8, z: 0.5, n: 0.025 },
    { x: 12, z: 1.5, n: 0.030 },
    { x: 16, z: 4.0, n: 0.045 },
  ];
  const rHE = engine.calcNaturalSection({ mode: 0, compositeMode: 0, qOrWse: 2.5, s: 0.001, nGlobal: 0.03, points });
  assert.ok(rHE.q > 0 && rHE.A > 0 && rHE.nEq > 0.024 && rHE.nEq < 0.046);
  const rHEInv = engine.calcNaturalSection({ mode: 1, compositeMode: 0, qOrWse: rHE.q, s: 0.001, nGlobal: 0.03, points });
  near(rHEInv.wse, 2.5, 1e-8, "Horton-Einstein WSE roundtrip");

  const rK = engine.calcNaturalSection({ mode: 0, compositeMode: 1, qOrWse: 2.5, s: 0.001, nGlobal: 0.03, points });
  const rKInv = engine.calcNaturalSection({ mode: 1, compositeMode: 1, qOrWse: rK.q, s: 0.001, nGlobal: 0.03, points });
  near(rKInv.wse, 2.5, 1e-8, "Conveyance-sum WSE roundtrip");
});

test("09. Flujo crítico rectangular exacto y tirantes alternos", () => {
  const g = engine.getGravity();
  const q = 12.0;
  const b = 3.0;
  const ycExact = Math.cbrt((q * q) / (g * b * b));

  const r0 = engine.calcCritical({ secType: 1, q, p1: b, n: 0.015 });
  near(r0.yc, ycExact, 1e-10, "Rectangular yc");
  near(r0.Emin, 1.5 * ycExact, 1e-10, "Rectangular Emin = 1.5*yc");
  assert.equal(r0.curve.length, 60);

  const eTarget = r0.Emin + 0.65;
  const r1 = engine.calcCritical({ secType: 1, q, p1: b, n: 0.015, eTarget });
  assert.ok(r1.ySup < r1.yc && r1.ySub > r1.yc, "ySup < yc < ySub");
  const eSup = r1.ySup + Math.pow(q / (b * r1.ySup), 2) / (2 * g);
  const eSub = r1.ySub + Math.pow(q / (b * r1.ySub), 2) / (2 * g);
  near(eSup, eTarget, 1e-8, "E(ySup) == ETarget");
  near(eSub, eTarget, 1e-8, "E(ySub) == ETarget");
});

test("10. Secciones óptimas: SMEH, SMI, Intermedia, Circular Qmax y Vmax", () => {
  const z = 1.25;
  const factor = Math.sqrt(1 + z * z) - z;

  const smeh = engine.calcOptimal({ optMode: 0, secType: 0, q: 12, z, n: 0.015, s: 0.0008 });
  near(smeh.bOrD / smeh.y, 2 * factor, 1e-10, "SMEH b/y");
  near(smeh.R, 0.5 * smeh.y, 1e-10, "SMEH R = y/2");

  const smi = engine.calcOptimal({ optMode: 1, secType: 0, q: 12, z, n: 0.015, s: 0.0008 });
  near(smi.bOrD / smi.y, 4 * factor, 1e-10, "SMI b/y");

  const inter = engine.calcOptimal({ optMode: 2, secType: 0, q: 12, z, n: 0.015, s: 0.0008 });
  near(inter.bOrD / inter.y, 3 * factor, 1e-10, "Intermedia b/y");

  const cQmax = engine.calcOptimal({ optMode: 3, secType: 4, q: 1.5, n: 0.013, s: 0.002 });
  near(cQmax.y / cQmax.bOrD, 0.93818, 1e-4, "Circular Qmax y/D ~ 0.9382");

  const cVmax = engine.calcOptimal({ optMode: 4, secType: 4, q: 1.5, n: 0.013, s: 0.002 });
  near(cVmax.y / cVmax.bOrD, 0.8128, 1e-4, "Circular Vmax y/D ~ 0.8128");
});

test("11. Resalto hidráulico rectangular: Belanger exacto y solución inversa y2", () => {
  const q = 12.0;
  const b = 3.0;
  const y1 = 0.45;
  const r = engine.calcJump({ secType: 1, knownIsY2: false, q, yKnown: y1, p1: b });
  const belangerY2 = 0.5 * y1 * (Math.sqrt(1 + 8 * r.F1 * r.F1) - 1);
  near(r.y2, belangerY2, 1e-10, "Belanger exact y2");
  near(r.M1, r.M2, 1e-9, "Rectangular M1 == M2");
  assert.ok(r.dE > 0 && r.efficiency > 0 && r.efficiency < 1);

  const rev = engine.calcJump({ secType: 1, knownIsY2: true, q, yKnown: r.y2, p1: b });
  near(rev.y1, y1, 1e-8, "Reverse y2 -> y1");

  assert.throws(
    () => engine.calcJump({ secType: 1, knownIsY2: false, q, yKnown: 3.0, p1: b }),
    (err) => err.code === -4,
  );
});

test("12. Resalto hidráulico: conservación de momentum en trapezoidal, triangular, parabólica y circular", () => {
  const trap = engine.calcJump({ secType: 0, knownIsY2: false, q: 15, yKnown: 0.4, p1: 2.5, p2: 1.5, p3: 1.5 });
  near(trap.M1, trap.M2, 1e-7, "Trapezoidal M1 == M2");

  const tri = engine.calcJump({ secType: 2, knownIsY2: false, q: 4, yKnown: 0.35, p2: 1.5, p3: 1.5 });
  near(tri.M1, tri.M2, 1e-7, "Triangular M1 == M2");

  const para = engine.calcJump({ secType: 3, knownIsY2: false, q: 5, yKnown: 0.3, p1: 3.0 });
  near(para.M1, para.M2, 1e-7, "Parabolic M1 == M2");

  const circ = engine.calcJump({ secType: 4, knownIsY2: false, q: 2, yKnown: 0.3, p1: 2.0 });
  near(circ.M1, circ.M2, 1e-7, "Circular M1 == M2");

  const trapRev = engine.calcJump({ secType: 0, knownIsY2: true, q: 15, yKnown: trap.y2, p1: 2.5, p2: 1.5, p3: 1.5 });
  near(trapRev.y1, 0.4, 1e-7, "Trapezoidal reverse y1");
});

test("13. Curvas de remanso trapezoidal M1: Directo, Simpson, Tramos fijos y Bakhmeteff", () => {
  const base = {
    secType: 0,
    q: 15,
    p1: 4,
    p2: 1.5,
    p3: 1.5,
    n: 0.015,
    s0: 0.0005,
    y1: 2.8,
    y2OrL: 2.0,
    nSteps: 60,
    direction: 0,
  };

  const m0 = engine.calcBackwater({ ...base, method: 0 });
  const m2 = engine.calcBackwater({ ...base, method: 2 });
  const m4 = engine.calcBackwater({ ...base, method: 4 });
  const m1 = engine.calcBackwater({ ...base, method: 1, y2OrL: m0.totalLength });

  assert.equal(m0.profileName, "M1");
  relNear(m2.totalLength, m0.totalLength, 0.005, "Simpson vs Direct Step (<0.5%)");
  relNear(m4.totalLength, m0.totalLength, 0.03, "Bakhmeteff vs Direct Step (<3%)");

  const yEndFixed = m1.rows[m1.rows.length - 1].y;
  near(yEndFixed, 2.0, 0.01, "Fixed Step recovers y2=2.0");
  const m0Check = engine.calcBackwater({ ...base, method: 0, y2OrL: yEndFixed });
  relNear(m1.totalLength, m0Check.totalLength, 0.005, "Fixed Step vs Direct Step (<0.5%)");
});

test("14. Curvas de remanso rectangular M1 (Directo vs Bresse) y perfiles S2/H2/A2", () => {
  const rectBase = {
    secType: 1,
    q: 20,
    p1: 12,
    n: 0.015,
    s0: 0.0005,
    y1: 2.2,
    y2OrL: 1.8,
    nSteps: 50,
    direction: 0,
  };
  const rDirect = engine.calcBackwater({ ...rectBase, method: 0 });
  const rBresse = engine.calcBackwater({ ...rectBase, method: 3 });
  assert.equal(rDirect.profileName, "M1");
  assert.ok(rBresse.totalLength > 0);
  relNear(rBresse.totalLength, rDirect.totalLength, 0.12, "Bresse vs Direct Step");

  const rS2 = engine.calcBackwater({ method: 0, secType: 1, q: 10, p1: 3, n: 0.013, s0: 0.02, y1: 0.9, y2OrL: 0.62, nSteps: 20 });
  assert.equal(rS2.profileName, "S2");

  const rH2 = engine.calcBackwater({ method: 0, secType: 1, q: 8, p1: 4, n: 0.014, s0: 0.0, y1: 0.9, y2OrL: 1.4, nSteps: 20 });
  assert.equal(rH2.profileName, "H2");

  const rA2 = engine.calcBackwater({ method: 0, secType: 1, q: 8, p1: 4, n: 0.014, s0: -0.001, y1: 0.9, y2OrL: 1.4, nSteps: 20 });
  assert.equal(rA2.profileName, "A2");
});

test("15. Orificio libre, sumergido y cálculo inverso de carga H", () => {
  const g = engine.getGravity();
  const free = engine.calcOrifice({ subMode: 0, solveFor: 0, area: 0.05, h1: 2.5, cd: 0.61, cv: 0.98 });
  near(free.q, 0.61 * 0.05 * Math.sqrt(2 * g * 2.5), 1e-10, "Orifice free Q");

  const sub = engine.calcOrifice({ subMode: 1, solveFor: 0, area: 0.05, h1: 3.5, h2: 1.0, cd: 0.61, cv: 0.98 });
  near(sub.q, free.q, 1e-10, "Orifice submerged Q (h1-h2 = 2.5)");

  const invH = engine.calcOrifice({ subMode: 0, solveFor: 1, q: free.q, area: 0.05, cd: 0.61, cv: 0.98 });
  near(invH.hEff, 2.5, 1e-10, "Orifice inverse head");
});

test("16. Compuerta plana: detección libre vs ahogada y abertura inversa", () => {
  const free = engine.calcGate({ solveFor: 0, b: 2.0, a: 0.4, y1: 3.0, yTail: 0.8, ccOrCd: 0.61 });
  assert.equal(free.isSubmerged, false);

  const inv = engine.calcGate({ solveFor: 1, q: free.q, b: 2.0, y1: 3.0, yTail: 0.8, ccOrCd: 0.61 });
  near(inv.a, 0.4, 1e-8, "Gate inverse opening a");

  const sub = engine.calcGate({ solveFor: 0, b: 2.0, a: 0.4, y1: 3.0, yTail: free.y2Conj + 0.5, ccOrCd: 0.61 });
  assert.equal(sub.isSubmerged, true);
  assert.ok(sub.q > 0 && sub.q < free.q, "Submerged Q < Free Q");
});

test("17. Vertederos Francis, Thomson 90°, Cipolletti y Parshall 1 ft", () => {
  const g = engine.getGravity();
  const francis = engine.calcWeir({ weirType: 0, solveFor: 0, lOrIdx: 2.0, h: 0.5, pCrest: 0, cdOrC: 1.84 });
  near(francis.q, 1.84 * 2.0 * Math.pow(0.5, 1.5), 1e-10, "Francis Q");

  const thomson = engine.calcWeir({ weirType: 2, solveFor: 0, thetaDeg: 90, h: 0.4, cdOrC: 0.585 });
  near(thomson.q, (8 / 15) * 0.585 * Math.sqrt(2 * g) * Math.pow(0.4, 2.5), 1e-10, "Thomson 90 Q");

  const cip = engine.calcWeir({ weirType: 3, solveFor: 0, lOrIdx: 1.5, h: 0.4, pCrest: 0, cdOrC: 1.86 });
  near(cip.q, 1.86 * 1.5 * Math.pow(0.4, 1.5), 1e-10, "Cipolletti Q");

  const parshall = engine.calcWeir({ weirType: 5, solveFor: 0, lOrIdx: 5, h: 0.4, yTail: 0.30 });
  near(parshall.q, 0.6909 * Math.pow(0.4, 1.522), 1e-10, "Parshall 1 ft Q");
  assert.equal(parshall.isSubmerged, true);
});

test("18. Vertedero lateral: balance de masa (qChannel_end == q2)", () => {
  const r = engine.calcLateralWeir({
    secType: 1,
    q1: 6.0,
    q2: 4.0,
    p1: 3.0,
    n: 0.014,
    s0: 0.0005,
    pCrest: 0.8,
    cd: 0.45,
    nSteps: 30,
  });
  assert.ok(r.length > 0 && r.rows.length === 31);
  near(r.rows[0].qChannel, 6.0, 1e-9, "Upstream channel Q == q1");
  near(r.rows[r.rows.length - 1].qChannel, 4.0, 1e-9, "Downstream channel Q == q2");
  near(r.rows[r.rows.length - 1].qSpilledCum, 2.0, 1e-9, "Cumulative spilled Q == q1 - q2");
});

test("19. Transición alabeada: longitud geométrica y balance de energía", () => {
  const bRect = 2.0;
  const bTrap = 3.0;
  const zTrap = 1.5;
  const yTrap = 1.4;
  const angleDeg = 12.5;
  const r = engine.calcTransition({
    transType: 0,
    q: 8.0,
    bRect,
    yRect: 1.5,
    bTrap,
    zTrap,
    yTrap,
    angleDeg,
    kLoss: 0.1,
    nManning: 0.014,
    nSteps: 20,
    zBedStart: 100.0,
  });
  const tTrap = bTrap + 2 * zTrap * yTrap;
  const expectedL = Math.abs(tTrap - bRect) / (2 * Math.tan((angleDeg * Math.PI) / 180));
  near(r.length, expectedL, 1e-10, "Warped transition L");
  assert.equal(r.rows.length, 21);
  near(r.rows[0].tHalf, 0.5 * tTrap, 1e-10, "Start half top width");
  near(r.rows[20].tHalf, 0.5 * bRect, 1e-10, "End half top width");
  assert.ok(r.hfTotal > 0, "Positive transition head loss");
});

test("20. Pérdidas por fricción (Manning/Darcy-Weisbach) e infiltración", () => {
  const fric = engine.calcLosses({
    lossType: 0,
    q: 5.0,
    secType: 1,
    p1: 2.5,
    y: 1.2,
    n: 0.014,
    lengthM: 100,
    kLocal: 0.5,
    tempC: 20,
    epsMm: 0.3,
  });
  near(fric.hfTotal, fric.hfManning + fric.hfLocal, 1e-10, "hfTotal == hfManning + hfLocal");
  assert.ok(fric.hfDw > 0 && fric.Re > 1e5 && fric.fDw > 0);

  const seep = engine.calcLosses({
    lossType: 1,
    q: 5.0,
    secType: 0,
    p1: 2.5,
    p2: 1.5,
    p3: 1.5,
    y: 1.2,
    lengthKm: 2.0,
    soilIdx: 2,
  });
  assert.ok(seep.qMoritz > 0 && seep.qEtcheverry > 0 && seep.qDavisWilson > 0 && seep.qKostiakov > 0);
  near(
    seep.qAvg,
    0.25 * (seep.qMoritz + seep.qEtcheverry + seep.qDavisWilson + seep.qKostiakov),
    1e-10,
    "Seepage average of 4 formulas",
  );
});

test("21. Cambio de gravedad (9.81 vs 9.80665) se propaga al tirante crítico", () => {
  const r981 = engine.calcCritical({ secType: 1, q: 12, p1: 3, n: 0.015 });
  engine.setGravity(9.80665);
  assert.equal(engine.getGravity(), 9.80665);
  const r980 = engine.calcCritical({ secType: 1, q: 12, p1: 3, n: 0.015 });
  const expectedRatio = Math.cbrt(9.81 / 9.80665);
  near(r980.yc / r981.yc, expectedRatio, 1e-10, "yc ratio under gravity change");
  engine.setGravity(9.81);
});

test("22. Curva de fuerza específica M(y): mínimo cerca de yc y conjugados M(y1)==M(y2)", () => {
  const jRect = engine.calcJump({ secType: 1, knownIsY2: false, q: 12, yKnown: 0.45, p1: 3 });
  const cRect = engine.calcSpecificForceCurve({ secType: 1, q: 12, p1: 3, yMin: jRect.y1, yMax: jRect.y2, nPts: 120 });
  assert.equal(cRect.points.length, 120);
  near(cRect.points[0].M, jRect.M1, 1e-10, "Rect curve M(y1) == calcJump M1");
  near(cRect.points[cRect.points.length - 1].M, jRect.M2, 1e-10, "Rect curve M(y2) == calcJump M2");
  near(cRect.points[0].M, cRect.points[cRect.points.length - 1].M, 1e-9, "Rect M(y1) == M(y2)");

  const minRect = cRect.points.reduce((best, pt) => (pt.M < best.M ? pt : best), cRect.points[0]);
  near(minRect.y, jRect.yc, 0.03, "Rect M(y) minimum near yc");

  const jTrap = engine.calcJump({ secType: 0, knownIsY2: false, q: 15, yKnown: 0.4, p1: 2.5, p2: 1.5, p3: 1.5 });
  const cTrap = engine.calcSpecificForceCurve({ secType: 0, q: 15, p1: 2.5, p2: 1.5, p3: 1.5, yMin: jTrap.y1, yMax: jTrap.y2, nPts: 120 });
  assert.equal(cTrap.points.length, 120);
  near(cTrap.points[0].M, jTrap.M1, 1e-10, "Trap curve M(y1) == calcJump M1");
  near(cTrap.points[cTrap.points.length - 1].M, jTrap.M2, 1e-10, "Trap curve M(y2) == calcJump M2");

  const minTrap = cTrap.points.reduce((best, pt) => (pt.M < best.M ? pt : best), cTrap.points[0]);
  near(minTrap.y, jTrap.yc, 0.03, "Trap M(y) minimum near yc");
});

test("23. Elementos hidráulicos circulares (nPts=60): picos de Q/Qfull y V/Vfull", () => {
  const res = engine.calcCircularElements(60);
  assert.equal(res.points.length, 60);
  near(res.points[0].yd, 0.02, 1e-12, "Start yd = 0.02");
  near(res.points[59].yd, 0.995, 1e-12, "End yd = 0.995");

  const peakQ = res.points.reduce((best, pt) => (pt.qRatio > best.qRatio ? pt : best), res.points[0]);
  const peakV = res.points.reduce((best, pt) => (pt.vRatio > best.vRatio ? pt : best), res.points[0]);

  assert.ok(peakQ.qRatio > 1.07, `Expected peak qRatio > 1.07, got ${peakQ.qRatio}`);
  near(peakQ.yd, 0.938, 0.02, "Peak Q/Qfull near yd ~ 0.938");

  assert.ok(peakV.vRatio > 1.135, `Expected peak vRatio > 1.135, got ${peakV.vRatio}`);
  near(peakV.yd, 0.813, 0.02, "Peak V/Vfull near yd ~ 0.813");

  assert.ok(res.points[59].aRatio > 0.99 && res.points[59].aRatio < 1.0);
});

// ---- Pruebas de integración con el sitio ----

test("ningún archivo en calculadoras/hcanales/, calculadoras/index.html o calculadoras/CLAUDE.md contiene el guion largo (U+2014)", () => {
  const raya = "\u2014";
  const archivos = [
    path.join(RAIZ_PROYECTO, "index.html"),
    path.join(RAIZ_PROYECTO, "CLAUDE.md"),
  ];
  const recorrer = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const ruta = path.join(dir, e.name);
      if (e.isDirectory()) recorrer(ruta);
      else if (/\.(html|css|mjs|js|json|md)$/.test(e.name)) archivos.push(ruta);
    }
  };
  recorrer(RAIZ_HCANALES);
  assert.ok(archivos.length >= 20);
  for (const ruta of archivos) {
    assert.ok(!fs.readFileSync(ruta, "utf8").includes(raya), `${path.relative(RAIZ_SITIO, ruta)} contiene un guion largo`);
  }
});

test("calculadoras/hcanales/index.html usa los recursos compartidos del sitio y no tiene vendor propio", () => {
  const html = fs.readFileSync(path.join(RAIZ_HCANALES, "index.html"), "utf8");
  assert.match(html, /href="\.\.\/\.\.\/js\/vendor\/katex\/katex\.min\.css"/);
  assert.match(html, /src="\.\.\/\.\.\/js\/vendor\/katex\/katex\.min\.js"/);
  assert.match(html, /src="\.\.\/\.\.\/js\/darwin\.js"/);
  assert.match(html, /href="\.\.\/\.\.\/index\.html"/);
  assert.match(html, /href="\.\.\/index\.html"/);
  assert.equal(fs.existsSync(path.join(RAIZ_HCANALES, "vendor")), false);
});

test("calculadoras/index.html enlaza tanto a caudal.html como a hcanales/", () => {
  const html = fs.readFileSync(path.join(RAIZ_PROYECTO, "index.html"), "utf8");
  assert.match(html, /href="caudal\.html"/);
  assert.match(html, /href="hcanales\/"/);
});

test("calculadoras apunta a calculadoras/ en proyectos.json y no existe entrada independiente hcanales", () => {
  const registro = JSON.parse(fs.readFileSync(path.join(RAIZ_SITIO, "proyectos.json"), "utf8"));
  const proyecto = registro.proyectos?.calculadoras;
  assert.ok(proyecto, "Falta «calculadoras» en proyectos.json");
  assert.equal(proyecto.inicio, "calculadoras/");
  assert.equal(proyecto.area, "ingenieria");
  assert.notEqual(proyecto.privado, true);
  assert.notEqual(proyecto.oculto, true);
  assert.deepEqual(proyecto.carpetas, ["calculadoras"]);
  assert.equal(registro.proyectos?.hcanales, undefined);
});
