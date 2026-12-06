/**
 * Hydraulic structures and head/seepage loss calculations:
 * - Orifices (calcOrificeRaw)
 * - Sluice gates (calcGateRaw)
 * - Weirs & Parshall flumes (calcWeirRaw)
 * - Lateral weirs / spatially varied flow (calcLateralWeirRaw)
 * - Warped transitions (calcTransitionRaw)
 * - Friction & seepage losses (calcLossesRaw)
 */

import { brent } from "./solvers.js";
import {
  fail,
  sectionFromCode,
  props,
  frictionSlope,
  specificEnergy,
} from "./geometry.js";
import { solveYc } from "./critical.js";
import { solveYn } from "./uniform.js";

// ============================================================================
// 1. Orifices
// ============================================================================

export function calcOrificeRaw(
  {
    subMode = 0,
    solveFor = 0,
    q = 0,
    area = 0,
    h1 = 0,
    h2 = 0,
    cd = 0.61,
    cv = 0.98,
  } = {},
  g = 9.81
) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const sm = subMode | 0;
  const sf = solveFor | 0;
  const qIn = Number(q);
  const areaIn = Number(area);
  const h1Num = Number(h1);
  const h2Num = Number(h2);
  const cdRaw = Number(cd);
  const cvRaw = Number(cv);

  const cdEff = Number.isFinite(cdRaw) && cdRaw > 0 ? cdRaw : 0.61;
  const cvEff = Number.isFinite(cvRaw) && cvRaw > 0 ? cvRaw : 0.98;

  if (
    !Number.isFinite(cdEff) ||
    cdEff <= 0 ||
    !Number.isFinite(cvEff) ||
    cvEff <= 0
  ) {
    fail(-1);
  }

  let qOut;
  let areaOut;
  let hEff;

  if (sf === 0) {
    hEff = sm === 0 ? h1Num : h1Num - h2Num;
    if (
      !Number.isFinite(areaIn) ||
      areaIn <= 0 ||
      !Number.isFinite(hEff) ||
      hEff <= 0
    ) {
      fail(-1);
    }
    qOut = cdEff * areaIn * Math.sqrt(2 * g * hEff);
    areaOut = areaIn;
  } else if (sf === 1) {
    if (
      !Number.isFinite(qIn) ||
      qIn <= 0 ||
      !Number.isFinite(areaIn) ||
      areaIn <= 0
    ) {
      fail(-1);
    }
    const vTerm = qIn / (cdEff * areaIn);
    hEff = (vTerm * vTerm) / (2 * g);
    qOut = qIn;
    areaOut = areaIn;
  } else if (sf === 2) {
    hEff = sm === 0 ? h1Num : h1Num - h2Num;
    if (
      !Number.isFinite(qIn) ||
      qIn <= 0 ||
      !Number.isFinite(hEff) ||
      hEff <= 0
    ) {
      fail(-1);
    }
    areaOut = qIn / (cdEff * Math.sqrt(2 * g * hEff));
    qOut = qIn;
  } else {
    fail(-1);
  }

  const vTheo = Math.sqrt(2 * g * hEff);
  const vReal = cvEff * vTheo;
  const cc = cdEff / cvEff;
  const areaContracted = cc * areaOut;
  const hf = hEff * (1 - cvEff * cvEff);

  return {
    q: qOut,
    area: areaOut,
    hEff,
    vReal,
    vTheo,
    areaContracted,
    cc,
    cv: cvEff,
    hf,
    isSubmerged: Boolean(sm),
  };
}

// ============================================================================
// 2. Sluice Gates
// ============================================================================

function evalGate(b, a, y1, yTail, cc, g) {
  if (a <= 0 || a >= y1) {
    fail(-3);
  }
  const yVc = cc * a;
  const cdFree = cc / Math.sqrt(1 + yVc / y1);
  const qFree = cdFree * b * a * Math.sqrt(2 * g * y1);

  const vVcFree = qFree / (b * yVc);
  const fVc = vVcFree / Math.sqrt(g * yVc);
  const y2Conj = 0.5 * yVc * (Math.sqrt(1 + 8 * fVc * fVc) - 1);

  if (yTail <= y2Conj) {
    const v1 = qFree / (b * y1);
    const e1 = y1 + (v1 * v1) / (2 * g);
    const e2 = yVc + (vVcFree * vVcFree) / (2 * g);
    return {
      q: qFree,
      yVc,
      y2Conj,
      y3Sub: yVc,
      cdEff: cdFree,
      isSubmerged: false,
      dE: Math.max(0, e1 - e2),
    };
  }

  if (yTail >= y1) {
    fail(-4);
  }

  // Submerged flow: coupled energy (y1 -> y3) + momentum (y_vc, y3 -> y_tail)
  const kVel = 1 / (1 - Math.pow(yVc / y1, 2));
  const alpha = 2 * yVc * yVc * kVel * (1 / yVc - 1 / yTail);
  const disc = alpha * alpha + yTail * yTail - 2 * alpha * y1;
  if (disc < 0) {
    fail(-2);
  }
  const y3Sub = alpha + Math.sqrt(disc);
  if (y3Sub >= y1) {
    fail(-2);
  }
  const q = cc * b * a * Math.sqrt(2 * g * (y1 - y3Sub) * kVel);
  const cdEff = q / (b * a * Math.sqrt(2 * g * y1));
  const v1 = q / (b * y1);
  const vTail = q / (b * yTail);
  const dE = Math.max(
    0,
    y1 + (v1 * v1) / (2 * g) - (yTail + (vTail * vTail) / (2 * g))
  );

  return {
    q,
    yVc,
    y2Conj,
    y3Sub,
    cdEff,
    isSubmerged: true,
    dE,
  };
}

export function calcGateRaw(
  {
    solveFor = 0,
    q = 0,
    b = 0,
    a = 0,
    y1 = 0,
    yTail = 0,
    ccOrCd = 0.61,
  } = {},
  g = 9.81
) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const sf = solveFor | 0;
  const qTarget = Number(q);
  const bNum = Number(b);
  const aIn = Number(a);
  const y1Num = Number(y1);
  const yTailNum = Number(yTail);
  const ccRaw = Number(ccOrCd);
  const cc = Number.isFinite(ccRaw) && ccRaw > 0 ? ccRaw : 0.61;

  if (
    !Number.isFinite(bNum) ||
    bNum <= 0 ||
    !Number.isFinite(y1Num) ||
    y1Num <= 0 ||
    !Number.isFinite(yTailNum) ||
    yTailNum < 0 ||
    !Number.isFinite(cc) ||
    cc <= 0 ||
    cc > 1
  ) {
    fail(-1);
  }

  let aSol;
  let ev;
  if (sf === 0) {
    if (!Number.isFinite(aIn) || aIn <= 0) {
      fail(-1);
    }
    ev = evalGate(bNum, aIn, y1Num, yTailNum, cc, g);
    aSol = aIn;
  } else if (sf === 1) {
    if (!Number.isFinite(qTarget) || qTarget <= 0) {
      fail(-1);
    }
    const lo = 1e-6 * y1Num;
    const hi = 0.999 * y1Num;
    const evHi = evalGate(bNum, hi, y1Num, yTailNum, cc, g);
    if (evHi.q < qTarget) {
      fail(-2);
    }
    aSol = brent(
      (aVal) => {
        try {
          return evalGate(bNum, aVal, y1Num, yTailNum, cc, g).q - qTarget;
        } catch {
          return NaN;
        }
      },
      lo,
      hi,
      1e-10,
      200
    );
    ev = evalGate(bNum, aSol, y1Num, yTailNum, cc, g);
  } else {
    fail(-1);
  }

  return {
    q: ev.q,
    a: aSol,
    b: bNum,
    y1: y1Num,
    yTail: yTailNum,
    yVc: ev.yVc,
    y2Conj: ev.y2Conj,
    y3Sub: ev.y3Sub,
    cdEff: ev.cdEff,
    isSubmerged: ev.isSubmerged,
    dE: ev.dE,
  };
}

// ============================================================================
// 3. Weirs and Parshall Flumes
// ============================================================================

const PARSHALL_TABLE = [
  [0.0254, 0.0604, 1.55, 0.5], // 1"
  [0.0508, 0.1207, 1.55, 0.5], // 2"
  [0.0762, 0.1771, 1.55, 0.5], // 3"
  [0.1524, 0.3812, 1.58, 0.6], // 6"
  [0.2286, 0.5354, 1.53, 0.6], // 9"
  [0.3048, 0.6909, 1.522, 0.7], // 1'
  [0.4572, 1.056, 1.538, 0.7], // 1.5'
  [0.6096, 1.428, 1.55, 0.7], // 2'
  [0.9144, 2.184, 1.566, 0.7], // 3'
  [1.2192, 2.953, 1.578, 0.7], // 4'
  [1.524, 3.732, 1.587, 0.7], // 5'
  [1.8288, 4.519, 1.595, 0.7], // 6'
  [2.4384, 6.112, 1.606, 0.7], // 8'
  [3.048, 7.463, 1.6, 0.8], // 10'
];

function evalWeir(
  weirType,
  h,
  lOrParam,
  pHeight,
  cdOrC,
  nContr,
  yTail,
  g
) {
  if (!Number.isFinite(h) || h <= 0) {
    fail(-1);
  }

  if (weirType === 0) {
    // Rectangular without contractions (Francis)
    if (!Number.isFinite(lOrParam) || lOrParam <= 0) {
      fail(-1);
    }
    const c = cdOrC > 0 ? cdOrC : 1.84;
    let hv = 0;
    let q = c * lOrParam * Math.pow(h, 1.5);
    let v0 = 0;
    if (pHeight > 0) {
      for (let i = 0; i < 8; i++) {
        v0 = q / (lOrParam * (h + pHeight));
        hv = (v0 * v0) / (2 * g);
        q = c * lOrParam * Math.pow(h + hv, 1.5);
      }
    }
    return {
      q,
      lEffOrW: lOrParam,
      vApproach: v0,
      hv,
      coeff: c,
      subRatio: yTail > 0 ? yTail / h : 0,
      isSubmerged: yTail > 0,
    };
  }

  if (weirType === 1) {
    // Rectangular with contractions (Francis)
    if (!Number.isFinite(lOrParam) || lOrParam <= 0) {
      fail(-1);
    }
    const nc = nContr > 0 ? nContr : 2;
    const c = cdOrC > 0 ? cdOrC : 1.84;
    const lEff = lOrParam - 0.1 * nc * h;
    if (lEff <= 0) {
      fail(-3);
    }
    let hv = 0;
    let q = c * lEff * Math.pow(h, 1.5);
    let v0 = 0;
    if (pHeight > 0) {
      for (let i = 0; i < 8; i++) {
        v0 = q / (lOrParam * (h + pHeight));
        hv = (v0 * v0) / (2 * g);
        q = c * lEff * Math.pow(h + hv, 1.5);
      }
    }
    return {
      q,
      lEffOrW: lEff,
      vApproach: v0,
      hv,
      coeff: c,
      subRatio: yTail > 0 ? yTail / h : 0,
      isSubmerged: yTail > 0,
    };
  }

  if (weirType === 2) {
    // Triangular (Thomson)
    const thetaDeg = lOrParam > 0 ? lOrParam : 90;
    if (thetaDeg <= 0 || thetaDeg >= 180) {
      fail(-1);
    }
    const cd = cdOrC > 0 ? cdOrC : 0.585;
    const halfTan = Math.tan((0.5 * thetaDeg * Math.PI) / 180);
    const q = (8 / 15) * cd * Math.sqrt(2 * g) * halfTan * Math.pow(h, 2.5);
    return {
      q,
      lEffOrW: 2 * h * halfTan,
      vApproach: 0,
      hv: 0,
      coeff: cd,
      subRatio: yTail > 0 ? yTail / h : 0,
      isSubmerged: yTail > 0,
    };
  }

  if (weirType === 3) {
    // Cipolletti trapezoidal
    if (!Number.isFinite(lOrParam) || lOrParam <= 0) {
      fail(-1);
    }
    const c = cdOrC > 0 ? cdOrC : 1.86;
    const q = c * lOrParam * Math.pow(h, 1.5);
    let v0 = 0;
    let hv = 0;
    if (pHeight > 0) {
      const areaApp = (lOrParam + 0.25 * (h + pHeight)) * (h + pHeight);
      v0 = q / areaApp;
      hv = (v0 * v0) / (2 * g);
    }
    return {
      q,
      lEffOrW: lOrParam,
      vApproach: v0,
      hv,
      coeff: c,
      subRatio: yTail > 0 ? yTail / h : 0,
      isSubmerged: yTail > 0,
    };
  }

  if (weirType === 4) {
    // Creager / Cimacio
    if (!Number.isFinite(lOrParam) || lOrParam <= 0) {
      fail(-1);
    }
    const c = cdOrC > 0 ? cdOrC : 2.1;
    const q = c * lOrParam * Math.pow(h, 1.5);
    let v0 = 0;
    let hv = 0;
    if (pHeight > 0) {
      v0 = q / (lOrParam * (h + pHeight));
      hv = (v0 * v0) / (2 * g);
    }
    return {
      q,
      lEffOrW: lOrParam,
      vApproach: v0,
      hv,
      coeff: c,
      subRatio: yTail > 0 ? yTail / h : 0,
      isSubmerged: yTail > 0,
    };
  }

  if (weirType === 5) {
    // Parshall Flume (lOrParam is throat index 0..13)
    if (!Number.isFinite(lOrParam)) {
      fail(-1);
    }
    const idxRaw = Math.round(lOrParam);
    if (idxRaw < 0 || idxRaw > 13) {
      fail(-1);
    }
    const [wM, kM, nExp, subLimit] = PARSHALL_TABLE[idxRaw];
    const q = kM * Math.pow(h, nExp);
    const subRatio = yTail > 0 ? yTail / h : 0;
    return {
      q,
      lEffOrW: wM,
      vApproach: 0,
      hv: 0,
      coeff: kM,
      subRatio,
      isSubmerged: subRatio > subLimit,
    };
  }

  fail(-1);
}

export function calcWeirRaw(
  {
    weirType = 0,
    solveFor = 0,
    q = 0,
    lOrIdx = 0,
    h = 0,
    pCrest = 0,
    cdOrC = 0,
    nContractions = 2,
    thetaDeg,
    yTail = 0,
  } = {},
  g = 9.81
) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const wt = weirType | 0;
  const sf = solveFor | 0;
  const qIn = Number(q);
  const hIn = Number(h);
  const lParam =
    wt === 2 &&
    thetaDeg !== undefined &&
    thetaDeg !== null &&
    thetaDeg !== ""
      ? Number(thetaDeg)
      : Number(lOrIdx);

  const pCrestNum = Number(pCrest);
  const pHeight = Number.isFinite(pCrestNum) && pCrestNum > 0 ? pCrestNum : 0;
  const cdNum = Number(cdOrC);
  const cdC = Number.isFinite(cdNum) ? cdNum : 0;
  const ncNum = Number(nContractions);
  const nContr = Number.isFinite(ncNum) ? ncNum : 2;
  const yTailNum = Number(yTail);
  const yTailVal = Number.isFinite(yTailNum) && yTailNum > 0 ? yTailNum : 0;

  let hSol;
  let ev;

  if (sf === 0) {
    ev = evalWeir(wt, hIn, lParam, pHeight, cdC, nContr, yTailVal, g);
    hSol = hIn;
  } else if (sf === 1) {
    if (!Number.isFinite(qIn) || qIn <= 0) {
      fail(-1);
    }
    const lo = 1e-6;
    let hi;
    if (wt === 1) {
      const nc = nContr > 0 ? nContr : 2;
      if (!Number.isFinite(lParam) || lParam <= 0) {
        fail(-1);
      }
      hi = (lParam / (0.1 * nc)) * (1 - 1e-6);
    } else {
      let hCur = 1.0;
      for (let i = 0; i < 40; i++) {
        try {
          const evT = evalWeir(
            wt,
            hCur,
            lParam,
            pHeight,
            cdC,
            nContr,
            yTailVal,
            g
          );
          if (evT.q >= qIn) {
            break;
          }
        } catch {
          // keep doubling bracket upper bound
        }
        hCur *= 2;
      }
      hi = hCur;
    }

    const hRoot = brent(
      (hVal) => {
        try {
          return (
            evalWeir(wt, hVal, lParam, pHeight, cdC, nContr, yTailVal, g).q -
            qIn
          );
        } catch {
          return NaN;
        }
      },
      lo,
      hi,
      1e-10,
      200
    );
    ev = evalWeir(wt, hRoot, lParam, pHeight, cdC, nContr, yTailVal, g);
    hSol = hRoot;
  } else if (sf === 2) {
    // Solve crest length L given Q and H (for rectangular/Cipolletti/Creager)
    if (
      !Number.isFinite(qIn) ||
      qIn <= 0 ||
      !Number.isFinite(hIn) ||
      hIn <= 0
    ) {
      fail(-1);
    }
    if (wt !== 0 && wt !== 1 && wt !== 3 && wt !== 4) {
      fail(-1);
    }
    const lo =
      wt === 1
        ? 0.1 * (nContr > 0 ? nContr : 2) * hIn + 1e-5
        : 1e-5;
    let hi = Math.max(lo * 2, 1.0);
    for (let i = 0; i < 40; i++) {
      try {
        const evT = evalWeir(wt, hIn, hi, pHeight, cdC, nContr, yTailVal, g);
        if (evT.q >= qIn) {
          break;
        }
      } catch {
        // keep doubling bracket upper bound
      }
      hi *= 2;
    }

    const lRoot = brent(
      (lVal) => {
        try {
          return (
            evalWeir(wt, hIn, lVal, pHeight, cdC, nContr, yTailVal, g).q - qIn
          );
        } catch {
          return NaN;
        }
      },
      lo,
      hi,
      1e-10,
      200
    );
    ev = evalWeir(wt, hIn, lRoot, pHeight, cdC, nContr, yTailVal, g);
    ev.lEffOrW = lRoot;
    hSol = hIn;
  } else {
    fail(-1);
  }

  return {
    q: ev.q,
    h: hSol,
    lEffOrW: ev.lEffOrW,
    vApproach: ev.vApproach,
    hv: ev.hv,
    coeff: ev.coeff,
    subRatio: ev.subRatio,
    isSubmerged: ev.isSubmerged,
  };
}

// ============================================================================
// 4. Lateral Weir (Spatially Varied Flow / De Marchi)
// ============================================================================

function solveSubcriticalDepthForEnergy(sec, secType, p1, q, g, eTarget) {
  const yc = solveYc(sec, q, g);
  const eMin = specificEnergy(sec, yc, q, g);
  if (eTarget < eMin) {
    fail(-2);
  }
  if (Math.abs(eTarget - eMin) <= 1e-12 * eMin) {
    return yc;
  }
  const lo = yc * (1 + 1e-7);
  let hi;
  if (secType === 4) {
    const h = p1 * (1 - 1e-7);
    if (lo >= h || specificEnergy(sec, h, q, g) < eTarget) {
      fail(-2);
    }
    hi = h;
  } else {
    let h = Math.max(eTarget, lo * 1.1);
    for (let i = 0; i < 30; i++) {
      if (specificEnergy(sec, h, q, g) >= eTarget) {
        break;
      }
      h *= 1.5;
    }
    hi = h;
  }

  return brent(
    (y) => {
      try {
        return specificEnergy(sec, y, q, g) - eTarget;
      } catch {
        return NaN;
      }
    },
    lo,
    hi,
    1e-10,
    200
  );
}

export function calcLateralWeirRaw(
  {
    secType = 1,
    q1 = 0,
    q2 = 0,
    p1 = 0,
    p2 = 0,
    p3 = 0,
    n = 0.015,
    s0 = 0.0005,
    pCrest = 0,
    cd = 0.45,
    nSteps = 25,
  } = {},
  g = 9.81
) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const st = secType | 0;
  const q1Num = Number(q1);
  const q2Num = Number(q2);
  const p1Num = Number(p1);
  const p2Num = Number(p2);
  const p3Num = Number(p3);
  const nNum = Number(n);
  const s0Num = Number(s0);
  const pCrestNum = Number(pCrest);
  const cdRaw = Number(cd);
  const cdEff = Number.isFinite(cdRaw) && cdRaw > 0 ? cdRaw : 0.45;
  const nStepsRaw = Number(nSteps);

  if (
    !Number.isFinite(q1Num) ||
    !Number.isFinite(q2Num) ||
    q2Num <= 0 ||
    q1Num <= q2Num ||
    !Number.isFinite(nNum) ||
    nNum <= 0 ||
    !Number.isFinite(s0Num) ||
    !Number.isFinite(pCrestNum) ||
    pCrestNum < 0 ||
    !Number.isFinite(cdEff) ||
    cdEff <= 0
  ) {
    fail(-1);
  }

  const steps =
    !Number.isFinite(nStepsRaw) || nStepsRaw <= 0
      ? 25
      : Math.min(500, Math.max(2, Math.round(nStepsRaw)));

  const sec = sectionFromCode(st, p1Num, p2Num, p3Num);
  const yc1 = solveYc(sec, q1Num, g);
  const yc2 = solveYc(sec, q2Num, g);

  let y2 = s0Num > 0 ? solveYn(sec, q2Num, nNum, s0Num) : yc1 * 1.15;
  if (y2 <= pCrestNum) {
    if (yc2 > pCrestNum) {
      y2 = yc2;
    } else {
      fail(-3);
    }
  }

  const e2 = specificEnergy(sec, y2, q2Num, g);
  const dq = (q1Num - q2Num) / steps;
  const cLat = (2 / 3) * cdEff * Math.sqrt(2 * g);

  const tmpRows = new Array(steps + 1);
  let sUp = 0;

  const gp2 = props(sec, y2);
  const v2 = q2Num / gp2.area;
  const qLat2 = cLat * Math.pow(y2 - pCrestNum, 1.5);
  tmpRows[0] = { sUp: 0, q: q2Num, y: y2, v: v2, qLat: qLat2 };

  let qLatPrev = qLat2;
  for (let i = 1; i <= steps; i++) {
    const qI = q2Num + i * dq;
    const yI = solveSubcriticalDepthForEnergy(sec, st, p1Num, qI, g, e2);
    if (yI <= pCrestNum) {
      fail(-2);
    }
    const gpI = props(sec, yI);
    const vI = qI / gpI.area;
    const qLatI = cLat * Math.pow(yI - pCrestNum, 1.5);
    const qLatAvgStep = 0.5 * (qLatPrev + qLatI);
    if (qLatAvgStep <= 0) {
      fail(-2);
    }
    sUp += dq / qLatAvgStep;
    tmpRows[i] = { sUp, q: qI, y: yI, v: vI, qLat: qLatI };
    qLatPrev = qLatI;
  }

  const lWeir = sUp;
  const yUp = tmpRows[steps].y;
  const qSpilled = q1Num - q2Num;
  const qLatAvg = qSpilled / lWeir;

  const rows = [];
  for (let i = 0; i <= steps; i++) {
    const src = tmpRows[steps - i];
    const x = lWeir - src.sUp;
    rows.push({
      x,
      y: src.y,
      qChannel: src.q,
      qSpilledCum: q1Num - src.q,
      head: src.y - pCrestNum,
      v: src.v,
      qLatUnit: src.qLat,
    });
  }

  return {
    length: lWeir,
    lWeir,
    qSpilled,
    yUp,
    y2,
    e2,
    yc1,
    qLatAvg,
    rows,
  };
}

// ============================================================================
// 5. Warped Transitions (Hinds / Villon)
// ============================================================================

export function calcTransitionRaw(
  {
    transType = 0,
    q = 0,
    bRect = 0,
    yRect = 0,
    bTrap = 0,
    zTrap = 0,
    yTrap = 0,
    angleDeg = 12.5,
    kLoss = 0.1,
    nManning = 0.014,
    nSteps = 20,
    zBedStart = 0,
  } = {},
  g = 9.81
) {
  const tt = transType | 0;
  if (!Number.isFinite(g) || g <= 0 || (tt !== 0 && tt !== 1)) {
    fail(-1);
  }

  const qNum = Number(q);
  const bRectNum = Number(bRect);
  const yRectNum = Number(yRect);
  const bTrapNum = Number(bTrap);
  const zTrapNum = Number(zTrap);
  const yTrapNum = Number(yTrap);
  const angleNum = Number(angleDeg);
  const kLossRaw = Number(kLoss);
  const kLossEff =
    Number.isFinite(kLossRaw) && kLossRaw >= 0
      ? kLossRaw
      : tt === 0
      ? 0.1
      : 0.2;
  const nManningRaw = Number(nManning);
  const nManningEff =
    Number.isFinite(nManningRaw) && nManningRaw > 0 ? nManningRaw : 0;
  const nStepsRaw = Number(nSteps);
  const zBed0Raw = Number(zBedStart);
  const zBed0 = Number.isFinite(zBed0Raw) ? zBed0Raw : 0;

  if (
    !Number.isFinite(qNum) ||
    qNum <= 0 ||
    !Number.isFinite(bRectNum) ||
    bRectNum <= 0 ||
    !Number.isFinite(yRectNum) ||
    yRectNum <= 0 ||
    !Number.isFinite(bTrapNum) ||
    bTrapNum <= 0 ||
    !Number.isFinite(zTrapNum) ||
    zTrapNum < 0 ||
    !Number.isFinite(yTrapNum) ||
    yTrapNum <= 0 ||
    !Number.isFinite(angleNum) ||
    angleNum <= 0 ||
    angleNum >= 89
  ) {
    fail(-1);
  }

  const steps =
    !Number.isFinite(nStepsRaw) || nStepsRaw <= 0
      ? 20
      : Math.min(500, Math.max(2, Math.round(nStepsRaw)));
  const numRows = steps + 1;

  const tRect = bRectNum;
  const tTrap = bTrapNum + 2 * zTrapNum * yTrapNum;
  const tanA = Math.tan((angleNum * Math.PI) / 180);
  const length = Math.abs(tTrap - tRect) / (2 * tanA);
  if (length <= 0 || !Number.isFinite(length)) {
    fail(-1);
  }

  let hCurr = 0;
  let hvPrev = 0;
  let sfPrev = 0;
  let xPrev = 0;
  let hvStart = 0;
  let hvEnd = 0;
  let hfTotal = 0;
  let zBedEnd = zBed0;
  const rows = [];

  for (let i = 0; i < numRows; i++) {
    const t = i / steps;
    const x = t * length;
    // Cubic S-curve with zero end slopes
    const s = 3 * t * t - 2 * t * t * t;
    const fracTrap = tt === 0 ? 1 - s : s;
    const fracRect = tt === 0 ? s : 1 - s;

    const bX = fracTrap * bTrapNum + fracRect * bRectNum;
    const zX = fracTrap * zTrapNum;
    const yX = fracTrap * yTrapNum + fracRect * yRectNum;

    const secX = sectionFromCode(0, bX, zX, zX);
    const gp = props(secX, yX);
    const vX = qNum / gp.area;
    const hvX = (vX * vX) / (2 * g);
    const eX = yX + hvX;
    const sfX =
      nManningEff > 0 ? frictionSlope(secX, yX, qNum, nManningEff) : 0;

    let zBedX;
    if (i === 0) {
      hvStart = hvX;
      hCurr = zBed0 + eX;
      zBedX = zBed0;
    } else {
      const hfLocal = kLossEff * Math.abs(hvX - hvPrev);
      const hfFric = 0.5 * (sfPrev + sfX) * (x - xPrev);
      const hfStep = hfLocal + hfFric;
      hfTotal += hfStep;
      hCurr -= hfStep;
      zBedX = hCurr - eX;
    }

    if (i + 1 === numRows) {
      hvEnd = hvX;
      zBedEnd = zBedX;
    }

    const zWseX = zBedX + yX;
    const tWidth = bX + 2 * zX * yX;
    rows.push({
      x,
      bHalf: 0.5 * bX,
      zSlope: zX,
      tHalf: 0.5 * tWidth,
      y: yX,
      v: vX,
      e: eX,
      b: bX,
      T: tWidth,
      zBed: zBedX,
      zWse: zWseX,
    });

    hvPrev = hvX;
    sfPrev = sfX;
    xPrev = x;
  }

  return {
    length,
    tRect,
    tTrap,
    hvStart,
    hvEnd,
    hfTotal,
    dzBed: zBedEnd - zBed0,
    rows,
  };
}

// ============================================================================
// 6. Friction, Local, and Seepage Losses
// ============================================================================

const SOIL_COEFFS = [
  [0.12, 0.25, 1.0], // 0: Clay
  [0.2, 0.5, 4.0], // 1: Clay loam
  [0.34, 0.75, 8.0], // 2: Loam
  [0.5, 1.25, 15.0], // 3: Sandy loam
  [0.8, 2.0, 30.0], // 4: Sand
  [1.1, 3.0, 50.0], // 5: Gravel
];

export function calcLossesRaw(params = {}, g = 9.81) {
  if (!Number.isFinite(g) || g <= 0) {
    fail(-1);
  }

  const lossType = params.lossType | 0;

  if (lossType === 0) {
    const q = Number(params.q ?? 0);
    const secType = Math.round(Number(params.secType ?? 0));
    const p1 = Number(params.p1 ?? 0);
    const p2 = Number(params.p2 ?? 0);
    const p3 = Number(params.p3 ?? 0);
    const y = Number(params.y ?? 0);
    const n = Number(params.n ?? 0.015);
    const lengthM = Number(params.lengthM ?? 0);
    const kLocal = Number(params.kLocal ?? 0);
    const tempCRaw = Number(params.tempC ?? 20);
    const tempC = Number.isFinite(tempCRaw)
      ? Math.min(100, Math.max(0, tempCRaw))
      : 20;
    const epsMmRaw = Number(params.epsMm ?? 0.3);
    const epsMm = Number.isFinite(epsMmRaw) && epsMmRaw > 0 ? epsMmRaw : 0.3;

    if (
      !Number.isFinite(q) ||
      q <= 0 ||
      !Number.isFinite(y) ||
      y <= 0 ||
      !Number.isFinite(n) ||
      n <= 0 ||
      !Number.isFinite(lengthM) ||
      lengthM < 0 ||
      !Number.isFinite(kLocal) ||
      kLocal < 0
    ) {
      fail(-1);
    }

    const sec = sectionFromCode(secType, p1, p2, p3);
    const gp = props(sec, y);
    const V = q / gp.area;
    const R = gp.radius;
    const hv = (V * V) / (2 * g);

    const sfManning = frictionSlope(sec, y, q, n);
    const hfManning = sfManning * lengthM;

    const cChezy = Math.pow(R, 1 / 6) / n;
    const sfChezy = Math.pow(V / cChezy, 2) / R;
    const hfChezy = sfChezy * lengthM;

    const dH = 4 * R;
    const nu = 1.78e-6 / (1 + 0.0337 * tempC + 0.000221 * tempC * tempC);
    const Re = (V * dH) / nu;
    const epsM = epsMm * 1e-3;
    let fDw;
    if (Re < 2300) {
      fDw = 64 / Math.max(Re, 1);
    } else {
      const term = Math.log10(epsM / (3.7 * dH) + 5.74 / Math.pow(Re, 0.9));
      fDw = 0.25 / (term * term);
    }
    const hfDw = fDw * (lengthM / dH) * hv;

    const hfLocal = kLocal * hv;
    const hfTotal = hfManning + hfLocal;

    return {
      lossType: 0,
      V,
      R,
      Re,
      fDw,
      cChezy,
      hfManning,
      hfChezy,
      hfDw,
      hfLocal,
      hfTotal,
    };
  }

  if (lossType === 1) {
    const q = Number(params.q ?? 0);
    const secType = Math.round(Number(params.secType ?? 0));
    const p1 = Number(params.p1 ?? 0);
    const p2 = Number(params.p2 ?? 0);
    const p3 = Number(params.p3 ?? 0);
    const y = Number(params.y ?? 0);
    const lengthKm = Number(params.lengthKm ?? 0);
    const soilIdxRaw = Number(params.soilIdx ?? 2);
    const soilIdx = Number.isFinite(soilIdxRaw)
      ? Math.min(5, Math.max(0, Math.round(soilIdxRaw)))
      : 0;
    const kARaw = Number(params.kostiakovA ?? 1.9);
    const kostiakovA = Number.isFinite(kARaw) && kARaw > 0 ? kARaw : 1.9;
    const kMRaw = Number(params.kostiakovM ?? 0.4);
    const kostiakovM = Number.isFinite(kMRaw) && kMRaw > 0 ? kMRaw : 0.4;

    if (
      !Number.isFinite(q) ||
      q <= 0 ||
      !Number.isFinite(y) ||
      y <= 0 ||
      !Number.isFinite(lengthKm) ||
      lengthKm < 0
    ) {
      fail(-1);
    }

    const sec = sectionFromCode(secType, p1, p2, p3);
    const gp = props(sec, y);
    const V = q / gp.area;

    const [cM, cE, cDw] = SOIL_COEFFS[soilIdx];

    const qMoritz = 0.0186 * cM * Math.sqrt(q / V) * lengthKm;
    const qEtcheverry = 0.0061 * cE * gp.perimeter * Math.sqrt(y) * lengthKm;
    const qDavisWilson =
      (0.45 * cDw * gp.perimeter * (lengthKm * 1000) * Math.pow(y, 1 / 3)) /
      ((4 + 2 * Math.sqrt(V)) * 1e6);
    const qKostiakov =
      ((kostiakovA * Math.pow(q, 1 - kostiakovM)) / 100) * lengthKm;

    const qAvg = 0.25 * (qMoritz + qEtcheverry + qDavisWilson + qKostiakov);
    const pctLoss = (qAvg / q) * 100;

    return {
      lossType: 1,
      qMoritz,
      qEtcheverry,
      qDavisWilson,
      qKostiakov,
      qAvg,
      pctLoss,
      A: gp.area,
      P: gp.perimeter,
    };
  }

  fail(-1);
}
