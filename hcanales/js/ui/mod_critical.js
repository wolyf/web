/**
 * Módulo 2: Flujo Crítico, Energía Específica E(y) y Tirantes Alternos.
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

const CRITICAL_PRESETS = [
  {
    label: "Trapezoidal",
    story:
      "Canal principal trapezoidal ($b = 2.5\\text{ m}$, $Z = 1.5$) para $Q = 6.0\\text{ m}^3/\\text{s}$; analiza el punto crítico de mínima energía y sus tirantes alternos para $E = 2.0\\text{ m}$.",
    secType: 0,
    q: 6.0,
    b: 2.5,
    z1: 1.5,
    z2: 1.5,
    k: 2.0,
    d: 1.5,
    n: 0.015,
    eTarget: 2.0,
  },
  {
    label: "Rectangular",
    story:
      "Canaleta rectangular clásica ($b = 2.0\\text{ m}$, $Q = 4.5\\text{ m}^3/\\text{s}$), donde el mínimo de energía cumple exactamente $E_{\\min} = \\frac{3}{2}y_c$ y $V_c = \\sqrt{g\\,y_c}$.",
    secType: 1,
    q: 4.5,
    b: 2.0,
    z1: 0,
    z2: 0,
    k: 2.0,
    d: 1.5,
    n: 0.014,
    eTarget: 1.8,
  },
  {
    label: "Triangular",
    story:
      "Cuneta triangular simétrica ($Z = 1.5$) conduciendo $1.2\\text{ m}^3/\\text{s}$; en sección triangular la energía mínima satisface $E_{\\min} = \\frac{5}{4}y_c$.",
    secType: 2,
    q: 1.2,
    b: 0,
    z1: 1.5,
    z2: 1.5,
    k: 2.0,
    d: 1.5,
    n: 0.016,
    eTarget: 1.3,
  },
  {
    label: "Parabólica",
    story:
      "Sección parabólica ($k = 2.0\\text{ m}^{1/2}$, $Q = 2.5\\text{ m}^3/\\text{s}$); permite observar la asimetría entre la rama supercrítica y la rama subcrítica de $E(y)$.",
    secType: 3,
    q: 2.5,
    b: 2.0,
    z1: 1.5,
    z2: 1.5,
    k: 2.0,
    d: 1.5,
    n: 0.018,
    eTarget: 1.6,
  },
  {
    label: "Circular",
    story:
      "Conducto circular ($D = 1.5\\text{ m}$, $Q = 1.4\\text{ m}^3/\\text{s}$); a medida que el tirante se aproxima al techo del tubo, el espejo $T$ disminuye y la pendiente de $E(y)$ cambia bruscamente.",
    secType: 4,
    q: 1.4,
    b: 2.0,
    z1: 1.5,
    z2: 1.5,
    k: 2.0,
    d: 1.5,
    n: 0.013,
    eTarget: 1.4,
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
  if (val === "" || val === null || val === undefined) return "";
  const num = Number(val);
  if (!Number.isFinite(num)) return "";
  return Number(num.toPrecision(8)).toString();
}

function kpiCard(label, value, unit = "", highlight = false, tipKey = "") {
  return `<div class="kpi-card${highlight ? " highlight" : ""}">
    <span class="kpi-label">${label}${tipKey ? helpTip(tipKey) : ""}</span>
    <span class="kpi-value" title="${value}">${value}</span>
    ${unit ? `<span class="kpi-unit">${unit}</span>` : ""}
  </div>`;
}

export function mountCritical(container, ctx) {
  const state = {
    secType: 0,
    q: 6.0,
    b: 2.5,
    z1: 1.5,
    z2: 1.5,
    k: 2.0,
    d: 1.5,
    n: 0.015,
    eTarget: 2.0,
  };

  container.innerHTML = `
    <div class="module-grid">
      <div class="module-col">
        <div class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Parámetros · Flujo Crítico</h2>
          </div>

          <div class="preset-bar" data-c-presets>
            ${CRITICAL_PRESETS.map(
              (p, idx) =>
                `<button type="button" class="btn btn-sm btn-ghost" data-preset="${idx}">${p.label}</button>`
            ).join("")}
          </div>
          <div id="c-preset-story" class="preset-story" style="margin-bottom: 12px;"></div>

          <div class="form-grid">
            <div class="field field-full">
              <label for="c-sec-type">Tipo de sección</label>
              <select id="c-sec-type">
                <option value="0">Trapezoidal</option>
                <option value="1">Rectangular</option>
                <option value="2">Triangular</option>
                <option value="3">Parabólica</option>
                <option value="4">Circular</option>
              </select>
            </div>

            <div class="field">
              <label for="c-q"><span class="label-text">Caudal (Q)</span>${helpTip("Q")}</label>
              <div class="input-group">
                <input id="c-q" type="number" step="any" min="0" />
                <span class="unit">m³/s</span>
              </div>
            </div>

            <div class="field">
              <label for="c-n"><span class="label-text">Rugosidad Manning (n)</span>${helpTip("n")}</label>
              <div class="input-group">
                <input id="c-n" name="n" type="number" step="0.001" min="0" />
                <button type="button" class="btn btn-sm" id="c-pick-n" title="Elegir de tabla de Manning">Tabla n</button>
              </div>
            </div>

            <div class="field" data-wrap="b">
              <label for="c-b"><span class="label-text">Ancho de solera (b)</span>${helpTip("b")}</label>
              <div class="input-group">
                <input id="c-b" type="number" step="any" min="0" />
                <span class="unit">m</span>
              </div>
            </div>

            <div class="field" data-wrap="z1">
              <label for="c-z1"><span class="label-text">Talud izquierdo (Z₁)</span>${helpTip("Z")}</label>
              <div class="input-group">
                <input id="c-z1" type="number" step="any" min="0" />
                <span class="unit">H:V</span>
              </div>
            </div>

            <div class="field" data-wrap="z2">
              <label for="c-z2"><span class="label-text">Talud derecho (Z₂)</span>${helpTip("Z")}</label>
              <div class="input-group">
                <input id="c-z2" type="number" step="any" min="0" />
                <span class="unit">H:V</span>
              </div>
            </div>

            <div class="field" data-wrap="k">
              <label for="c-k"><span class="label-text">Parámetro parabólico (k = T/√y)</span>${helpTip("k")}</label>
              <div class="input-group">
                <input id="c-k" type="number" step="any" min="0" />
                <span class="unit">m^½</span>
              </div>
            </div>

            <div class="field" data-wrap="d">
              <label for="c-d"><span class="label-text">Diámetro (D)</span>${helpTip("D")}</label>
              <div class="input-group">
                <input id="c-d" type="number" step="any" min="0" />
                <span class="unit">m</span>
              </div>
            </div>

            <div class="field field-full">
              <label for="c-etarget">
                <span class="label-text">Energía específica objetivo (E) ${helpTip("E")}</span>
                <span style="font-weight: 400;">Tirantes alternos</span>
              </label>
              <div class="input-group">
                <input id="c-etarget" type="number" step="any" min="0" placeholder="Opcional (requiere E > Emin)" />
                <span class="unit">m</span>
              </div>
              <div class="slider-wrap">
                <span class="slider-bound" id="c-etarget-min">0.10</span>
                <input id="c-etarget-slider" type="range" min="0.1" max="6.0" step="0.01" aria-label="Deslizador de energía específica objetivo E" />
                <span class="slider-bound" id="c-etarget-max">6.00</span>
              </div>
            </div>
          </div>

          <div style="margin-top: 14px; display: flex; gap: 8px;">
            <button type="button" class="btn btn-primary" id="c-calc-btn" style="flex: 1;">
              Calcular Flujo Crítico
            </button>
          </div>
        </div>
      </div>

      <div class="results-stack">
        <div id="c-error" class="alert alert-error hidden" role="alert"></div>
        <div id="c-info" class="alert alert-info katex-prose hidden" role="status"></div>

        <div class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Parámetros Críticos y Tirantes Alternos</h2>
            <span id="c-subtitle" class="badge badge-crit">Fr = 1.000</span>
          </div>
          <div id="c-kpis" class="kpi-grid"></div>
        </div>

        <div id="c-diagnosis"></div>

        <div class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Curva de Energía Específica E(y)</h2>
            <span class="status-meta">y vs E</span>
          </div>
          <div class="canvas-wrap">
            <canvas id="c-energy-canvas"></canvas>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Sección Crítica y Esquema de Tirantes Alternos</h2>
            <span id="c-sec-subtitle" class="status-meta"></span>
          </div>
          <div class="schematic-pair">
            <div class="schematic-card">
              <div class="schematic-head">
                <span>Sección Crítica Transversal</span>
              </div>
              <div class="canvas-wrap-sm">
                <canvas id="c-sec-canvas"></canvas>
              </div>
            </div>
            <div class="schematic-card">
              <div class="schematic-head">
                <span>Esquema Longitudinal · Tirantes Alternos (E = cte)</span>
                <span class="schematic-tag">Referencia esquemática</span>
              </div>
              <div class="canvas-wrap-sm">
                <canvas id="c-long-canvas"></canvas>
              </div>
            </div>
          </div>
        </div>

        <div id="c-study"></div>
      </div>
    </div>
  `;

  const storyEl = container.querySelector("#c-preset-story");
  const secEl = container.querySelector("#c-sec-type");
  const qEl = container.querySelector("#c-q");
  const nEl = container.querySelector("#c-n");
  const bEl = container.querySelector("#c-b");
  const z1El = container.querySelector("#c-z1");
  const z2El = container.querySelector("#c-z2");
  const kEl = container.querySelector("#c-k");
  const dEl = container.querySelector("#c-d");
  const eTargetEl = container.querySelector("#c-etarget");
  const eTargetSliderEl = container.querySelector("#c-etarget-slider");
  const eTargetMinEl = container.querySelector("#c-etarget-min");
  const eTargetMaxEl = container.querySelector("#c-etarget-max");
  const pickNBtn = container.querySelector("#c-pick-n");
  const calcBtn = container.querySelector("#c-calc-btn");
  const errEl = container.querySelector("#c-error");
  const infoEl = container.querySelector("#c-info");
  const kpisEl = container.querySelector("#c-kpis");
  const diagnosisEl = container.querySelector("#c-diagnosis");
  const secSubtitleEl = container.querySelector("#c-sec-subtitle");
  const energyCanvasEl = container.querySelector("#c-energy-canvas");
  const secCanvasEl = container.querySelector("#c-sec-canvas");
  const longCanvasEl = container.querySelector("#c-long-canvas");
  const studyEl = container.querySelector("#c-study");

  const wraps = {
    b: container.querySelector('[data-wrap="b"]'),
    z1: container.querySelector('[data-wrap="z1"]'),
    z2: container.querySelector('[data-wrap="z2"]'),
    k: container.querySelector('[data-wrap="k"]'),
    d: container.querySelector('[data-wrap="d"]'),
  };

  function setStory(label, story) {
    if (!storyEl) return;
    renderStory(storyEl, `<strong>${label}:</strong> ${story}`);
  }

  const eSliderBind = bindSlider({
    sliderEl: eTargetSliderEl,
    inputEl: eTargetEl,
    onChange: () => {
      readInputs();
      recalc();
    },
  });

  function syncVisibility() {
    const st = state.secType;
    wraps.b.classList.toggle("hidden", !(st === 0 || st === 1));
    wraps.z1.classList.toggle("hidden", !(st === 0 || st === 2));
    wraps.z2.classList.toggle("hidden", !(st === 0 || st === 2));
    wraps.k.classList.toggle("hidden", st !== 3);
    wraps.d.classList.toggle("hidden", st !== 4);
  }

  function writeInputs() {
    secEl.value = String(state.secType);
    qEl.value = fmtInput(state.q);
    nEl.value = fmtInput(state.n);
    bEl.value = fmtInput(state.b);
    z1El.value = fmtInput(state.z1);
    z2El.value = fmtInput(state.z2);
    kEl.value = fmtInput(state.k);
    dEl.value = fmtInput(state.d);
    eTargetEl.value = fmtInput(state.eTarget);
    eSliderBind.syncFromInput();
  }

  function readInputs() {
    state.secType = Number(secEl.value);
    state.q = Number(qEl.value);
    state.n = Number(nEl.value);
    state.b = Number(bEl.value);
    state.z1 = Number(z1El.value);
    state.z2 = Number(z2El.value);
    state.k = Number(kEl.value);
    state.d = Number(dEl.value);
    state.eTarget = eTargetEl.value.trim() === "" ? "" : Number(eTargetEl.value);
  }

  function getEngineSectionParams() {
    const st = state.secType;
    if (st === 0) return { p1: state.b, p2: state.z1, p3: state.z2 };
    if (st === 1) return { p1: state.b, p2: 0, p3: 0 };
    if (st === 2) return { p1: 0, p2: state.z1, p3: state.z2 };
    if (st === 3) return { p1: state.k, p2: 0, p3: 0 };
    return { p1: state.d, p2: 0, p3: 0 };
  }

  function getDrawSectionParams() {
    const st = state.secType;
    if (st === 0) return { p1: state.b, p2: state.z1, p3: state.z2 };
    if (st === 1) return { p1: state.b, p2: 0, p3: 0 };
    if (st === 2) return { p1: state.z1, p2: state.z2, p3: 0 };
    if (st === 3) return { p1: state.k, p2: 0, p3: 0 };
    return { p1: state.d, p2: 0, p3: 0 };
  }

  function renderCriticalDiagnosis(res, eTargetVal) {
    const hasTarget = Number.isFinite(eTargetVal);
    const hasAlt = hasTarget && eTargetVal > res.Emin && Number.isFinite(res.ySup) && Number.isFinite(res.ySub);
    const margin = hasTarget ? eTargetVal - res.Emin : NaN;

    let tone = "info";
    if (hasTarget && eTargetVal <= res.Emin) {
      tone = "warn";
    } else if (hasAlt) {
      tone = margin < 0.05 * res.Emin ? "warn" : "ok";
    }

    const bullets = [
      `<strong>Mínimo energético ($\\mathrm{Fr} = 1$):</strong> en $y_c = ${fmt(res.yc, 4)}\\text{ m}$ se cumple $dE/dy = 1 - \\mathrm{Fr}^2 = 0$, de modo que $V_c = \\sqrt{g\\,A_c/T_c} = ${fmt(res.Vc, 3)}\\text{ m/s}$ y se alcanza $E_{\\min} = ${fmt(res.Emin, 4)}\\text{ m}$.`,
    ];

    if (hasAlt) {
      const ratio = res.ySub / res.ySup;
      bullets.push(
        `<strong>Margen disponible:</strong> $E_{\\text{objetivo}} - E_{\\min} = ${fmt(eTargetVal, 4)} - ${fmt(res.Emin, 4)} = +${fmt(margin, 4)}\\text{ m}$ ($${fmt((margin / res.Emin) * 100, 1)}\\%$ sobre el mínimo).`
      );
      bullets.push(
        `<strong>Comparación de ramas alternas:</strong> rama supercrítica $y_{\\text{sup}} = ${fmt(res.ySup, 4)}\\text{ m}$ (somera y rápida, energía cinética dominante) vs rama subcrítica $y_{\\text{sub}} = ${fmt(res.ySub, 4)}\\text{ m}$ (profunda y tranquila, energía potencial dominante; relación $y_{\\text{sub}}/y_{\\text{sup}} = ${fmt(ratio, 2)}$).`
      );
    } else if (hasTarget && eTargetVal <= res.Emin) {
      bullets.push(
        `<strong>Estrangulamiento hidráulico:</strong> $E_{\\text{objetivo}} = ${fmt(eTargetVal, 4)}\\text{ m} \\le E_{\\min} = ${fmt(res.Emin, 4)}\\text{ m}$ (margen $= ${fmt(margin, 4)}\\text{ m}$). El caudal $Q = ${fmt(state.q, 3)}\\text{ m}^3/\\text{s}$ no puede circular con esa energía; sube el nivel aguas arriba o amplía la sección.`
      );
    } else {
      bullets.push(
        `<strong>Tirantes alternos:</strong> mueve el deslizador de energía objetivo por encima de $E_{\\min} = ${fmt(res.Emin, 4)}\\text{ m}$ para visualizar en vivo cómo se separan $y_{\\text{sup}}$ y $y_{\\text{sub}}$ sobre la curva $E(y)$.`
      );
    }

    renderDiagnosis(diagnosisEl, {
      tone,
      title: hasAlt
        ? `Diagnóstico Crítico: Dos Tirantes Alternos para $E = ${fmt(eTargetVal, 3)}\\text{ m}$`
        : hasTarget
        ? "Diagnóstico Crítico: Energía Insuficiente ($E \\le E_{\\min}$)"
        : "Diagnóstico Crítico: Estado de Energía Mínima ($\\mathrm{Fr} = 1$)",
      summary: `Sección ${SECTION_NAMES[state.secType]} con $Q = ${fmt(state.q, 3)}\\text{ m}^3/\\text{s}$ · $y_c = ${fmt(res.yc, 4)}\\text{ m}$ · $E_{\\min} = ${fmt(res.Emin, 4)}\\text{ m}$ · $S_c = ${fmtSlope(res.Sc)}$.`,
      bullets,
    });
  }

  function renderCriticalStudy(res, eTargetVal) {
    const g = typeof ctx.getGravity === "function" ? ctx.getGravity() : 9.81;
    const hasAlt = Number.isFinite(eTargetVal) && eTargetVal > res.Emin && Number.isFinite(res.ySup) && Number.isFinite(res.ySub);

    const altStepMath = hasAlt
      ? texBlock(
          `E(y_{\\text{sup}}) = E(y_{\\text{sub}}) = ${fmt(eTargetVal, 4)}\\text{ m} \\;\\Rightarrow\\; y_{\\text{sup}} = ${fmt(res.ySup, 4)}\\text{ m} < y_c < y_{\\text{sub}} = ${fmt(res.ySub, 4)}\\text{ m}`
        )
      : texBlock(
          `E(y) = y + \\frac{Q^2}{2 \\cdot g \\cdot A^2} = E_{\\text{obj}} \\quad (\\text{requiere } E_{\\text{obj}} > ${fmt(res.Emin, 4)}\\text{ m})`
        );

    const altStepResult = hasAlt
      ? `$y_{\\text{sup}} = ${fmt(res.ySup, 4)}\\text{ m}$ (supercrítico) · $y_{\\text{sub}} = ${fmt(res.ySub, 4)}\\text{ m}$ (subcrítico) · $\\Delta E = +${fmt(eTargetVal - res.Emin, 4)}\\text{ m}$`
      : Number.isFinite(eTargetVal)
      ? `Sin raíces físicas reales porque $E_{\\text{obj}} = ${fmt(eTargetVal, 4)}\\text{ m} \\le E_{\\min} = ${fmt(res.Emin, 4)}\\text{ m}$`
      : `Ingresa $E > ${fmt(res.Emin, 4)}\\text{ m}$ para resolver ambas ramas de $E(y)$`;

    const stepsHtml = [
      stepItem(
        1,
        "Condición de flujo crítico ($\\mathrm{Fr} = 1 \\rightarrow y_c, A_c, T_c$)",
        texBlock(
          `\\frac{Q^2 \\cdot T_c}{g \\cdot A_c^3} = \\frac{${fmt(state.q, 3)}^2 \\cdot ${fmt(res.Tc, 4)}}{${fmt(g, 2)} \\cdot ${fmt(res.Ac, 4)}^3} = 1.000`
        ),
        `$y_c = ${fmt(res.yc, 4)}\\text{ m}$ · $A_c = ${fmt(res.Ac, 4)}\\text{ m}^2$ · $T_c = ${fmt(res.Tc, 4)}\\text{ m}$ · $P_c = ${fmt(res.Pc, 4)}\\text{ m}$`
      ),
      stepItem(
        2,
        "Velocidad crítica y energía específica mínima ($V_c$, $E_{\\min}$)",
        texBlock(
          `V_c = \\frac{Q}{A_c} = \\frac{${fmt(state.q, 3)}}{${fmt(res.Ac, 4)}} = ${fmt(res.Vc, 4)}\\text{ m/s}, \\quad E_{\\text{mín}} = y_c + \\frac{V_c^2}{2g} = ${fmt(res.yc, 4)} + \\frac{${fmt(res.Vc, 4)}^2}{2 \\cdot ${fmt(g, 2)}} = ${fmt(res.Emin, 4)}\\text{ m}`
        ),
        `$E_{\\min} = ${fmt(res.Emin, 4)}\\text{ m}$ · $V_c = ${fmt(res.Vc, 4)}\\text{ m/s}$ · $S_c = ${fmtSlope(res.Sc)}\\text{ m/m}$`
      ),
      stepItem(
        3,
        "Tirantes alternos para energía específica objetivo",
        altStepMath,
        altStepResult
      ),
    ].join("");

    renderStudyPanel(studyEl, {
      topicKey: "critical",
      stepsHtml,
    });
  }

  function recalc() {
    errEl.classList.add("hidden");
    errEl.textContent = "";
    infoEl.classList.add("hidden");
    infoEl.textContent = "";

    const { p1, p2, p3 } = getEngineSectionParams();
    const drawP = getDrawSectionParams();
    const eTargetVal =
      state.eTarget === "" || !Number.isFinite(Number(state.eTarget))
        ? NaN
        : Number(state.eTarget);

    try {
      const res = ctx.engine.calcCritical({
        secType: state.secType,
        q: state.q,
        p1,
        p2,
        p3,
        n: state.n,
        eTarget: eTargetVal,
      });

      ctx.updateLatency(res.elapsedUs);
      ctx.setStatus(`Flujo crítico (${SECTION_NAMES[state.secType]}) calculado correctamente`);
      secSubtitleEl.textContent = `${SECTION_NAMES[state.secType]} · yc = ${fmt(res.yc, 3)} m`;

      // Ajustar rango dinámico del slider de E objetivo sin bucles de retroalimentación
      const dynMin = Number.isFinite(res.Emin) && res.Emin > 0 ? Number(res.Emin.toFixed(3)) : 0.1;
      const dynMax = Number((dynMin * 3.0).toFixed(3));
      eTargetSliderEl.min = String(dynMin);
      eTargetSliderEl.max = String(dynMax);
      eTargetMinEl.textContent = dynMin.toFixed(2);
      eTargetMaxEl.textContent = dynMax.toFixed(2);
      eSliderBind.syncFromInput();

      if (Number.isFinite(eTargetVal) && eTargetVal <= res.Emin) {
        infoEl.innerHTML = renderInlineMath(
          `La energía objetivo $E = ${fmt(eTargetVal, 4)}\\text{ m}$ es menor o igual que $E_{\\min} = ${fmt(res.Emin, 4)}\\text{ m}$; ingrese $E > E_{\\min}$ para calcular tirantes alternos.`,
          { allowHtml: true }
        );
        infoEl.classList.remove("hidden");
      }

      kpisEl.innerHTML = [
        kpiCard("Tirante crítico (yc)", fmt(res.yc, 4), "m", true, "yc"),
        kpiCard("Energía mínima (Emin)", fmt(res.Emin, 4), "m", true, "Emin"),
        kpiCard("Área crítica (Ac)", fmt(res.Ac, 4), "m²", false, "A"),
        kpiCard("Perímetro crítico (Pc)", fmt(res.Pc, 4), "m", false, "P"),
        kpiCard("Radio hidráulico (Rc)", fmt(res.Rc, 4), "m", false, "R"),
        kpiCard("Espejo crítico (Tc)", fmt(res.Tc, 4), "m", false, "T"),
        kpiCard("Velocidad crítica (Vc)", fmt(res.Vc, 4), "m/s", false, "V"),
        kpiCard("Pendiente crítica (Sc)", fmtSlope(res.Sc), "m/m", false, "Sc"),
        kpiCard("Tirante alterno sup. (y_sup)", fmt(res.ySup, 4), "m", false, "y"),
        kpiCard("Tirante alterno sub. (y_sub)", fmt(res.ySub, 4), "m", false, "y"),
      ].join("");

      renderCriticalDiagnosis(res, eTargetVal);
      renderCriticalStudy(res, eTargetVal);

      ctx.renderer.drawSpecificEnergy(
        energyCanvasEl,
        res.curve,
        res.yc,
        res.Emin,
        res.ySub,
        res.ySup,
        eTargetVal
      );

      ctx.renderer.drawCrossSection(secCanvasEl, {
        secType: state.secType,
        p1: drawP.p1,
        p2: drawP.p2,
        p3: drawP.p3,
        y: res.yc,
        yc: res.yc,
        topWidth: res.Tc,
      });

      ctx.renderer.drawLongitudinalProfile(longCanvasEl, {
        mode: "alternate",
        yc: res.yc,
        Emin: res.Emin,
        ySup: res.ySup,
        ySub: res.ySub,
        ETarget: eTargetVal,
        Vc: res.Vc,
      });
    } catch (err) {
      errEl.textContent = err.message || "Error al calcular flujo crítico";
      errEl.classList.remove("hidden");
      ctx.setStatus(err.message || "Error en Flujo Crítico", true);
      kpisEl.innerHTML = "";
      diagnosisEl.innerHTML = "";
      renderStudyPanel(studyEl, { topicKey: "critical", stepsHtml: "" });
      ctx.renderer.drawSpecificEnergy(energyCanvasEl, [], NaN, NaN, NaN, NaN, NaN);
      ctx.renderer.drawCrossSection(secCanvasEl, {
        secType: state.secType,
        p1: drawP.p1,
        p2: drawP.p2,
        p3: drawP.p3,
        y: NaN,
      });
      ctx.renderer.drawLongitudinalProfile(longCanvasEl, {
        mode: "alternate",
        yc: NaN,
        ySup: NaN,
        ySub: NaN,
      });
    }
  }

  secEl.addEventListener("change", () => {
    state.secType = Number(secEl.value);
    if (state.secType === 3 && !(state.k > 0)) state.k = 2.0;
    if (state.secType === 4 && !(state.d > 0)) state.d = 1.5;
    if ((state.secType === 0 || state.secType === 1) && !(state.b > 0)) state.b = 2.0;
    if ((state.secType === 0 || state.secType === 2) && !(state.z1 > 0) && !(state.z2 > 0)) {
      state.z1 = 1.5;
      state.z2 = 1.5;
    }
    setStory(
      `Sección ${SECTION_NAMES[state.secType]}`,
      "Configuración personalizada de flujo crítico. Modifica el caudal $Q$ o arrastra el deslizador de energía $E$ para explorar las ramas alternas."
    );
    syncVisibility();
    writeInputs();
    recalc();
  });

  for (const inp of [qEl, nEl, bEl, z1El, z2El, kEl, dEl, eTargetEl]) {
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

  container.querySelector("[data-c-presets]").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-preset]");
    if (!btn) return;
    const preset = CRITICAL_PRESETS[Number(btn.dataset.preset)];
    if (!preset) return;
    Object.assign(state, preset);
    setStory(preset.label, preset.story);
    syncVisibility();
    writeInputs();
    recalc();
  });

  setStory(CRITICAL_PRESETS[0].label, CRITICAL_PRESETS[0].story);
  syncVisibility();
  writeInputs();
  recalc();

  return { recalc };
}
