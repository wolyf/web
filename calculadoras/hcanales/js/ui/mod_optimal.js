/**
 * Módulo 3: Secciones Hidráulicas Óptimas (SMEH, SMI, Intermedia, Circular Qmax / Vmax).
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

const OPT_MODE_NAMES = {
  0: "SMEH (Máxima Eficiencia)",
  1: "SMI (Mínima Infiltración)",
  2: "Relación Intermedia (Villón)",
  3: "Circular Caudal Máximo",
  4: "Circular Velocidad Máxima",
};

const OPT_SHORT_NAMES = {
  0: "SMEH",
  1: "SMI",
  2: "Intermedia",
  3: "Circular Qmáx",
  4: "Circular Vmáx",
};

const COMPARE_CRITERIA = [
  { mode: 0, label: "SMEH (Máxima Eficiencia)" },
  { mode: 1, label: "SMI (Mínima Infiltración)" },
  { mode: 2, label: "Intermedia (Villón)" },
];

const OPTIMAL_PRESETS = [
  {
    label: "SMEH Trapezoidal",
    story:
      "Canal principal revestido en hormigón ($n = 0.015$, $Z = 1.5$) para $8.0\\text{ m}^3/\\text{s}$; el criterio SMEH minimiza el perímetro mojado $P$ y reduce el costo de revestimiento.",
    optMode: 0,
    secType: 0,
    q: 8.0,
    z: 1.5,
    n: 0.015,
    s: 0.0008,
  },
  {
    label: "SMEH Rectangular",
    story:
      "Canaleta rectangular de concreto ($Z = 0$, $n = 0.014$) para $4.0\\text{ m}^3/\\text{s}$; en sección rectangular la máxima eficiencia se logra exactamente con $b = 2y$ ($R = y/2$).",
    optMode: 0,
    secType: 1,
    q: 4.0,
    z: 0,
    n: 0.014,
    s: 0.001,
  },
  {
    label: "SMI Tierra",
    story:
      "Canal sin revestir en tierra ($n = 0.022$, $Z = 1.5$) para $5.0\\text{ m}^3/\\text{s}$; el criterio SMI ensancha la plantilla y reduce el tirante para minimizar pérdidas por infiltración.",
    optMode: 1,
    secType: 0,
    q: 5.0,
    z: 1.5,
    n: 0.022,
    s: 0.0006,
  },
  {
    label: "Intermedia",
    story:
      "Diseño intermedio de Villón ($b/y = 3(\\sqrt{1+Z^2} - Z)$) para $6.5\\text{ m}^3/\\text{s}$, equilibrando economía constructiva del revestimiento y control de infiltración.",
    optMode: 2,
    secType: 0,
    q: 6.5,
    z: 1.25,
    n: 0.016,
    s: 0.001,
  },
  {
    label: "Circular Q máx",
    story:
      "Colector circular de concreto ($n = 0.013$) dimensionado en su relación de caudal máximo a lámina libre ($y/D = 0.9382$, $Q/Q_0 = 1.076$).",
    optMode: 3,
    secType: 4,
    q: 1.5,
    z: 0,
    n: 0.013,
    s: 0.002,
  },
  {
    label: "Circular V máx",
    story:
      "Conducto circular ($n = 0.013$) dimensionado en la condición de velocidad máxima autolimpiante ($y/D = 0.8128$, $V/V_0 = 1.140$).",
    optMode: 4,
    secType: 4,
    q: 1.2,
    z: 0,
    n: 0.013,
    s: 0.0025,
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

function regimeFromFroude(fr) {
  if (!Number.isFinite(fr)) return { label: "--", cls: "" };
  if (Math.abs(fr - 1) < 1e-4) return { label: "Crítico", cls: "badge-crit" };
  return fr < 1
    ? { label: "Subcrítico", cls: "badge-sub" }
    : { label: "Supercrítico", cls: "badge-sup" };
}

function kpiCard(label, value, unit = "", highlight = false, tipKey = "") {
  return `<div class="kpi-card${highlight ? " highlight" : ""}">
    <span class="kpi-label">${label}${tipKey ? helpTip(tipKey) : ""}</span>
    <span class="kpi-value" title="${value}">${value}</span>
    ${unit ? `<span class="kpi-unit">${unit}</span>` : ""}
  </div>`;
}

export function mountOptimal(container, ctx) {
  const state = {
    optMode: 0,
    secType: 0,
    lastOpenSecType: 0,
    q: 8.0,
    z: 1.5,
    n: 0.015,
    s: 0.0008,
  };

  container.innerHTML = `
    <div class="module-grid">
      <div class="module-col">
        <div class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Parámetros · Sección Óptima</h2>
          </div>

          <div class="preset-bar" data-o-presets>
            ${OPTIMAL_PRESETS.map(
              (p, idx) =>
                `<button type="button" class="btn btn-sm btn-ghost" data-preset="${idx}">${p.label}</button>`
            ).join("")}
          </div>
          <div id="o-preset-story" class="preset-story" style="margin-bottom: 12px;"></div>

          <div class="form-grid">
            <div class="field field-full">
              <label for="o-opt-mode">Criterio de diseño óptimo</label>
              <select id="o-opt-mode">
                <option value="0">Máxima Eficiencia Hidráulica (SMEH)</option>
                <option value="1">Mínima Infiltración (SMI)</option>
                <option value="2">Relación Intermedia (Villón)</option>
                <option value="3">Circular Caudal Máximo (y/D = 0.9382)</option>
                <option value="4">Circular Velocidad Máxima (y/D = 0.8128)</option>
              </select>
            </div>

            <div class="field field-full">
              <label for="o-sec-type">Sección</label>
              <select id="o-sec-type">
                <option value="0">Trapezoidal</option>
                <option value="1">Rectangular</option>
              </select>
            </div>

            <div class="field">
              <label for="o-q"><span class="label-text">Caudal de diseño (Q)</span>${helpTip("Q")}</label>
              <div class="input-group">
                <input id="o-q" type="number" step="any" min="0" />
                <span class="unit">m³/s</span>
              </div>
              <div class="slider-wrap">
                <span class="slider-bound">0.1</span>
                <input id="o-q-slider" type="range" min="0.1" max="50" step="0.1" aria-label="Deslizador de caudal Q" />
                <span class="slider-bound">50</span>
              </div>
            </div>

            <div class="field" data-wrap="z">
              <label for="o-z"><span class="label-text">Talud (Z)</span>${helpTip("Z")}</label>
              <div class="input-group">
                <input id="o-z" type="number" step="any" min="0" />
                <span class="unit">H:V</span>
              </div>
              <div class="slider-wrap">
                <span class="slider-bound">0</span>
                <input id="o-z-slider" type="range" min="0" max="4" step="0.1" aria-label="Deslizador de talud Z" />
                <span class="slider-bound">4</span>
              </div>
            </div>

            <div class="field">
              <label for="o-s"><span class="label-text">Pendiente (S)</span>${helpTip("S")}</label>
              <div class="input-group">
                <input id="o-s" type="number" step="any" min="0" />
                <span class="unit">m/m</span>
              </div>
              <div class="slider-wrap">
                <span class="slider-bound">0.0001</span>
                <input id="o-s-slider" type="range" min="0.0001" max="0.02" step="0.0001" aria-label="Deslizador de pendiente S" />
                <span class="slider-bound">0.02</span>
              </div>
            </div>

            <div class="field">
              <label for="o-n"><span class="label-text">Rugosidad Manning (n)</span>${helpTip("n")}</label>
              <div class="input-group">
                <input id="o-n" name="n" type="number" step="0.001" min="0" />
                <button type="button" class="btn btn-sm" id="o-pick-n" title="Elegir de tabla de Manning">Tabla n</button>
              </div>
            </div>
          </div>

          <div id="o-formula-note" class="alert alert-info katex-prose" style="margin-top: 12px; margin-bottom: 0;"></div>

          <div style="margin-top: 14px; display: flex; gap: 8px;">
            <button type="button" class="btn btn-primary" id="o-calc-btn" style="flex: 1;">
              Calcular Sección Óptima
            </button>
          </div>
        </div>
      </div>

      <div class="results-stack">
        <div id="o-error" class="alert alert-error hidden" role="alert"></div>

        <div class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Dimensiones Óptimas y Propiedades</h2>
            <span id="o-regime-badge" class="badge">Régimen: --</span>
          </div>
          <div id="o-kpis" class="kpi-grid"></div>
        </div>

        <div id="o-diagnosis"></div>

        <div id="o-compare-panel" class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Comparativa en Vivo: SMEH vs SMI vs Intermedia</h2>
            <span id="o-compare-subtitle" class="status-meta"></span>
          </div>
          <div id="o-compare-wrap" class="table-scroll"></div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Geometría de la Sección Óptima</h2>
            <span id="o-sec-subtitle" class="status-meta"></span>
          </div>
          <div class="schematic-pair">
            <div class="schematic-card">
              <div class="schematic-head">
                <span>Sección Transversal Óptima</span>
              </div>
              <div class="canvas-wrap-sm">
                <canvas id="o-canvas"></canvas>
              </div>
            </div>
            <div class="schematic-card">
              <div class="schematic-head">
                <span>Perfil Longitudinal con Bordo Libre</span>
                <span class="schematic-tag">Referencia esquemática</span>
              </div>
              <div class="canvas-wrap-sm">
                <canvas id="o-long-canvas"></canvas>
              </div>
            </div>
          </div>
        </div>

        <div id="o-circular-panel" class="panel hidden">
          <div class="panel-header">
            <h2 class="panel-title">Curva Adimensional · Conducto Circular</h2>
            <span class="status-meta">y/D vs Q/Q₀, V/V₀, A/A₀, R/R₀</span>
          </div>
          <div class="canvas-wrap">
            <canvas id="o-circular-canvas"></canvas>
          </div>
        </div>

        <div id="o-study"></div>
      </div>
    </div>
  `;

  const storyEl = container.querySelector("#o-preset-story");
  const optModeEl = container.querySelector("#o-opt-mode");
  const secEl = container.querySelector("#o-sec-type");
  const qEl = container.querySelector("#o-q");
  const zEl = container.querySelector("#o-z");
  const zWrapEl = container.querySelector('[data-wrap="z"]');
  const sEl = container.querySelector("#o-s");
  const nEl = container.querySelector("#o-n");
  const qSliderEl = container.querySelector("#o-q-slider");
  const zSliderEl = container.querySelector("#o-z-slider");
  const sSliderEl = container.querySelector("#o-s-slider");
  const pickNBtn = container.querySelector("#o-pick-n");
  const formulaNoteEl = container.querySelector("#o-formula-note");
  const calcBtn = container.querySelector("#o-calc-btn");
  const errEl = container.querySelector("#o-error");
  const regimeBadgeEl = container.querySelector("#o-regime-badge");
  const kpisEl = container.querySelector("#o-kpis");
  const diagnosisEl = container.querySelector("#o-diagnosis");
  const comparePanelEl = container.querySelector("#o-compare-panel");
  const compareSubtitleEl = container.querySelector("#o-compare-subtitle");
  const compareWrapEl = container.querySelector("#o-compare-wrap");
  const secSubtitleEl = container.querySelector("#o-sec-subtitle");
  const canvasEl = container.querySelector("#o-canvas");
  const oLongCanvasEl = container.querySelector("#o-long-canvas");
  const circPanelEl = container.querySelector("#o-circular-panel");
  const circCanvasEl = container.querySelector("#o-circular-canvas");
  const studyEl = container.querySelector("#o-study");

  function setStory(label, story) {
    if (!storyEl) return;
    renderStory(storyEl, `<strong>${label}:</strong> ${story}`);
  }

  const sliderHandles = {
    q: bindSlider({
      sliderEl: qSliderEl,
      inputEl: qEl,
      onChange: () => {
        readInputs();
        recalc();
      },
    }),
    z: bindSlider({
      sliderEl: zSliderEl,
      inputEl: zEl,
      onChange: () => {
        readInputs();
        recalc();
      },
    }),
    s: bindSlider({
      sliderEl: sSliderEl,
      inputEl: sEl,
      onChange: () => {
        readInputs();
        recalc();
      },
    }),
  };

  function syncSlidersFromInputs() {
    sliderHandles.q.syncFromInput();
    sliderHandles.z.syncFromInput();
    sliderHandles.s.syncFromInput();
  }

  function isCircularMode() {
    return state.optMode === 3 || state.optMode === 4;
  }

  function syncSectionAndInputs() {
    const circ = isCircularMode();
    if (circ) {
      secEl.innerHTML = `<option value="4">Circular (automática)</option>`;
      secEl.value = "4";
      secEl.disabled = true;
      state.secType = 4;
    } else {
      secEl.innerHTML = `
        <option value="0">Trapezoidal</option>
        <option value="1">Rectangular</option>
      `;
      if (state.secType !== 0 && state.secType !== 1) {
        state.secType = state.lastOpenSecType;
      }
      secEl.value = String(state.secType);
      secEl.disabled = false;
    }

    const showZ = !circ && state.secType === 0;
    zWrapEl.classList.toggle("hidden", !showZ);

    const notes = {
      0: "<strong>SMEH:</strong> $b/y = 2(\\sqrt{1 + Z^2} - Z)$ · Minimiza el perímetro mojado $P$ para un área dada.",
      1: "<strong>SMI:</strong> $b/y = 4(\\sqrt{1 + Z^2} - Z)$ · Minimiza las pérdidas por infiltración en canales sin revestir.",
      2: "<strong>Intermedia:</strong> $b/y = 3(\\sqrt{1 + Z^2} - Z)$ · Promedio práctico entre SMEH y SMI (Villón).",
      3: "<strong>Circular $Q_{\\text{máx}}$:</strong> $y/D = 0.9382$ · Relación tirante-diámetro de máxima capacidad.",
      4: "<strong>Circular $V_{\\text{máx}}$:</strong> $y/D = 0.8128$ · Relación tirante-diámetro de máxima velocidad.",
    };
    formulaNoteEl.innerHTML = renderInlineMath(notes[state.optMode] || "", { allowHtml: true });
  }

  function writeInputs() {
    optModeEl.value = String(state.optMode);
    secEl.value = String(state.secType);
    qEl.value = fmtInput(state.q);
    zEl.value = fmtInput(state.z);
    sEl.value = fmtInput(state.s);
    nEl.value = fmtInput(state.n);
    syncSlidersFromInputs();
  }

  function readInputs() {
    state.optMode = Number(optModeEl.value);
    if (!isCircularMode()) {
      state.secType = Number(secEl.value);
      state.lastOpenSecType = state.secType;
    } else {
      state.secType = 4;
    }
    state.q = Number(qEl.value);
    state.z = Number(zEl.value);
    state.s = Number(sEl.value);
    state.n = Number(nEl.value);
  }

  function renderComparisonTable(effSecType, effZ) {
    const rowsHtml = COMPARE_CRITERIA.map((crit) => {
      const cRes = ctx.engine.calcOptimal({
        optMode: crit.mode,
        secType: effSecType,
        q: state.q,
        z: effZ,
        n: state.n,
        s: state.s,
      });
      const isAct = crit.mode === state.optMode;
      return `<tr class="${isAct ? "active" : ""}">
        <td>${crit.label}${isAct ? ' <span class="badge badge-engine">Activo</span>' : ""}</td>
        <td class="num">${fmt(cRes.y, 4)}</td>
        <td class="num">${fmt(cRes.bOrD, 4)}</td>
        <td class="num">${fmt(cRes.bOverY, 4)}</td>
        <td class="num">${fmt(cRes.A, 4)}</td>
        <td class="num">${fmt(cRes.P, 4)}</td>
        <td class="num">${fmt(cRes.R, 4)}</td>
        <td class="num">${fmt(cRes.V, 4)}</td>
      </tr>`;
    }).join("");

    compareSubtitleEl.textContent =
      effSecType === 0 ? `Sección Trapezoidal (Z = ${fmt(effZ, 2)})` : "Sección Rectangular (Z = 0)";

    compareWrapEl.innerHTML = `
      <table class="compare-table" aria-label="Comparativa de criterios óptimos">
        <thead>
          <tr>
            <th>Criterio</th>
            <th>y (m)</th>
            <th>b (m)</th>
            <th>b/y</th>
            <th>A (m²)</th>
            <th>P (m)</th>
            <th>R (m)</th>
            <th>V (m/s)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
  }

  function renderOptimalDiagnosis(res, circ) {
    const nearCrit = Number.isFinite(res.F) && Math.abs(res.F - 1) <= 0.15;
    const silting = res.V < 0.60;
    const linedErosion = state.n <= 0.017 && res.V > 3.5;
    const earthErosion = state.n >= 0.020 && res.V > 1.5;

    let tone = "ok";
    if (nearCrit || silting || linedErosion || earthErosion || state.optMode === 3) {
      tone = "warn";
    }
    if (state.optMode === 3 && !nearCrit && !silting && !linedErosion && !earthErosion) {
      tone = "info";
    }

    const bullets = [];
    if (state.optMode === 0) {
      bullets.push(
        `<strong>Propiedad geométrica SMEH (semicírculo inscrito):</strong> el radio hidráulico iguala exactamente la mitad del tirante ($R = ${fmt(res.R, 4)}\\text{ m} \\approx y/2 = ${fmt(res.y / 2, 4)}\\text{ m}$), lo que implica que un semicírculo con centro en la superficie libre es tangente al fondo y taludes, minimizando $P$.`
      );
    } else if (state.optMode === 1) {
      bullets.push(
        `<strong>Control de infiltración (SMI):</strong> con $b/y = 4(\\sqrt{1+Z^2} - Z) = ${fmt(res.bOverY, 4)}$, el canal es más ancho y somero que el SMEH, reduciendo la carga hidrostática sobre el fondo para disminuir pérdidas al subsuelo.`
      );
    } else if (state.optMode === 2) {
      bullets.push(
        `<strong>Compromiso constructivo (Villón):</strong> la relación intermedia $b/y = ${fmt(res.bOverY, 4)}$ equilibra el menor perímetro mojado del SMEH con la menor infiltración del SMI.`
      );
    } else if (state.optMode === 3) {
      bullets.push(
        `<strong>Caudal máximo circular ($y/D = 0.9382$):</strong> alcanza $Q/Q_0 = 1.076$ gracias a que por encima de $y/D = 0.938$ el perímetro del techo crece más rápido que el área. Precaución: opera muy cerca de la coronilla y requiere buena ventilación para evitar flujo a presión.`
      );
    } else {
      bullets.push(
        `<strong>Velocidad máxima circular ($y/D = 0.8128$):</strong> maximiza el radio hidráulico ($R/R_0 \\approx 1.217$) y logra $V/V_0 = 1.140$, ideal para arrastre de sedimentos y autolimpieza en alcantarillados.`
      );
    }

    const reg = regimeFromFroude(res.F);
    bullets.push(
      `<strong>Régimen y velocidad:</strong> flujo ${reg.label} ($\\mathrm{Fr} = ${fmt(res.F, 3)}$, $y_c = ${fmt(res.yc, 4)}\\text{ m}$) con $V = ${fmt(res.V, 3)}\\text{ m/s}$.${
        nearCrit
          ? " Precaución: $\\mathrm{Fr}$ cercano a $1$ ($0.85\\text{–}1.15$) produce superficie libre ondulada."
          : silting
          ? " Advertencia: $V < 0.60\\text{ m/s}$ favorece sedimentación."
          : linedErosion
          ? " Advertencia: $V > 3.5\\text{ m/s}$ en canal revestido; revisar abrasión."
          : earthErosion
          ? " Advertencia: $V > 1.5\\text{ m/s}$ en canal en tierra; riesgo de socavación."
          : " Velocidad dentro de límites operativos usuales."
      }`
    );

    if (!circ) {
      bullets.push(
        `<strong>Bordo libre USBR:</strong> $\\mathrm{BL} = ${fmt(res.freeboard, 4)}\\text{ m}$ $\\rightarrow$ altura constructiva total $H_{\\text{total}} = y + \\mathrm{BL} = ${fmt(res.y + res.freeboard, 4)}\\text{ m}$.`
      );
    } else {
      bullets.push(
        `<strong>Geometría del conducto:</strong> diámetro requerido $D = ${fmt(res.bOrD, 4)}\\text{ m}$ con tirante $y = ${fmt(res.y, 4)}\\text{ m}$ (resguardo libre $D - y = ${fmt(res.bOrD - res.y, 4)}\\text{ m}$).`
      );
    }

    renderDiagnosis(diagnosisEl, {
      tone,
      title: `Diagnóstico de Diseño: ${OPT_MODE_NAMES[state.optMode]}`,
      summary: circ
        ? `Conducto circular con $D = ${fmt(res.bOrD, 4)}\\text{ m}$, $y = ${fmt(res.y, 4)}\\text{ m}$ ($y/D = ${fmt(res.y / res.bOrD, 4)}$), $V = ${fmt(res.V, 3)}\\text{ m/s}$.`
        : `Sección ${state.secType === 0 ? "Trapezoidal" : "Rectangular"} óptima con $y = ${fmt(res.y, 4)}\\text{ m}$, $b = ${fmt(res.bOrD, 4)}\\text{ m}$ ($b/y = ${fmt(res.bOverY, 3)}$) y $P = ${fmt(res.P, 4)}\\text{ m}$.`,
      bullets,
    });
  }

  function renderOptimalStudy(res, effSecType, effZ, circ) {
    const ratioK = state.optMode === 0 ? 2 : state.optMode === 1 ? 4 : 3;
    const step1Math = circ
      ? texBlock(
          `\\frac{y}{D} = ${state.optMode === 3 ? "0.9382" : "0.8128"}, \\quad D = ${fmt(res.bOrD, 4)}\\text{ m}, \\quad y = ${fmt(res.y, 4)}\\text{ m}`
        )
      : texBlock(
          `\\frac{b}{y} = ${ratioK} \\cdot \\left(\\sqrt{1 + Z^2} - Z\\right) = ${ratioK} \\cdot \\left(\\sqrt{1 + ${fmt(effZ, 3)}^2} - ${fmt(effZ, 3)}\\right) = ${fmt(res.bOverY, 4)}`
        );

    const step1Result = circ
      ? `Condición circular óptima: $y/D = ${fmt(res.y / res.bOrD, 4)}$ · $D = ${fmt(res.bOrD, 4)}\\text{ m}$`
      : `$b/y = ${fmt(res.bOverY, 4)}$ $\\rightarrow$ $b = ${fmt(res.bOrD, 4)}\\text{ m}$ para $y = ${fmt(res.y, 4)}\\text{ m}$`;

    const stepsHtml = [
      stepItem(1, "Relación geométrica del criterio óptimo", step1Math, step1Result),
      stepItem(
        2,
        "Dimensionamiento mediante Manning ($Q$, $A$, $P$, $R$)",
        texBlock(
          `Q = \\frac{1}{n} \\cdot A \\cdot R^{\\frac{2}{3}} \\cdot S^{\\frac{1}{2}} = \\frac{1}{${fmt(state.n, 4)}} \\cdot ${fmt(res.A, 4)} \\cdot ${fmt(res.R, 4)}^{\\frac{2}{3}} \\cdot ${fmtSlope(state.s)}^{\\frac{1}{2}} = ${fmt(state.q, 4)}\\text{ m}^3/\\text{s}`
        ),
        `$A = ${fmt(res.A, 4)}\\text{ m}^2$ · $P = ${fmt(res.P, 4)}\\text{ m}$ · $R = ${fmt(res.R, 4)}\\text{ m}$ · $T = ${fmt(res.T, 4)}\\text{ m}$`
      ),
      stepItem(
        3,
        "Verificación hidráulica y bordo libre ($V$, $\\mathrm{Fr}$, $\\mathrm{BL}$)",
        texBlock(
          `V = \\frac{Q}{A} = \\frac{${fmt(state.q, 4)}}{${fmt(res.A, 4)}} = ${fmt(res.V, 4)}\\text{ m/s}, \\quad \\mathrm{Fr} = ${fmt(res.F, 4)}, \\quad H_{\\text{total}} = ${fmt(res.y, 4)} + ${fmt(res.freeboard, 4)} = ${fmt(res.y + res.freeboard, 4)}\\text{ m}`
        ),
        `$y_c = ${fmt(res.yc, 4)}\\text{ m}$ · $E = ${fmt(res.E, 4)}\\text{ m}$ · Bordo libre (USBR) $= ${fmt(res.freeboard, 4)}\\text{ m}$`
      ),
    ].join("");

    renderStudyPanel(studyEl, {
      topicKey: "optimal",
      stepsHtml,
    });
  }

  function recalc() {
    errEl.classList.add("hidden");
    errEl.textContent = "";

    const circ = isCircularMode();
    const effSecType = circ ? 4 : state.secType;
    const effZ = effSecType === 0 ? state.z : 0;

    try {
      const res = ctx.engine.calcOptimal({
        optMode: state.optMode,
        secType: effSecType,
        q: state.q,
        z: effZ,
        n: state.n,
        s: state.s,
      });

      ctx.updateLatency(res.elapsedUs);
      ctx.setStatus(`Sección óptima (${OPT_MODE_NAMES[state.optMode]}) calculada correctamente`);

      const reg = regimeFromFroude(res.F);
      regimeBadgeEl.textContent = `Régimen: ${reg.label}`;
      regimeBadgeEl.className = `badge ${reg.cls}`;

      const hTotal = res.y + res.freeboard;
      const ratioLabel = circ ? "Relación (y/D)" : "Relación (b/y)";
      const ratioVal = circ ? res.y / res.bOrD : res.bOverY;
      const dimLabel = circ ? "Diámetro (D)" : "Ancho de solera (b)";

      secSubtitleEl.textContent = `${OPT_MODE_NAMES[state.optMode]} · ${
        circ ? `D = ${fmt(res.bOrD, 3)} m` : `b = ${fmt(res.bOrD, 3)} m`
      }`;

      kpisEl.innerHTML = [
        kpiCard("Tirante normal (y)", fmt(res.y, 4), "m", true, "yn"),
        kpiCard(dimLabel, fmt(res.bOrD, 4), "m", true, circ ? "D" : "b"),
        kpiCard(ratioLabel, fmt(ratioVal, 4), "-", true, circ ? "y" : "b"),
        kpiCard("Área hidráulica (A)", fmt(res.A, 4), "m²", false, "A"),
        kpiCard("Perímetro mojado (P)", fmt(res.P, 4), "m", false, "P"),
        kpiCard("Radio hidráulico (R)", fmt(res.R, 4), "m", false, "R"),
        kpiCard("Espejo de agua (T)", fmt(res.T, 4), "m", false, "T"),
        kpiCard("Velocidad (V)", fmt(res.V, 4), "m/s", false, "V"),
        kpiCard("Número de Froude (F)", fmt(res.F, 4), "-", false, "F"),
        kpiCard("Energía específica (E)", fmt(res.E, 4), "m", false, "E"),
        kpiCard("Bordo libre (USBR)", fmt(res.freeboard, 4), "m", false, "freeboard"),
        kpiCard("Altura total (H_total)", fmt(hTotal, 4), "m", false, "y"),
        kpiCard("Tirante crítico (yc)", fmt(res.yc, 4), "m", false, "yc"),
      ].join("");

      renderOptimalDiagnosis(res, circ);
      renderOptimalStudy(res, effSecType, effZ, circ);

      if (!circ) {
        comparePanelEl.classList.remove("hidden");
        renderComparisonTable(effSecType, effZ);
        circPanelEl.classList.add("hidden");
      } else {
        comparePanelEl.classList.add("hidden");
        compareWrapEl.innerHTML = "";
        circPanelEl.classList.remove("hidden");
        const circRes = ctx.engine.calcCircularElements(60);
        ctx.renderer.drawCircularElements(
          circCanvasEl,
          circRes.points,
          state.optMode === 3 ? 0.9382 : 0.8128
        );
      }

      ctx.renderer.drawCrossSection(canvasEl, {
        secType: effSecType,
        p1: res.bOrD,
        p2: res.z,
        p3: res.z,
        y: res.y,
        yc: res.yc,
        yn: res.y,
        topWidth: res.T,
        freeboard: !circ ? res.freeboard : 0,
      });

      ctx.renderer.drawLongitudinalProfile(oLongCanvasEl, {
        mode: "uniform",
        y: res.y,
        yc: res.yc,
        freeboard: circ ? 0 : res.freeboard,
        V: res.V,
        E: res.E,
        S: state.s,
        Fr: res.F,
        label: OPT_SHORT_NAMES[state.optMode] || OPT_MODE_NAMES[state.optMode],
      });
    } catch (err) {
      errEl.textContent = err.message || "Error al calcular sección óptima";
      errEl.classList.remove("hidden");
      ctx.setStatus(err.message || "Error en Secciones Óptimas", true);
      regimeBadgeEl.textContent = "Régimen: --";
      regimeBadgeEl.className = "badge";
      kpisEl.innerHTML = "";
      diagnosisEl.innerHTML = "";
      comparePanelEl.classList.add("hidden");
      compareWrapEl.innerHTML = "";
      circPanelEl.classList.add("hidden");
      renderStudyPanel(studyEl, { topicKey: "optimal", stepsHtml: "" });
      ctx.renderer.drawCrossSection(canvasEl, {
        secType: effSecType,
        p1: 1,
        p2: effSecType === 0 ? state.z : 0,
        p3: effSecType === 0 ? state.z : 0,
        y: NaN,
      });
      ctx.renderer.drawLongitudinalProfile(oLongCanvasEl, { mode: "uniform", y: NaN });
    }
  }

  optModeEl.addEventListener("change", () => {
    state.optMode = Number(optModeEl.value);
    syncSectionAndInputs();
    writeInputs();
    setStory(
      OPT_MODE_NAMES[state.optMode],
      "Criterio actualizado. Observa cómo cambian las proporciones hidráulicas, el perímetro mojado y la tabla comparativa en vivo."
    );
    recalc();
  });

  secEl.addEventListener("change", () => {
    if (!isCircularMode()) {
      state.secType = Number(secEl.value);
      state.lastOpenSecType = state.secType;
      if (state.secType === 0 && !(state.z >= 0)) state.z = 1.5;
    }
    syncSectionAndInputs();
    recalc();
  });

  for (const inp of [qEl, zEl, sEl, nEl]) {
    inp.addEventListener("input", () => {
      readInputs();
      recalc();
    });
    inp.addEventListener("change", () => {
      readInputs();
      recalc();
    });
  }

  calcBtn.addEventListener("click", () => {
    readInputs();
    recalc();
  });

  pickNBtn.addEventListener("click", () => {
    ctx.openManningPicker((val) => {
      state.n = val;
      nEl.value = String(val);
      recalc();
    });
  });

  container.querySelector("[data-o-presets]").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-preset]");
    if (!btn) return;
    const preset = OPTIMAL_PRESETS[Number(btn.dataset.preset)];
    if (!preset) return;
    state.optMode = preset.optMode;
    state.secType = preset.secType;
    if (preset.secType === 0 || preset.secType === 1) {
      state.lastOpenSecType = preset.secType;
    }
    state.q = preset.q;
    state.z = preset.z;
    state.n = preset.n;
    state.s = preset.s;
    setStory(preset.label, preset.story);
    syncSectionAndInputs();
    writeInputs();
    recalc();
  });

  setStory(OPTIMAL_PRESETS[0].label, OPTIMAL_PRESETS[0].story);
  syncSectionAndInputs();
  writeInputs();
  recalc();

  return { recalc };
}
