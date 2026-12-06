/**
 * Módulo 1: Flujo Uniforme (Manning) en Secciones Prismáticas y Sección Natural Irregular.
 */

import {
  helpTip,
  renderDiagnosis,
  renderInlineMath,
  renderStory,
  renderStudyPanel,
  stepItem,
  bindSlider,
  texBlock,
} from "./didactic_kit.js";

const SECTION_NAMES = {
  0: "Trapezoidal",
  1: "Rectangular",
  2: "Triangular",
  3: "Parabólica",
  4: "Circular",
};

const ALL_MODES = [
  { id: 0, label: "Tirante normal (yn)", sections: [0, 1, 2, 3, 4] },
  { id: 1, label: "Caudal (Q)", sections: [0, 1, 2, 3, 4] },
  { id: 2, label: "Ancho de solera (b)", sections: [0, 1] },
  { id: 3, label: "Pendiente longitudinal (S)", sections: [0, 1, 2, 3, 4] },
  { id: 4, label: "Rugosidad de Manning (n)", sections: [0, 1, 2, 3, 4] },
  { id: 5, label: "Diámetro (D, dado y/D)", sections: [4] },
  { id: 6, label: "Talud simétrico (Z)", sections: [0, 2] },
];

const PRISMATIC_PRESETS = [
  {
    label: "Trapecio típico",
    story:
      "Canal principal de riego revestido en concreto ($n = 0.015$) con taludes $1.5\\text{H}:1\\text{V}$ que conduce $3.5\\text{ m}^3/\\text{s}$ con pendiente suave $S = 0.001$.",
    secType: 0,
    mode: 0,
    q: 3.5,
    y: 1.0,
    b: 2.0,
    z1: 1.5,
    z2: 1.5,
    k: 2.0,
    d: 1.2,
    n: 0.015,
    s: 0.001,
  },
  {
    label: "Rectangular hormigón",
    story:
      "Canaleta urbana rectangular de hormigón armado ($b = 2.5\\text{ m}$, $n = 0.014$) dimensionada para drenaje pluvial de $4.0\\text{ m}^3/\\text{s}$.",
    secType: 1,
    mode: 0,
    q: 4.0,
    y: 1.0,
    b: 2.5,
    z1: 0,
    z2: 0,
    k: 2.0,
    d: 1.2,
    n: 0.014,
    s: 0.0012,
  },
  {
    label: "Triangular cuneta",
    story:
      "Cuneta vial triangular simétrica ($Z = 2.0$, $n = 0.016$) para captación de escorrentía superficial de $0.8\\text{ m}^3/\\text{s}$ con pendiente de $0.004$.",
    secType: 2,
    mode: 0,
    q: 0.8,
    y: 0.5,
    b: 0,
    z1: 2.0,
    z2: 2.0,
    k: 2.0,
    d: 1.2,
    n: 0.016,
    s: 0.004,
  },
  {
    label: "Parabólica",
    story:
      "Acequia parabólica en tierra firme ($k = 2.2\\text{ m}^{1/2}$, equivalente a espejo $T_0 = 2.2\\text{ m}$ para tirante $y_0 = 1.0\\text{ m}$) conduciendo $1.8\\text{ m}^3/\\text{s}$.",
    secType: 3,
    mode: 0,
    q: 1.8,
    y: 0.8,
    b: 2.0,
    z1: 1.5,
    z2: 1.5,
    k: 2.2,
    d: 1.2,
    n: 0.020,
    s: 0.0015,
  },
  {
    label: "Alcantarilla circular",
    story:
      "Alcantarilla circular de concreto ($D = 1.2\\text{ m}$, $n = 0.013$) trabajando parcialmente llena a lámina libre con $Q = 0.65\\text{ m}^3/\\text{s}$.",
    secType: 4,
    mode: 0,
    q: 0.65,
    y: 0.6,
    b: 2.0,
    z1: 1.5,
    z2: 1.5,
    k: 2.0,
    d: 1.2,
    n: 0.013,
    s: 0.002,
  },
];

const NATURAL_PRESETS = [
  {
    label: "Río con planicie",
    story:
      "Río aluvial compuesto: cauce principal profundo y liso ($n \\approx 0.028\\text{–}0.030$) flanqueado por planicies de inundación vegetadas ($n \\approx 0.042\\text{–}0.050$).",
    mode: 0,
    compositeMode: 0,
    qOrWse: 103.0,
    s: 0.0008,
    nGlobal: 0.035,
    points: [
      { x: 0, z: 105.0, n: 0.050 },
      { x: 10, z: 103.2, n: 0.045 },
      { x: 18, z: 102.8, n: 0.040 },
      { x: 22, z: 100.4, n: 0.030 },
      { x: 28, z: 100.0, n: 0.028 },
      { x: 34, z: 100.3, n: 0.030 },
      { x: 38, z: 102.7, n: 0.042 },
      { x: 48, z: 103.1, n: 0.048 },
      { x: 56, z: 105.0, n: 0.050 },
    ],
  },
  {
    label: "Cauce de montaña",
    story:
      "Quebrada de alta pendiente ($S = 0.006$) con lecho pedregoso ($n \\approx 0.038\\text{–}0.055$); para $Q = 18.5\\text{ m}^3/\\text{s}$ se determina la cota $\\text{WSE}$ de equilibrio.",
    mode: 1,
    compositeMode: 1,
    qOrWse: 18.5,
    s: 0.006,
    nGlobal: 0.042,
    points: [
      { x: 0, z: 14.0, n: 0.055 },
      { x: 3, z: 11.8, n: 0.048 },
      { x: 6, z: 10.4, n: 0.040 },
      { x: 9, z: 10.0, n: 0.038 },
      { x: 12, z: 10.5, n: 0.040 },
      { x: 15, z: 12.1, n: 0.050 },
      { x: 18, z: 14.2, n: 0.055 },
    ],
  },
  {
    label: "Canal + bermas",
    story:
      "Canal central revestido en concreto ($n = 0.014$) con bermas laterales en tierra y pasto ($n = 0.032\\text{–}0.035$) para conducción de crecientes.",
    mode: 0,
    compositeMode: 1,
    qOrWse: 2.6,
    s: 0.001,
    nGlobal: 0.025,
    points: [
      { x: 0, z: 3.5, n: 0.035 },
      { x: 3, z: 2.0, n: 0.032 },
      { x: 7, z: 1.9, n: 0.015 },
      { x: 8.5, z: 0.0, n: 0.014 },
      { x: 12.5, z: 0.0, n: 0.014 },
      { x: 14, z: 1.9, n: 0.032 },
      { x: 18, z: 2.0, n: 0.035 },
      { x: 21, z: 3.5, n: 0.035 },
    ],
  },
];

function fmt(val, dec = 4) {
  if (typeof val !== "number" || !Number.isFinite(val)) return "--";
  if (Math.abs(val) >= 10000) return val.toFixed(1);
  if (Math.abs(val) >= 100) return val.toFixed(Math.min(dec, 2));
  if (Math.abs(val) > 0 && Math.abs(val) < 0.001) return val.toFixed(6);
  return val.toFixed(dec);
}

function fmtSlope(val) {
  if (typeof val !== "number" || !Number.isFinite(val)) return "--";
  if (Math.abs(val) < 0.01 && val !== 0) return val.toFixed(6);
  return val.toFixed(5);
}

function fmtInput(val) {
  if (typeof val !== "number" || !Number.isFinite(val)) return "";
  return Number(val.toPrecision(8)).toString();
}

function regimeBadgeClass(regimeCode) {
  if (regimeCode === 0) return "badge-crit";
  return regimeCode < 0 ? "badge-sub" : "badge-sup";
}

function kpiCard(label, value, unit = "", highlight = false, tipKey = "") {
  return `<div class="kpi-card${highlight ? " highlight" : ""}">
    <span class="kpi-label">${label}${tipKey ? helpTip(tipKey) : ""}</span>
    <span class="kpi-value" title="${value}">${value}</span>
    ${unit ? `<span class="kpi-unit">${unit}</span>` : ""}
  </div>`;
}

function buildPrismaticGeometryMath(secType, res) {
  const y = fmt(res.y, 4);
  if (secType === 0) {
    const b = fmt(res.p1, 3);
    const zAvg = fmt(0.5 * (res.p2 + res.p3), 3);
    return texBlock(
      `A = (b + Z \\cdot y) \\cdot y = (${b} + ${zAvg} \\cdot ${y}) \\cdot ${y} = ${fmt(res.A, 4)}\\text{ m}^2`
    );
  }
  if (secType === 1) {
    const b = fmt(res.p1, 3);
    return texBlock(
      `A = b \\cdot y = ${b} \\cdot ${y} = ${fmt(res.A, 4)}\\text{ m}^2, \\quad P = b + 2 \\cdot y = ${b} + 2 \\cdot ${y} = ${fmt(res.P, 4)}\\text{ m}`
    );
  }
  if (secType === 2) {
    const z1 = fmt(res.p2, 3);
    const z2 = fmt(res.p3, 3);
    return texBlock(
      `A = \\frac{Z_1 + Z_2}{2} \\cdot y^2 = \\frac{${z1} + ${z2}}{2} \\cdot ${y}^2 = ${fmt(res.A, 4)}\\text{ m}^2`
    );
  }
  if (secType === 3) {
    const k = fmt(res.p1, 3);
    return texBlock(
      `A = \\frac{2}{3} \\cdot k \\cdot y^{\\frac{3}{2}} = \\frac{2}{3} \\cdot ${k} \\cdot ${y}^{1.5} = ${fmt(res.A, 4)}\\text{ m}^2`
    );
  }
  const d = fmt(res.p1, 3);
  const yd = res.p1 > 0 ? res.y / res.p1 : 0;
  return texBlock(
    `\\frac{y}{D} = \\frac{${y}}{${d}} = ${fmt(yd, 4)}, \\quad A = ${fmt(res.A, 4)}\\text{ m}^2, \\quad P = ${fmt(res.P, 4)}\\text{ m}`
  );
}

export function mountUniform(container, ctx) {
  let activeSubtab = "prismatic";

  // Estado inicial prismático
  const pState = {
    secType: 0,
    mode: 0,
    q: 3.5,
    y: 1.0,
    b: 2.0,
    z1: 1.5,
    z2: 1.5,
    k: 2.2,
    d: 1.2,
    n: 0.015,
    s: 0.001,
  };

  // Estado inicial sección natural
  const nState = {
    mode: 0,
    compositeMode: 0,
    qOrWse: NATURAL_PRESETS[0].qOrWse,
    s: NATURAL_PRESETS[0].s,
    nGlobal: NATURAL_PRESETS[0].nGlobal,
    points: NATURAL_PRESETS[0].points.map((pt) => ({ ...pt })),
  };

  container.innerHTML = `
    <div class="subtabs" role="tablist" aria-label="Tipo de sección">
      <button type="button" class="subtab active" data-subtab="prismatic" role="tab" aria-selected="true">
        Secciones Prismáticas
      </button>
      <button type="button" class="subtab" data-subtab="natural" role="tab" aria-selected="false">
        Sección Natural (Cauce Irregular)
      </button>
    </div>

    <section data-pane="prismatic">
      <div class="module-grid">
        <div class="module-col">
          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Parámetros · Sección Prismática</h2>
            </div>

            <div class="preset-bar" data-p-presets>
              ${PRISMATIC_PRESETS.map(
                (p, idx) =>
                  `<button type="button" class="btn btn-sm btn-ghost" data-preset="${idx}">${p.label}</button>`
              ).join("")}
            </div>
            <div id="u-preset-story" class="preset-story" style="margin-bottom: 12px;"></div>

            <div class="form-grid">
              <div class="field field-full">
                <label for="u-sec-type">Tipo de sección</label>
                <select id="u-sec-type">
                  <option value="0">Trapezoidal</option>
                  <option value="1">Rectangular</option>
                  <option value="2">Triangular</option>
                  <option value="3">Parabólica</option>
                  <option value="4">Circular</option>
                </select>
              </div>

              <div class="field field-full">
                <label for="u-mode">Incógnita a calcular</label>
                <select id="u-mode"></select>
              </div>

              <div class="field" data-wrap="q">
                <label for="u-q"><span class="label-text">Caudal (Q)</span>${helpTip("Q")}</label>
                <div class="input-group">
                  <input id="u-q" type="number" step="any" min="0" />
                  <span class="unit">m³/s</span>
                </div>
                <div class="slider-wrap" data-slider-wrap="q">
                  <span class="slider-bound">0.1</span>
                  <input id="u-q-slider" type="range" min="0.1" max="50" step="0.1" aria-label="Deslizador de caudal Q" />
                  <span class="slider-bound">50</span>
                </div>
              </div>

              <div class="field" data-wrap="y">
                <label for="u-y" id="u-y-label"><span class="label-text" id="u-y-label-text">Tirante normal (yn)</span>${helpTip("yn")}</label>
                <div class="input-group">
                  <input id="u-y" type="number" step="any" min="0" />
                  <span class="unit" id="u-y-unit">m</span>
                </div>
              </div>

              <div class="field" data-wrap="b">
                <label for="u-b"><span class="label-text">Ancho de solera (b)</span>${helpTip("b")}</label>
                <div class="input-group">
                  <input id="u-b" type="number" step="any" min="0" />
                  <span class="unit">m</span>
                </div>
              </div>

              <div class="field" data-wrap="z1">
                <label for="u-z1"><span class="label-text">Talud izquierdo (Z₁)</span>${helpTip("Z")}</label>
                <div class="input-group">
                  <input id="u-z1" type="number" step="any" min="0" />
                  <span class="unit">H:V</span>
                </div>
              </div>

              <div class="field" data-wrap="z2">
                <label for="u-z2"><span class="label-text">Talud derecho (Z₂)</span>${helpTip("Z")}</label>
                <div class="input-group">
                  <input id="u-z2" type="number" step="any" min="0" />
                  <span class="unit">H:V</span>
                </div>
              </div>

              <div class="field" data-wrap="k">
                <label for="u-k"><span class="label-text">Parámetro parabólico (k = T/√y)</span>${helpTip("k")}</label>
                <div class="input-group">
                  <input id="u-k" type="number" step="any" min="0" />
                  <span class="unit">m^½</span>
                </div>
              </div>

              <div id="u-parab-helper" class="field field-full hidden">
                <div class="preset-story" style="margin-top: 0;">
                  <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px;">
                    <strong id="u-parab-title" class="katex-prose"></strong>
                    <span id="u-parab-preview" class="status-meta katex-prose"></span>
                  </div>
                  <div style="display: grid; grid-template-columns: 1fr 1fr auto; gap: 6px; align-items: end;">
                    <div class="field">
                      <label for="u-parab-t0">Espejo ref. T₀ (m)</label>
                      <input id="u-parab-t0" type="number" step="0.1" min="0.01" value="2.2" />
                    </div>
                    <div class="field">
                      <label for="u-parab-y0">Tirante ref. y₀ (m)</label>
                      <input id="u-parab-y0" type="number" step="0.1" min="0.01" value="1.0" />
                    </div>
                    <button type="button" class="btn btn-sm" id="u-parab-apply">Aplicar k</button>
                  </div>
                </div>
              </div>

              <div class="field" data-wrap="d">
                <label for="u-d"><span class="label-text">Diámetro (D)</span>${helpTip("D")}</label>
                <div class="input-group">
                  <input id="u-d" type="number" step="any" min="0" />
                  <span class="unit">m</span>
                </div>
              </div>

              <div class="field" data-wrap="s">
                <label for="u-s"><span class="label-text">Pendiente (S)</span>${helpTip("S")}</label>
                <div class="input-group">
                  <input id="u-s" type="number" step="any" min="0" />
                  <span class="unit">m/m</span>
                </div>
                <div class="slider-wrap" data-slider-wrap="s">
                  <span class="slider-bound">0.0001</span>
                  <input id="u-s-slider" type="range" min="0.0001" max="0.03" step="0.0001" aria-label="Deslizador de pendiente S" />
                  <span class="slider-bound">0.03</span>
                </div>
              </div>

              <div class="field" data-wrap="n">
                <label for="u-n"><span class="label-text">Rugosidad Manning (n)</span>${helpTip("n")}</label>
                <div class="input-group">
                  <input id="u-n" name="n" type="number" step="0.001" min="0" />
                  <button type="button" class="btn btn-sm" id="u-pick-n" title="Elegir de tabla de Manning">Tabla n</button>
                </div>
                <div class="slider-wrap" data-slider-wrap="n">
                  <span class="slider-bound">0.009</span>
                  <input id="u-n-slider" type="range" min="0.009" max="0.08" step="0.001" aria-label="Deslizador de rugosidad Manning n" />
                  <span class="slider-bound">0.08</span>
                </div>
              </div>
            </div>

            <div style="margin-top: 14px; display: flex; gap: 8px;">
              <button type="button" class="btn btn-primary" id="u-calc-btn" style="flex: 1;">
                Calcular Flujo Uniforme
              </button>
            </div>
          </div>
        </div>

        <div class="results-stack">
          <div id="u-error" class="alert alert-error hidden" role="alert"></div>

          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Resultados Hidráulicos</h2>
              <span id="u-regime-badge" class="badge">Régimen: --</span>
            </div>
            <div id="u-kpis" class="kpi-grid"></div>
          </div>

          <div id="u-diagnosis"></div>

          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Sección Transversal y Tirantes</h2>
              <span id="u-sec-subtitle" class="status-meta"></span>
            </div>
            <div class="schematic-pair">
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Sección Transversal</span>
                </div>
                <div class="canvas-wrap-sm">
                  <canvas id="u-canvas"></canvas>
                </div>
              </div>
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Perfil Longitudinal Esquemático</span>
                  <span class="schematic-tag">Referencia esquemática</span>
                </div>
                <div class="canvas-wrap-sm">
                  <canvas id="u-long-canvas"></canvas>
                </div>
              </div>
            </div>
          </div>

          <div id="u-circular-panel" class="panel hidden">
            <div class="panel-header">
              <h2 class="panel-title">Curva Adimensional · Conducto Circular</h2>
              <span class="status-meta">y/D vs Q/Q₀, V/V₀, A/A₀, R/R₀</span>
            </div>
            <div class="canvas-wrap">
              <canvas id="u-circular-canvas"></canvas>
            </div>
          </div>

          <div id="u-study"></div>
        </div>
      </div>
    </section>

    <section data-pane="natural" class="hidden">
      <div class="module-grid">
        <div class="module-col">
          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Parámetros · Cauce Natural</h2>
            </div>

            <div class="preset-bar" data-n-presets>
              ${NATURAL_PRESETS.map(
                (p, idx) =>
                  `<button type="button" class="btn btn-sm btn-ghost" data-npreset="${idx}">${p.label}</button>`
              ).join("")}
            </div>
            <div id="un-preset-story" class="preset-story" style="margin-bottom: 12px;"></div>

            <div class="form-grid">
              <div class="field field-full">
                <label for="un-mode">Modo de cálculo</label>
                <select id="un-mode">
                  <option value="0">Dado nivel de agua (WSE) → Calcular Q</option>
                  <option value="1">Dado caudal (Q) → Calcular WSE</option>
                </select>
              </div>

              <div class="field field-full">
                <label for="un-comp">Método de rugosidad compuesta</label>
                <select id="un-comp">
                  <option value="0">Horton–Einstein (n equivalente ponderado)</option>
                  <option value="1">Suma de conductividades (subsecciones Kᵢ)</option>
                </select>
              </div>

              <div class="field field-full">
                <label for="un-qwse" id="un-qwse-label"><span class="label-text">Cota de superficie libre (WSE)</span>${helpTip("WSE")}</label>
                <div class="input-group">
                  <input id="un-qwse" type="number" step="any" />
                  <span class="unit" id="un-qwse-unit">m</span>
                </div>
              </div>

              <div class="field">
                <label for="un-s"><span class="label-text">Pendiente (S)</span>${helpTip("S")}</label>
                <div class="input-group">
                  <input id="un-s" type="number" step="any" min="0" />
                  <span class="unit">m/m</span>
                </div>
              </div>

              <div class="field">
                <label for="un-nglobal"><span class="label-text">Manning global (n)</span>${helpTip("n")}</label>
                <div class="input-group">
                  <input id="un-nglobal" name="n" type="number" step="0.001" min="0" />
                  <button type="button" class="btn btn-sm" id="un-pick-n" title="Elegir de tabla de Manning">Tabla n</button>
                </div>
              </div>
            </div>

            <div style="margin-top: 14px; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
              <span style="font-size: 12px; font-weight: 600; color: var(--muted);">
                Coordenadas (x creciente, cota z, n tramo)
              </span>
              <button type="button" class="btn btn-sm" id="un-add-row">+ Agregar punto</button>
            </div>

            <div class="table-scroll" style="margin-top: 8px; max-height: 260px;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>x (m)</th>
                    <th>z (m)</th>
                    <th>n tramo</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="un-pts-body"></tbody>
              </table>
            </div>

            <div style="margin-top: 12px; display: flex; gap: 8px;">
              <button type="button" class="btn btn-primary" id="un-calc-btn" style="flex: 1;">
                Calcular Sección Natural
              </button>
            </div>
          </div>
        </div>

        <div class="results-stack">
          <div id="un-error" class="alert alert-error hidden" role="alert"></div>

          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Resultados · Sección Natural</h2>
              <span id="un-regime-badge" class="badge">Régimen: --</span>
            </div>
            <div id="un-kpis" class="kpi-grid"></div>
          </div>

          <div id="un-diagnosis"></div>

          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Perfil Transversal del Cauce</h2>
              <span id="un-sec-subtitle" class="status-meta"></span>
            </div>
            <div class="schematic-pair">
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Sección Transversal</span>
                </div>
                <div class="canvas-wrap-sm">
                  <canvas id="un-canvas"></canvas>
                </div>
              </div>
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Perfil Longitudinal Esquemático</span>
                  <span class="schematic-tag">Referencia esquemática</span>
                </div>
                <div class="canvas-wrap-sm">
                  <canvas id="un-long-canvas"></canvas>
                </div>
              </div>
            </div>
          </div>

          <div id="un-study"></div>
        </div>
      </div>
    </section>
  `;

  // Referencias DOM - Tab Prismáticas
  const subtabBtns = container.querySelectorAll("[data-subtab]");
  const panes = {
    prismatic: container.querySelector('[data-pane="prismatic"]'),
    natural: container.querySelector('[data-pane="natural"]'),
  };

  const pStoryEl = container.querySelector("#u-preset-story");
  const secEl = container.querySelector("#u-sec-type");
  const modeEl = container.querySelector("#u-mode");
  const qEl = container.querySelector("#u-q");
  const yEl = container.querySelector("#u-y");
  const yLabelTextEl = container.querySelector("#u-y-label-text");
  const yUnitEl = container.querySelector("#u-y-unit");
  const bEl = container.querySelector("#u-b");
  const z1El = container.querySelector("#u-z1");
  const z2El = container.querySelector("#u-z2");
  const kEl = container.querySelector("#u-k");
  const dEl = container.querySelector("#u-d");
  const sEl = container.querySelector("#u-s");
  const nEl = container.querySelector("#u-n");
  const qSliderEl = container.querySelector("#u-q-slider");
  const sSliderEl = container.querySelector("#u-s-slider");
  const nSliderEl = container.querySelector("#u-n-slider");
  const qSliderWrap = container.querySelector('[data-slider-wrap="q"]');
  const sSliderWrap = container.querySelector('[data-slider-wrap="s"]');
  const nSliderWrap = container.querySelector('[data-slider-wrap="n"]');
  const parabHelperEl = container.querySelector("#u-parab-helper");
  const parabTitleEl = container.querySelector("#u-parab-title");
  const parabT0El = container.querySelector("#u-parab-t0");
  const parabY0El = container.querySelector("#u-parab-y0");
  const parabPreviewEl = container.querySelector("#u-parab-preview");
  const parabApplyBtn = container.querySelector("#u-parab-apply");
  const pickNBtn = container.querySelector("#u-pick-n");
  const calcBtn = container.querySelector("#u-calc-btn");
  const errEl = container.querySelector("#u-error");
  const kpisEl = container.querySelector("#u-kpis");
  const uDiagnosisEl = container.querySelector("#u-diagnosis");
  const regimeBadgeEl = container.querySelector("#u-regime-badge");
  const secSubtitleEl = container.querySelector("#u-sec-subtitle");
  const canvasEl = container.querySelector("#u-canvas");
  const uLongCanvasEl = container.querySelector("#u-long-canvas");
  const circPanelEl = container.querySelector("#u-circular-panel");
  const circCanvasEl = container.querySelector("#u-circular-canvas");
  const uStudyEl = container.querySelector("#u-study");

  const wraps = {
    q: container.querySelector('[data-wrap="q"]'),
    y: container.querySelector('[data-wrap="y"]'),
    b: container.querySelector('[data-wrap="b"]'),
    z1: container.querySelector('[data-wrap="z1"]'),
    z2: container.querySelector('[data-wrap="z2"]'),
    k: container.querySelector('[data-wrap="k"]'),
    d: container.querySelector('[data-wrap="d"]'),
    s: container.querySelector('[data-wrap="s"]'),
    n: container.querySelector('[data-wrap="n"]'),
  };

  // Referencias DOM - Tab Natural
  const nStoryEl = container.querySelector("#un-preset-story");
  const unModeEl = container.querySelector("#un-mode");
  const unCompEl = container.querySelector("#un-comp");
  const unQwseEl = container.querySelector("#un-qwse");
  const unQwseLabelEl = container.querySelector("#un-qwse-label");
  const unQwseUnitEl = container.querySelector("#un-qwse-unit");
  const unSEl = container.querySelector("#un-s");
  const unNGlobalEl = container.querySelector("#un-nglobal");
  const unPickNBtn = container.querySelector("#un-pick-n");
  const unAddRowBtn = container.querySelector("#un-add-row");
  const unPtsBodyEl = container.querySelector("#un-pts-body");
  const unCalcBtn = container.querySelector("#un-calc-btn");
  const unErrEl = container.querySelector("#un-error");
  const unKpisEl = container.querySelector("#un-kpis");
  const unDiagnosisEl = container.querySelector("#un-diagnosis");
  const unRegimeBadgeEl = container.querySelector("#un-regime-badge");
  const unSubtitleEl = container.querySelector("#un-sec-subtitle");
  const unCanvasEl = container.querySelector("#un-canvas");
  const unLongCanvasEl = container.querySelector("#un-long-canvas");
  const unStudyEl = container.querySelector("#un-study");

  function setPrismaticStory(label, story) {
    if (!pStoryEl) return;
    renderStory(pStoryEl, `<strong>${label}:</strong> ${story}`);
  }

  function setNaturalStory(label, story) {
    if (!nStoryEl) return;
    renderStory(nStoryEl, `<strong>${label}:</strong> ${story}`);
  }

  if (parabTitleEl) {
    parabTitleEl.innerHTML = renderInlineMath(
      "Asistente físico: $(T_0, y_0) \\rightarrow k = T_0/\\sqrt{y_0}$",
      { allowHtml: true }
    );
  }

  function updateParabPreview() {
    const t0 = Number(parabT0El.value);
    const y0 = Number(parabY0El.value);
    if (t0 > 0 && y0 > 0) {
      const kCalc = t0 / Math.sqrt(y0);
      parabPreviewEl.innerHTML = renderInlineMath(
        `$k = ${fmt(kCalc, 4)}\\text{ m}^{1/2}$`,
        { allowHtml: true }
      );
      return kCalc;
    }
    parabPreviewEl.innerHTML = renderInlineMath("$k = \\text{--}$", { allowHtml: true });
    return NaN;
  }

  function syncModeOptions() {
    const validModes = ALL_MODES.filter((m) => m.sections.includes(pState.secType));
    if (!validModes.some((m) => m.id === pState.mode)) {
      pState.mode = 0;
    }
    modeEl.innerHTML = validModes
      .map((m) => `<option value="${m.id}">${m.label}</option>`)
      .join("");
    modeEl.value = String(pState.mode);
  }

  function syncPrismaticVisibility() {
    const st = pState.secType;
    const md = pState.mode;

    wraps.b.classList.toggle("hidden", !(st === 0 || st === 1));
    wraps.z1.classList.toggle("hidden", !(st === 0 || st === 2));
    wraps.z2.classList.toggle("hidden", !(st === 0 || st === 2));
    wraps.k.classList.toggle("hidden", st !== 3);
    parabHelperEl.classList.toggle("hidden", st !== 3);
    wraps.d.classList.toggle("hidden", st !== 4);

    if (st === 4 && md === 5) {
      yLabelTextEl.textContent = "Relación tirante/diámetro (y/D)";
      yUnitEl.textContent = "0<y/D<1";
    } else {
      yLabelTextEl.textContent = "Tirante normal (yn)";
      yUnitEl.textContent = "m";
    }

    const inputMap = [
      [qEl, md === 1],
      [yEl, md === 0],
      [bEl, md === 2],
      [sEl, md === 3],
      [nEl, md === 4],
      [dEl, md === 5],
      [z1El, md === 6],
      [z2El, md === 6],
    ];

    for (const [el, isSolved] of inputMap) {
      el.disabled = isSolved;
      el.style.borderColor = isSolved ? "var(--accent)" : "";
      el.style.background = isSolved ? "var(--accent-soft)" : "";
      el.style.fontWeight = isSolved ? "700" : "";
    }

    qSliderEl.disabled = md === 1;
    qSliderWrap.classList.toggle("hidden", md === 1);
    sSliderEl.disabled = md === 3;
    sSliderWrap.classList.toggle("hidden", md === 3);
    nSliderEl.disabled = md === 4;
    nSliderWrap.classList.toggle("hidden", md === 4);
  }

  const sliderHandles = {
    q: bindSlider({
      sliderEl: qSliderEl,
      inputEl: qEl,
      onChange: () => {
        readPrismaticInputs();
        calcPrismatic();
      },
    }),
    s: bindSlider({
      sliderEl: sSliderEl,
      inputEl: sEl,
      onChange: () => {
        readPrismaticInputs();
        calcPrismatic();
      },
    }),
    n: bindSlider({
      sliderEl: nSliderEl,
      inputEl: nEl,
      onChange: () => {
        readPrismaticInputs();
        calcPrismatic();
      },
    }),
  };

  function syncSlidersFromInputs() {
    sliderHandles.q.syncFromInput();
    sliderHandles.s.syncFromInput();
    sliderHandles.n.syncFromInput();
  }

  function writePrismaticInputs() {
    secEl.value = String(pState.secType);
    modeEl.value = String(pState.mode);
    qEl.value = fmtInput(pState.q);
    yEl.value = fmtInput(pState.y);
    bEl.value = fmtInput(pState.b);
    z1El.value = fmtInput(pState.z1);
    z2El.value = fmtInput(pState.z2);
    kEl.value = fmtInput(pState.k);
    dEl.value = fmtInput(pState.d);
    sEl.value = fmtInput(pState.s);
    nEl.value = fmtInput(pState.n);
    syncSlidersFromInputs();
  }

  function readPrismaticInputs() {
    if (pState.mode !== 1) pState.q = Number(qEl.value);
    if (pState.mode !== 0) pState.y = Number(yEl.value);
    if (pState.mode !== 2) pState.b = Number(bEl.value);
    if (pState.mode !== 6) {
      pState.z1 = Number(z1El.value);
      pState.z2 = Number(z2El.value);
    }
    pState.k = Number(kEl.value);
    if (pState.mode !== 5) pState.d = Number(dEl.value);
    if (pState.mode !== 3) pState.s = Number(sEl.value);
    if (pState.mode !== 4) pState.n = Number(nEl.value);
  }

  function getPrismaticParamsForEngine() {
    const st = pState.secType;
    if (st === 0) return { p1: pState.b, p2: pState.z1, p3: pState.z2 };
    if (st === 1) return { p1: pState.b, p2: 0, p3: 0 };
    if (st === 2) return { p1: 0, p2: pState.z1, p3: pState.z2 };
    if (st === 3) return { p1: pState.k, p2: 0, p3: 0 };
    return { p1: pState.d, p2: 0, p3: 0 };
  }

  function mapPrismaticDrawParams(secType, p1, p2, p3) {
    if (secType === 2) {
      return { p1: p2, p2: p3, p3: 0 };
    }
    return { p1, p2, p3 };
  }

  function renderPrismaticDiagnosis(res) {
    const isCritZone = res.regime === 0 || Math.abs(res.F - 1) < 0.12;
    const isSub = res.regime < 0;
    const silting = res.V < 0.60;
    const linedErosion = res.n <= 0.017 && res.V > 3.5;
    const earthErosion = res.n >= 0.020 && res.V > 1.5;
    const midErosion = res.n > 0.017 && res.n < 0.020 && res.V > 2.5;
    const yd = pState.secType === 4 && res.p1 > 0 ? res.y / res.p1 : 0;
    const circUnstable = pState.secType === 4 && yd > 0.85;

    let tone = "ok";
    if (isCritZone || silting || linedErosion || earthErosion || midErosion || circUnstable) {
      tone = "warn";
    }
    if ((pState.secType === 4 && yd >= 0.95) || res.V > 5.5) {
      tone = "danger";
    }

    const regimeDesc =
      res.regime === 0
        ? "Flujo Crítico ($\\mathrm{Fr} \\approx 1.0$)"
        : isSub
        ? "Flujo Subcrítico (tranquilo, controlado desde aguas abajo)"
        : "Flujo Supercrítico (rápido, controlado desde aguas arriba)";

    const bullets = [];
    if (res.regime === 0) {
      bullets.push(
        `<strong>Tirante y pendiente:</strong> $y_n = ${fmt(res.y, 4)}\\text{ m} \\approx y_c = ${fmt(res.yc, 4)}\\text{ m}$ y $S = ${fmtSlope(res.s)} \\approx S_c = ${fmtSlope(res.Sc)}$ ($\\mathrm{Fr} = ${fmt(res.F, 3)}$). El flujo cercano al estado crítico presenta ondulaciones inestables.`
      );
    } else if (isSub) {
      bullets.push(
        `<strong>Comparación crítica:</strong> $y_n = ${fmt(res.y, 4)}\\text{ m} > y_c = ${fmt(res.yc, 4)}\\text{ m}$ y $S = ${fmtSlope(res.s)} < S_c = ${fmtSlope(res.Sc)}$ ($\\mathrm{Fr} = ${fmt(res.F, 3)} < 1$).${isCritZone ? " Precaución: margen reducido respecto al régimen crítico." : ""}`
      );
    } else {
      bullets.push(
        `<strong>Comparación crítica:</strong> $y_n = ${fmt(res.y, 4)}\\text{ m} < y_c = ${fmt(res.yc, 4)}\\text{ m}$ y $S = ${fmtSlope(res.s)} > S_c = ${fmtSlope(res.Sc)}$ ($\\mathrm{Fr} = ${fmt(res.F, 3)} > 1$).${isCritZone ? " Precaución: cercano a transición crítica." : ""}`
      );
    }

    if (silting) {
      bullets.push(
        `<strong>Riesgo de sedimentación:</strong> $V = ${fmt(res.V, 3)}\\text{ m/s} < 0.60\\text{ m/s}$ (velocidad mínima autolimpiante recomendada); pueden depositarse limos y arenas finas.`
      );
    } else if (linedErosion) {
      bullets.push(
        `<strong>Riesgo de abrasión/erosión:</strong> $V = ${fmt(res.V, 3)}\\text{ m/s} > 3.5\\text{ m/s}$ para revestimiento rígido ($n = ${fmt(res.n, 3)} \\le 0.017$); verificar cavitación y arrastre de sólidos.`
      );
    } else if (earthErosion) {
      bullets.push(
        `<strong>Riesgo de socavación en tierra:</strong> $V = ${fmt(res.V, 3)}\\text{ m/s} > 1.5\\text{ m/s}$ para cauce no revestido ($n = ${fmt(res.n, 3)} \\ge 0.020$); considerar revestimiento o reducción de pendiente.`
      );
    } else if (midErosion) {
      bullets.push(
        `<strong>Velocidad elevada:</strong> $V = ${fmt(res.V, 3)}\\text{ m/s} > 2.5\\text{ m/s}$ para $n = ${fmt(res.n, 3)}$; verificar resistencia admisible del revestimiento.`
      );
    } else {
      bullets.push(
        `<strong>Rango de velocidad adecuado:</strong> $V = ${fmt(res.V, 3)}\\text{ m/s}$ cumple con el mínimo anti-sedimentación ($\\ge 0.60\\text{ m/s}$) y se mantiene bajo el límite erosivo para $n = ${fmt(res.n, 3)}$.`
      );
    }

    if (pState.secType === 4) {
      if (circUnstable) {
        bullets.push(
          `<strong>Zona inestable en conducto circular:</strong> relación de llenado $y/D = ${fmt(yd, 3)} > 0.85$, próxima al pico de caudal máximo ($y/D \\approx 0.9382$). Pequeñas oscilaciones de nivel pueden presurizar la tubería.`
        );
      } else {
        bullets.push(
          `<strong>Capacidad parcial circular:</strong> $y/D = ${fmt(yd, 3)} \\le 0.85$; opera en zona estable a lámina libre con adecuada aireación superior.`
        );
      }
    } else {
      bullets.push(
        `<strong>Eficiencia geométrica:</strong> radio hidráulico $R = ${fmt(res.R, 4)}\\text{ m}$ ($A = ${fmt(res.A, 3)}\\text{ m}^2$, $P = ${fmt(res.P, 3)}\\text{ m}$) y energía específica $E = ${fmt(res.E, 4)}\\text{ m}$.`
      );
    }

    renderDiagnosis(uDiagnosisEl, {
      tone,
      title: `Diagnóstico Hidráulico: ${regimeDesc}`,
      summary: `Sección ${SECTION_NAMES[pState.secType]} con $Q = ${fmt(res.q, 3)}\\text{ m}^3/\\text{s}$, tirante $y_n = ${fmt(res.y, 4)}\\text{ m}$ y velocidad $V = ${fmt(res.V, 3)}\\text{ m/s}$.`,
      bullets,
    });
  }

  function renderPrismaticStudy(res) {
    const g = typeof ctx.getGravity === "function" ? ctx.getGravity() : 9.81;
    const geomMath = buildPrismaticGeometryMath(pState.secType, res);
    const stepsHtml = [
      stepItem(
        1,
        "Geometría de la sección mojada ($A$, $P$, $R$)",
        geomMath,
        `$A = ${fmt(res.A, 4)}\\text{ m}^2$ · $P = ${fmt(res.P, 4)}\\text{ m}$ · $R = A/P = ${fmt(res.R, 4)}\\text{ m}$ · $T = ${fmt(res.T, 4)}\\text{ m}$`
      ),
      stepItem(
        2,
        "Ecuación de Manning",
        texBlock(
          `Q = \\frac{1}{n} \\cdot A \\cdot R^{\\frac{2}{3}} \\cdot S^{\\frac{1}{2}} = \\frac{1}{${fmt(res.n, 4)}} \\cdot ${fmt(res.A, 4)} \\cdot ${fmt(res.R, 4)}^{\\frac{2}{3}} \\cdot ${fmtSlope(res.s)}^{\\frac{1}{2}}`
        ),
        `$Q = ${fmt(res.q, 4)}\\text{ m}^3/\\text{s}$ ($K = Q/\\sqrt{S} = ${fmt(res.q / Math.sqrt(res.s), 3)}\\text{ m}^3/\\text{s}$)`
      ),
      stepItem(
        3,
        "Régimen hidráulico y flujo crítico ($V$, $\\mathrm{Fr}$, $y_c$, $S_c$)",
        texBlock(
          `V = \\frac{Q}{A} = \\frac{${fmt(res.q, 4)}}{${fmt(res.A, 4)}} = ${fmt(res.V, 4)}\\text{ m/s}, \\quad \\mathrm{Fr} = \\frac{V}{\\sqrt{g \\cdot D_h}} = \\frac{${fmt(res.V, 4)}}{\\sqrt{${fmt(g, 2)} \\cdot ${fmt(res.Dh, 4)}}} = ${fmt(res.F, 4)}`
        ),
        `Régimen ${res.regimeLabel} · $y_c = ${fmt(res.yc, 4)}\\text{ m}$ · $S_c = ${fmtSlope(res.Sc)}\\text{ m/m}$ · $E = ${fmt(res.E, 4)}\\text{ m}$`
      ),
    ].join("");

    renderStudyPanel(uStudyEl, {
      topicKey: "uniform_prismatic",
      stepsHtml,
    });
  }

  function calcPrismatic() {
    errEl.classList.add("hidden");
    errEl.textContent = "";

    const { p1, p2, p3 } = getPrismaticParamsForEngine();

    try {
      const res = ctx.engine.calcUniform({
        mode: pState.mode,
        secType: pState.secType,
        q: pState.q,
        y: pState.y,
        p1,
        p2,
        p3,
        n: pState.n,
        s: pState.s,
      });

      ctx.updateLatency(res.elapsedUs);
      ctx.setStatus(`Flujo uniforme (${SECTION_NAMES[pState.secType]}) calculado correctamente`);

      // Reflejar variable calculada en su input deshabilitado y estado
      if (pState.mode === 0) {
        pState.y = res.y;
        yEl.value = fmt(res.y, 4);
      } else if (pState.mode === 1) {
        pState.q = res.q;
        qEl.value = fmt(res.q, 4);
      } else if (pState.mode === 2) {
        pState.b = res.p1;
        bEl.value = fmt(res.p1, 4);
      } else if (pState.mode === 3) {
        pState.s = res.s;
        sEl.value = fmtSlope(res.s);
      } else if (pState.mode === 4) {
        pState.n = res.n;
        nEl.value = fmt(res.n, 4);
      } else if (pState.mode === 5) {
        pState.d = res.p1;
        dEl.value = fmt(res.p1, 4);
      } else if (pState.mode === 6) {
        pState.z1 = res.p2;
        pState.z2 = res.p3;
        z1El.value = fmt(res.p2, 4);
        z2El.value = fmt(res.p3, 4);
      }
      syncSlidersFromInputs();

      regimeBadgeEl.textContent = `Régimen: ${res.regimeLabel}`;
      regimeBadgeEl.className = `badge ${regimeBadgeClass(res.regime)}`;
      secSubtitleEl.textContent = `${SECTION_NAMES[pState.secType]} · F = ${fmt(res.F, 3)}`;

      let solvedLabel = "Tirante normal (yn)";
      let solvedVal = fmt(res.y, 4);
      let solvedUnit = "m";
      let solvedTip = "yn";
      if (pState.mode === 1) {
        solvedLabel = "Caudal (Q)";
        solvedVal = fmt(res.q, 4);
        solvedUnit = "m³/s";
        solvedTip = "Q";
      } else if (pState.mode === 2) {
        solvedLabel = "Ancho de solera (b)";
        solvedVal = fmt(res.p1, 4);
        solvedUnit = "m";
        solvedTip = "b";
      } else if (pState.mode === 3) {
        solvedLabel = "Pendiente (S)";
        solvedVal = fmtSlope(res.s);
        solvedUnit = "m/m";
        solvedTip = "S";
      } else if (pState.mode === 4) {
        solvedLabel = "Rugosidad (n)";
        solvedVal = fmt(res.n, 4);
        solvedUnit = "-";
        solvedTip = "n";
      } else if (pState.mode === 5) {
        solvedLabel = "Diámetro (D)";
        solvedVal = fmt(res.p1, 4);
        solvedUnit = "m";
        solvedTip = "D";
      } else if (pState.mode === 6) {
        solvedLabel = "Talud simétrico (Z)";
        solvedVal = fmt(res.p2, 4);
        solvedUnit = "H:V";
        solvedTip = "Z";
      }

      const cards = [
        kpiCard(solvedLabel, solvedVal, solvedUnit, true, solvedTip),
        ...(pState.mode === 5
          ? [kpiCard("Tirante normal (yn)", fmt(res.y, 4), "m", true, "yn")]
          : []),
        kpiCard("Área hidráulica (A)", fmt(res.A, 4), "m²", false, "A"),
        kpiCard("Perímetro mojado (P)", fmt(res.P, 4), "m", false, "P"),
        kpiCard("Radio hidráulico (R)", fmt(res.R, 4), "m", false, "R"),
        kpiCard("Espejo de agua (T)", fmt(res.T, 4), "m", false, "T"),
        kpiCard("Prof. hidráulica (Dh)", fmt(res.Dh, 4), "m", false, "Dh"),
        kpiCard("Velocidad (V)", fmt(res.V, 4), "m/s", false, "V"),
        kpiCard("Número de Froude (F)", fmt(res.F, 4), "-", false, "F"),
        kpiCard("Energía específica (E)", fmt(res.E, 4), "m", false, "E"),
        kpiCard("Tirante crítico (yc)", fmt(res.yc, 4), "m", false, "yc"),
        kpiCard("Pendiente crítica (Sc)", fmtSlope(res.Sc), "m/m", false, "Sc"),
      ];
      kpisEl.innerHTML = cards.join("");

      renderPrismaticDiagnosis(res);
      renderPrismaticStudy(res);

      const drawP = mapPrismaticDrawParams(pState.secType, res.p1, res.p2, res.p3);
      ctx.renderer.drawCrossSection(canvasEl, {
        secType: pState.secType,
        p1: drawP.p1,
        p2: drawP.p2,
        p3: drawP.p3,
        y: res.y,
        yc: res.yc,
        yn: res.y,
        topWidth: res.T,
      });

      ctx.renderer.drawLongitudinalProfile(uLongCanvasEl, {
        mode: "uniform",
        y: res.y,
        yc: res.yc,
        V: res.V,
        E: res.E,
        S: res.s,
        Fr: res.F,
        label: SECTION_NAMES[pState.secType],
      });

      if (pState.secType === 4) {
        circPanelEl.classList.remove("hidden");
        const circRes = ctx.engine.calcCircularElements(60);
        ctx.renderer.drawCircularElements(circCanvasEl, circRes.points, res.y / res.p1);
      } else {
        circPanelEl.classList.add("hidden");
      }
    } catch (err) {
      errEl.textContent = err.message || "Error al calcular flujo uniforme";
      errEl.classList.remove("hidden");
      ctx.setStatus(err.message || "Error en Flujo Uniforme", true);
      regimeBadgeEl.textContent = "Régimen: --";
      regimeBadgeEl.className = "badge";
      kpisEl.innerHTML = "";
      uDiagnosisEl.innerHTML = "";
      circPanelEl.classList.add("hidden");
      renderStudyPanel(uStudyEl, { topicKey: "uniform_prismatic", stepsHtml: "" });
      const drawP = mapPrismaticDrawParams(pState.secType, p1, p2, p3);
      ctx.renderer.drawCrossSection(canvasEl, {
        secType: pState.secType,
        p1: drawP.p1,
        p2: drawP.p2,
        p3: drawP.p3,
        y: NaN,
      });
      ctx.renderer.drawLongitudinalProfile(uLongCanvasEl, { mode: "uniform", y: NaN });
    }
  }

  // --- Lógica Tab Natural ---
  function syncNaturalLabels() {
    if (nState.mode === 0) {
      unQwseLabelEl.innerHTML = `<span class="label-text">Cota de superficie libre (WSE)</span>${helpTip("WSE")}`;
      unQwseUnitEl.textContent = "m";
    } else {
      unQwseLabelEl.innerHTML = `<span class="label-text">Caudal objetivo (Q)</span>${helpTip("Q")}`;
      unQwseUnitEl.textContent = "m³/s";
    }
  }

  function writeNaturalInputs() {
    unModeEl.value = String(nState.mode);
    unCompEl.value = String(nState.compositeMode);
    unQwseEl.value = fmtInput(nState.qOrWse);
    unSEl.value = fmtInput(nState.s);
    unNGlobalEl.value = fmtInput(nState.nGlobal);
    syncNaturalLabels();
  }

  function renderNaturalTable() {
    const cellInputStyle =
      "width:100%;min-width:68px;padding:4px 6px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--surface);color:var(--text);font-family:var(--font-mono);font-size:12px;";
    unPtsBodyEl.innerHTML = nState.points
      .map(
        (pt, idx) => `
      <tr data-row="${idx}">
        <td class="num">${idx + 1}</td>
        <td><input type="number" step="any" style="${cellInputStyle}" data-col="x" value="${pt.x}" aria-label="x punto ${idx + 1}" /></td>
        <td><input type="number" step="any" style="${cellInputStyle}" data-col="z" value="${pt.z}" aria-label="z punto ${idx + 1}" /></td>
        <td><input type="number" step="0.001" min="0" style="${cellInputStyle}" placeholder="global" data-col="n" value="${pt.n > 0 ? pt.n : ""}" aria-label="n tramo ${idx + 1}" /></td>
        <td>
          <button type="button" class="btn btn-sm btn-ghost" data-del-row="${idx}" title="Eliminar punto" ${
            nState.points.length <= 3 ? "disabled" : ""
          }>✕</button>
        </td>
      </tr>`
      )
      .join("");
  }

  function readNaturalInputs() {
    nState.mode = Number(unModeEl.value);
    nState.compositeMode = Number(unCompEl.value);
    nState.qOrWse = Number(unQwseEl.value);
    nState.s = Number(unSEl.value);
    nState.nGlobal = Number(unNGlobalEl.value);
  }

  function renderNaturalDiagnosis(res) {
    const compLabel =
      nState.compositeMode === 0
        ? "Horton–Einstein ($n_{\\text{eq}}$ ponderado por perímetro mojado $P_i^{2/3}$)"
        : "Suma de conductividades ($K = \\sum K_i$ por dovela vertical)";
    const isCritZone = res.regime === 0 || Math.abs(res.F - 1) < 0.12;
    const silting = res.V < 0.60;
    const scourRisk = res.V > 2.0;

    let tone = "ok";
    if (isCritZone || silting || scourRisk) tone = "warn";

    const bullets = [
      `<strong>Método de rugosidad compuesta:</strong> ${compLabel}. Se obtuvo $n_{\\text{eq}} = ${fmt(res.nEq, 4)}$ y conductividad total $K = ${fmt(res.K, 3)}\\text{ m}^3/\\text{s}$.`,
      `<strong>Régimen del cauce:</strong> ${res.regimeLabel} ($\\mathrm{Fr} = ${fmt(res.F, 3)}$). Tirante máximo $y_{\\text{máx}} = ${fmt(res.yMax, 4)}\\text{ m}$ frente a tirante crítico $y_c = ${fmt(res.ycDepth, 4)}\\text{ m}$.`,
      silting
        ? `<strong>Velocidad baja:</strong> $V = ${fmt(res.V, 3)}\\text{ m/s} < 0.60\\text{ m/s}$; posible sedimentación de finos en el cauce.`
        : scourRisk
        ? `<strong>Velocidad erosiva:</strong> $V = ${fmt(res.V, 3)}\\text{ m/s} > 2.0\\text{ m/s}$ en cauce natural; evaluar protección de márgenes y socavación del lecho.`
        : `<strong>Velocidad media estable:</strong> $V = ${fmt(res.V, 3)}\\text{ m/s}$ con profundidad hidráulica $D_h = ${fmt(res.Dh, 3)}\\text{ m}$.`,
    ];

    renderDiagnosis(unDiagnosisEl, {
      tone,
      title: `Diagnóstico del Cauce: Régimen ${res.regimeLabel}`,
      summary: `$\\text{WSE} = ${fmt(res.wse, 3)}\\text{ m}$ · $Q = ${fmt(res.q, 3)}\\text{ m}^3/\\text{s}$ · $A = ${fmt(res.A, 2)}\\text{ m}^2$ · $T = ${fmt(res.T, 2)}\\text{ m}$.`,
      bullets,
    });
  }

  function renderNaturalStudy(res) {
    const g = typeof ctx.getGravity === "function" ? ctx.getGravity() : 9.81;
    const methodText =
      nState.compositeMode === 0
        ? "Horton–Einstein: $n_{\\text{eq}} = \\left(\\sum P_i \\cdot n_i^{3/2} / \\sum P_i\\right)^{2/3}$"
        : "Suma de conductividades: $K = \\sum K_i = \\sum \\frac{1}{n_i} A_i R_i^{2/3}$";

    const stepsHtml = [
      stepItem(
        1,
        "Integración geométrica por dovelas ($\\text{WSE}$, $A$, $P$, $R$)",
        texBlock(
          `\\text{WSE} = ${fmt(res.wse, 4)}\\text{ m}, \\quad R = \\frac{A}{P} = \\frac{${fmt(res.A, 3)}}{${fmt(res.P, 3)}} = ${fmt(res.R, 4)}\\text{ m}`
        ),
        `$y_{\\text{máx}} = ${fmt(res.yMax, 4)}\\text{ m}$ · $A = ${fmt(res.A, 4)}\\text{ m}^2$ · $P = ${fmt(res.P, 4)}\\text{ m}$ · $T = ${fmt(res.T, 4)}\\text{ m}$`
      ),
      stepItem(
        2,
        "Rugosidad compuesta y conductividad hidráulica ($n_{\\text{eq}}$, $K$)",
        texBlock(
          `K = \\frac{1}{n_{\\text{eq}}} \\cdot A \\cdot R^{\\frac{2}{3}} = ${fmt(res.K, 3)}\\text{ m}^3/\\text{s}`
        ),
        `${methodText} $\\rightarrow$ $n_{\\text{eq}} = ${fmt(res.nEq, 4)}$`
      ),
      stepItem(
        3,
        "Caudal de Manning y régimen del cauce ($Q$, $V$, $\\mathrm{Fr}$)",
        texBlock(
          `Q = K \\cdot \\sqrt{S} = ${fmt(res.K, 3)} \\cdot \\sqrt{${fmtSlope(nState.s)}} = ${fmt(res.q, 4)}\\text{ m}^3/\\text{s}, \\quad \\mathrm{Fr} = \\frac{V}{\\sqrt{g \\cdot D_h}} = \\frac{${fmt(res.V, 3)}}{\\sqrt{${fmt(g, 2)} \\cdot ${fmt(res.Dh, 3)}}} = ${fmt(res.F, 3)}`
        ),
        `$V = ${fmt(res.V, 4)}\\text{ m/s}$ · Régimen ${res.regimeLabel} · $y_c = ${fmt(res.ycDepth, 4)}\\text{ m}$`
      ),
    ].join("");

    renderStudyPanel(unStudyEl, {
      topicKey: "uniform_natural",
      stepsHtml,
    });
  }

  function calcNatural() {
    unErrEl.classList.add("hidden");
    unErrEl.textContent = "";

    try {
      if (nState.points.length < 3) {
        throw new Error("La sección natural requiere al menos 3 puntos (x, z)");
      }
      for (let i = 1; i < nState.points.length; i++) {
        if (!(Number(nState.points[i].x) > Number(nState.points[i - 1].x))) {
          throw new Error(
            `Las abscisas x deben ser estrictamente crecientes (punto ${i + 1}: x=${nState.points[i].x} <= x=${nState.points[i - 1].x})`
          );
        }
      }

      const res = ctx.engine.calcNaturalSection({
        mode: nState.mode,
        compositeMode: nState.compositeMode,
        qOrWse: nState.qOrWse,
        s: nState.s,
        nGlobal: nState.nGlobal,
        points: nState.points,
      });

      ctx.updateLatency(res.elapsedUs);
      ctx.setStatus("Sección natural calculada correctamente");

      unRegimeBadgeEl.textContent = `Régimen: ${res.regimeLabel}`;
      unRegimeBadgeEl.className = `badge ${regimeBadgeClass(res.regime)}`;
      unSubtitleEl.textContent = `${nState.points.length} puntos · n_eq = ${fmt(res.nEq, 4)}`;

      const zMin = Math.min(...nState.points.map((p) => Number(p.z)));

      unKpisEl.innerHTML = [
        kpiCard("Nivel agua (WSE)", fmt(res.wse, 4), "m", nState.mode === 1, "WSE"),
        kpiCard("Tirante máx (y_max)", fmt(res.yMax, 4), "m", false, "y"),
        kpiCard("Caudal (Q)", fmt(res.q, 4), "m³/s", nState.mode === 0, "Q"),
        kpiCard("Área (A)", fmt(res.A, 4), "m²", false, "A"),
        kpiCard("Perímetro (P)", fmt(res.P, 4), "m", false, "P"),
        kpiCard("Radio hidr. (R)", fmt(res.R, 4), "m", false, "R"),
        kpiCard("Espejo (T)", fmt(res.T, 4), "m", false, "T"),
        kpiCard("Velocidad (V)", fmt(res.V, 4), "m/s", false, "V"),
        kpiCard("Froude (F)", fmt(res.F, 4), "-", false, "F"),
        kpiCard("n equivalente", fmt(res.nEq, 4), "-", false, "n"),
        kpiCard("Conductividad (K)", fmt(res.K, 3), "m³/s", false, "K"),
        kpiCard("Tirante crítico (yc)", fmt(res.ycDepth, 4), "m", false, "yc"),
      ].join("");

      renderNaturalDiagnosis(res);
      renderNaturalStudy(res);

      ctx.renderer.drawCrossSection(unCanvasEl, {
        secType: "natural",
        points: nState.points,
        wse: res.wse,
        y: res.wse,
        yc: zMin + res.ycDepth,
        yn: res.wse,
        topWidth: res.T,
      });

      ctx.renderer.drawLongitudinalProfile(unLongCanvasEl, {
        mode: "uniform",
        y: res.yMax,
        yc: res.ycDepth,
        V: res.V,
        E: res.E,
        S: nState.s,
        Fr: res.F,
        label: "Cauce Natural",
      });
    } catch (err) {
      unErrEl.textContent = err.message || "Error al calcular sección natural";
      unErrEl.classList.remove("hidden");
      ctx.setStatus(err.message || "Error en Sección Natural", true);
      unRegimeBadgeEl.textContent = "Régimen: --";
      unRegimeBadgeEl.className = "badge";
      unKpisEl.innerHTML = "";
      unDiagnosisEl.innerHTML = "";
      renderStudyPanel(unStudyEl, { topicKey: "uniform_natural", stepsHtml: "" });
      ctx.renderer.drawCrossSection(unCanvasEl, {
        secType: "natural",
        points: nState.points,
        wse: nState.mode === 0 ? nState.qOrWse : NaN,
      });
      ctx.renderer.drawLongitudinalProfile(unLongCanvasEl, { mode: "uniform", y: NaN });
    }
  }

  function recalc() {
    if (activeSubtab === "prismatic") {
      calcPrismatic();
    } else {
      calcNatural();
    }
  }

  // --- Eventos Sub-tabs ---
  for (const btn of subtabBtns) {
    btn.addEventListener("click", () => {
      activeSubtab = btn.dataset.subtab;
      for (const b of subtabBtns) {
        const isAct = b.dataset.subtab === activeSubtab;
        b.classList.toggle("active", isAct);
        b.setAttribute("aria-selected", String(isAct));
      }
      panes.prismatic.classList.toggle("hidden", activeSubtab !== "prismatic");
      panes.natural.classList.toggle("hidden", activeSubtab !== "natural");
      if (activeSubtab === "prismatic") {
        nEl.setAttribute("name", "n");
        unNGlobalEl.removeAttribute("name");
      } else {
        unNGlobalEl.setAttribute("name", "n");
        nEl.removeAttribute("name");
      }
      recalc();
    });
  }

  // --- Eventos Prismática ---
  secEl.addEventListener("change", () => {
    pState.secType = Number(secEl.value);
    if (pState.secType === 3 && !(pState.k > 0)) pState.k = 2.2;
    if (pState.secType === 4 && !(pState.d > 0)) pState.d = 1.2;
    if ((pState.secType === 0 || pState.secType === 1) && !(pState.b > 0)) pState.b = 2.0;
    if ((pState.secType === 0 || pState.secType === 2) && !(pState.z1 > 0) && !(pState.z2 > 0)) {
      pState.z1 = 1.5;
      pState.z2 = 1.5;
    }
    setPrismaticStory(
      `Sección ${SECTION_NAMES[pState.secType]}`,
      "Configuración personalizada en sección prismática. Ajusta caudal, geometría, pendiente y rugosidad para observar la respuesta hidráulica."
    );
    syncModeOptions();
    syncPrismaticVisibility();
    writePrismaticInputs();
    calcPrismatic();
  });

  modeEl.addEventListener("change", () => {
    const prevMode = pState.mode;
    pState.mode = Number(modeEl.value);
    if (pState.secType === 4 && pState.mode === 5) {
      if (!(pState.y > 0 && pState.y < 1)) {
        pState.y = 0.75;
      }
    } else if (prevMode === 5 && pState.mode !== 5) {
      if (pState.y > 0 && pState.y < 1 && pState.d > 0) {
        pState.y = Number((pState.y * pState.d).toFixed(4));
      }
    }
    syncPrismaticVisibility();
    writePrismaticInputs();
    calcPrismatic();
  });

  for (const inp of [qEl, yEl, bEl, z1El, z2El, kEl, dEl, sEl, nEl]) {
    inp.addEventListener("input", () => {
      readPrismaticInputs();
      calcPrismatic();
    });
    inp.addEventListener("change", () => {
      readPrismaticInputs();
      calcPrismatic();
    });
  }

  for (const inp of [parabT0El, parabY0El]) {
    inp.addEventListener("input", updateParabPreview);
    inp.addEventListener("change", updateParabPreview);
  }

  parabApplyBtn.addEventListener("click", () => {
    const kCalc = updateParabPreview();
    if (!Number.isFinite(kCalc) || kCalc <= 0) return;
    pState.k = Number(kCalc.toFixed(4));
    kEl.value = fmtInput(pState.k);
    calcPrismatic();
  });

  calcBtn.addEventListener("click", () => {
    readPrismaticInputs();
    calcPrismatic();
  });

  pickNBtn.addEventListener("click", () => {
    ctx.openManningPicker((val) => {
      pState.n = val;
      if (pState.mode === 4) {
        pState.mode = 0;
        syncModeOptions();
        syncPrismaticVisibility();
      }
      nEl.value = String(val);
      sliderHandles.n.syncFromInput();
      calcPrismatic();
    });
  });

  container.querySelector("[data-p-presets]").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-preset]");
    if (!btn) return;
    const preset = PRISMATIC_PRESETS[Number(btn.dataset.preset)];
    if (!preset) return;
    Object.assign(pState, preset);
    setPrismaticStory(preset.label, preset.story);
    syncModeOptions();
    syncPrismaticVisibility();
    writePrismaticInputs();
    calcPrismatic();
  });

  // --- Eventos Natural ---
  unModeEl.addEventListener("change", () => {
    const prevMode = nState.mode;
    nState.mode = Number(unModeEl.value);
    if (prevMode !== nState.mode) {
      if (nState.mode === 1) {
        const zMin = Math.min(...nState.points.map((p) => Number(p.z)));
        if (nState.qOrWse > zMin) {
          nState.qOrWse = 25.0;
        }
      } else {
        const zMin = Math.min(...nState.points.map((p) => Number(p.z)));
        const zMax = Math.max(...nState.points.map((p) => Number(p.z)));
        nState.qOrWse = Number((zMin + 0.5 * (zMax - zMin)).toFixed(2));
      }
    }
    writeNaturalInputs();
    calcNatural();
  });

  unCompEl.addEventListener("change", () => {
    readNaturalInputs();
    calcNatural();
  });

  for (const inp of [unQwseEl, unSEl, unNGlobalEl]) {
    inp.addEventListener("input", () => {
      readNaturalInputs();
      calcNatural();
    });
    inp.addEventListener("change", () => {
      readNaturalInputs();
      calcNatural();
    });
  }

  unPickNBtn.addEventListener("click", () => {
    ctx.openManningPicker((val) => {
      nState.nGlobal = val;
      unNGlobalEl.value = String(val);
      calcNatural();
    });
  });

  unAddRowBtn.addEventListener("click", () => {
    const last = nState.points[nState.points.length - 1] || { x: 0, z: 0, n: 0 };
    nState.points.push({
      x: Number((Number(last.x) + 4).toFixed(2)),
      z: Number((Number(last.z) + 1).toFixed(2)),
      n: last.n || 0,
    });
    renderNaturalTable();
    calcNatural();
  });

  unPtsBodyEl.addEventListener("input", (ev) => {
    const tr = ev.target.closest("tr[data-row]");
    if (!tr) return;
    const idx = Number(tr.dataset.row);
    const col = ev.target.dataset.col;
    if (!col || !nState.points[idx]) return;
    nState.points[idx][col] = ev.target.value === "" ? 0 : Number(ev.target.value);
    calcNatural();
  });

  unPtsBodyEl.addEventListener("click", (ev) => {
    const delBtn = ev.target.closest("[data-del-row]");
    if (!delBtn) return;
    if (nState.points.length <= 3) return;
    const idx = Number(delBtn.dataset.delRow);
    nState.points.splice(idx, 1);
    renderNaturalTable();
    calcNatural();
  });

  unCalcBtn.addEventListener("click", () => {
    readNaturalInputs();
    calcNatural();
  });

  container.querySelector("[data-n-presets]").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-npreset]");
    if (!btn) return;
    const preset = NATURAL_PRESETS[Number(btn.dataset.npreset)];
    if (!preset) return;
    nState.mode = preset.mode;
    nState.compositeMode = preset.compositeMode;
    nState.qOrWse = preset.qOrWse;
    nState.s = preset.s;
    nState.nGlobal = preset.nGlobal;
    nState.points = preset.points.map((pt) => ({ ...pt }));
    setNaturalStory(preset.label, preset.story);
    writeNaturalInputs();
    renderNaturalTable();
    calcNatural();
  });

  // Inicialización
  setPrismaticStory(PRISMATIC_PRESETS[0].label, PRISMATIC_PRESETS[0].story);
  setNaturalStory(NATURAL_PRESETS[0].label, NATURAL_PRESETS[0].story);
  updateParabPreview();
  syncModeOptions();
  syncPrismaticVisibility();
  writePrismaticInputs();
  writeNaturalInputs();
  renderNaturalTable();
  calcPrismatic();

  return { recalc };
}
