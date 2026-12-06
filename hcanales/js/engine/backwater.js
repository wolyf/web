/**
 * Gradually varied flow (GVF / backwater curves) with 5 numerical & analytical methods:
 * 0 = Direct Step, 1 = Standard Step, 2 = Numerical Integration (Simpson),
 * 3 = Bresse Analytical, 4 = Bakhmeteff Varied-Flow Function.
 */

import {
  brent,
  findBracketAndSolve,
  simpson,
  gaussLegendre16,
} from "./solvers.js";
import {
  fail,
  sectionFromCode,
  props,
  conveyance,
  frictionSlope,
  specificEnergy,
  froude,
} from "./geometry.js";
import { solveYc } from "./critical.js";
import { solveYn } from "./uniform.js";

const PROFILE_SLOPE_PREFIX = {
  1: "M",
  2: "S",
  3: "C",
  4: "H",
  5: "A",
};

/**
 * Classifies GVF profile into standard numeric code (11..53):
 * - Tens digit: 1=Mild (M), 2=Steep (S), 3=Critical (C), 4=Horizontal (H), 5=Adverse (A).
 * - Units digit: zone 1, 2, or 3.
 */
function classifyProfile(s0, yn, yc, y1) {
  let slopeClass;
  if (s0 < -1e-12) {
    slopeClass = 5;
  } else if (Math.abs(s0) <= 1e-12) {
    slopeClass = 4;
  } else if (Math.abs(yn - yc) <= yc * 1e-6) {
    slopeClass = 3;
  } else if (yn > yc) {
    slopeClass = 1;
  } else {
    slopeClass = 2;
  }

  let zone;
  if (slopeClass === 1) {
    zone = y1 > yn ? 1 : y1 > yc ? 2 : 3;
  } else if (slopeClass === 2) {
    zone = y1 > yc ? 1 : y1 > yn ? 2 : 3;
  } else if (slopeClass === 3) {
    zone = y1 > yc ? 1 : 3;
  } else if (slopeClass === 4 || slopeClass === 5) {
    zone = y1 > yc ? 2 : 3;
  } else {
    zone = 1;
  }

  return slopeClass * 10 + zone;
}

function decodeProfileName(code) {
  const rounded = Math.round(code);
  const slope = Math.floor(rounded / 10);
  const zone = rounded % 10;
  const prefix = PROFILE_SLOPE_PREFIX[slope];
  return prefix ? `${prefix}${zone}` : "Desconocido";
}

function checkDepthBounds(sec, y1, y2, yc, yn, s0) {
  if (!Number.isFinite(y2) || y2 <= 0) {
    fail(-1);
  }
  props(sec, y2);

  if (
    (y1 - yc) * (y2 - yc) < 0 ||
    Math.abs(y1 - yc) <= 1e-11 * yc ||
    Math.abs(y2 - yc) <= 1e-11 * yc
  ) {
    fail(-4);
  }

  if (s0 > 0 && Number.isFinite(yn)) {
    if (
      (y1 - yn) * (y2 - yn) < 0 ||
      Math.abs(y1 - yn) <= 1e-11 * yn ||
      Math.abs(y2 - yn) <= 1e-11 * yn
    ) {
      fail(-4);
    }
  }
}

function makeRow(sec, q, g, s0, x, y) {
  const gp = props(sec, y);
  const A = gp.area;
  const V = q / A;
  const F = froude(sec, y, q, g);
  const E = specificEnergy(sec, y, q, g);
  const zBed = -s0 * x;
  const zWse = zBed + y;
  const zEgl = zBed + E;
  return { x, y, zBed, zWse, zEgl, A, V, F, E };
}

/**
 * Bresse analytical varied-flow function:
 * Phi(u) = (1/6)*ln((u^2+u+1)/(u-1)^2) - (1/sqrt(3))*atan(sqrt(3)/(2u+1)).
 */
function bressePhi(u) {
  const s3 = Math.sqrt(3);
  const denom = (u - 1) * (u - 1);
  const term1 = (1 / 6) * Math.log((u * u + u + 1) / denom);
  const term2 = (1 / s3) * Math.atan(s3 / (2 * u + 1));
  return term1 - term2;
}

/**
 * Evaluates g(t) = 1/(1 - t^n) - 1/(n*(1 - t)) with removable singularity handled at t = 1.
 */
function bakhmeteffRegularIntegrand(t, n) {
  const h = t - 1;
  if (Math.abs(h) < 1e-5) {
    const c0 = (n - 1) / (2 * n);
    const c1 = -(n * n - 1) / (12 * n);
    return c0 + c1 * h;
  }
  return 1 / (1 - Math.pow(t, n)) - 1 / (n * (1 - t));
}

/**
 * Computes Bakhmeteff varied-flow function F(u, N) = int_0^u dt/(1 - t^N) (Cauchy PV for u > 1)
 * using singularity extraction + composite 16-point Gauss-Legendre quadrature.
 */
function bakhmeteffF(u, n) {
  const integrand = (t) => bakhmeteffRegularIntegrand(t, n);
  let integral = 0;
  if (u <= 2) {
    const panels = 4;
    const step = u / panels;
    for (let i = 0; i < panels; i++) {
      const a = i * step;
      const b = (i + 1) * step;
      integral += gaussLegendre16(integrand, a, b);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const a = 0.5 * i;
      const b = 0.5 * (i + 1);
      integral += gaussLegendre16(integrand, a, b);
    }
    const panels = 6;
    const step = (u - 2) / panels;
    for (let i = 0; i < panels; i++) {
      const a = 2 + i * step;
      const b = i + 1 === panels ? u : 2 + (i + 1) * step;
      integral += gaussLegendre16(integrand, a, b);
    }
  }

  return integral - (1 / n) * Math.log(Math.abs(1 - u));
}

function solveStandardStep(
  sec,
  secType,
  p1,
  q,
  g,
  n,
  s0,
  yCurr,
  yc,
  dxStep,
  isSubcritical
) {
  const eCurr = specificEnergy(sec, yCurr, q, g);
  const sfCurr = frictionSlope(sec, yCurr, q, n);
  const rhs = eCurr + s0 * dxStep - 0.5 * dxStep * sfCurr;

  const residual = (y) => {
    try {
      const e = specificEnergy(sec, y, q, g);
      const sf = frictionSlope(sec, y, q, n);
      return e + 0.5 * dxStep * sf - rhs;
    } catch {
      return NaN;
    }
  };

  if (isSubcritical) {
    const lo = yc * (1 + 1e-6);
    const fLo = residual(lo);
    if (!Number.isFinite(fLo)) {
      fail(-2);
    }

    let hi;
    if (secType === 4) {
      const h = p1 * (1 - 1e-6);
      if (lo >= h) {
        fail(-2);
      }
      hi = h;
    } else {
      let h = Math.max(yCurr, yc) * 1.5 + 0.5;
      let found = false;
      for (let i = 0; i < 60; i++) {
        const fh = residual(h);
        if (Number.isFinite(fh) && fLo * fh <= 0) {
          found = true;
          break;
        }
        h *= 2;
      }
      if (!found) {
        const hiMax = 1e6 * Math.max(yc, 1);
        return findBracketAndSolve(
          residual,
          lo,
          Math.max(yCurr, lo * 1.1),
          hiMax,
          1e-10
        );
      }
      hi = h;
    }

    const fHi = residual(hi);
    if (Number.isFinite(fHi) && fLo * fHi <= 0) {
      return brent(residual, lo, hi, 1e-10, 200);
    }
    return findBracketAndSolve(
      residual,
      lo,
      Math.min(Math.max(yCurr, lo * 1.05), hi),
      hi,
      1e-10
    );
  }

  const hi = yc * (1 - 1e-6);
  if (hi <= 0) {
    fail(-2);
  }
  const fHi = residual(hi);
  if (!Number.isFinite(fHi)) {
    fail(-2);
  }

  let lo = Math.min(0.5 * yCurr, 0.9 * hi);
  let found = false;
  for (let i = 0; i < 60; i++) {
    const fl = residual(lo);
    if (Number.isFinite(fl) && fl * fHi <= 0) {
      found = true;
      break;
    }
    lo *= 0.5;
  }
  if (!found) {
    fail(-2);
  }
  return brent(residual, lo, hi, 1e-10, 200);
}

/**
 * Computes a gradually varied flow (backwater) profile using one of 5 methods (0..4).
 */
export function calcBackwaterRaw(
  {
    method = 0,
    secType = 0,
    q = 0,
    p1 = 0,
    p2 = 0,
    p3 = 0,
    n = 0.015,
    s0 = 0.001,
    y1 = 0,
    y2OrL = 0,
    nSteps = 40,
    direction = 0,
  } = {},
  g = 9.81
) {
  const meth = method | 0;
  const st = secType | 0;
  if (!Number.isFinite(g) || g <= 0 || meth < 0 || meth > 4) {
    fail(-1);
  }

  const qNum = Number(q);
  const p1Num = Number(p1);
  const p2Num = Number(p2);
  const p3Num = Number(p3);
  const nNum = Number(n);
  const s0Num = Number(s0);
  const y1Num = Number(y1);
  const y2OrLNum = Number(y2OrL);
  const nStepsRaw = Number(nSteps);
  const dirNum = Number(direction);

  if (
    !Number.isFinite(qNum) ||
    qNum <= 0 ||
    !Number.isFinite(nNum) ||
    nNum <= 0 ||
    !Number.isFinite(s0Num) ||
    !Number.isFinite(y1Num) ||
    y1Num <= 0 ||
    !Number.isFinite(y2OrLNum)
  ) {
    fail(-1);
  }

  const steps =
    !Number.isFinite(nStepsRaw) || nStepsRaw <= 0
      ? 50
      : Math.min(1500, Math.max(2, Math.round(nStepsRaw)));

  const sec = sectionFromCode(st, p1Num, p2Num, p3Num);
  props(sec, y1Num);

  const yc = solveYc(sec, qNum, g);
  const sc = frictionSlope(sec, yc, qNum, nNum);
  const yn = s0Num > 0 ? solveYn(sec, qNum, nNum, s0Num) : Infinity;

  const profileCode = classifyProfile(s0Num, yn, yc, y1Num);
  const rows = [];
  let bakhN = 0;
  let bakhM = 0;
  let xEnd = 0;

  if (meth === 0) {
    // Direct Step
    const y2 = y2OrLNum;
    checkDepthBounds(sec, y1Num, y2, yc, yn, s0Num);
    const dy = (y2 - y1Num) / steps;
    let x = 0;
    rows.push(makeRow(sec, qNum, g, s0Num, x, y1Num));

    let eCurr = specificEnergy(sec, y1Num, qNum, g);
    let sfCurr = frictionSlope(sec, y1Num, qNum, nNum);
    for (let i = 0; i < steps; i++) {
      const yNext = i + 1 === steps ? y2 : y1Num + (i + 1) * dy;
      const eNext = specificEnergy(sec, yNext, qNum, g);
      const sfNext = frictionSlope(sec, yNext, qNum, nNum);
      const denom = s0Num - 0.5 * (sfCurr + sfNext);
      if (Math.abs(denom) < 1e-15) {
        fail(-2);
      }
      const dx = (eNext - eCurr) / denom;
      if (!Number.isFinite(dx)) {
        fail(-2);
      }
      x += dx;
      rows.push(makeRow(sec, qNum, g, s0Num, x, yNext));
      eCurr = eNext;
      sfCurr = sfNext;
    }
    xEnd = x;
  } else if (meth === 1) {
    // Standard Step (Fixed Reach Length L)
    if (y2OrLNum === 0) {
      fail(-1);
    }
    if (Math.abs(y1Num - yc) <= 1e-11 * yc) {
      fail(-4);
    }
    const isSubcritical = y1Num > yc;
    let dirSign;
    if (dirNum > 0.5) {
      dirSign = 1;
    } else if (dirNum < -0.5) {
      dirSign = -1;
    } else {
      dirSign = isSubcritical ? -1 : 1;
    }
    const dxStep =
      Math.abs(dirNum) <= 0.5 && y2OrLNum < 0
        ? y2OrLNum / steps
        : dirSign * (Math.abs(y2OrLNum) / steps);

    let x = 0;
    let yCurr = y1Num;
    rows.push(makeRow(sec, qNum, g, s0Num, x, yCurr));

    for (let i = 0; i < steps; i++) {
      const yNext = solveStandardStep(
        sec,
        st,
        p1Num,
        qNum,
        g,
        nNum,
        s0Num,
        yCurr,
        yc,
        dxStep,
        isSubcritical
      );
      x += dxStep;
      rows.push(makeRow(sec, qNum, g, s0Num, x, yNext));
      yCurr = yNext;
    }
    xEnd = x;
  } else if (meth === 2) {
    // Numerical Integration (Composite Simpson on dx/dy = (1 - F^2)/(S0 - Sf))
    const y2 = y2OrLNum;
    checkDepthBounds(sec, y1Num, y2, yc, yn, s0Num);
    const dy = (y2 - y1Num) / steps;
    let x = 0;
    rows.push(makeRow(sec, qNum, g, s0Num, x, y1Num));

    const integrand = (y) => {
      try {
        const f = froude(sec, y, qNum, g);
        const sf = frictionSlope(sec, y, qNum, nNum);
        const denom = s0Num - sf;
        if (Math.abs(denom) < 1e-15) {
          return NaN;
        }
        return (1 - f * f) / denom;
      } catch {
        return NaN;
      }
    };

    for (let i = 0; i < steps; i++) {
      const yA = y1Num + i * dy;
      const yB = i + 1 === steps ? y2 : y1Num + (i + 1) * dy;
      const dx = simpson(integrand, yA, yB, 6);
      if (!Number.isFinite(dx)) {
        fail(-2);
      }
      x += dx;
      rows.push(makeRow(sec, qNum, g, s0Num, x, yB));
    }
    xEnd = x;
  } else if (meth === 3) {
    // Bresse Analytical Method (Rectangular section, S0 > 0)
    if (st !== 1 || s0Num <= 0 || !Number.isFinite(yn)) {
      fail(-1);
    }
    const y2 = y2OrLNum;
    checkDepthBounds(sec, y1Num, y2, yc, yn, s0Num);

    const kBresse = Math.pow(yc / yn, 3);
    const u1 = y1Num / yn;
    const phi1 = bressePhi(u1);
    const dy = (y2 - y1Num) / steps;

    rows.push(makeRow(sec, qNum, g, s0Num, 0, y1Num));
    for (let i = 1; i <= steps; i++) {
      const y = i === steps ? y2 : y1Num + i * dy;
      const u = y / yn;
      const x =
        (yn / s0Num) * (u - u1 - (1 - kBresse) * (bressePhi(u) - phi1));
      if (!Number.isFinite(x)) {
        fail(-2);
      }
      rows.push(makeRow(sec, qNum, g, s0Num, x, y));
      xEnd = x;
    }
  } else if (meth === 4) {
    // Bakhmeteff Varied-Flow Function Method (S0 > 0, numerical hydraulic exponents N, M)
    if (s0Num <= 0 || !Number.isFinite(yn)) {
      fail(-1);
    }
    const y2 = y2OrLNum;
    checkDepthBounds(sec, y1Num, y2, yc, yn, s0Num);

    const yMid = Math.sqrt(y1Num * y2);
    let h = 1e-4 * yMid;
    if (st === 4) {
      h = Math.min(h, 0.25 * (p1Num - yMid));
    }
    if (h <= 0) {
      fail(-3);
    }

    const kp = conveyance(sec, yMid + h, nNum);
    const km = conveyance(sec, yMid - h, nNum);
    const gpP = props(sec, yMid + h);
    const gpM = props(sec, yMid - h);
    const z2P = Math.pow(gpP.area, 3) / gpP.topWidth;
    const z2M = Math.pow(gpM.area, 3) / gpM.topWidth;
    const dLnY = Math.log(yMid + h) - Math.log(yMid - h);

    bakhN = (2 * (Math.log(kp) - Math.log(km))) / dLnY;
    bakhM = (Math.log(z2P) - Math.log(z2M)) / dLnY;

    const nMinusMPlus1 = bakhN - bakhM + 1;
    if (
      !Number.isFinite(bakhN) ||
      !Number.isFinite(bakhM) ||
      bakhN <= 0.5 ||
      bakhM <= 0.5 ||
      nMinusMPlus1 <= 0.1
    ) {
      fail(-2);
    }

    const jExp = bakhN / nMinusMPlus1;
    const u1 = y1Num / yn;
    const v1 = Math.pow(u1, nMinusMPlus1);
    const fu1 = bakhmeteffF(u1, bakhN);
    const fv1 = bakhmeteffF(v1, jExp);
    const cCrit = Math.pow(yc / yn, bakhM) * (jExp / bakhN);

    const dy = (y2 - y1Num) / steps;
    rows.push(makeRow(sec, qNum, g, s0Num, 0, y1Num));
    for (let i = 1; i <= steps; i++) {
      const y = i === steps ? y2 : y1Num + i * dy;
      const u = y / yn;
      const v = Math.pow(u, nMinusMPlus1);
      const fu = bakhmeteffF(u, bakhN);
      const fv = bakhmeteffF(v, jExp);
      const x =
        (yn / s0Num) * (u - u1 - (fu - fu1) + cCrit * (fv - fv1));
      if (!Number.isFinite(x)) {
        fail(-2);
      }
      rows.push(makeRow(sec, qNum, g, s0Num, x, y));
      xEnd = x;
    }
  } else {
    fail(-1);
  }

  return {
    yn,
    yc,
    sc,
    profileCode,
    profileName: decodeProfileName(profileCode),
    totalLength: Math.abs(xEnd),
    bakhN,
    bakhM,
    rows,
  };
}
