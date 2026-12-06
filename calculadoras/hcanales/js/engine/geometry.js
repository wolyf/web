/**
 * Hydraulic cross-section geometry and basic flow relations for HCanales Web.
 * Pure JS ES module hydraulic geometry, section properties, and error codes.
 */

export const ERROR_MESSAGES = {
  [-1]: "Parámetros hidráulicos inválidos",
  [-2]: "Sin convergencia numérica o sin raíz física para los datos ingresados",
  [-3]: "Geometría inválida o tirante fuera de rango (ej. y >= D)",
  [-4]: "Régimen hidráulico incompatible con la condición indicada",
};

export class HydraulicError extends Error {
  constructor(code, message) {
    super(
      message ||
        ERROR_MESSAGES[code] ||
        `Error interno del motor hidráulico (código ${code})`
    );
    this.name = "HydraulicError";
    this.code = code;
  }
}

export function fail(code, message) {
  throw new HydraulicError(code, message);
}

/**
 * Builds a validated Section object from ABI section type code and parameters.
 * Codes: 0=Trapezoidal, 1=Rectangular, 2=Triangular, 3=Parabolic, 4=Circular.
 */
export function sectionFromCode(secType, p1 = 0, p2 = 0, p3 = 0) {
  switch (secType) {
    case 0: {
      if (
        !Number.isFinite(p1) ||
        !Number.isFinite(p2) ||
        !Number.isFinite(p3) ||
        p1 < 0 ||
        p2 < 0 ||
        p3 < 0 ||
        (p1 === 0 && p2 + p3 <= 0)
      ) {
        fail(-1);
      }
      return { type: "trapezoidal", b: p1, z1: p2, z2: p3 };
    }
    case 1: {
      if (!Number.isFinite(p1) || p1 <= 0) {
        fail(-1);
      }
      return { type: "trapezoidal", b: p1, z1: 0, z2: 0 };
    }
    case 2: {
      if (
        !Number.isFinite(p2) ||
        !Number.isFinite(p3) ||
        p2 < 0 ||
        p3 < 0 ||
        p2 + p3 <= 0
      ) {
        fail(-1);
      }
      return { type: "trapezoidal", b: 0, z1: p2, z2: p3 };
    }
    case 3: {
      if (!Number.isFinite(p1) || p1 <= 0) {
        fail(-1);
      }
      return { type: "parabolic", k: p1 };
    }
    case 4: {
      if (!Number.isFinite(p1) || p1 <= 0) {
        fail(-1);
      }
      return { type: "circular", d: p1 };
    }
    default:
      fail(-1);
  }
}

/**
 * Computes wetted geometric and hydrostatic properties of `sec` at flow depth `y`.
 */
export function props(sec, y) {
  if (!Number.isFinite(y) || y <= 0 || !sec || typeof sec !== "object") {
    fail(-1);
  }

  let area;
  let perimeter;
  let topWidth;
  let centroidMoment;

  switch (sec.type) {
    case "trapezoidal": {
      const { b, z1, z2 } = sec;
      if (
        !Number.isFinite(b) ||
        !Number.isFinite(z1) ||
        !Number.isFinite(z2) ||
        b < 0 ||
        z1 < 0 ||
        z2 < 0 ||
        (b === 0 && z1 + z2 <= 0)
      ) {
        fail(-1);
      }
      const zm = 0.5 * (z1 + z2);
      area = b * y + zm * y * y;
      perimeter = b + y * (Math.sqrt(1 + z1 * z1) + Math.sqrt(1 + z2 * z2));
      topWidth = b + (z1 + z2) * y;
      centroidMoment = 0.5 * b * y * y + (1 / 3) * zm * y * y * y;
      break;
    }
    case "parabolic": {
      const { k } = sec;
      if (!Number.isFinite(k) || k <= 0) {
        fail(-1);
      }
      const sy = Math.sqrt(y);
      area = (2 / 3) * k * y * sy;
      topWidth = k * sy;
      const x = (4 * sy) / k;
      if (x < 1e-4) {
        const x2 = x * x;
        perimeter = topWidth * (1 + x2 / 6 - (x2 * x2) / 40);
      } else {
        const s = Math.sqrt(1 + x * x);
        perimeter = 0.5 * topWidth * (s + Math.log(x + s) / x);
      }
      centroidMoment = (4 / 15) * k * Math.pow(y, 2.5);
      break;
    }
    case "circular": {
      const { d } = sec;
      if (!Number.isFinite(d) || d <= 0) {
        fail(-1);
      }
      if (y >= d) {
        fail(-3);
      }
      const r = 0.5 * d;
      const cosA = Math.max(-1, Math.min(1, 1 - y / r));
      const alpha = Math.acos(cosA);
      const sinA = Math.sin(alpha);
      area = r * r * (alpha - sinA * cosA);
      perimeter = 2 * r * alpha;
      topWidth = 2 * r * sinA;
      centroidMoment =
        r * r * r * ((2 / 3) * sinA * sinA * sinA - cosA * (alpha - sinA * cosA));
      break;
    }
    default:
      fail(-1);
  }

  if (
    !Number.isFinite(area) ||
    !Number.isFinite(perimeter) ||
    !Number.isFinite(topWidth) ||
    area <= 0 ||
    perimeter <= 0 ||
    topWidth <= 0
  ) {
    fail(-3);
  }

  return {
    y,
    area,
    perimeter,
    radius: area / perimeter,
    topWidth,
    hydDepth: area / topWidth,
    centroidMoment,
  };
}

/**
 * Section conveyance K = A * R^(2/3) / n.
 */
export function conveyance(sec, y, n) {
  if (!Number.isFinite(n) || n <= 0) {
    fail(-1);
  }
  const gp = props(sec, y);
  return (gp.area * Math.pow(gp.radius, 2 / 3)) / n;
}

/**
 * Uniform-flow discharge via Manning's equation Q = K * sqrt(S).
 */
export function manningQ(sec, y, n, s) {
  if (!Number.isFinite(s) || s < 0) {
    fail(-1);
  }
  const k = conveyance(sec, y, n);
  return k * Math.sqrt(s);
}

/**
 * Friction slope S_f = (Q / K)^2.
 */
export function frictionSlope(sec, y, q, n) {
  if (!Number.isFinite(q) || q < 0) {
    fail(-1);
  }
  const k = conveyance(sec, y, n);
  const ratio = q / k;
  return ratio * ratio;
}

/**
 * Specific energy E = y + Q^2 / (2 * g * A^2).
 */
export function specificEnergy(sec, y, q, g) {
  if (!Number.isFinite(q) || q < 0 || !Number.isFinite(g) || g <= 0) {
    fail(-1);
  }
  const gp = props(sec, y);
  return y + (q * q) / (2 * g * gp.area * gp.area);
}

/**
 * Froude number Fr = V / sqrt(g * D_h).
 */
export function froude(sec, y, q, g) {
  if (!Number.isFinite(q) || q < 0 || !Number.isFinite(g) || g <= 0) {
    fail(-1);
  }
  const gp = props(sec, y);
  return q / gp.area / Math.sqrt(g * gp.hydDepth);
}

/**
 * Specific force (momentum function) M = A * z_bar + Q^2 / (g * A).
 */
export function specificForce(sec, y, q, g) {
  if (!Number.isFinite(q) || q < 0 || !Number.isFinite(g) || g <= 0) {
    fail(-1);
  }
  const gp = props(sec, y);
  return gp.centroidMoment + (q * q) / (g * gp.area);
}

/**
 * Computes hydraulic properties for an irregular polygonal natural channel at water surface elevation `wse`.
 * `compositeMode`: 0 = Horton-Einstein equivalent roughness, 1 = sum of vertical-slice conveyances.
 */
export function naturalProps(xs, zs, segNs, wse, compositeMode) {
  if (
    !xs ||
    !zs ||
    !segNs ||
    xs.length < 3 ||
    xs.length !== zs.length ||
    segNs.length < xs.length - 1 ||
    !Number.isFinite(wse) ||
    (compositeMode !== 0 && compositeMode !== 1)
  ) {
    fail(-1);
  }

  const nPts = xs.length;
  let zMin = Infinity;
  for (let i = 0; i < nPts; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(zs[i])) {
      fail(-1);
    }
    if (i + 1 < nPts) {
      if (!Number.isFinite(xs[i + 1]) || xs[i + 1] <= xs[i]) {
        fail(-1);
      }
      if (!Number.isFinite(segNs[i]) || segNs[i] <= 0) {
        fail(-1);
      }
    }
    if (zs[i] < zMin) {
      zMin = zs[i];
    }
  }

  const yMax = wse - zMin;
  if (yMax <= 0) {
    fail(-3);
  }

  let area = 0;
  let perimeter = 0;
  let topWidth = 0;
  let sumPn15 = 0;
  let sumK = 0;

  for (let i = 0; i < nPts - 1; i++) {
    const dxFull = xs[i + 1] - xs[i];
    const d0 = wse - zs[i];
    const d1 = wse - zs[i + 1];

    let da;
    let dp;
    let dt;

    if (d0 <= 0 && d1 <= 0) {
      continue;
    } else if (d0 > 0 && d1 > 0) {
      const dz = zs[i + 1] - zs[i];
      da = 0.5 * (d0 + d1) * dxFull;
      dp = Math.hypot(dxFull, dz);
      dt = dxFull;
    } else if (d0 > 0) {
      const dxWet = (dxFull * d0) / (d0 - d1);
      da = 0.5 * d0 * dxWet;
      dp = Math.hypot(dxWet, d0);
      dt = dxWet;
    } else {
      const dxWet = (dxFull * d1) / (d1 - d0);
      da = 0.5 * d1 * dxWet;
      dp = Math.hypot(dxWet, d1);
      dt = dxWet;
    }

    if (da <= 0 || dp <= 0 || dt <= 0) {
      continue;
    }

    area += da;
    perimeter += dp;
    topWidth += dt;

    const ni = segNs[i];
    if (compositeMode === 0) {
      sumPn15 += dp * Math.pow(ni, 1.5);
    } else {
      sumK += (da * Math.pow(da / dp, 2 / 3)) / ni;
    }
  }

  if (area <= 0 || perimeter <= 0 || topWidth <= 0) {
    fail(-3);
  }

  const r = area / perimeter;
  let nEq;
  let conveyanceK;
  if (compositeMode === 0) {
    nEq = Math.pow(sumPn15 / perimeter, 2 / 3);
    conveyanceK = (area * Math.pow(r, 2 / 3)) / nEq;
  } else {
    if (sumK <= 0) {
      fail(-3);
    }
    nEq = (area * Math.pow(r, 2 / 3)) / sumK;
    conveyanceK = sumK;
  }

  return { area, perimeter, topWidth, nEq, conveyanceK, yMax };
}
