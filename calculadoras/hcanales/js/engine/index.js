/**
 * Unified pure-JavaScript hydraulic engine facade.
 */

import {
  calcUniformRaw,
  calcNaturalSectionRaw,
  calcCircularElementsRaw,
} from "./uniform.js";
import { calcCriticalRaw } from "./critical.js";
import { calcOptimalRaw } from "./optimal.js";
import { calcJumpRaw, calcSpecificForceCurveRaw } from "./jump.js";
import { calcBackwaterRaw } from "./backwater.js";
import {
  calcOrificeRaw,
  calcGateRaw,
  calcWeirRaw,
  calcLateralWeirRaw,
  calcTransitionRaw,
  calcLossesRaw,
} from "./structures.js";

export class HCanalesEngine {
  #g;

  constructor(gravity = 9.81) {
    this.#g = 9.81;
    this.setGravity(gravity);
  }

  setGravity(g) {
    const val = Number(g);
    if (Number.isFinite(val) && val > 0) {
      this.#g = val;
    }
  }

  getGravity() {
    return this.#g;
  }

  #timed(fn) {
    const t0 = performance.now();
    const res = fn();
    const elapsedUs = Math.max(
      0,
      Number(((performance.now() - t0) * 1000).toFixed(1))
    );
    return { ...res, elapsedUs };
  }

  calcUniform(params = {}) {
    return this.#timed(() => calcUniformRaw(params, this.#g));
  }

  calcNaturalSection(params = {}) {
    return this.#timed(() => calcNaturalSectionRaw(params, this.#g));
  }

  calcCritical(params = {}) {
    return this.#timed(() => calcCriticalRaw(params, this.#g));
  }

  calcOptimal(params = {}) {
    return this.#timed(() => calcOptimalRaw(params, this.#g));
  }

  calcJump(params = {}) {
    return this.#timed(() => calcJumpRaw(params, this.#g));
  }

  calcSpecificForceCurve(params = {}) {
    return this.#timed(() => calcSpecificForceCurveRaw(params, this.#g));
  }

  calcCircularElements(nPts = 60) {
    return this.#timed(() => calcCircularElementsRaw(nPts));
  }

  calcBackwater(params = {}) {
    return this.#timed(() => calcBackwaterRaw(params, this.#g));
  }

  calcOrifice(params = {}) {
    return this.#timed(() => calcOrificeRaw(params, this.#g));
  }

  calcGate(params = {}) {
    return this.#timed(() => calcGateRaw(params, this.#g));
  }

  calcWeir(params = {}) {
    return this.#timed(() => calcWeirRaw(params, this.#g));
  }

  calcLateralWeir(params = {}) {
    return this.#timed(() => calcLateralWeirRaw(params, this.#g));
  }

  calcTransition(params = {}) {
    return this.#timed(() => calcTransitionRaw(params, this.#g));
  }

  calcLosses(params = {}) {
    return this.#timed(() => calcLossesRaw(params, this.#g));
  }
}

export default HCanalesEngine;
