/**
 * Uniform flow (Manning) and irregular natural channel solvers for HCanales Web.
 * Pure JS ES module uniform flow (Manning), natural sections, and circular elements.
 */

import { solveYc } from "./critical.js";
import {
  HydraulicError,
  conveyance,
  fail,
  frictionSlope,
  froude,
  manningQ,
  naturalProps,
  props,
  sectionFromCode,
  specificEnergy,
} from "./geometry.js";
import { brent, findBracketAndSolve } from "./solvers.js";

const CIRCULAR_QMAX_YD = 0.93818;

function regimeLabel(code) {
  if (code === 0) return "Crítico";
  return code < 0 ? "Subcrítico" : "Supercrítico";
}

/**
 * Solves for normal depth `y_n` from Manning's equation Q = (1/n) * A * R^(2/3) * sqrt(S).
 */
export function solveYn(sec, q, n, s) {
  if (
    !Number.isFinite(q) ||
    q <= 0 ||
    !Number.isFinite(n) ||
    n <= 0 ||
    !Number.isFinite(s) ||
    s <= 0
  ) {
    fail(-1);
  }
  if (!sec || typeof sec !== "object") {
    fail(-1);
  }

  if (sec.type === "circular") {
    if (!Number.isFinite(sec.d) || sec.d <= 0) {
      fail(-1);
    }
    const yPeak = CIRCULAR_QMAX_YD * sec.d;
    const qMax = manningQ(sec, yPeak, n, s);
    if (q > qMax) {
      fail(-2);
    }
    if (Math.abs(q - qMax) <= 1e-12 * qMax) {
      return yPeak;
    }

    const obj = (y) => {
      try {
        return manningQ(sec, y, n, s) - q;
      } catch {
        return NaN;
      }
    };
    let lo = 1e-7 * sec.d;
    for (let i = 0; i < 8; i++) {
      const flo = obj(lo);
      if (Number.isFinite(flo) && flo <= 0) {
        return brent(obj, lo, yPeak, 1e-11 * Math.min(sec.d, 1), 200);
      }
      lo *= 0.1;
    }
    fail(-2);
  }

  if (sec.type === "trapezoidal" || sec.type === "parabolic") {
    const obj = (y) => {
      try {
        return manningQ(sec, y, n, s) - q;
      } catch {
        return NaN;
      }
    };
    return findBracketAndSolve(obj, 1e-6, 5.0, 1e4, 1e-11);
  }

  fail(-1);
}

function buildUniformOutput(sec, secType, y, q, p1, p2, p3, n, s, g) {
  const gp = props(sec, y);
  const V = q / gp.area;
  const F = froude(sec, y, q, g);
  const E = specificEnergy(sec, y, q, g);

  let yc = 0;
  let Sc = 0;
  if (q > 0) {
    yc = solveYc(sec, q, g);
    Sc = frictionSlope(sec, yc, q, n);
  }

  const regime = Math.abs(F - 1) < 1e-4 ? 0 : F < 1 ? -1 : 1;

  let p1Out;
  let p2Out;
  let p3Out;
  switch (secType) {
    case 1:
      p1Out = p1;
      p2Out = 0;
      p3Out = 0;
      break;
    case 2:
      p1Out = 0;
      p2Out = p2;
      p3Out = p3;
      break;
    case 3:
    case 4:
      p1Out = p1;
      p2Out = 0;
      p3Out = 0;
      break;
    default:
      p1Out = p1;
      p2Out = p2;
      p3Out = p3;
      break;
  }

  return {
    y,
    q,
    p1: p1Out,
    p2: p2Out,
    p3: p3Out,
    n,
    s,
    A: gp.area,
    P: gp.perimeter,
    R: gp.radius,
    T: gp.topWidth,
    Dh: gp.hydDepth,
    V,
    F,
    E,
    yc,
    Sc,
    regime,
    regimeLabel: regimeLabel(regime),
  };
}

/**
 * Module 1A: Prismatic uniform flow.
 * `mode`: 0=yn, 1=Q, 2=b, 3=S, 4=n, 5=D (Circular y/D), 6=Z (symmetric).
 */
export function calcUniformRaw(
  {
    mode = 0,
    secType = 0,
    q = 0,
    y = 0,
    p1 = 0,
    p2 = 0,
    p3 = 0,
    n = 0.015,
    s = 0.001,
  } = {},
  g
) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const m = Number(mode);
  const st = Number(secType);
  if (!Number.isInteger(m) || !Number.isInteger(st)) {
    fail(-1);
  }

  let qVal = Number(q);
  let yVal = Number(y);
  let p1Val = Number(p1);
  let p2Val = Number(p2);
  let p3Val = Number(p3);
  let nVal = Number(n);
  let sVal = Number(s);

  let sec;

  switch (m) {
    case 0: {
      sec = sectionFromCode(st, p1Val, p2Val, p3Val);
      yVal = solveYn(sec, qVal, nVal, sVal);
      break;
    }
    case 1: {
      sec = sectionFromCode(st, p1Val, p2Val, p3Val);
      qVal = manningQ(sec, yVal, nVal, sVal);
      break;
    }
    case 2: {
      if (st !== 0 && st !== 1) {
        fail(-1);
      }
      if (
        !Number.isFinite(qVal) ||
        qVal <= 0 ||
        !Number.isFinite(yVal) ||
        yVal <= 0 ||
        !Number.isFinite(nVal) ||
        nVal <= 0 ||
        !Number.isFinite(sVal) ||
        sVal <= 0
      ) {
        fail(-1);
      }
      let z1;
      let z2;
      if (st === 1) {
        z1 = 0;
        z2 = 0;
      } else {
        if (
          !Number.isFinite(p2Val) ||
          !Number.isFinite(p3Val) ||
          p2Val < 0 ||
          p3Val < 0
        ) {
          fail(-1);
        }
        z1 = p2Val;
        z2 = p3Val;
      }
      if (z1 + z2 > 0) {
        let q0;
        try {
          q0 = manningQ(
            { type: "trapezoidal", b: 0, z1, z2 },
            yVal,
            nVal,
            sVal
          );
        } catch {
          q0 = NaN;
        }
        if (Number.isFinite(q0)) {
          if (q0 > qVal) {
            fail(-2);
          }
          if (Math.abs(q0 - qVal) <= 1e-12 * qVal) {
            return buildUniformOutput(
              { type: "trapezoidal", b: 0, z1, z2 },
              st,
              yVal,
              qVal,
              0,
              z1,
              z2,
              nVal,
              sVal,
              g
            );
          }
        }
      }
      const obj = (b) => {
        try {
          return (
            manningQ({ type: "trapezoidal", b, z1, z2 }, yVal, nVal, sVal) -
            qVal
          );
        } catch {
          return NaN;
        }
      };
      const bSol = findBracketAndSolve(obj, 1e-8, 5.0, 1e5, 1e-11);
      p1Val = bSol;
      p2Val = z1;
      p3Val = z2;
      sec = { type: "trapezoidal", b: bSol, z1, z2 };
      break;
    }
    case 3: {
      if (!Number.isFinite(qVal) || qVal <= 0) {
        fail(-1);
      }
      sec = sectionFromCode(st, p1Val, p2Val, p3Val);
      sVal = frictionSlope(sec, yVal, qVal, nVal);
      break;
    }
    case 4: {
      if (
        !Number.isFinite(qVal) ||
        qVal <= 0 ||
        !Number.isFinite(sVal) ||
        sVal <= 0
      ) {
        fail(-1);
      }
      sec = sectionFromCode(st, p1Val, p2Val, p3Val);
      const kUnit = conveyance(sec, yVal, 1.0);
      nVal = (kUnit * Math.sqrt(sVal)) / qVal;
      if (!Number.isFinite(nVal) || nVal <= 0) {
        fail(-2);
      }
      break;
    }
    case 5: {
      if (st !== 4) {
        fail(-1);
      }
      const yd = yVal;
      if (
        !Number.isFinite(qVal) ||
        qVal <= 0 ||
        !Number.isFinite(yd) ||
        yd <= 0 ||
        yd >= 1 ||
        !Number.isFinite(nVal) ||
        nVal <= 0 ||
        !Number.isFinite(sVal) ||
        sVal <= 0
      ) {
        fail(-1);
      }
      const kUnitD1 = conveyance({ type: "circular", d: 1.0 }, yd, 1.0);
      const dSol = Math.pow((qVal * nVal) / Math.sqrt(sVal) / kUnitD1, 3 / 8);
      if (!Number.isFinite(dSol) || dSol <= 0) {
        fail(-2);
      }
      p1Val = dSol;
      p2Val = 0;
      p3Val = 0;
      yVal = yd * dSol;
      sec = { type: "circular", d: dSol };
      break;
    }
    case 6: {
      if (st !== 0 && st !== 2) {
        fail(-1);
      }
      if (
        !Number.isFinite(qVal) ||
        qVal <= 0 ||
        !Number.isFinite(yVal) ||
        yVal <= 0 ||
        !Number.isFinite(nVal) ||
        nVal <= 0 ||
        !Number.isFinite(sVal) ||
        sVal <= 0
      ) {
        fail(-1);
      }
      let b;
      if (st === 2) {
        b = 0;
      } else {
        if (!Number.isFinite(p1Val) || p1Val < 0) {
          fail(-1);
        }
        b = p1Val;
      }
      if (b > 0) {
        let q0;
        try {
          q0 = manningQ(
            { type: "trapezoidal", b, z1: 0, z2: 0 },
            yVal,
            nVal,
            sVal
          );
        } catch {
          q0 = NaN;
        }
        if (Number.isFinite(q0)) {
          if (q0 > qVal) {
            fail(-2);
          }
          if (Math.abs(q0 - qVal) <= 1e-12 * qVal) {
            return buildUniformOutput(
              { type: "trapezoidal", b, z1: 0, z2: 0 },
              st,
              yVal,
              qVal,
              b,
              0,
              0,
              nVal,
              sVal,
              g
            );
          }
        }
      }
      const obj = (z) => {
        try {
          return (
            manningQ({ type: "trapezoidal", b, z1: z, z2: z }, yVal, nVal, sVal) -
            qVal
          );
        } catch {
          return NaN;
        }
      };
      const zSol = findBracketAndSolve(obj, 1e-8, 10.0, 1e4, 1e-11);
      p1Val = b;
      p2Val = zSol;
      p3Val = zSol;
      sec = { type: "trapezoidal", b, z1: zSol, z2: zSol };
      break;
    }
    default:
      fail(-1);
  }

  return buildUniformOutput(
    sec,
    st,
    yVal,
    qVal,
    p1Val,
    p2Val,
    p3Val,
    nVal,
    sVal,
    g
  );
}

/**
 * Module 1B: Irregular natural channel section (Horton-Einstein or sum of conveyances).
 */
export function calcNaturalSectionRaw(
  {
    mode = 0,
    compositeMode = 0,
    qOrWse = 0,
    s = 0.001,
    nGlobal = 0.03,
    points = [],
  } = {},
  g
) {
  const m = Number(mode);
  const cm = Number(compositeMode);
  if (
    !Array.isArray(points) ||
    points.length < 3 ||
    (m !== 0 && m !== 1) ||
    (cm !== 0 && cm !== 1) ||
    !Number.isFinite(g) ||
    g <= 0
  ) {
    fail(-1);
  }

  const nPts = points.length;
  const qOrWseVal = Number(qOrWse);
  const sVal = Number(s);
  const nGlobalVal = Number(nGlobal);

  if (
    !Number.isFinite(qOrWseVal) ||
    !Number.isFinite(sVal) ||
    sVal < 0
  ) {
    fail(-1);
  }

  const xs = new Array(nPts);
  const zs = new Array(nPts);
  const segNs = new Array(nPts - 1);

  let zMin = Infinity;
  let zMax = -Infinity;

  for (let i = 0; i < nPts; i++) {
    const pt = points[i] || {};
    const xi = Number(pt.x);
    const zi = Number(pt.z);
    const ni =
      pt.n !== undefined && pt.n !== null && pt.n !== "" ? Number(pt.n) : 0;

    if (!Number.isFinite(xi) || !Number.isFinite(zi)) {
      fail(-1);
    }
    if (i > 0 && xi <= xs[i - 1]) {
      fail(-1);
    }
    if (zi < zMin) {
      zMin = zi;
    }
    if (zi > zMax) {
      zMax = zi;
    }
    xs[i] = xi;
    zs[i] = zi;

    if (i + 1 < nPts) {
      let nEff;
      if (Number.isFinite(ni) && ni > 0) {
        nEff = ni;
      } else if (Number.isFinite(nGlobalVal) && nGlobalVal > 0) {
        nEff = nGlobalVal;
      } else {
        fail(-1);
      }
      segNs[i] = nEff;
    }
  }

  let wse;
  let q;
  let np;

  if (m === 0) {
    wse = qOrWseVal;
    np = naturalProps(xs, zs, segNs, wse, cm);
    q = np.conveyanceK * Math.sqrt(sVal);
  } else {
    const qTarget = qOrWseVal;
    if (qTarget <= 0 || sVal <= 0) {
      fail(-1);
    }
    const sSqrt = Math.sqrt(sVal);
    const obj = (w) => {
      try {
        return naturalProps(xs, zs, segNs, w, cm).conveyanceK * sSqrt - qTarget;
      } catch {
        return NaN;
      }
    };
    const lo = zMin + 1e-5;
    const hi = zMax + 50.0;
    let wseSol;
    try {
      wseSol = brent(obj, lo, hi, 1e-10, 200);
    } catch (err) {
      if (!(err instanceof HydraulicError)) {
        throw err;
      }
      wseSol = findBracketAndSolve(obj, zMin + 1e-8, hi, zMax + 5000.0, 1e-10);
    }
    wse = wseSol;
    q = qTarget;
    np = naturalProps(xs, zs, segNs, wseSol, cm);
  }

  let ycDepth = 0;
  if (q > 0) {
    const critObj = (w) => {
      try {
        const p = naturalProps(xs, zs, segNs, w, cm);
        return (q * q * p.topWidth) / (g * p.area * p.area * p.area) - 1;
      } catch {
        return NaN;
      }
    };
    let wseC = NaN;
    try {
      wseC = brent(critObj, zMin + 1e-5, zMax + 50.0, 1e-10, 200);
    } catch (err) {
      if (!(err instanceof HydraulicError)) {
        throw err;
      }
      try {
        wseC = findBracketAndSolve(
          critObj,
          zMin + 1e-8,
          zMax + 50.0,
          zMax + 5000.0,
          1e-10
        );
      } catch (err2) {
        if (!(err2 instanceof HydraulicError)) {
          throw err2;
        }
        wseC = NaN;
      }
    }
    ycDepth = Number.isFinite(wseC) ? wseC - zMin : NaN;
  }

  const A = np.area;
  const P = np.perimeter;
  const T = np.topWidth;
  const R = A / P;
  const Dh = A / T;
  const V = q / A;
  const F = V / Math.sqrt(g * Dh);
  const E = np.yMax + (V * V) / (2 * g);
  const regime = Math.abs(F - 1) < 1e-4 ? 0 : F < 1 ? -1 : 1;

  return {
    wse,
    yMax: np.yMax,
    q,
    A,
    P,
    R,
    T,
    Dh,
    V,
    F,
    E,
    nEq: np.nEq,
    K: np.conveyanceK,
    ycDepth,
    regime,
    regimeLabel: regimeLabel(regime),
  };
}

/**
 * Normalized circular hydraulic elements (Q/Qfull, V/Vfull, A/Afull, R/Rfull)
 * across `nPts` linearly spaced filling ratios y/D in [0.02, 0.995].
 */
export function calcCircularElementsRaw(nPts = 60) {
  const n = nPts <= 0 ? 60 : Math.max(10, Math.min(100, nPts | 0));
  const sec = { type: "circular", d: 1.0 };
  const aFull = Math.PI / 4;
  const rFull = 0.25;
  const vFull = Math.pow(rFull, 2 / 3);
  const qFull = aFull * vFull;

  const ydMin = 0.02;
  const ydMax = 0.995;

  const points = [];
  for (let i = 0; i < n; i++) {
    const yd = ydMin + ((ydMax - ydMin) * i) / (n - 1);
    const gp = props(sec, yd);
    const rPow = Math.pow(gp.radius, 2 / 3);
    points.push({
      yd,
      qRatio: (gp.area * rPow) / qFull,
      vRatio: rPow / vFull,
      aRatio: gp.area / aFull,
      rRatio: gp.radius / rFull,
    });
  }

  return { points };
}
