/**
 * Critical flow depth and specific energy curve calculations for HCanales Web.
 * Pure JS ES module critical flow, specific energy curve, and alternate depths.
 */

import {
  HydraulicError,
  fail,
  frictionSlope,
  froude,
  props,
  sectionFromCode,
  specificEnergy,
} from "./geometry.js";
import { brent, findBracketAndSolve } from "./solvers.js";

/**
 * Solves for the critical flow depth `y_c` where Fr = 1 (Q^2 * T / (g * A^3) = 1).
 */
export function solveYc(sec, q, g) {
  if (!Number.isFinite(q) || q <= 0 || !Number.isFinite(g) || g <= 0) {
    fail(-1);
  }
  if (!sec || typeof sec !== "object") {
    fail(-1);
  }

  if (sec.type === "trapezoidal" && sec.z1 === 0 && sec.z2 === 0) {
    if (!Number.isFinite(sec.b) || sec.b <= 0) {
      fail(-1);
    }
    return Math.cbrt((q * q) / (g * sec.b * sec.b));
  }

  if (sec.type === "trapezoidal" && sec.b === 0) {
    if (
      !Number.isFinite(sec.z1) ||
      !Number.isFinite(sec.z2) ||
      sec.z1 < 0 ||
      sec.z2 < 0 ||
      sec.z1 + sec.z2 <= 0
    ) {
      fail(-1);
    }
    const zm = 0.5 * (sec.z1 + sec.z2);
    return Math.pow((2 * q * q) / (g * zm * zm), 0.2);
  }

  if (sec.type === "circular") {
    if (!Number.isFinite(sec.d) || sec.d <= 0) {
      fail(-1);
    }
    const obj = (y) => {
      try {
        return froude(sec, y, q, g) - 1;
      } catch {
        return NaN;
      }
    };
    const lo = 1e-7 * sec.d;
    const hi = 0.9999 * sec.d;
    const tol = 1e-11 * Math.min(sec.d, 1);
    try {
      return brent(obj, lo, hi, tol, 200);
    } catch (err) {
      if (!(err instanceof HydraulicError)) {
        throw err;
      }
    }
    const hi2 = (1 - 1e-8) * sec.d;
    return brent(obj, lo, hi2, tol, 200);
  }

  if (sec.type === "trapezoidal" || sec.type === "parabolic") {
    const obj = (y) => {
      try {
        return froude(sec, y, q, g) - 1;
      } catch {
        return NaN;
      }
    };
    return findBracketAndSolve(obj, 1e-7, 5.0, 1e5, 1e-11);
  }

  fail(-1);
}

/**
 * Module 2: Critical flow, specific energy curve, and alternate depths.
 */
export function calcCriticalRaw(
  {
    secType = 0,
    q = 0,
    p1 = 0,
    p2 = 0,
    p3 = 0,
    n = 0.015,
    eTarget = NaN,
  } = {},
  g
) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const st = Number(secType);
  if (!Number.isInteger(st)) {
    fail(-1);
  }
  const qVal = Number(q);
  const p1Val = Number(p1);
  const p2Val = Number(p2);
  const p3Val = Number(p3);
  const nVal = Number(n);
  const eTargetVal =
    eTarget === undefined || eTarget === null || eTarget === ""
      ? NaN
      : Number(eTarget);

  if (!Number.isFinite(qVal) || qVal <= 0 || !Number.isFinite(nVal) || nVal <= 0) {
    fail(-1);
  }

  const sec = sectionFromCode(st, p1Val, p2Val, p3Val);
  const yc = solveYc(sec, qVal, g);
  const gp = props(sec, yc);
  const Vc = qVal / gp.area;
  const Emin = specificEnergy(sec, yc, qVal, g);
  const Sc = frictionSlope(sec, yc, qVal, nVal);

  let yAltSup = NaN;
  let yAltSub = NaN;

  if (Number.isFinite(eTargetVal) && eTargetVal > Emin + 1e-12) {
    const obj = (y) => {
      try {
        return specificEnergy(sec, y, qVal, g) - eTargetVal;
      } catch {
        return NaN;
      }
    };

    let lo =
      sec.type === "circular"
        ? Math.min(1e-7 * sec.d, 0.5 * yc)
        : Math.min(1e-6 * yc, 1e-6);
    for (let i = 0; i < 12; i++) {
      const fLo = obj(lo);
      if (Number.isFinite(fLo) && fLo >= 0) {
        try {
          yAltSup = brent(obj, lo, yc, 1e-11, 200);
        } catch {
          yAltSup = NaN;
        }
        break;
      }
      lo *= 0.1;
    }

    if (sec.type === "circular") {
      const dMax = (1 - 1e-7) * sec.d;
      if (yc < dMax) {
        try {
          const eMax = specificEnergy(sec, dMax, qVal, g);
          if (eMax >= eTargetVal) {
            yAltSub = brent(obj, yc, dMax, 1e-11 * Math.min(sec.d, 1), 200);
          }
        } catch {
          yAltSub = NaN;
        }
      }
    } else {
      try {
        yAltSub = findBracketAndSolve(obj, yc, eTargetVal + 1, 1e6, 1e-11);
      } catch {
        yAltSub = NaN;
      }
    }
  }

  const N_PTS = 60;
  const yMax =
    sec.type === "circular" ? Math.min(3.2 * yc, 0.98 * sec.d) : 3.2 * yc;
  const yMin = 0.25 * yc < yMax ? 0.25 * yc : 0.25 * yMax;

  const curve = [];
  for (let i = 0; i < N_PTS; i++) {
    const yi = yMin + ((yMax - yMin) * i) / (N_PTS - 1);
    let ei;
    try {
      ei = specificEnergy(sec, yi, qVal, g);
    } catch {
      ei = NaN;
    }
    curve.push({ y: yi, E: ei });
  }

  return {
    yc,
    Ac: gp.area,
    Pc: gp.perimeter,
    Rc: gp.radius,
    Tc: gp.topWidth,
    Vc,
    Emin,
    Sc,
    ySup: yAltSup,
    ySub: yAltSub,
    yAltSup,
    yAltSub,
    curve,
  };
}
