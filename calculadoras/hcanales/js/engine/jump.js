/**
 * Hydraulic jump calculations: conjugate depths, energy dissipation,
 * USBR classification, empirical jump lengths, and specific force curves M(y).
 */

import { brent } from "./solvers.js";
import {
  fail,
  sectionFromCode,
  props,
  specificEnergy,
  froude,
  specificForce,
} from "./geometry.js";
import { solveYc } from "./critical.js";

const JUMP_TYPE_NAMES = {
  1: "Ondular",
  2: "Débil",
  3: "Oscilante",
  4: "Estable",
  5: "Fuerte",
};

const USBR_LENGTH_TABLE = [
  [1.0, 2.8],
  [1.7, 4.0],
  [2.5, 4.9],
  [3.5, 5.6],
  [4.5, 6.0],
  [6.0, 6.1],
  [10.0, 6.1],
];

/**
 * Computes USBR hydraulic jump length via piecewise linear interpolation of L / y2 vs F1.
 */
function usbrJumpLength(f1, y2) {
  if (f1 <= USBR_LENGTH_TABLE[0][0]) {
    return USBR_LENGTH_TABLE[0][1] * y2;
  }
  for (let i = 0; i < USBR_LENGTH_TABLE.length - 1; i++) {
    const [fLo, rLo] = USBR_LENGTH_TABLE[i];
    const [fHi, rHi] = USBR_LENGTH_TABLE[i + 1];
    if (f1 <= fHi) {
      const t = (f1 - fLo) / (fHi - fLo);
      return (rLo + t * (rHi - rLo)) * y2;
    }
  }
  return 6.1 * y2;
}

function solveConjugateY2(sec, secType, p1, q, g, y1, yc) {
  if (secType === 1) {
    const f1 = froude(sec, y1, q, g);
    return 0.5 * y1 * (Math.sqrt(1 + 8 * f1 * f1) - 1);
  }

  const mTarget = specificForce(sec, y1, q, g);
  const lo = yc * (1 + 1e-7);

  let hi;
  if (secType === 4) {
    const hiMax = p1 * (1 - 1e-7);
    if (lo >= hiMax) {
      fail(-2);
    }
    const mMax = specificForce(sec, hiMax, q, g);
    if (mMax < mTarget) {
      fail(-2);
    }
    hi = hiMax;
  } else {
    let h = Math.max(yc * 2, y1 * 2);
    let found = false;
    for (let i = 0; i < 64; i++) {
      if (specificForce(sec, h, q, g) >= mTarget) {
        found = true;
        break;
      }
      h *= 2;
    }
    if (!found) {
      fail(-2);
    }
    hi = h;
  }

  if (specificForce(sec, lo, q, g) >= mTarget) {
    return lo;
  }

  return brent(
    (y) => {
      try {
        return specificForce(sec, y, q, g) - mTarget;
      } catch {
        return NaN;
      }
    },
    lo,
    hi,
    1e-11,
    200
  );
}

function solveConjugateY1(sec, secType, q, g, y2, yc) {
  if (secType === 1) {
    const f2 = froude(sec, y2, q, g);
    return 0.5 * y2 * (Math.sqrt(1 + 8 * f2 * f2) - 1);
  }

  const mTarget = specificForce(sec, y2, q, g);
  const hi = yc * (1 - 1e-7);
  if (hi <= 0) {
    fail(-2);
  }
  if (specificForce(sec, hi, q, g) >= mTarget) {
    return hi;
  }

  let lo = 0.5 * yc;
  let found = false;
  for (let i = 0; i < 60; i++) {
    if (specificForce(sec, lo, q, g) >= mTarget) {
      found = true;
      break;
    }
    lo *= 0.5;
  }
  if (!found) {
    fail(-2);
  }

  return brent(
    (y) => {
      try {
        return specificForce(sec, y, q, g) - mTarget;
      } catch {
        return NaN;
      }
    },
    lo,
    hi,
    1e-11,
    200
  );
}

/**
 * Solves a hydraulic jump in any prismatic cross-section.
 */
export function calcJumpRaw(
  {
    secType = 0,
    knownIsY2 = false,
    q = 0,
    yKnown = 0,
    p1 = 0,
    p2 = 0,
    p3 = 0,
  } = {},
  g = 9.81
) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const st = secType | 0;
  const qNum = Number(q);
  const yKnownNum = Number(yKnown);
  const p1Num = Number(p1);
  const p2Num = Number(p2);
  const p3Num = Number(p3);

  if (
    !Number.isFinite(qNum) ||
    qNum <= 0 ||
    !Number.isFinite(yKnownNum) ||
    yKnownNum <= 0
  ) {
    fail(-1);
  }

  const sec = sectionFromCode(st, p1Num, p2Num, p3Num);
  // Validate that yKnown is geometrically valid (e.g. < D for circular).
  props(sec, yKnownNum);

  const yc = solveYc(sec, qNum, g);

  let y1;
  let y2;
  if (!knownIsY2) {
    if (yKnownNum >= yc * (1 - 1e-12)) {
      fail(-4);
    }
    y1 = yKnownNum;
    y2 = solveConjugateY2(sec, st, p1Num, qNum, g, yKnownNum, yc);
  } else {
    if (yKnownNum <= yc * (1 + 1e-12)) {
      fail(-4);
    }
    y2 = yKnownNum;
    y1 = solveConjugateY1(sec, st, qNum, g, yKnownNum, yc);
  }

  const gp1 = props(sec, y1);
  const gp2 = props(sec, y2);
  const A1 = gp1.area;
  const A2 = gp2.area;
  const V1 = qNum / A1;
  const V2 = qNum / A2;
  const F1 = froude(sec, y1, qNum, g);
  const F2 = froude(sec, y2, qNum, g);
  const E1 = specificEnergy(sec, y1, qNum, g);
  const E2 = specificEnergy(sec, y2, qNum, g);
  const M1 = specificForce(sec, y1, qNum, g);
  const M2 = specificForce(sec, y2, qNum, g);

  const dE = E1 - E2;
  const efficiency = E2 / E1;
  const hj = y2 - y1;

  const lSmetana = 6 * hj;
  const lSienchin = 5 * hj;
  const lSafranez = 5.9 * y1 * F1;
  const lUsbr = usbrJumpLength(F1, y2);
  const lPavlovski = 2.5 * (1.9 * y2 - y1);

  let jumpTypeCode;
  if (F1 < 1.7) {
    jumpTypeCode = 1;
  } else if (F1 < 2.5) {
    jumpTypeCode = 2;
  } else if (F1 < 4.5) {
    jumpTypeCode = 3;
  } else if (F1 <= 9.0) {
    jumpTypeCode = 4;
  } else {
    jumpTypeCode = 5;
  }

  return {
    y1,
    y2,
    yc,
    A1,
    A2,
    V1,
    V2,
    F1,
    F2,
    E1,
    E2,
    dE,
    efficiency,
    hj,
    M1,
    M2,
    lSmetana,
    lSienchin,
    lSafranez,
    lUsbr,
    lPavlovski,
    jumpTypeCode,
    jumpTypeName: JUMP_TYPE_NAMES[jumpTypeCode] || "Desconocido",
  };
}

/**
 * Computes the specific force curve M(y) across [yMin, yMax].
 */
export function calcSpecificForceCurveRaw(
  {
    secType = 0,
    q = 0,
    p1 = 0,
    p2 = 0,
    p3 = 0,
    yMin = 0.1,
    yMax = 3.0,
    nPts = 60,
  } = {},
  g = 9.81
) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const st = secType | 0;
  const qNum = Number(q);
  const p1Num = Number(p1);
  const p2Num = Number(p2);
  const p3Num = Number(p3);
  const yMinNum = Number(yMin);
  const yMaxRaw = Number(yMax);
  const nRaw = Number(nPts);

  if (!Number.isFinite(qNum) || qNum <= 0) {
    fail(-1);
  }

  const sec = sectionFromCode(st, p1Num, p2Num, p3Num);

  const count =
    !Number.isFinite(nRaw) || nRaw <= 0
      ? 60
      : Math.min(120, Math.max(10, Math.round(nRaw)));

  if (
    !Number.isFinite(yMinNum) ||
    !Number.isFinite(yMaxRaw) ||
    yMinNum <= 0 ||
    yMaxRaw <= yMinNum
  ) {
    fail(-1);
  }

  const yMaxClamped = st === 4 ? Math.min(yMaxRaw, 0.99 * p1Num) : yMaxRaw;
  if (yMinNum >= yMaxClamped) {
    fail(-1);
  }

  const points = [];
  for (let i = 0; i < count; i++) {
    const yi = yMinNum + ((yMaxClamped - yMinNum) * i) / (count - 1);
    const mi = specificForce(sec, yi, qNum, g);
    points.push({ y: yi, M: mi });
  }

  return { points };
}
