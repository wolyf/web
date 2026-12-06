/**
 * Numerical root-finding and quadrature routines for HCanales Web.
 * Pure JS ES module numerical root-finding and quadrature solvers.
 */

import { HydraulicError, fail } from "./geometry.js";

function evalSafe(f, x) {
  try {
    return f(x);
  } catch (err) {
    if (err instanceof HydraulicError) {
      return NaN;
    }
    throw err;
  }
}

function oppositeSign(fa, fb) {
  return (
    Number.isFinite(fa) &&
    Number.isFinite(fb) &&
    ((fa > 0 && fb < 0) || (fa < 0 && fb > 0))
  );
}

/**
 * Van Wijngaarden-Dekker-Brent root finder on bracket `[a, b]`.
 * Throws `HydraulicError(-2)` if `[a, b]` does not bracket a root,
 * if any evaluation produces a non-finite value, or if convergence is not reached.
 */
export function brent(f, a, b, tol = 1e-10, maxIter = 120) {
  if (
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    !Number.isFinite(tol) ||
    tol <= 0 ||
    !Number.isFinite(maxIter) ||
    maxIter <= 0
  ) {
    fail(-2);
  }

  let ax = a;
  let bx = b;
  let fa = evalSafe(f, ax);
  let fb = evalSafe(f, bx);

  if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
    fail(-2);
  }
  if (fa === 0) {
    return ax;
  }
  if (fb === 0) {
    return bx;
  }
  if ((fa > 0 && fb > 0) || (fa < 0 && fb < 0)) {
    fail(-2);
  }

  let c = ax;
  let fc = fa;
  let d = bx - ax;
  let e = d;

  for (let iter = 0; iter < maxIter; iter++) {
    if ((fb > 0 && fc > 0) || (fb < 0 && fc < 0)) {
      c = ax;
      fc = fa;
      d = bx - ax;
      e = d;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      ax = bx;
      bx = c;
      c = ax;
      fa = fb;
      fb = fc;
      fc = fa;
    }

    const tol1 = 2 * Number.EPSILON * Math.abs(bx) + 0.5 * tol;
    const xm = 0.5 * (c - bx);
    if (Math.abs(xm) <= tol1 || fb === 0) {
      return bx;
    }

    if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p;
      let q;
      if (Math.abs(ax - c) <= Number.EPSILON * Math.max(Math.abs(ax), 1)) {
        p = 2 * xm * s;
        q = 1 - s;
      } else {
        const qVal = fa / fc;
        const r = fb / fc;
        p = s * (2 * xm * qVal * (qVal - r) - (bx - ax) * (r - 1));
        q = (qVal - 1) * (r - 1) * (s - 1);
      }

      if (p > 0) {
        q = -q;
      }
      p = Math.abs(p);

      const min1 = 3 * xm * q - Math.abs(tol1 * q);
      const min2 = Math.abs(e * q);
      if (2 * p < Math.min(min1, min2)) {
        e = d;
        d = p / q;
      } else {
        d = xm;
        e = d;
      }
    } else {
      d = xm;
      e = d;
    }

    ax = bx;
    fa = fb;
    if (Math.abs(d) > tol1) {
      bx += d;
    } else {
      bx += xm >= 0 ? tol1 : -tol1;
    }
    fb = evalSafe(f, bx);
    if (!Number.isFinite(fb)) {
      fail(-2);
    }
  }

  fail(-2);
}

/**
 * Automatically brackets a root starting from `[lo, hiInit]` (subdividing if needed
 * and expanding geometrically up to `hiMax`), then refines with `brent`.
 */
export function findBracketAndSolve(f, lo, hiInit, hiMax, tol = 1e-10) {
  if (
    !Number.isFinite(lo) ||
    !Number.isFinite(hiInit) ||
    !Number.isFinite(hiMax) ||
    !Number.isFinite(tol) ||
    tol <= 0 ||
    lo >= hiInit ||
    hiInit > hiMax
  ) {
    fail(-2);
  }

  const fa = evalSafe(f, lo);
  if (fa === 0) {
    return lo;
  }
  const fb = evalSafe(f, hiInit);
  if (fb === 0) {
    return hiInit;
  }
  if (oppositeSign(fa, fb)) {
    return brent(f, lo, hiInit, tol, 200);
  }

  if (lo > 0) {
    const nLog = 64;
    const ratio = Math.pow(hiInit / lo, 1 / nLog);
    let x0 = lo;
    let f0 = fa;
    for (let i = 1; i <= nLog; i++) {
      const x1 = i === nLog ? hiInit : x0 * ratio;
      const f1 = evalSafe(f, x1);
      if (f1 === 0) {
        return x1;
      }
      if (oppositeSign(f0, f1)) {
        return brent(f, x0, x1, tol, 200);
      }
      x0 = x1;
      f0 = f1;
    }
  }

  const nLin = 48;
  const dx = (hiInit - lo) / nLin;
  let x0 = lo;
  let f0 = fa;
  for (let i = 1; i <= nLin; i++) {
    const x1 = i === nLin ? hiInit : lo + i * dx;
    const f1 = evalSafe(f, x1);
    if (f1 === 0) {
      return x1;
    }
    if (oppositeSign(f0, f1)) {
      return brent(f, x0, x1, tol, 200);
    }
    x0 = x1;
    f0 = f1;
  }

  let prevX = hiInit;
  let prevF = fb;
  for (let iter = 0; iter < 80; iter++) {
    if (prevX >= hiMax) {
      break;
    }
    const nextX =
      prevX <= 0
        ? Math.min(prevX + Math.max(hiInit - lo, 1), hiMax)
        : Math.min(prevX * 2, hiMax);
    if (nextX <= prevX) {
      break;
    }
    const nextF = evalSafe(f, nextX);
    if (nextF === 0) {
      return nextX;
    }
    if (oppositeSign(prevF, nextF)) {
      return brent(f, prevX, nextX, tol, 200);
    }
    if (!Number.isFinite(prevF) && oppositeSign(fa, nextF)) {
      return brent(f, lo, nextX, tol, 200);
    }
    prevX = nextX;
    prevF = nextF;
  }

  fail(-2);
}

/**
 * Composite Simpson's rule over `[a, b]` with `nEven` subintervals.
 */
export function simpson(f, a, b, nEven) {
  if (a === b) {
    return 0;
  }
  let n = nEven | 0;
  if (n < 2) {
    n = 2;
  } else if (n % 2 !== 0) {
    n += 1;
  }
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    const coeff = i % 2 === 1 ? 4 : 2;
    sum += coeff * f(x);
  }
  return (sum * h) / 3;
}

const GL16_NODES_WEIGHTS = [
  [0.09501250983763744019, 0.18945061045506849629],
  [0.28160355077925891323, 0.18260341504492358887],
  [0.45801677765722738634, 0.16915651939500253819],
  [0.61787624440264374845, 0.14959598881657673208],
  [0.75540440835500303390, 0.12462897125553387205],
  [0.86563120238783174388, 0.09515851168249278481],
  [0.94457502307323257608, 0.06225352393864789286],
  [0.98940093499164993260, 0.02715245941175409485],
];

/**
 * Exact 16-point Gauss-Legendre quadrature over `[a, b]`.
 */
export function gaussLegendre16(f, a, b) {
  if (a === b) {
    return 0;
  }
  const mid = 0.5 * (a + b);
  const half = 0.5 * (b - a);
  let sum = 0;
  for (let i = 0; i < GL16_NODES_WEIGHTS.length; i++) {
    const [x, w] = GL16_NODES_WEIGHTS[i];
    const dx = half * x;
    sum += w * (f(mid - dx) + f(mid + dx));
  }
  return half * sum;
}
