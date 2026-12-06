/**
 * Optimal hydraulic cross-section design (SMEH, SMI, Intermedia, Circular Qmax/Vmax) for HCanales Web.
 * Pure JS ES module optimal hydraulic sections (SMEH, SMI, Intermedia, Circular).
 */

import { solveYc } from "./critical.js";
import { conveyance, fail, froude, props, specificEnergy } from "./geometry.js";

const CIRCULAR_QMAX_YD = 0.93818;
const CIRCULAR_VMAX_YD = 0.8128;

/**
 * Module 3: Optimal hydraulic sections.
 * `optMode`:
 *   0: SMEH (b/y = 2*(sqrt(1+Z^2) - Z))
 *   1: SMI (b/y = 4*(sqrt(1+Z^2) - Z))
 *   2: Intermedia / Villón (b/y = 3*(sqrt(1+Z^2) - Z))
 *   3: Circular maximum discharge (y/D = 0.93818)
 *   4: Circular maximum velocity (y/D = 0.8128)
 */
export function calcOptimalRaw(
  {
    optMode = 0,
    secType = 0,
    q = 0,
    z = 0,
    n = 0.015,
    s = 0.001,
  } = {},
  g
) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const om = Number(optMode);
  const st = Number(secType);
  if (!Number.isInteger(om) || !Number.isInteger(st)) {
    fail(-1);
  }

  const qVal = Number(q);
  const zIn = Number(z);
  const nVal = Number(n);
  const sVal = Number(s);

  if (
    !Number.isFinite(qVal) ||
    qVal <= 0 ||
    !Number.isFinite(nVal) ||
    nVal <= 0 ||
    !Number.isFinite(sVal) ||
    sVal <= 0
  ) {
    fail(-1);
  }

  let sec;
  let y;
  let bOrD;
  let zOut;
  let bOverY;

  switch (om) {
    case 0:
    case 1:
    case 2: {
      if (st !== 0 && st !== 1) {
        fail(-1);
      }
      let zVal;
      if (st === 1) {
        zVal = 0;
      } else {
        if (!Number.isFinite(zIn) || zIn < 0) {
          fail(-1);
        }
        zVal = zIn;
      }
      const factor = om === 0 ? 2 : om === 1 ? 4 : 3;
      const hyp = Math.sqrt(1 + zVal * zVal);
      const m = factor * (hyp - zVal);

      const a1 = m + zVal;
      const p1 = m + 2 * hyp;
      const k1 = a1 * Math.pow(a1 / p1, 2 / 3);
      const ySol = Math.pow((qVal * nVal) / (Math.sqrt(sVal) * k1), 3 / 8);
      if (!Number.isFinite(ySol) || ySol <= 0) {
        fail(-2);
      }
      const bSol = m * ySol;
      sec = { type: "trapezoidal", b: bSol, z1: zVal, z2: zVal };
      y = ySol;
      bOrD = bSol;
      zOut = zVal;
      bOverY = m;
      break;
    }
    case 3:
    case 4: {
      if (st < 0 || st > 4) {
        fail(-1);
      }
      const yd = om === 3 ? CIRCULAR_QMAX_YD : CIRCULAR_VMAX_YD;
      const k1 = conveyance({ type: "circular", d: 1.0 }, yd, 1.0);
      const dSol = Math.pow((qVal * nVal) / (Math.sqrt(sVal) * k1), 3 / 8);
      if (!Number.isFinite(dSol) || dSol <= 0) {
        fail(-2);
      }
      const ySol = yd * dSol;
      sec = { type: "circular", d: dSol };
      y = ySol;
      bOrD = dSol;
      zOut = 0;
      bOverY = 1 / yd;
      break;
    }
    default:
      fail(-1);
  }

  const gp = props(sec, y);
  const V = qVal / gp.area;
  const F = froude(sec, y, qVal, g);
  const E = specificEnergy(sec, y, qVal, g);
  const yc = solveYc(sec, qVal, g);
  const freeboard = Math.max(0.15, Math.min(1.5, Math.sqrt(0.3048 * y)));

  return {
    y,
    bOrD,
    z: zOut,
    A: gp.area,
    P: gp.perimeter,
    R: gp.radius,
    T: gp.topWidth,
    Dh: gp.hydDepth,
    V,
    F,
    E,
    bOverY,
    freeboard,
    yc,
  };
}
