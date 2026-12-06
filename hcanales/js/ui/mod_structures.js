/**
 * Módulo 6: Estructuras Hidráulicas y Pérdidas
 * (Orificios, Compuertas, Vertederos + Parshall, Vertedero Lateral, Transición Alabeada, Pérdidas).
 */

import {
  helpTip,
  renderDiagnosis,
  renderStory,
  renderStudyPanel,
  stepItem,
  texBlock,
  bindSlider,
} from "./didactic_kit.js";

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmt(val, dec = 4) {
  if (!Number.isFinite(val)) return "--";
  if (Math.abs(val) >= 100000) return val.toExponential(3);
  if (Math.abs(val) >= 1000) return val.toFixed(2);
  if (Math.abs(val) > 0 && Math.abs(val) < 0.0001) return val.toExponential(3);
  return val.toFixed(dec);
}

const SUBTABS = [
  { id: "orifice", label: "a) Orificios" },
  { id: "gate", label: "b) Compuertas" },
  { id: "weir", label: "c) Vertederos + Parshall" },
  { id: "lateral_weir", label: "d) Vertedero Lateral" },
  { id: "transition", label: "e) Transición Alabeada" },
  { id: "losses", label: "f) Pérdidas" },
];

const PARSHALL_THROATS = [
  '1" (0.0254 m)',
  '2" (0.0508 m)',
  '3" (0.0762 m)',
  '6" (0.1524 m)',
  '9" (0.2286 m)',
  "1' (0.3048 m)",
  "1.5' (0.4572 m)",
  "2' (0.6096 m)",
  "3' (0.9144 m)",
  "4' (1.2192 m)",
  "5' (1.5240 m)",
  "6' (1.8288 m)",
  "8' (2.4384 m)",
  "10' (3.0480 m)",
];

const SOIL_TYPES = [
  "Arcilla (impermeable)",
  "Franco arcilloso",
  "Franco",
  "Franco arenoso",
  "Arena",
  "Grava",
];

const DEFAULT_WEIR_COEFF = {
  0: 1.84,
  1: 1.84,
  2: 0.585,
  3: 1.86,
  4: 2.1,
  5: 0,
};

const PRESET_STORIES = {
  ori_free:
    "Orificio de pared delgada en un tanque de carga constante ($H_1 = 2.50\\text{ m}$, $A = 0.05\\text{ m}^2$) descargando libremente a la atmósfera.",
  ori_sub:
    "Orificio de descarga sumergida entre dos cámaras hidráulicas ($H_1 = 3.50\\text{ m}$, $H_2 = 1.00\\text{ m}$); la carga efectiva es $\\Delta H = H_1 - H_2$.",
  ori_head:
    "Diseño de carga: se requiere evacuar $Q = 0.2136\\text{ m}^3/\\text{s}$ por una abertura de $0.05\\text{ m}^2$ y se despeja la altura de carga $H$ necesaria.",
  ori_area:
    "Dimensionamiento de abertura: conocida la carga $H_1 = 2.50\\text{ m}$ y el caudal $Q = 0.2136\\text{ m}^3/\\text{s}$, se calcula el área $A$ del orificio.",
  gate_free:
    "Compuerta plana vertical ($b = 2.0\\text{ m}$, $a = 0.40\\text{ m}$, $y_1 = 3.0\\text{ m}$) con nivel de cola bajo ($y_{\\text{cola}} = 0.80\\text{ m} < y_2$): el chorro emerge libre y forma resalto aguas abajo.",
  gate_sub:
    "Compuerta con nivel de cola elevado ($y_{\\text{cola}} = 2.00\\text{ m} > y_2$): el resalto es empujado contra la compuerta y el chorro descarga ahogado.",
  gate_open:
    "Regulación de compuerta: dado el caudal objetivo $Q = 3.55\\text{ m}^3/\\text{s}$, se determina la abertura vertical $a$ necesaria.",
  weir_francis:
    "Vertedero rectangular de cresta delgada sin contracciones laterales ($L = 2.0\\text{ m}$, $H = 0.50\\text{ m}$) empleado para aforar un canal rectangular.",
  weir_thomson:
    "Vertedero triangular en V ($\\theta = 90^\\circ$, $H = 0.40\\text{ m}$): ofrece alta precisión y sensibilidad para medir caudales pequeños y medios.",
  weir_cip:
    "Vertedero trapecial Cipolletti ($L = 1.50\\text{ m}$, taludes $1\\text{H}:4\\text{V}$) cuya geometría compensa automáticamente el efecto de las contracciones.",
  weir_parshall:
    "Aforador Parshall de garganta $W = 1'$ ($0.3048\\text{ m}$) con carga $H_a = 0.40\\text{ m}$ y $H_b = 0.25\\text{ m}$; mide caudal con mínima pérdida de carga.",
  lat_rect:
    "Aliviadero lateral en canal rectangular ($b = 3.0\\text{ m}$, cresta $P = 0.80\\text{ m}$) para derivar $2.0\\text{ m}^3/\\text{s}$ de exceso ($Q_1 = 6 \\to Q_2 = 4\\text{ m}^3/\\text{s}$).",
  lat_trap:
    "Aliviadero lateral en canal trapezoidal revestido ($b = 3.0\\text{ m}$, $Z = 1.5$) para evacuar lateralmente $2.0\\text{ m}^3/\\text{s}$ hacia un dren.",
  trans_in:
    "Transición alabeada de entrada (contracción de canal trapezoidal $b = 3\\text{ m}$ a acueducto rectangular $b = 2\\text{ m}$) con ángulo $\\alpha = 12.5^\\circ$.",
  trans_out:
    "Transición alabeada de salida (expansión de acueducto rectangular $b = 2\\text{ m}$ a canal trapezoidal $b = 3\\text{ m}$) con $K = 0.20$.",
  losses_friction:
    "Evaluación comparativa de pérdidas continuas por fricción (Manning, Chézy y Darcy–Weisbach) y pérdidas locales ($K V^2 / 2g$) en un tramo revestido.",
  losses_seepage:
    "Estimación de pérdidas por infiltración en un canal excavado en tierra sin revestir mediante Moritz, Etcheverry, Davis–Wilson y Kostiakov.",
};

function renderKpiCards(el, cards) {
  el.innerHTML = cards
    .map(
      (c) => `
      <div class="kpi-card${c.hl ? " highlight" : ""}">
        <span class="kpi-label">${escapeHtml(c.label)}${c.tip ? ` ${helpTip(c.tip)}` : ""}</span>
        <span class="kpi-value" title="${escapeHtml(String(c.val))}">${escapeHtml(String(c.val))}</span>
        <span class="kpi-unit">${escapeHtml(c.unit || "")}</span>
      </div>`
    )
    .join("");
}

function sectionOptionsHtml(selected) {
  const opts = [
    [0, "Trapezoidal"],
    [1, "Rectangular"],
    [2, "Triangular"],
    [3, "Parabólica"],
    [4, "Circular"],
  ];
  return opts
    .map(
      ([v, label]) =>
        `<option value="${v}"${Number(selected) === v ? " selected" : ""}>${label}</option>`
    )
    .join("");
}

export function mountStructures(container, ctx) {
  let activeTab = "orifice";
  let lastTableData = { filename: "resultados.csv", headers: [], rows: [] };
  let activeGateSliderSync = null;

  const state = {
    orifice: { subMode: 0, solveFor: 0, q: 0.2136, area: 0.05, h1: 2.5, h2: 0.8, cd: 0.61, cv: 0.98, presetId: "ori_free" },
    gate: { solveFor: 0, q: 3.55, b: 2.0, a: 0.4, y1: 3.0, yTail: 0.8, cc: 0.61, presetId: "gate_free" },
    weir: { weirType: 0, solveFor: 0, q: 1.3, l: 2.0, parshallIdx: 5, thetaDeg: 90, h: 0.5, pCrest: 0.6, cdOrC: 1.84, nContr: 2, yTail: 0, presetId: "weir_francis" },
    lateral_weir: { secType: 1, q1: 6.0, q2: 4.0, p1: 3.0, p2: 1.5, p3: 1.5, n: 0.014, s0: 0.0005, pCrest: 0.8, cd: 0.45, nSteps: 25, presetId: "lat_rect" },
    transition: { transType: 0, q: 8.0, bRect: 2.0, yRect: 1.5, bTrap: 3.0, zTrap: 1.5, yTrap: 1.4, angleDeg: 12.5, kLoss: 0.1, nManning: 0.014, nSteps: 20, zBedStart: 100.0, presetId: "trans_in" },
    losses: { lossType: 0, secType: 1, q: 5.0, p1: 2.5, p2: 1.5, p3: 1.5, y: 1.2, n: 0.014, lengthM: 100, kLocal: 0.5, tempC: 20, epsMm: 0.3, lengthKm: 2.0, soilIdx: 2, kostiakovA: 1.9, kostiakovM: 0.4 },
  };

  container.innerHTML = `
    <div class="subtabs" id="str-subtabs" role="tablist" aria-label="Estructuras hidráulicas y pérdidas">
      ${SUBTABS.map(
        (t) =>
          `<button type="button" class="subtab${t.id === activeTab ? " active" : ""}" data-tab="${t.id}">${escapeHtml(t.label)}</button>`
      ).join("")}
    </div>
    <div id="str-body"></div>
  `;

  const elTabs = container.querySelector("#str-subtabs");
  const elBody = container.querySelector("#str-body");

  function setStatusAndLatency(res, msg) {
    ctx.updateLatency(res.elapsedUs);
    if (msg) ctx.setStatus?.(msg);
  }

  function showError(err, canvas, kind, extraReset, topicKey) {
    const elErr = elBody.querySelector("#str-error");
    const elKpis = elBody.querySelector("#str-kpis");
    const elBadge = elBody.querySelector("#str-badge");
    const elDiag = elBody.querySelector("#str-diagnosis");
    const elStudy = elBody.querySelector("#str-study");
    const msg = err?.message || "Parámetros inválidos o sin convergencia.";
    if (elErr) {
      elErr.textContent = msg;
      elErr.classList.remove("hidden");
    }
    if (elKpis) elKpis.innerHTML = "";
    if (elDiag) elDiag.innerHTML = "";
    if (elStudy && topicKey) renderStudyPanel(elStudy, { topicKey, stepsHtml: "" });
    if (elBadge) {
      elBadge.className = "badge badge-danger";
      elBadge.textContent = "Error en datos";
    }
    extraReset?.();
    if (canvas && kind) {
      ctx.renderer.drawStructure(canvas, kind, {});
    }
    ctx.setStatus?.(msg, true);
  }

  function clearError() {
    const elErr = elBody.querySelector("#str-error");
    if (elErr) {
      elErr.classList.add("hidden");
      elErr.textContent = "";
    }
  }

  function storyHtml(storyKey) {
    return `<div id="str-preset-story" class="preset-story" style="margin-bottom: 12px;" data-story-key="${escapeHtml(storyKey)}"></div>`;
  }

  // --------------------------------------------------------------------------
  // a) Orificios
  // --------------------------------------------------------------------------
  function renderOrificePane() {
    const s = state.orifice;
    elBody.innerHTML = `
      <div class="module-grid">
        <div class="module-col">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Orificio · Datos</h2>
              <button type="button" class="btn btn-primary btn-sm" id="str-calc-btn">Calcular</button>
            </div>
            <div class="preset-bar" style="margin-bottom:4px;">
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "ori_free" ? " active" : ""}" data-preset="ori_free">Libre (Q)</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "ori_sub" ? " active" : ""}" data-preset="ori_sub">Sumergido (Q)</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "ori_head" ? " active" : ""}" data-preset="ori_head">Calcular H</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "ori_area" ? " active" : ""}" data-preset="ori_area">Calcular Área</button>
            </div>
            ${storyHtml(s.presetId)}
            <form id="str-form" class="form-grid" autocomplete="off">
              <div class="field">
                <label for="ori-submode">Condición de descarga</label>
                <select id="ori-submode">
                  <option value="0"${s.subMode === 0 ? " selected" : ""}>Descarga Libre</option>
                  <option value="1"${s.subMode === 1 ? " selected" : ""}>Descarga Sumergida</option>
                </select>
              </div>
              <div class="field">
                <label for="ori-solve">Incógnita a calcular</label>
                <select id="ori-solve">
                  <option value="0"${s.solveFor === 0 ? " selected" : ""}>Caudal Q</option>
                  <option value="1"${s.solveFor === 1 ? " selected" : ""}>Carga H</option>
                  <option value="2"${s.solveFor === 2 ? " selected" : ""}>Área A</option>
                </select>
              </div>
              <div class="field">
                <label for="ori-q"><span class="label-text">Caudal Q ${helpTip("Q")}</span></label>
                <div class="input-group">
                  <input id="ori-q" type="number" step="any" min="0" value="${s.q}" />
                  <span class="unit">m³/s</span>
                </div>
              </div>
              <div class="field">
                <label for="ori-area"><span class="label-text">Área del orificio A ${helpTip("A")}</span></label>
                <div class="input-group">
                  <input id="ori-area" type="number" step="any" min="0" value="${s.area}" />
                  <span class="unit">m²</span>
                </div>
              </div>
              <div class="field field-full slider-row">
                <label for="ori-h1"><span class="label-text">Carga aguas arriba H₁ ${helpTip("E")}</span></label>
                <div class="input-group">
                  <input id="ori-h1" type="number" step="any" min="0" value="${s.h1}" />
                  <span class="unit">m</span>
                </div>
                <div class="slider-wrap">
                  <span class="slider-bound">0.1</span>
                  <input id="ori-h1-slider" type="range" min="0.1" max="10" step="0.05" value="${s.h1}" aria-label="Deslizador de carga H1" />
                  <span class="slider-bound" id="ori-h1-val">${s.h1}</span>
                </div>
              </div>
              <div class="field" id="ori-h2-wrap">
                <label for="ori-h2">Carga aguas abajo H₂</label>
                <div class="input-group">
                  <input id="ori-h2" type="number" step="any" min="0" value="${s.h2}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field">
                <label for="ori-cd"><span class="label-text">Coef. descarga Cd ${helpTip("Cd")}</span></label>
                <input id="ori-cd" type="number" step="0.01" min="0.01" value="${s.cd}" />
              </div>
              <div class="field">
                <label for="ori-cv"><span class="label-text">Coef. velocidad Cv ${helpTip("Cv")}</span></label>
                <input id="ori-cv" type="number" step="0.01" min="0.01" value="${s.cv}" />
              </div>
            </form>
          </section>
        </div>
        <div class="results-stack">
          <div id="str-error" class="alert alert-error hidden"></div>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Esquema de Orificio</h2>
              <span id="str-badge" class="badge">--</span>
            </div>
            <div class="canvas-wrap"><canvas id="str-canvas"></canvas></div>
          </section>
          <div id="str-diagnosis"></div>
          <section class="panel">
            <div class="panel-header"><h2 class="panel-title">Resultados Hidráulicos</h2></div>
            <div class="kpi-grid" id="str-kpis"></div>
          </section>
          <div id="str-study"></div>
        </div>
      </div>
    `;
  }

  function recalcOrifice() {
    const s = state.orifice;
    const elSub = elBody.querySelector("#ori-submode");
    const elSolve = elBody.querySelector("#ori-solve");
    const elQ = elBody.querySelector("#ori-q");
    const elA = elBody.querySelector("#ori-area");
    const elH1 = elBody.querySelector("#ori-h1");
    const elH1Slider = elBody.querySelector("#ori-h1-slider");
    const elH2 = elBody.querySelector("#ori-h2");
    const elH2Wrap = elBody.querySelector("#ori-h2-wrap");
    const elCd = elBody.querySelector("#ori-cd");
    const elCv = elBody.querySelector("#ori-cv");
    const elCanvas = elBody.querySelector("#str-canvas");
    const elKpis = elBody.querySelector("#str-kpis");
    const elBadge = elBody.querySelector("#str-badge");
    const elDiag = elBody.querySelector("#str-diagnosis");
    const elStudy = elBody.querySelector("#str-study");

    s.subMode = Number(elSub.value);
    s.solveFor = Number(elSolve.value);
    s.q = Number(elQ.value);
    s.area = Number(elA.value);
    s.h1 = Number(elH1.value);
    s.h2 = Number(elH2.value);
    s.cd = Number(elCd.value);
    s.cv = Number(elCv.value);

    elQ.disabled = s.solveFor === 0;
    elA.disabled = s.solveFor === 2;
    elH1.disabled = s.solveFor === 1;
    if (elH1Slider) elH1Slider.disabled = s.solveFor === 1;
    elH2.disabled = s.subMode === 0 || s.solveFor === 1;
    elH2Wrap.classList.toggle("hidden", s.subMode === 0);

    try {
      const res = ctx.engine.calcOrifice(s);
      const g = ctx.getGravity();
      clearError();
      setStatusAndLatency(res, `Orificio: Q=${fmt(res.q, 4)} m³/s, H_ef=${fmt(res.hEff, 3)} m`);
      elBadge.className = `badge ${res.isSubmerged ? "badge-warn" : "badge-ok"}`;
      elBadge.textContent = res.isSubmerged ? "Descarga Sumergida" : "Descarga Libre";

      renderKpiCards(elKpis, [
        { label: "Caudal Q", tip: "Q", val: fmt(res.q, 4), unit: "m³/s", hl: s.solveFor === 0 },
        { label: "Área A", tip: "A", val: fmt(res.area, 5), unit: "m²", hl: s.solveFor === 2 },
        { label: "Carga efectiva H", tip: "E", val: fmt(res.hEff, 4), unit: "m", hl: s.solveFor === 1 },
        { label: "Velocidad real V", tip: "V", val: fmt(res.vReal, 3), unit: "m/s" },
        { label: "Velocidad teórica Vₜ", tip: "V", val: fmt(res.vTheo, 3), unit: "m/s" },
        { label: "Área contraída A_c", tip: "A", val: fmt(res.areaContracted, 5), unit: "m²" },
        { label: "Coef. contracción Cc", tip: "Cc", val: fmt(res.cc, 4), unit: "Cd / Cv" },
        { label: "Coef. velocidad Cv", tip: "Cv", val: fmt(res.cv, 4), unit: "-" },
        { label: "Pérdida de carga h_f", tip: "S", val: fmt(res.hf, 4), unit: "m" },
      ]);

      renderDiagnosis(elDiag, {
        tone: res.isSubmerged ? "warn" : "ok",
        title: res.isSubmerged
          ? "Orificio con descarga sumergida (manda $\\Delta H = H_1 - H_2$)"
          : "Orificio con descarga libre a la atmósfera",
        summary: res.isSubmerged
          ? `El nivel aguas abajo ($H_2 = ${fmt(s.h2, 2)}\\text{ m}$) impone contrapresión sobre la vena contracta, por lo que la carga neta efectiva se reduce a <strong>$H_{\\text{ef}} = ${fmt(res.hEff, 3)}\\text{ m}$</strong>.`
          : `El chorro sale libremente a presión atmosférica bajo una carga <strong>$H_{\\text{ef}} = ${fmt(res.hEff, 3)}\\text{ m}$</strong>, alcanzando <strong>$V = ${fmt(res.vReal, 2)}\\text{ m/s}$</strong> en la vena contracta.`,
        bullets: [
          `<strong>Contracción y fricción:</strong> La vena contracta ocupa el ${(res.cc * 100).toFixed(1)}% del área geométrica ($C_c = ${fmt(res.cc, 3)}$, $A_c = ${fmt(res.areaContracted, 5)}\\text{ m}^2$).`,
          `<strong>Disipación en el borde:</strong> Se pierde $h_f = ${fmt(res.hf, 4)}\\text{ m}$ por fricción en la boquilla ($C_v = ${fmt(res.cv, 3)}$).`,
        ],
      });

      const headTex = res.isSubmerged
        ? `H_{\\text{ef}} = H_1 - H_2 = ${fmt(s.h1, 3)} - ${fmt(s.h2, 3)} = ${fmt(res.hEff, 4)}\\text{ m}`
        : `H_{\\text{ef}} = H_1 = ${fmt(res.hEff, 4)}\\text{ m}`;

      const stepsHtml = [
        stepItem(
          1,
          "Carga hidráulica efectiva $H_{\\text{ef}}$",
          texBlock(headTex),
          res.isSubmerged ? "Descarga sumergida" : "Descarga libre"
        ),
        stepItem(
          2,
          "Velocidad teórica (Torricelli) y velocidad real",
          texBlock(`V_t = \\sqrt{2 g H_{\\text{ef}}} = \\sqrt{2 \\cdot ${fmt(g, 2)} \\cdot ${fmt(res.hEff, 3)}} = ${fmt(res.vTheo, 3)}\\text{ m/s}, \\quad V = C_v V_t = ${fmt(res.vReal, 3)}\\text{ m/s}`),
          `Pérdida en boquilla $h_f = ${fmt(res.hf, 4)}\\text{ m}$`
        ),
        stepItem(
          3,
          "Caudal descargado y área contraída",
          texBlock(`C_c = \\frac{C_d}{C_v} = ${fmt(res.cc, 4)}, \\quad Q = C_d \\cdot A \\cdot \\sqrt{2 g H_{\\text{ef}}} = ${fmt(s.cd, 3)} \\cdot ${fmt(res.area, 5)} \\cdot ${fmt(res.vTheo, 3)}`),
          `$Q = ${fmt(res.q, 4)}\\text{ m}^3/\\text{s}$ · $A_c = ${fmt(res.areaContracted, 5)}\\text{ m}^2$`
        ),
      ].join("");

      renderStudyPanel(elStudy, { topicKey: "str_orifice", stepsHtml });

      ctx.renderer.drawStructure(elCanvas, "orifice", {
        H1: s.solveFor === 1 ? (res.isSubmerged ? res.hEff + s.h2 : res.hEff) : s.h1,
        H2: s.subMode === 1 ? s.h2 : 0,
        H: res.hEff,
        a: Math.sqrt(res.area),
        hSub: s.subMode === 1 ? s.h2 : 0,
        submerged: res.isSubmerged,
      });
    } catch (err) {
      showError(err, elCanvas, "orifice", null, "str_orifice");
    }
  }

  // --------------------------------------------------------------------------
  // b) Compuertas
  // --------------------------------------------------------------------------
  function renderGatePane() {
    const s = state.gate;
    elBody.innerHTML = `
      <div class="module-grid">
        <div class="module-col">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Compuerta Plana · Datos</h2>
              <button type="button" class="btn btn-primary btn-sm" id="str-calc-btn">Calcular</button>
            </div>
            <div class="preset-bar" style="margin-bottom:4px;">
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "gate_free" ? " active" : ""}" data-preset="gate_free">Descarga Libre</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "gate_sub" ? " active" : ""}" data-preset="gate_sub">Descarga Ahogada</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "gate_open" ? " active" : ""}" data-preset="gate_open">Calcular abertura a</button>
            </div>
            ${storyHtml(s.presetId)}
            <form id="str-form" class="form-grid" autocomplete="off">
              <div class="field field-full">
                <label for="gate-solve">Incógnita a calcular</label>
                <select id="gate-solve">
                  <option value="0"${s.solveFor === 0 ? " selected" : ""}>Caudal Q</option>
                  <option value="1"${s.solveFor === 1 ? " selected" : ""}>Abertura a</option>
                </select>
              </div>
              <div class="field">
                <label for="gate-q"><span class="label-text">Caudal Q ${helpTip("Q")}</span></label>
                <div class="input-group">
                  <input id="gate-q" type="number" step="any" min="0" value="${s.q}" />
                  <span class="unit">m³/s</span>
                </div>
              </div>
              <div class="field">
                <label for="gate-b"><span class="label-text">Ancho de compuerta b ${helpTip("b")}</span></label>
                <div class="input-group">
                  <input id="gate-b" type="number" step="any" min="0" value="${s.b}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field">
                <label for="gate-a">Abertura a</label>
                <div class="input-group">
                  <input id="gate-a" type="number" step="any" min="0" value="${s.a}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field">
                <label for="gate-y1"><span class="label-text">Tirante aguas arriba y₁ ${helpTip("y")}</span></label>
                <div class="input-group">
                  <input id="gate-y1" type="number" step="any" min="0" value="${s.y1}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field field-full slider-row">
                <label for="gate-ytail"><span class="label-text">Tirante de cola y_cola (cambia Libre ↔ Ahogada) ${helpTip("y")}</span></label>
                <div class="input-group">
                  <input id="gate-ytail" type="number" step="any" min="0" value="${s.yTail}" />
                  <span class="unit">m</span>
                </div>
                <div class="slider-wrap">
                  <span class="slider-bound">0.1</span>
                  <input id="gate-ytail-slider" type="range" min="0.1" max="4" step="0.02" value="${s.yTail}" aria-label="Deslizador de tirante de cola" />
                  <span class="slider-bound" id="gate-ytail-val">${s.yTail}</span>
                </div>
              </div>
              <div class="field field-full">
                <label for="gate-cc"><span class="label-text">Coef. contracción Cc ${helpTip("Cc")}</span></label>
                <input id="gate-cc" type="number" step="0.01" min="0.05" max="1" value="${s.cc}" />
              </div>
            </form>
          </section>
        </div>
        <div class="results-stack">
          <div id="str-error" class="alert alert-error hidden"></div>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Esquema de Compuerta Plana</h2>
              <span id="str-badge" class="badge">--</span>
            </div>
            <div class="schematic-pair">
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Perfil Longitudinal</span>
                  <span class="schematic-tag">Vista lateral</span>
                </div>
                <div class="canvas-wrap-sm"><canvas id="str-canvas"></canvas></div>
              </div>
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Sección Transversal de la Compuerta</span>
                  <span class="schematic-tag">Referencia esquemática</span>
                </div>
                <div class="canvas-wrap-sm"><canvas id="str-ref-canvas"></canvas></div>
              </div>
            </div>
          </section>
          <div id="str-diagnosis"></div>
          <section class="panel">
            <div class="panel-header"><h2 class="panel-title">Resultados Hidráulicos</h2></div>
            <div class="kpi-grid" id="str-kpis"></div>
          </section>
          <div id="str-study"></div>
        </div>
      </div>
    `;
  }

  function recalcGate() {
    const s = state.gate;
    const elSolve = elBody.querySelector("#gate-solve");
    const elQ = elBody.querySelector("#gate-q");
    const elB = elBody.querySelector("#gate-b");
    const elA = elBody.querySelector("#gate-a");
    const elY1 = elBody.querySelector("#gate-y1");
    const elYT = elBody.querySelector("#gate-ytail");
    const elCc = elBody.querySelector("#gate-cc");
    const elCanvas = elBody.querySelector("#str-canvas");
    const elRefCanvas = elBody.querySelector("#str-ref-canvas");
    const elKpis = elBody.querySelector("#str-kpis");
    const elBadge = elBody.querySelector("#str-badge");
    const elDiag = elBody.querySelector("#str-diagnosis");
    const elStudy = elBody.querySelector("#str-study");

    s.solveFor = Number(elSolve.value);
    s.q = Number(elQ.value);
    s.b = Number(elB.value);
    s.a = Number(elA.value);
    s.y1 = Number(elY1.value);
    s.yTail = Number(elYT.value);
    s.cc = Number(elCc.value);

    elQ.disabled = s.solveFor === 0;
    elA.disabled = s.solveFor === 1;

    try {
      const res = ctx.engine.calcGate({
        solveFor: s.solveFor,
        q: s.q,
        b: s.b,
        a: s.a,
        y1: s.y1,
        yTail: s.yTail,
        ccOrCd: s.cc,
      });
      const g = ctx.getGravity();
      clearError();
      const modeLabel = res.isSubmerged ? "Descarga Ahogada" : "Descarga Libre";
      setStatusAndLatency(res, `Compuerta (${modeLabel}): Q=${fmt(res.q, 4)} m³/s, a=${fmt(res.a, 4)} m`);

      elBadge.className = `badge ${res.isSubmerged ? "badge-warn" : "badge-ok"}`;
      elBadge.textContent = modeLabel;

      renderKpiCards(elKpis, [
        { label: "Caudal Q", tip: "Q", val: fmt(res.q, 4), unit: "m³/s", hl: s.solveFor === 0 },
        { label: "Abertura a", val: fmt(res.a, 4), unit: "m", hl: s.solveFor === 1 },
        { label: "Vena contraída y_vc", tip: "y", val: fmt(res.yVc, 4), unit: "m" },
        { label: "Conjugado límite y₂", tip: "y", val: fmt(res.y2Conj, 4), unit: "m (umbral libre↔ahogada)", hl: true },
        { label: "Tirante sumergido y₃", tip: "y", val: fmt(res.y3Sub, 4), unit: "m" },
        { label: "Cd efectivo", tip: "Cd", val: fmt(res.cdEff, 4), unit: "-" },
        { label: "Pérdida energía ΔE", tip: "E", val: fmt(res.dE, 4), unit: "m" },
      ]);

      const vVc = res.q / (res.b * res.yVc);
      const frVc = vVc / Math.sqrt(g * res.yVc);
      const margin = res.y2Conj - res.yTail;

      renderDiagnosis(elDiag, {
        tone: res.isSubmerged ? "warn" : "ok",
        title: `${modeLabel} · $y_{\\text{cola}} = ${fmt(res.yTail, 2)}\\text{ m} ${res.isSubmerged ? "\\ge" : "<"} y_2 = ${fmt(res.y2Conj, 2)}\\text{ m}$`,
        summary: res.isSubmerged
          ? `Al superar el tirante conjugado límite (<strong>$y_{\\text{cola}} = ${fmt(res.yTail, 3)}\\text{ m} \\ge y_2 = ${fmt(res.y2Conj, 3)}\\text{ m}$</strong>), el resalto hidráulico queda sumergido contra la cara de la compuerta; la contrapresión eleva el tirante tras la placa a <strong>$y_3 = ${fmt(res.y3Sub, 3)}\\text{ m}$</strong> y reduce la descarga.`
          : `El nivel aguas abajo (<strong>$y_{\\text{cola}} = ${fmt(res.yTail, 3)}\\text{ m} < y_2 = ${fmt(res.y2Conj, 3)}\\text{ m}$</strong>) es insuficiente para ahogar el chorro: la compuerta opera en <strong>descarga libre</strong> con margen de $${fmt(margin, 2)}\\text{ m}$ antes de ahogarse.`,
        bullets: [
          `<strong>Vena contracta:</strong> $y_{\\text{vc}} = C_c \\cdot a = ${fmt(res.yVc, 3)}\\text{ m}$ con $\\mathrm{Fr}_{\\text{vc}} = ${fmt(frVc, 2)}$ (chorro supercrítico).`,
          `<strong>Deslizador interactivo:</strong> Arrastra <em>$y_{\\text{cola}}$</em> por encima de $${fmt(res.y2Conj, 2)}\\text{ m}$ para observar la transición en vivo de Libre → Ahogada.`,
        ],
      });

      const stepsHtml = [
        stepItem(
          1,
          "Vena contracta y tirante conjugado límite $y_2$",
          texBlock(`y_{\\text{vc}} = C_c \\cdot a = ${fmt(s.cc, 3)} \\cdot ${fmt(res.a, 3)} = ${fmt(res.yVc, 4)}\\text{ m}, \\quad y_2 = \\frac{y_{\\text{vc}}}{2}\\left(\\sqrt{1 + 8\\,\\mathrm{Fr}_{\\text{vc}}^2} - 1\\right)`),
          `$\\mathrm{Fr}_{\\text{vc}} = ${fmt(frVc, 3)} \\to$ Umbral conjugado $y_2 = ${fmt(res.y2Conj, 4)}\\text{ m}$`
        ),
        stepItem(
          2,
          "Verificación de régimen (Libre vs. Ahogada)",
          texBlock(`y_{\\text{cola}} = ${fmt(res.yTail, 3)}\\text{ m} \\; ${res.isSubmerged ? "\\ge" : "<"} \\; y_2 = ${fmt(res.y2Conj, 3)}\\text{ m}`),
          res.isSubmerged
            ? `Descarga Ahogada (tirante tras compuerta $y_3 = ${fmt(res.y3Sub, 4)}\\text{ m}$)`
            : "Descarga Libre (el resalto se forma aguas abajo)"
        ),
        stepItem(
          3,
          "Caudal descargado y disipación de energía",
          texBlock(`Q = C_d \\cdot b \\cdot a \\cdot \\sqrt{2 g y_1} = ${fmt(res.cdEff, 4)} \\cdot ${fmt(res.b, 2)} \\cdot ${fmt(res.a, 3)} \\cdot \\sqrt{2 \\cdot ${fmt(g, 2)} \\cdot ${fmt(res.y1, 2)}}`),
          `$Q = ${fmt(res.q, 4)}\\text{ m}^3/\\text{s}$ · Pérdida $\\Delta E = ${fmt(res.dE, 4)}\\text{ m}$`
        ),
      ].join("");

      renderStudyPanel(elStudy, { topicKey: "str_gate", stepsHtml });

      ctx.renderer.drawStructure(elCanvas, "gate", {
        y1: res.y1,
        a: res.a,
        yTail: res.yTail,
        y2: res.y2Conj,
        Cc: s.cc,
        isSubmerged: res.isSubmerged,
      });
      if (elRefCanvas) {
        ctx.renderer.drawCrossSection(elRefCanvas, {
          secType: 1,
          p1: res.b,
          y: res.y1,
          gateOpening: res.a,
          refLevels: [{ y: res.yTail, label: "y_cola", color: "warn", dashed: true }],
        });
      }
    } catch (err) {
      showError(
        err,
        elCanvas,
        "gate",
        () => {
          if (elRefCanvas) {
            ctx.renderer.drawCrossSection(elRefCanvas, {
              secType: 1,
              p1: s.b || 2,
              y: 0,
            });
          }
        },
        "str_gate"
      );
    }
  }

  // --------------------------------------------------------------------------
  // c) Vertederos + Parshall
  // --------------------------------------------------------------------------
  function renderWeirPane() {
    const s = state.weir;
    elBody.innerHTML = `
      <div class="module-grid">
        <div class="module-col">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Vertedero / Parshall · Datos</h2>
              <button type="button" class="btn btn-primary btn-sm" id="str-calc-btn">Calcular</button>
            </div>
            <div class="preset-bar" style="margin-bottom:4px;">
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "weir_francis" ? " active" : ""}" data-preset="weir_francis">Francis</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "weir_thomson" ? " active" : ""}" data-preset="weir_thomson">Thomson 90°</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "weir_cip" ? " active" : ""}" data-preset="weir_cip">Cipolletti</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "weir_parshall" ? " active" : ""}" data-preset="weir_parshall">Parshall 1'</button>
            </div>
            ${storyHtml(s.presetId)}
            <form id="str-form" class="form-grid" autocomplete="off">
              <div class="field field-full">
                <label for="weir-type">Tipo de vertedero / aforador</label>
                <select id="weir-type">
                  <option value="0"${s.weirType === 0 ? " selected" : ""}>Rectangular sin contracciones (Francis)</option>
                  <option value="1"${s.weirType === 1 ? " selected" : ""}>Rectangular con contracciones (Francis)</option>
                  <option value="2"${s.weirType === 2 ? " selected" : ""}>Triangular (Thomson)</option>
                  <option value="3"${s.weirType === 3 ? " selected" : ""}>Trapecial (Cipolletti)</option>
                  <option value="4"${s.weirType === 4 ? " selected" : ""}>Creager / Cimacio</option>
                  <option value="5"${s.weirType === 5 ? " selected" : ""}>Aforador Parshall</option>
                </select>
              </div>
              <div class="field field-full">
                <label for="weir-solve">Incógnita a calcular</label>
                <select id="weir-solve">
                  <option value="0"${s.solveFor === 0 ? " selected" : ""}>Caudal Q</option>
                  <option value="1"${s.solveFor === 1 ? " selected" : ""}>Carga H</option>
                  <option value="2" id="weir-solve-l-opt"${s.solveFor === 2 ? " selected" : ""}>Longitud de cresta L</option>
                </select>
              </div>
              <div class="field field-full">
                <label for="weir-q"><span class="label-text">Caudal Q ${helpTip("Q")}</span></label>
                <div class="input-group">
                  <input id="weir-q" type="number" step="any" min="0" value="${s.q}" />
                  <span class="unit">m³/s</span>
                </div>
              </div>
              <div class="field field-full slider-row">
                <label for="weir-h" id="weir-h-label"><span class="label-text">Carga H ${helpTip("E")}</span></label>
                <div class="input-group">
                  <input id="weir-h" type="number" step="any" min="0" value="${s.h}" />
                  <span class="unit">m</span>
                </div>
                <div class="slider-wrap">
                  <span class="slider-bound">0.05</span>
                  <input id="weir-h-slider" type="range" min="0.05" max="2.5" step="0.01" value="${s.h}" aria-label="Deslizador de carga sobre cresta H" />
                  <span class="slider-bound" id="weir-h-val">${s.h}</span>
                </div>
              </div>
              <div class="field field-full" id="weir-parshall-wrap">
                <label for="weir-parshall-idx">Ancho de garganta Parshall (W)</label>
                <select id="weir-parshall-idx">
                  ${PARSHALL_THROATS.map(
                    (lbl, idx) =>
                      `<option value="${idx}"${s.parshallIdx === idx ? " selected" : ""}>${escapeHtml(lbl)}</option>`
                  ).join("")}
                </select>
              </div>
              <div class="field" id="weir-l-wrap">
                <label for="weir-l">Longitud de cresta L</label>
                <div class="input-group">
                  <input id="weir-l" type="number" step="any" min="0" value="${s.l}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field" id="weir-theta-wrap">
                <label for="weir-theta">Ángulo de escotadura θ</label>
                <div class="input-group">
                  <input id="weir-theta" type="number" step="any" min="1" max="179" value="${s.thetaDeg}" />
                  <span class="unit">°</span>
                </div>
              </div>
              <div class="field" id="weir-p-wrap">
                <label for="weir-p">Altura de cresta P</label>
                <div class="input-group">
                  <input id="weir-p" type="number" step="any" min="0" value="${s.pCrest}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field" id="weir-c-wrap">
                <label for="weir-c" id="weir-c-label"><span class="label-text">Coeficiente C / Cd ${helpTip("Cd")}</span></label>
                <input id="weir-c" type="number" step="0.01" min="0" value="${s.cdOrC}" />
              </div>
              <div class="field" id="weir-ncontr-wrap">
                <label for="weir-ncontr">N° contracciones</label>
                <input id="weir-ncontr" type="number" step="1" min="0" max="4" value="${s.nContr}" />
              </div>
              <div class="field">
                <label for="weir-ytail" id="weir-ytail-label"><span class="label-text">Tirante aguas abajo y_cola ${helpTip("y")}</span></label>
                <div class="input-group">
                  <input id="weir-ytail" type="number" step="any" min="0" value="${s.yTail}" />
                  <span class="unit">m</span>
                </div>
              </div>
            </form>
          </section>
        </div>
        <div class="results-stack">
          <div id="str-error" class="alert alert-error hidden"></div>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Esquema de Vertedero / Aforador</h2>
              <span id="str-badge" class="badge">--</span>
            </div>
            <div class="canvas-wrap"><canvas id="str-canvas"></canvas></div>
          </section>
          <div id="str-diagnosis"></div>
          <section class="panel">
            <div class="panel-header"><h2 class="panel-title">Resultados Hidráulicos</h2></div>
            <div class="kpi-grid" id="str-kpis"></div>
          </section>
          <div id="str-study"></div>
        </div>
      </div>
    `;
  }

  function recalcWeir(typeChanged = false) {
    const s = state.weir;
    const elType = elBody.querySelector("#weir-type");
    const elSolve = elBody.querySelector("#weir-solve");
    const elSolveLOpt = elBody.querySelector("#weir-solve-l-opt");
    const elQ = elBody.querySelector("#weir-q");
    const elH = elBody.querySelector("#weir-h");
    const elHSlider = elBody.querySelector("#weir-h-slider");
    const elHLabel = elBody.querySelector("#weir-h-label");
    const elParshallWrap = elBody.querySelector("#weir-parshall-wrap");
    const elParshallIdx = elBody.querySelector("#weir-parshall-idx");
    const elLWrap = elBody.querySelector("#weir-l-wrap");
    const elL = elBody.querySelector("#weir-l");
    const elThetaWrap = elBody.querySelector("#weir-theta-wrap");
    const elTheta = elBody.querySelector("#weir-theta");
    const elPWrap = elBody.querySelector("#weir-p-wrap");
    const elP = elBody.querySelector("#weir-p");
    const elCWrap = elBody.querySelector("#weir-c-wrap");
    const elCLabel = elBody.querySelector("#weir-c-label");
    const elC = elBody.querySelector("#weir-c");
    const elNContrWrap = elBody.querySelector("#weir-ncontr-wrap");
    const elNContr = elBody.querySelector("#weir-ncontr");
    const elYT = elBody.querySelector("#weir-ytail");
    const elYTLabel = elBody.querySelector("#weir-ytail-label");
    const elCanvas = elBody.querySelector("#str-canvas");
    const elKpis = elBody.querySelector("#str-kpis");
    const elBadge = elBody.querySelector("#str-badge");
    const elDiag = elBody.querySelector("#str-diagnosis");
    const elStudy = elBody.querySelector("#str-study");

    const newType = Number(elType.value);
    if (typeChanged && newType !== s.weirType) {
      s.cdOrC = DEFAULT_WEIR_COEFF[newType] ?? 1.84;
      elC.value = String(s.cdOrC);
    }
    s.weirType = newType;

    const canSolveL = [0, 1, 3, 4].includes(s.weirType);
    elSolveLOpt.disabled = !canSolveL;
    if (!canSolveL && Number(elSolve.value) === 2) {
      elSolve.value = "0";
    }
    s.solveFor = Number(elSolve.value);

    s.q = Number(elQ.value);
    s.h = Number(elH.value);
    s.parshallIdx = Number(elParshallIdx.value);
    s.l = Number(elL.value);
    s.thetaDeg = Number(elTheta.value);
    s.pCrest = Number(elP.value);
    s.cdOrC = Number(elC.value);
    s.nContr = Number(elNContr.value);
    s.yTail = Number(elYT.value);

    const isParshall = s.weirType === 5;
    const isTri = s.weirType === 2;

    elParshallWrap.classList.toggle("hidden", !isParshall);
    elLWrap.classList.toggle("hidden", isParshall || isTri);
    elThetaWrap.classList.toggle("hidden", !isTri);
    elPWrap.classList.toggle("hidden", isParshall);
    elCWrap.classList.toggle("hidden", isParshall);
    elNContrWrap.classList.toggle("hidden", s.weirType !== 1);

    elHLabel.innerHTML = isParshall
      ? `<span class="label-text">Carga aguas arriba Ha ${helpTip("E")}</span>`
      : `<span class="label-text">Carga sobre cresta H ${helpTip("E")}</span>`;
    elYTLabel.innerHTML = isParshall
      ? `<span class="label-text">Carga garganta Hb ${helpTip("y")}</span>`
      : `<span class="label-text">Tirante cola y_cola ${helpTip("y")}</span>`;
    elCLabel.innerHTML = isTri
      ? `<span class="label-text">Coeficiente Cd (Thomson) ${helpTip("Cd")}</span>`
      : `<span class="label-text">Coeficiente C ${helpTip("Cd")}</span>`;

    elQ.disabled = s.solveFor === 0;
    elH.disabled = s.solveFor === 1;
    if (elHSlider) elHSlider.disabled = s.solveFor === 1;
    elL.disabled = s.solveFor === 2;

    try {
      const res = ctx.engine.calcWeir({
        weirType: s.weirType,
        solveFor: s.solveFor,
        q: s.q,
        lOrIdx: isParshall ? s.parshallIdx : s.l,
        h: s.h,
        pCrest: s.pCrest,
        cdOrC: s.cdOrC,
        nContractions: s.nContr,
        thetaDeg: s.thetaDeg,
        yTail: s.yTail,
      });
      const g = ctx.getGravity();
      clearError();
      setStatusAndLatency(res, `${isParshall ? "Parshall" : "Vertedero"}: Q=${fmt(res.q, 4)} m³/s, H=${fmt(res.h, 3)} m`);

      elBadge.className = `badge ${res.isSubmerged ? "badge-warn" : "badge-ok"}`;
      elBadge.textContent = res.isSubmerged ? "Sumergido" : "Descarga Libre";

      renderKpiCards(elKpis, [
        { label: "Caudal Q", tip: "Q", val: fmt(res.q, 4), unit: "m³/s", hl: s.solveFor === 0 },
        { label: isParshall ? "Carga Ha" : "Carga H", tip: "E", val: fmt(res.h, 4), unit: "m", hl: s.solveFor === 1 },
        {
          label: isParshall ? "Ancho garganta W" : isTri ? "Espejo superficial T" : "Longitud efectiva L_ef",
          tip: isTri ? "T" : undefined,
          val: fmt(res.lEffOrW, 4),
          unit: "m",
          hl: s.solveFor === 2,
        },
        { label: isParshall ? "Constante K" : "Coeficiente", tip: "Cd", val: fmt(res.coeff, 4), unit: "-" },
        { label: "Vel. aproximación V₀", tip: "V", val: fmt(res.vApproach, 3), unit: "m/s" },
        { label: "Carga velocidad hv", tip: "E", val: fmt(res.hv, 4), unit: "m" },
        {
          label: "Relación sumergencia",
          val: `${(res.subRatio * 100).toFixed(1)} %`,
          unit: res.isSubmerged ? "Sumergido" : "Libre",
        },
      ]);

      const subPct = res.subRatio * 100;
      const weirKindLabel = isParshall
        ? `Aforador Parshall ($W = ${fmt(res.lEffOrW, 3)}\\text{ m}$)`
        : isTri
        ? `Vertedero triangular Thomson ($\\theta = ${s.thetaDeg}^\\circ$)`
        : s.weirType === 3
        ? "Vertedero trapecial Cipolletti"
        : s.weirType === 4
        ? "Vertedero Creager / Cimacio"
        : s.weirType === 1
        ? `Vertedero rectangular con ${s.nContr} contracciones`
        : "Vertedero rectangular Francis sin contracciones";

      renderDiagnosis(elDiag, {
        tone: res.isSubmerged ? "warn" : "ok",
        title: `${weirKindLabel} · ${res.isSubmerged ? "Régimen sumergido" : "Descarga libre"}`,
        summary: res.isSubmerged
          ? `La sumergencia alcanza <strong>${subPct.toFixed(1)}%</strong>, afectando la lámina vertiente por contrapresión aguas abajo y reduciendo el caudal respecto a la descarga libre.`
          : `El control crítico sobre la cresta establece una relación unívoca entre la carga <strong>$H = ${fmt(res.h, 3)}\\text{ m}$</strong> y el caudal <strong>$Q = ${fmt(res.q, 4)}\\text{ m}^3/\\text{s}$</strong> (sumergencia ${subPct.toFixed(1)}%).`,
        bullets: [
          `<strong>Velocidad de aproximación:</strong> $V_0 = ${fmt(res.vApproach, 3)}\\text{ m/s}$ aporta una carga cinética $h_v = ${fmt(res.hv, 4)}\\text{ m}$.`,
          isParshall
            ? `<strong>Aforo Parshall:</strong> Conviene mantener $H_b / H_a$ por debajo del límite de transición (60%–70%) para operar con una sola lectura $H_a$.`
            : `<strong>Recomendación de aireación:</strong> Verificar que la lámina vertiente esté ventilada bajo la napa y medir $H$ a una distancia de $3H$–$4H$ aguas arriba.`,
        ],
      });

      const eqTex = isParshall
        ? `Q = K \\cdot H_a^n \\Rightarrow H_a = ${fmt(res.h, 4)}\\text{ m}, \\quad W = ${fmt(res.lEffOrW, 4)}\\text{ m}`
        : isTri
        ? `Q = \\frac{8}{15} C_d \\sqrt{2g} \\tan\\left(\\frac{\\theta}{2}\\right) H^{5/2} = \\frac{8}{15}(${fmt(res.coeff, 3)})\\sqrt{2 \\cdot ${fmt(g, 2)}} \\tan(${fmt(s.thetaDeg / 2, 1)}^\\circ)(${fmt(res.h, 3)})^{2.5}`
        : `Q = C \\cdot L_{\\text{ef}} \\cdot H^{3/2} = ${fmt(res.coeff, 3)} \\cdot ${fmt(res.lEffOrW, 4)} \\cdot (${fmt(res.h, 4)})^{1.5}`;

      const stepsHtml = [
        stepItem(
          1,
          isParshall ? "Geometría de garganta Parshall" : "Geometría efectiva de la cresta",
          texBlock(
            isParshall
              ? `W = ${fmt(res.lEffOrW, 4)}\\text{ m}`
              : isTri
              ? `T = 2 H \\tan(\\theta/2) = ${fmt(res.lEffOrW, 4)}\\text{ m}`
              : `L_{\\text{ef}} = L - 0.1 n_c H = ${fmt(res.lEffOrW, 4)}\\text{ m}`
          ),
          `Coeficiente aplicado: ${fmt(res.coeff, 4)}`
        ),
        stepItem(
          2,
          "Ecuación de descarga del vertedero / aforador",
          texBlock(eqTex),
          `$Q = ${fmt(res.q, 4)}\\text{ m}^3/\\text{s}$ · Carga $H = ${fmt(res.h, 4)}\\text{ m}$`
        ),
        stepItem(
          3,
          "Velocidad de aproximación y verificación de sumergencia",
          texBlock(`V_0 = ${fmt(res.vApproach, 3)}\\text{ m/s}, \\quad h_v = \\frac{V_0^2}{2g} = ${fmt(res.hv, 4)}\\text{ m}`),
          `Sumergencia: ${subPct.toFixed(1)}% (${res.isSubmerged ? "Sumergido" : "Libre"})`
        ),
      ].join("");

      renderStudyPanel(elStudy, { topicKey: "str_weir", stepsHtml });

      ctx.renderer.drawStructure(
        elCanvas,
        isParshall ? "parshall" : "weir",
        isParshall ? { W: res.lEffOrW, Ha: res.h } : { P: s.pCrest || 0.6, H: res.h }
      );
    } catch (err) {
      showError(err, elCanvas, isParshall ? "parshall" : "weir", null, "str_weir");
    }
  }

  // --------------------------------------------------------------------------
  // d) Vertedero Lateral
  // --------------------------------------------------------------------------
  function renderLateralWeirPane() {
    const s = state.lateral_weir;
    elBody.innerHTML = `
      <div class="module-grid">
        <div class="module-col">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Vertedero Lateral (De Marchi)</h2>
              <button type="button" class="btn btn-primary btn-sm" id="str-calc-btn">Calcular</button>
            </div>
            <div class="preset-bar" style="margin-bottom:4px;">
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "lat_rect" ? " active" : ""}" data-preset="lat_rect">Rectangular</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "lat_trap" ? " active" : ""}" data-preset="lat_trap">Trapecial</button>
            </div>
            ${storyHtml(s.presetId)}
            <form id="str-form" class="form-grid" autocomplete="off">
              <div class="field field-full">
                <label for="lat-sec">Sección del canal</label>
                <select id="lat-sec">
                  <option value="0"${s.secType === 0 ? " selected" : ""}>Trapezoidal</option>
                  <option value="1"${s.secType === 1 ? " selected" : ""}>Rectangular</option>
                </select>
              </div>
              <div class="field">
                <label for="lat-q1"><span class="label-text">Q₁ (aguas arriba) ${helpTip("Q")}</span></label>
                <div class="input-group">
                  <input id="lat-q1" type="number" step="any" min="0" value="${s.q1}" />
                  <span class="unit">m³/s</span>
                </div>
              </div>
              <div class="field">
                <label for="lat-q2"><span class="label-text">Q₂ (aguas abajo) ${helpTip("Q")}</span></label>
                <div class="input-group">
                  <input id="lat-q2" type="number" step="any" min="0" value="${s.q2}" />
                  <span class="unit">m³/s</span>
                </div>
              </div>
              <div class="field">
                <label for="lat-b"><span class="label-text">Ancho de solera b ${helpTip("b")}</span></label>
                <div class="input-group">
                  <input id="lat-b" type="number" step="any" min="0" value="${s.p1}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field">
                <label for="lat-n"><span class="label-text">Rugosidad n ${helpTip("n")}</span></label>
                <div class="input-group">
                  <input id="lat-n" name="n" data-field="n" type="number" step="0.001" min="0.001" value="${s.n}" />
                  <button type="button" class="btn btn-sm" id="str-pick-n">Tabla n</button>
                </div>
              </div>
              <div class="field" id="lat-z1-wrap">
                <label for="lat-z1"><span class="label-text">Talud Z₁ ${helpTip("Z")}</span></label>
                <input id="lat-z1" type="number" step="any" min="0" value="${s.p2}" />
              </div>
              <div class="field" id="lat-z2-wrap">
                <label for="lat-z2"><span class="label-text">Talud Z₂ ${helpTip("Z")}</span></label>
                <input id="lat-z2" type="number" step="any" min="0" value="${s.p3}" />
              </div>
              <div class="field">
                <label for="lat-s0"><span class="label-text">Pendiente S₀ ${helpTip("S0")}</span></label>
                <div class="input-group">
                  <input id="lat-s0" type="number" step="any" value="${s.s0}" />
                  <span class="unit">m/m</span>
                </div>
              </div>
              <div class="field">
                <label for="lat-cd"><span class="label-text">Coef. descarga Cd ${helpTip("Cd")}</span></label>
                <input id="lat-cd" type="number" step="0.01" min="0.05" value="${s.cd}" />
              </div>
              <div class="field field-full slider-row">
                <label for="lat-pcrest">Altura de cresta P (umbral w)</label>
                <div class="input-group">
                  <input id="lat-pcrest" type="number" step="any" min="0" value="${s.pCrest}" />
                  <span class="unit">m</span>
                </div>
                <div class="slider-wrap">
                  <span class="slider-bound">0.1</span>
                  <input id="lat-pcrest-slider" type="range" min="0.1" max="2.0" step="0.02" value="${s.pCrest}" aria-label="Deslizador de altura de cresta P" />
                  <span class="slider-bound" id="lat-pcrest-val">${s.pCrest}</span>
                </div>
              </div>
              <div class="field field-full">
                <label for="lat-steps">N° tramos</label>
                <input id="lat-steps" type="number" step="1" min="2" max="500" value="${s.nSteps}" />
              </div>
            </form>
          </section>
        </div>
        <div class="results-stack">
          <div id="str-error" class="alert alert-error hidden"></div>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Perfil de Lámina sobre Vertedero Lateral</h2>
              <span id="str-badge" class="badge">--</span>
            </div>
            <div class="schematic-pair">
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Perfil Longitudinal (De Marchi)</span>
                  <span class="schematic-tag">Lámina espacial</span>
                </div>
                <div class="canvas-wrap-sm"><canvas id="str-canvas"></canvas></div>
              </div>
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Sección Transversal con Cresta Lateral</span>
                  <span class="schematic-tag">Referencia esquemática</span>
                </div>
                <div class="canvas-wrap-sm"><canvas id="str-ref-canvas"></canvas></div>
              </div>
            </div>
          </section>
          <div id="str-diagnosis"></div>
          <section class="panel">
            <div class="panel-header"><h2 class="panel-title">Resultados Hidráulicos</h2></div>
            <div class="kpi-grid" id="str-kpis"></div>
          </section>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Perfil Espacialmente Variado</h2>
              <button type="button" class="btn btn-sm" id="str-csv-btn">Exportar CSV</button>
            </div>
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th class="num">#</th>
                    <th class="num">x (m)</th>
                    <th class="num">y (m)</th>
                    <th class="num">Carga h (m)</th>
                    <th class="num">Q_canal (m³/s)</th>
                    <th class="num">Q_vert. acum</th>
                    <th class="num">V (m/s)</th>
                    <th class="num">q_lat (m³/s/m)</th>
                  </tr>
                </thead>
                <tbody id="str-tbody"></tbody>
              </table>
            </div>
          </section>
          <div id="str-study"></div>
        </div>
      </div>
    `;
  }

  function recalcLateralWeir() {
    const s = state.lateral_weir;
    const elSec = elBody.querySelector("#lat-sec");
    const elQ1 = elBody.querySelector("#lat-q1");
    const elQ2 = elBody.querySelector("#lat-q2");
    const elB = elBody.querySelector("#lat-b");
    const elZ1Wrap = elBody.querySelector("#lat-z1-wrap");
    const elZ1 = elBody.querySelector("#lat-z1");
    const elZ2Wrap = elBody.querySelector("#lat-z2-wrap");
    const elZ2 = elBody.querySelector("#lat-z2");
    const elN = elBody.querySelector("#lat-n");
    const elS0 = elBody.querySelector("#lat-s0");
    const elPCrest = elBody.querySelector("#lat-pcrest");
    const elCd = elBody.querySelector("#lat-cd");
    const elSteps = elBody.querySelector("#lat-steps");
    const elCanvas = elBody.querySelector("#str-canvas");
    const elRefCanvas = elBody.querySelector("#str-ref-canvas");
    const elKpis = elBody.querySelector("#str-kpis");
    const elBadge = elBody.querySelector("#str-badge");
    const elTbody = elBody.querySelector("#str-tbody");
    const elDiag = elBody.querySelector("#str-diagnosis");
    const elStudy = elBody.querySelector("#str-study");

    s.secType = Number(elSec.value);
    s.q1 = Number(elQ1.value);
    s.q2 = Number(elQ2.value);
    s.p1 = Number(elB.value);
    s.p2 = Number(elZ1.value);
    s.p3 = Number(elZ2.value);
    s.n = Number(elN.value);
    s.s0 = Number(elS0.value);
    s.pCrest = Number(elPCrest.value);
    s.cd = Number(elCd.value);
    s.nSteps = Number(elSteps.value);

    elZ1Wrap.classList.toggle("hidden", s.secType !== 0);
    elZ2Wrap.classList.toggle("hidden", s.secType !== 0);

    try {
      const res = ctx.engine.calcLateralWeir({
        secType: s.secType,
        q1: s.q1,
        q2: s.q2,
        p1: s.p1,
        p2: s.secType === 0 ? s.p2 : 0,
        p3: s.secType === 0 ? s.p3 : 0,
        n: s.n,
        s0: s.s0,
        pCrest: s.pCrest,
        cd: s.cd,
        nSteps: s.nSteps,
      });
      const g = ctx.getGravity();
      clearError();
      setStatusAndLatency(res, `Vertedero lateral: L=${fmt(res.length, 2)} m, Q_vertido=${fmt(res.qSpilled, 3)} m³/s`);

      elBadge.className = "badge badge-ok";
      elBadge.textContent = `L = ${fmt(res.length, 2)} m · Q_v = ${fmt(res.qSpilled, 2)} m³/s`;

      renderKpiCards(elKpis, [
        { label: "Longitud L_vertedero", val: fmt(res.length, 3), unit: "m", hl: true },
        { label: "Caudal vertido Q_v", tip: "Q", val: fmt(res.qSpilled, 4), unit: "m³/s (Q₁ - Q₂)", hl: true },
        { label: "Tirante arriba y_arriba", tip: "y", val: fmt(res.yUp, 4), unit: "m" },
        { label: "Tirante abajo y₂", tip: "y", val: fmt(res.y2, 4), unit: "m" },
        { label: "Tirante crítico y_c1", tip: "yc", val: fmt(res.yc1, 4), unit: "m" },
        { label: "Descarga media q_lat", tip: "qLat", val: fmt(res.qLatAvg, 4), unit: "m³/s/m" },
      ]);

      const isSub = res.yUp > res.yc1;
      const pctDiverted = s.q1 > 0 ? (res.qSpilled / s.q1) * 100 : 0;
      renderDiagnosis(elDiag, {
        tone: isSub ? "ok" : "warn",
        title: `Aliviadero lateral de $L = ${fmt(res.length, 2)}\\text{ m}$ (${pctDiverted.toFixed(1)}% derivado)`,
        summary: isSub
          ? `En flujo subcrítico ($y_{\\text{arriba}} = ${fmt(res.yUp, 3)}\\text{ m} > y_{c1} = ${fmt(res.yc1, 3)}\\text{ m}$), al reducirse el caudal de $${fmt(s.q1, 2)}$ a $${fmt(s.q2, 2)}\\text{ m}^3/\\text{s}$ la velocidad disminuye y el tirante <strong>aumenta</strong> hacia aguas abajo ($y_2 = ${fmt(res.y2, 3)}\\text{ m}$) conservando aproximadamente la energía específica $E$.`
          : `El flujo entra cercano al régimen crítico o supercrítico ($y_{\\text{arriba}} = ${fmt(res.yUp, 3)}\\text{ m}$ vs $y_{c1} = ${fmt(res.yc1, 3)}\\text{ m}$), produciendo un abatimiento de lámina a lo largo de la cresta.`,
        bullets: [
          `<strong>Carga sobre cresta:</strong> Evoluciona de $h_1 = ${fmt(res.yUp - s.pCrest, 3)}\\text{ m}$ a $h_2 = ${fmt(res.y2 - s.pCrest, 3)}\\text{ m}$ sobre el umbral $P = ${fmt(s.pCrest, 2)}\\text{ m}$.`,
          `<strong>Efecto de la altura $P$:</strong> Bajar el umbral $P$ aumenta $h = y - P$ y acorta rápidamente la longitud $L$ requerida.`,
        ],
      });

      const r0 = res.rows[0];
      const r1 = res.rows[1] || r0;
      const stepsHtml = r0
        ? [
            stepItem(
              1,
              "Balance de caudal a derivar y tirantes extremos",
              texBlock(`Q_v = Q_1 - Q_2 = ${fmt(s.q1, 3)} - ${fmt(s.q2, 3)} = ${fmt(res.qSpilled, 4)}\\text{ m}^3/\\text{s}`),
              `$y_{\\text{arriba}} = ${fmt(res.yUp, 4)}\\text{ m}$ · $y_2 = ${fmt(res.y2, 4)}\\text{ m}$ ($y_{c1} = ${fmt(res.yc1, 4)}\\text{ m}$)`
            ),
            stepItem(
              2,
              "Descarga lateral unitaria inicial (ecuación de De Marchi)",
              texBlock(`q_{\\text{lat},0} = \\frac{2}{3} C_d \\sqrt{2g}\\,(y_0 - P)^{3/2} = \\frac{2}{3}(${fmt(s.cd, 2)})\\sqrt{2 \\cdot ${fmt(g, 2)}}(${fmt(r0.head, 4)})^{1.5}`),
              `$q_{\\text{lat},0} = ${fmt(r0.qLatUnit, 4)}\\text{ m}^2/\\text{s}$ · Promedio $q_{\\text{lat}} = ${fmt(res.qLatAvg, 4)}\\text{ m}^2/\\text{s}$`
            ),
            stepItem(
              3,
              "Integración del perfil espacialmente variado",
              texBlock(`L \\approx \\frac{Q_v}{\\overline{q}_{\\text{lat}}} = ${fmt(res.length, 3)}\\text{ m} \\quad (\\text{primer paso: } \\Delta x_1 = ${fmt(Math.abs(r1.x - r0.x), 3)}\\text{ m})`),
              `Longitud total de diseño $L = ${fmt(res.length, 3)}\\text{ m}$ en ${res.rows.length - 1} tramos`
            ),
          ].join("")
        : "";

      renderStudyPanel(elStudy, { topicKey: "str_lateral_weir", stepsHtml });

      elTbody.innerHTML = res.rows
        .map(
          (r, i) => `
          <tr>
            <td class="num">${i + 1}</td>
            <td class="num">${fmt(r.x, 3)}</td>
            <td class="num">${fmt(r.y, 4)}</td>
            <td class="num">${fmt(r.head, 4)}</td>
            <td class="num">${fmt(r.qChannel, 4)}</td>
            <td class="num">${fmt(r.qSpilledCum, 4)}</td>
            <td class="num">${fmt(r.v, 3)}</td>
            <td class="num">${fmt(r.qLatUnit, 4)}</td>
          </tr>`
        )
        .join("");

      lastTableData = {
        filename: "vertedero_lateral.csv",
        headers: ["#", "x (m)", "y (m)", "Carga h (m)", "Q_canal (m3/s)", "Q_vertido_acum (m3/s)", "V (m/s)", "q_lat (m3/s/m)"],
        rows: res.rows.map((r, i) => [
          i + 1,
          r.x.toFixed(4),
          r.y.toFixed(5),
          r.head.toFixed(5),
          r.qChannel.toFixed(5),
          r.qSpilledCum.toFixed(5),
          r.v.toFixed(4),
          r.qLatUnit.toFixed(5),
        ]),
      };

      ctx.renderer.drawStructure(elCanvas, "lateral_weir", {
        L: res.length,
        pCrest: s.pCrest,
        y1: res.yUp,
        y2: res.y2,
        profile: res.rows,
      });
      if (elRefCanvas) {
        ctx.renderer.drawCrossSection(elRefCanvas, {
          secType: s.secType,
          p1: s.p1,
          p2: s.p2,
          p3: s.p3,
          y: res.yUp,
          yc: res.yc1,
          refLevels: [
            { y: s.pCrest, label: "Cresta p", color: "danger", dashed: true },
            { y: res.y2, label: "y₂", color: "success", dashed: true },
          ],
        });
      }
    } catch (err) {
      lastTableData.rows = [];
      showError(
        err,
        elCanvas,
        "lateral_weir",
        () => {
          if (elTbody) elTbody.innerHTML = "";
          if (elRefCanvas) {
            ctx.renderer.drawCrossSection(elRefCanvas, {
              secType: s.secType,
              p1: s.p1,
              p2: s.p2,
              p3: s.p3,
              y: 0,
            });
          }
        },
        "str_lateral_weir"
      );
    }
  }

  // --------------------------------------------------------------------------
  // e) Transición Alabeada
  // --------------------------------------------------------------------------
  function renderTransitionPane() {
    const s = state.transition;
    elBody.innerHTML = `
      <div class="module-grid">
        <div class="module-col">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Transición Alabeada · Datos</h2>
              <button type="button" class="btn btn-primary btn-sm" id="str-calc-btn">Calcular</button>
            </div>
            <div class="preset-bar" style="margin-bottom:4px;">
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "trans_in" ? " active" : ""}" data-preset="trans_in">Entrada (Trap→Rect)</button>
              <button type="button" class="btn btn-ghost btn-sm${s.presetId === "trans_out" ? " active" : ""}" data-preset="trans_out">Salida (Rect→Trap)</button>
            </div>
            ${storyHtml(s.presetId)}
            <form id="str-form" class="form-grid" autocomplete="off">
              <div class="field field-full">
                <label for="tr-type">Tipo de transición</label>
                <select id="tr-type">
                  <option value="0"${s.transType === 0 ? " selected" : ""}>Entrada (Trapezoidal → Rectangular)</option>
                  <option value="1"${s.transType === 1 ? " selected" : ""}>Salida (Rectangular → Trapezoidal)</option>
                </select>
              </div>
              <div class="field field-full">
                <label for="tr-q"><span class="label-text">Caudal Q ${helpTip("Q")}</span></label>
                <div class="input-group">
                  <input id="tr-q" type="number" step="any" min="0" value="${s.q}" />
                  <span class="unit">m³/s</span>
                </div>
              </div>
              <div class="field field-full slider-row">
                <label for="tr-ang"><span class="label-text">Ángulo alabeo α ${helpTip("alpha")}</span></label>
                <div class="input-group">
                  <input id="tr-ang" type="number" step="0.5" min="1" max="85" value="${s.angleDeg}" />
                  <span class="unit">°</span>
                </div>
                <div class="slider-wrap">
                  <span class="slider-bound">5°</span>
                  <input id="tr-ang-slider" type="range" min="5" max="30" step="0.5" value="${s.angleDeg}" aria-label="Deslizador del ángulo de transición alfa" />
                  <span class="slider-bound" id="tr-ang-val">${s.angleDeg}°</span>
                </div>
              </div>
              <div class="field">
                <label for="tr-brect"><span class="label-text">Ancho rectangular b_rect ${helpTip("b")}</span></label>
                <div class="input-group">
                  <input id="tr-brect" type="number" step="any" min="0" value="${s.bRect}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field">
                <label for="tr-yrect"><span class="label-text">Tirante rectangular y_rect ${helpTip("y")}</span></label>
                <div class="input-group">
                  <input id="tr-yrect" type="number" step="any" min="0" value="${s.yRect}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field">
                <label for="tr-btrap"><span class="label-text">Solera trapecial b_trap ${helpTip("b")}</span></label>
                <div class="input-group">
                  <input id="tr-btrap" type="number" step="any" min="0" value="${s.bTrap}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field">
                <label for="tr-ztrap"><span class="label-text">Talud trapecial Z ${helpTip("Z")}</span></label>
                <input id="tr-ztrap" type="number" step="any" min="0" value="${s.zTrap}" />
              </div>
              <div class="field">
                <label for="tr-ytrap"><span class="label-text">Tirante trapecial y_trap ${helpTip("y")}</span></label>
                <div class="input-group">
                  <input id="tr-ytrap" type="number" step="any" min="0" value="${s.yTrap}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field">
                <label for="tr-k"><span class="label-text">Coeficiente pérdida K ${helpTip("K")}</span></label>
                <input id="tr-k" type="number" step="0.05" min="0" value="${s.kLoss}" />
              </div>
              <div class="field">
                <label for="tr-n"><span class="label-text">Rugosidad n ${helpTip("n")}</span></label>
                <div class="input-group">
                  <input id="tr-n" name="n" data-field="n" type="number" step="0.001" min="0" value="${s.nManning}" />
                  <button type="button" class="btn btn-sm" id="str-pick-n">Tabla n</button>
                </div>
              </div>
              <div class="field">
                <label for="tr-steps">N° tramos</label>
                <input id="tr-steps" type="number" step="1" min="2" max="500" value="${s.nSteps}" />
              </div>
              <div class="field field-full">
                <label for="tr-zbed">Cota fondo inicial Z_fondo</label>
                <div class="input-group">
                  <input id="tr-zbed" type="number" step="any" value="${s.zBedStart}" />
                  <span class="unit">m</span>
                </div>
              </div>
            </form>
          </section>
        </div>
        <div class="results-stack">
          <div id="str-error" class="alert alert-error hidden"></div>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Planta y Perfil de Transición Alabeada</h2>
              <span id="str-badge" class="badge">--</span>
            </div>
            <div class="canvas-wrap"><canvas id="str-canvas"></canvas></div>
          </section>
          <div id="str-diagnosis"></div>
          <section class="panel">
            <div class="panel-header"><h2 class="panel-title">Resultados Geométricos e Hidráulicos</h2></div>
            <div class="kpi-grid" id="str-kpis"></div>
          </section>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Coordenadas por Estación</h2>
              <button type="button" class="btn btn-sm" id="str-csv-btn">Exportar CSV</button>
            </div>
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th class="num">#</th>
                    <th class="num">x (m)</th>
                    <th class="num">b (m)</th>
                    <th class="num">b/2 (m)</th>
                    <th class="num">Z</th>
                    <th class="num">T (m)</th>
                    <th class="num">T/2 (m)</th>
                    <th class="num">y (m)</th>
                    <th class="num">V (m/s)</th>
                    <th class="num">Z_fondo</th>
                    <th class="num">Z_agua</th>
                  </tr>
                </thead>
                <tbody id="str-tbody"></tbody>
              </table>
            </div>
          </section>
          <div id="str-study"></div>
        </div>
      </div>
    `;
  }

  function recalcTransition(typeChanged = false) {
    const s = state.transition;
    const elType = elBody.querySelector("#tr-type");
    const elQ = elBody.querySelector("#tr-q");
    const elAng = elBody.querySelector("#tr-ang");
    const elBRect = elBody.querySelector("#tr-brect");
    const elYRect = elBody.querySelector("#tr-yrect");
    const elBTrap = elBody.querySelector("#tr-btrap");
    const elZTrap = elBody.querySelector("#tr-ztrap");
    const elYTrap = elBody.querySelector("#tr-ytrap");
    const elK = elBody.querySelector("#tr-k");
    const elN = elBody.querySelector("#tr-n");
    const elSteps = elBody.querySelector("#tr-steps");
    const elZBed = elBody.querySelector("#tr-zbed");
    const elCanvas = elBody.querySelector("#str-canvas");
    const elKpis = elBody.querySelector("#str-kpis");
    const elBadge = elBody.querySelector("#str-badge");
    const elTbody = elBody.querySelector("#str-tbody");
    const elDiag = elBody.querySelector("#str-diagnosis");
    const elStudy = elBody.querySelector("#str-study");

    const newType = Number(elType.value);
    if (typeChanged && newType !== s.transType) {
      s.kLoss = newType === 0 ? 0.1 : 0.2;
      elK.value = String(s.kLoss);
    }
    s.transType = newType;
    s.q = Number(elQ.value);
    s.angleDeg = Number(elAng.value);
    s.bRect = Number(elBRect.value);
    s.yRect = Number(elYRect.value);
    s.bTrap = Number(elBTrap.value);
    s.zTrap = Number(elZTrap.value);
    s.yTrap = Number(elYTrap.value);
    s.kLoss = Number(elK.value);
    s.nManning = Number(elN.value);
    s.nSteps = Number(elSteps.value);
    s.zBedStart = Number(elZBed.value);

    try {
      const res = ctx.engine.calcTransition(s);
      clearError();
      const label = s.transType === 0 ? "Entrada (Trap → Rect)" : "Salida (Rect → Trap)";
      setStatusAndLatency(res, `Transición ${label}: L=${fmt(res.length, 2)} m, hf=${fmt(res.hfTotal, 4)} m`);

      elBadge.className = "badge badge-ok";
      elBadge.textContent = `${label} · L = ${fmt(res.length, 2)} m`;

      renderKpiCards(elKpis, [
        { label: "Longitud L", val: fmt(res.length, 3), unit: "m", hl: true },
        { label: "Espejo T_rect", tip: "T", val: fmt(res.tRect, 3), unit: "m" },
        { label: "Espejo T_trap", tip: "T", val: fmt(res.tTrap, 3), unit: "m" },
        { label: "Pérdida total h_f", tip: "S", val: fmt(res.hfTotal, 4), unit: "m", hl: true },
        { label: "Desnivel Δz_fondo", val: fmt(res.dzBed, 4), unit: "m" },
        { label: "Carga vel. inicio", tip: "E", val: fmt(res.hvStart, 4), unit: "m" },
        { label: "Carga vel. fin", tip: "E", val: fmt(res.hvEnd, 4), unit: "m" },
      ]);

      const angWarn = s.angleDeg > 22.5 || s.angleDeg < 8;
      renderDiagnosis(elDiag, {
        tone: angWarn ? "warn" : "ok",
        title: `Transición ${label} · $L = ${fmt(res.length, 2)}\\text{ m}$ ($\\alpha = ${fmt(s.angleDeg, 1)}^\\circ$)`,
        summary:
          s.transType === 0
            ? `Contracción gradual desde $T_{\\text{trap}} = ${fmt(res.tTrap, 2)}\\text{ m}$ hasta $T_{\\text{rect}} = ${fmt(res.tRect, 2)}\\text{ m}$. El flujo acelera ($h_v$ pasa de $${fmt(res.hvStart, 3)}\\text{ m}$ a $${fmt(res.hvEnd, 3)}\\text{ m}$), generando una pérdida total de <strong>$${fmt(res.hfTotal, 4)}\\text{ m}$</strong>.`
            : `Expansión gradual desde $T_{\\text{rect}} = ${fmt(res.tRect, 2)}\\text{ m}$ hasta $T_{\\text{trap}} = ${fmt(res.tTrap, 2)}\\text{ m}$. Al desacelerar el flujo existe gradiente de presión adverso ($K = ${fmt(s.kLoss, 2)}$), con pérdida total de <strong>$${fmt(res.hfTotal, 4)}\\text{ m}$</strong>.`,
        bullets: [
          `<strong>Criterio de Hinds ($\\alpha \\approx 12.5^\\circ$):</strong> ${angWarn ? "Ángulo fuera del rango óptimo ($10^\\circ$–$22.5^\\circ$); un $\\alpha$ alto provoca desprendimiento y ondas estacionarias." : "Ángulo dentro del rango recomendado de Hinds para minimizar turbulencia y remolinos."}`,
          `<strong>Desnivel de plantilla:</strong> $\\Delta z_{\\text{fondo}} = ${fmt(res.dzBed, 4)}\\text{ m}$ para absorber el cambio de carga cinética y pérdidas manteniendo la cota de energía.`,
        ],
      });

      const midRow = res.rows[Math.floor(res.rows.length / 2)];
      const dhv = Math.abs(res.hvEnd - res.hvStart);
      const stepsHtml = [
        stepItem(
          1,
          "Espejos de agua extremos y longitud de transición (Hinds)",
          texBlock(`L = \\frac{|T_{\\text{trap}} - T_{\\text{rect}}|}{2\\tan(\\alpha)} = \\frac{|${fmt(res.tTrap, 3)} - ${fmt(res.tRect, 3)}|}{2\\tan(${fmt(s.angleDeg, 1)}^\\circ)}`),
          `$L = ${fmt(res.length, 3)}\\text{ m}$`
        ),
        ...(midRow
          ? [
              stepItem(
                2,
                `Sección alabeada intermedia (estación central $x = ${fmt(midRow.x, 2)}\\text{ m}$)`,
                texBlock(`b = ${fmt(midRow.b, 3)}\\text{ m}, \\quad Z = ${fmt(midRow.zSlope, 3)}, \\quad T = ${fmt(midRow.T, 3)}\\text{ m}, \\quad y = ${fmt(midRow.y, 4)}\\text{ m}`),
                `Velocidad intermedia $V = ${fmt(midRow.v, 3)}\\text{ m/s}$`
              ),
            ]
          : []),
        stepItem(
          3,
          "Pérdida local de transición y desnivel de fondo",
          texBlock(`h_{\\text{trans}} = K \\cdot |h_{v2} - h_{v1}| = ${fmt(s.kLoss, 2)} \\cdot ${fmt(dhv, 4)} = ${fmt(s.kLoss * dhv, 4)}\\text{ m}`),
          `Pérdida total (transición + fricción) $h_f = ${fmt(res.hfTotal, 4)}\\text{ m}$ · $\\Delta z_{\\text{fondo}} = ${fmt(res.dzBed, 4)}\\text{ m}$`
        ),
      ].join("");

      renderStudyPanel(elStudy, { topicKey: "str_transition", stepsHtml });

      elTbody.innerHTML = res.rows
        .map(
          (r, i) => `
          <tr>
            <td class="num">${i + 1}</td>
            <td class="num">${fmt(r.x, 3)}</td>
            <td class="num">${fmt(r.b, 3)}</td>
            <td class="num">${fmt(r.bHalf, 3)}</td>
            <td class="num">${fmt(r.zSlope, 3)}</td>
            <td class="num">${fmt(r.T, 3)}</td>
            <td class="num">${fmt(r.tHalf, 3)}</td>
            <td class="num">${fmt(r.y, 4)}</td>
            <td class="num">${fmt(r.v, 3)}</td>
            <td class="num">${fmt(r.zBed, 4)}</td>
            <td class="num">${fmt(r.zWse, 4)}</td>
          </tr>`
        )
        .join("");

      lastTableData = {
        filename: `transicion_${s.transType === 0 ? "entrada" : "salida"}.csv`,
        headers: ["#", "x (m)", "b (m)", "b/2 (m)", "Z", "T (m)", "T/2 (m)", "y (m)", "V (m/s)", "E (m)", "Z_fondo (m)", "Z_agua (m)"],
        rows: res.rows.map((r, i) => [
          i + 1,
          r.x.toFixed(4),
          r.b.toFixed(4),
          r.bHalf.toFixed(4),
          r.zSlope.toFixed(4),
          r.T.toFixed(4),
          r.tHalf.toFixed(4),
          r.y.toFixed(5),
          r.v.toFixed(4),
          r.e.toFixed(5),
          r.zBed.toFixed(5),
          r.zWse.toFixed(5),
        ]),
      };

      const isInlet = s.transType === 0;
      ctx.renderer.drawStructure(elCanvas, "transition", {
        L: res.length,
        b1: isInlet ? s.bTrap : s.bRect,
        b2: isInlet ? s.bRect : s.bTrap,
        T1: isInlet ? res.tTrap : res.tRect,
        T2: isInlet ? res.tRect : res.tTrap,
        y1: isInlet ? s.yTrap : s.yRect,
        y2: isInlet ? s.yRect : s.yTrap,
        stations: res.rows,
      });
    } catch (err) {
      lastTableData.rows = [];
      showError(
        err,
        elCanvas,
        "transition",
        () => {
          if (elTbody) elTbody.innerHTML = "";
        },
        "str_transition"
      );
    }
  }

  // --------------------------------------------------------------------------
  // f) Pérdidas (Fricción + Locales / Infiltración)
  // --------------------------------------------------------------------------
  function renderLossesPane() {
    const s = state.losses;
    const storyKey = s.lossType === 0 ? "losses_friction" : "losses_seepage";
    elBody.innerHTML = `
      <div class="module-grid">
        <div class="module-col">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Cálculo de Pérdidas</h2>
              <button type="button" class="btn btn-primary btn-sm" id="str-calc-btn">Calcular</button>
            </div>
            <div class="preset-bar" style="margin-bottom:4px;">
              <button type="button" class="btn btn-sm${s.lossType === 0 ? " btn-primary" : " btn-ghost"}" data-losstype="0">Fricción y Locales</button>
              <button type="button" class="btn btn-sm${s.lossType === 1 ? " btn-primary" : " btn-ghost"}" data-losstype="1">Infiltración (Tierra)</button>
            </div>
            ${storyHtml(storyKey)}
            <form id="str-form" class="form-grid" autocomplete="off">
              <div class="field field-full">
                <label for="loss-sec">Sección transversal</label>
                <select id="loss-sec">${sectionOptionsHtml(s.secType)}</select>
              </div>
              <div class="field">
                <label for="loss-q"><span class="label-text">Caudal Q ${helpTip("Q")}</span></label>
                <div class="input-group">
                  <input id="loss-q" type="number" step="any" min="0" value="${s.q}" />
                  <span class="unit">m³/s</span>
                </div>
              </div>
              <div class="field">
                <label for="loss-y"><span class="label-text">Tirante y ${helpTip("y")}</span></label>
                <div class="input-group">
                  <input id="loss-y" type="number" step="any" min="0" value="${s.y}" />
                  <span class="unit">m</span>
                </div>
              </div>
              <div class="field" id="loss-p1-wrap">
                <label for="loss-p1" id="loss-p1-label"><span class="label-text">Ancho de solera b ${helpTip("b")}</span></label>
                <div class="input-group">
                  <input id="loss-p1" type="number" step="any" min="0" value="${s.p1}" />
                  <span class="unit" id="loss-p1-unit">m</span>
                </div>
              </div>
              <div class="field" id="loss-p2-wrap">
                <label for="loss-p2"><span class="label-text">Talud Z₁ ${helpTip("Z")}</span></label>
                <input id="loss-p2" type="number" step="any" min="0" value="${s.p2}" />
              </div>
              <div class="field" id="loss-p3-wrap">
                <label for="loss-p3"><span class="label-text">Talud Z₂ ${helpTip("Z")}</span></label>
                <input id="loss-p3" type="number" step="any" min="0" value="${s.p3}" />
              </div>

              <!-- Friction & local inputs -->
              <div class="field" id="loss-n-wrap">
                <label for="loss-n"><span class="label-text">Rugosidad n ${helpTip("n")}</span></label>
                <div class="input-group">
                  <input id="loss-n" name="n" data-field="n" type="number" step="0.001" min="0.001" value="${s.n}" />
                  <button type="button" class="btn btn-sm" id="str-pick-n">Tabla n</button>
                </div>
              </div>
              <div class="field field-full slider-row" id="loss-lm-wrap">
                <label for="loss-lm">Longitud L</label>
                <div class="input-group">
                  <input id="loss-lm" type="number" step="any" min="0" value="${s.lengthM}" />
                  <span class="unit">m</span>
                </div>
                <div class="slider-wrap">
                  <span class="slider-bound">10</span>
                  <input id="loss-lm-slider" type="range" min="10" max="1000" step="5" value="${s.lengthM}" aria-label="Deslizador de longitud del tramo en metros" />
                  <span class="slider-bound" id="loss-lm-val">${s.lengthM}</span>
                </div>
              </div>
              <div class="field" id="loss-k-wrap">
                <label for="loss-k"><span class="label-text">Coef. pérdida local K ${helpTip("K")}</span></label>
                <input id="loss-k" type="number" step="0.05" min="0" value="${s.kLocal}" />
              </div>
              <div class="field" id="loss-temp-wrap">
                <label for="loss-temp">Temperatura agua</label>
                <div class="input-group">
                  <input id="loss-temp" type="number" step="1" min="0" max="100" value="${s.tempC}" />
                  <span class="unit">°C</span>
                </div>
              </div>
              <div class="field" id="loss-eps-wrap">
                <label for="loss-eps">Rugosidad absoluta ε</label>
                <div class="input-group">
                  <input id="loss-eps" type="number" step="0.05" min="0.001" value="${s.epsMm}" />
                  <span class="unit">mm</span>
                </div>
              </div>

              <!-- Seepage inputs -->
              <div class="field field-full slider-row" id="loss-lkm-wrap">
                <label for="loss-lkm">Longitud del tramo L</label>
                <div class="input-group">
                  <input id="loss-lkm" type="number" step="0.1" min="0" value="${s.lengthKm}" />
                  <span class="unit">km</span>
                </div>
                <div class="slider-wrap">
                  <span class="slider-bound">0.2</span>
                  <input id="loss-lkm-slider" type="range" min="0.2" max="20" step="0.1" value="${s.lengthKm}" aria-label="Deslizador de longitud del tramo en kilómetros" />
                  <span class="slider-bound" id="loss-lkm-val">${s.lengthKm}</span>
                </div>
              </div>
              <div class="field field-full" id="loss-soil-wrap">
                <label for="loss-soil">Tipo de suelo (Moritz / Etcheverry / Davis-Wilson)</label>
                <select id="loss-soil">
                  ${SOIL_TYPES.map(
                    (lbl, idx) =>
                      `<option value="${idx}"${s.soilIdx === idx ? " selected" : ""}>${escapeHtml(lbl)}</option>`
                  ).join("")}
                </select>
              </div>
              <div class="field" id="loss-ka-wrap">
                <label for="loss-ka">Kostiakov a</label>
                <input id="loss-ka" type="number" step="0.1" min="0.01" value="${s.kostiakovA}" />
              </div>
              <div class="field" id="loss-km-wrap">
                <label for="loss-km">Kostiakov m</label>
                <input id="loss-km" type="number" step="0.05" min="0.01" value="${s.kostiakovM}" />
              </div>
            </form>
          </section>
        </div>
        <div class="results-stack">
          <div id="str-error" class="alert alert-error hidden"></div>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Sección Transversal y Perfil Longitudinal</h2>
              <span id="str-badge" class="badge">--</span>
            </div>
            <div class="schematic-pair">
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Sección Transversal Analizada</span>
                  <span class="schematic-tag">Geometría mojada</span>
                </div>
                <div class="canvas-wrap-sm"><canvas id="str-canvas"></canvas></div>
              </div>
              <div class="schematic-card">
                <div class="schematic-head">
                  <span>Perfil Longitudinal Esquemático</span>
                  <span class="schematic-tag">Referencia esquemática</span>
                </div>
                <div class="canvas-wrap-sm"><canvas id="str-ref-canvas"></canvas></div>
              </div>
            </div>
          </section>
          <div id="str-diagnosis"></div>
          <section class="panel">
            <div class="panel-header"><h2 class="panel-title" id="loss-res-title">Resultados de Pérdidas</h2></div>
            <div class="kpi-grid" id="str-kpis"></div>
          </section>
          <div id="str-study"></div>
        </div>
      </div>
    `;
  }

  function recalcLosses() {
    const s = state.losses;
    const elSec = elBody.querySelector("#loss-sec");
    const elQ = elBody.querySelector("#loss-q");
    const elY = elBody.querySelector("#loss-y");
    const elP1Wrap = elBody.querySelector("#loss-p1-wrap");
    const elP1Label = elBody.querySelector("#loss-p1-label");
    const elP1Unit = elBody.querySelector("#loss-p1-unit");
    const elP1 = elBody.querySelector("#loss-p1");
    const elP2Wrap = elBody.querySelector("#loss-p2-wrap");
    const elP2 = elBody.querySelector("#loss-p2");
    const elP3Wrap = elBody.querySelector("#loss-p3-wrap");
    const elP3 = elBody.querySelector("#loss-p3");
    const elN = elBody.querySelector("#loss-n");
    const elLm = elBody.querySelector("#loss-lm");
    const elK = elBody.querySelector("#loss-k");
    const elTemp = elBody.querySelector("#loss-temp");
    const elEps = elBody.querySelector("#loss-eps");
    const elLkm = elBody.querySelector("#loss-lkm");
    const elSoil = elBody.querySelector("#loss-soil");
    const elKa = elBody.querySelector("#loss-ka");
    const elKm = elBody.querySelector("#loss-km");
    const elCanvas = elBody.querySelector("#str-canvas");
    const elRefCanvas = elBody.querySelector("#str-ref-canvas");
    const elKpis = elBody.querySelector("#str-kpis");
    const elBadge = elBody.querySelector("#str-badge");
    const elResTitle = elBody.querySelector("#loss-res-title");
    const elDiag = elBody.querySelector("#str-diagnosis");
    const elStudy = elBody.querySelector("#str-study");
    const elStory = elBody.querySelector("#str-preset-story");

    s.secType = Number(elSec.value);
    s.q = Number(elQ.value);
    s.y = Number(elY.value);
    s.p1 = Number(elP1.value);
    s.p2 = Number(elP2.value);
    s.p3 = Number(elP3.value);
    s.n = Number(elN.value);
    s.lengthM = Number(elLm.value);
    s.kLocal = Number(elK.value);
    s.tempC = Number(elTemp.value);
    s.epsMm = Number(elEps.value);
    s.lengthKm = Number(elLkm.value);
    s.soilIdx = Number(elSoil.value);
    s.kostiakovA = Number(elKa.value);
    s.kostiakovM = Number(elKm.value);

    const isFric = s.lossType === 0;
    if (elStory) {
      const sk = isFric ? "losses_friction" : "losses_seepage";
      renderStory(elStory, `<strong>Escenario:</strong> ${PRESET_STORIES[sk]}`);
    }

    for (const id of ["#loss-n-wrap", "#loss-lm-wrap", "#loss-k-wrap", "#loss-temp-wrap", "#loss-eps-wrap"]) {
      elBody.querySelector(id).classList.toggle("hidden", !isFric);
    }
    for (const id of ["#loss-lkm-wrap", "#loss-soil-wrap", "#loss-ka-wrap", "#loss-km-wrap"]) {
      elBody.querySelector(id).classList.toggle("hidden", isFric);
    }
    for (const btn of elBody.querySelectorAll("[data-losstype]")) {
      const active = Number(btn.dataset.losstype) === s.lossType;
      btn.classList.toggle("btn-primary", active);
      btn.classList.toggle("btn-ghost", !active);
    }

    if (s.secType === 0) {
      elP1Wrap.classList.remove("hidden");
      elP2Wrap.classList.remove("hidden");
      elP3Wrap.classList.remove("hidden");
      elP1Label.innerHTML = `<span class="label-text">Ancho de solera b ${helpTip("b")}</span>`;
      elP1Unit.textContent = "m";
    } else if (s.secType === 1) {
      elP1Wrap.classList.remove("hidden");
      elP2Wrap.classList.add("hidden");
      elP3Wrap.classList.add("hidden");
      elP1Label.innerHTML = `<span class="label-text">Ancho de solera b ${helpTip("b")}</span>`;
      elP1Unit.textContent = "m";
    } else if (s.secType === 2) {
      elP1Wrap.classList.add("hidden");
      elP2Wrap.classList.remove("hidden");
      elP3Wrap.classList.remove("hidden");
    } else if (s.secType === 3) {
      elP1Wrap.classList.remove("hidden");
      elP2Wrap.classList.add("hidden");
      elP3Wrap.classList.add("hidden");
      elP1Label.innerHTML = `<span class="label-text">Parámetro parabólico k ${helpTip("k")}</span>`;
      elP1Unit.textContent = "m⁰·⁵";
    } else {
      elP1Wrap.classList.remove("hidden");
      elP2Wrap.classList.add("hidden");
      elP3Wrap.classList.add("hidden");
      elP1Label.innerHTML = `<span class="label-text">Diámetro D ${helpTip("D")}</span>`;
      elP1Unit.textContent = "m";
    }

    const engineP1 = s.secType === 2 ? 0 : s.p1;
    const engineP2 = s.secType === 0 || s.secType === 2 ? s.p2 : 0;
    const engineP3 = s.secType === 0 || s.secType === 2 ? s.p3 : 0;

    const drawP1 = s.secType === 2 ? s.p2 : s.p1;
    const drawP2 = s.secType === 2 ? s.p3 : s.p2;
    const drawP3 = s.secType === 0 ? s.p3 : 0;

    const topicKey = isFric ? "str_losses_friction" : "str_losses_seepage";

    try {
      const res = ctx.engine.calcLosses({
        lossType: s.lossType,
        q: s.q,
        secType: s.secType,
        p1: engineP1,
        p2: engineP2,
        p3: engineP3,
        y: s.y,
        n: s.n,
        lengthM: s.lengthM,
        kLocal: s.kLocal,
        tempC: s.tempC,
        epsMm: s.epsMm,
        lengthKm: s.lengthKm,
        soilIdx: s.soilIdx,
        kostiakovA: s.kostiakovA,
        kostiakovM: s.kostiakovM,
      });
      const g = ctx.getGravity();
      clearError();

      if (res.lossType === 0) {
        setStatusAndLatency(res, `Pérdidas fricción + locales: hf_Total=${fmt(res.hfTotal, 4)} m`);
        elResTitle.textContent = "Pérdidas por Fricción y Locales";
        elBadge.className = "badge badge-ok";
        elBadge.textContent = `hf Total = ${fmt(res.hfTotal, 4)} m`;

        renderKpiCards(elKpis, [
          { label: "Velocidad V", tip: "V", val: fmt(res.V, 3), unit: "m/s" },
          { label: "Radio hidráulico R", tip: "R", val: fmt(res.R, 4), unit: "m" },
          { label: "Número de Reynolds Re", val: fmt(res.Re, 0), unit: "-" },
          { label: "Factor fricción f_DW", val: fmt(res.fDw, 5), unit: "Darcy-Weisbach" },
          { label: "Coeficiente C_Chézy", val: fmt(res.cChezy, 2), unit: "m⁰·⁵/s" },
          { label: "h_f Manning", tip: "S", val: fmt(res.hfManning, 4), unit: "m", hl: true },
          { label: "h_f Chézy", tip: "S", val: fmt(res.hfChezy, 4), unit: "m" },
          { label: "h_f Darcy-Weisbach", tip: "S", val: fmt(res.hfDw, 4), unit: "m" },
          { label: "h_f Local (K·V²/2g)", tip: "K", val: fmt(res.hfLocal, 4), unit: "m" },
          { label: "h_f Total (Manning+Local)", tip: "S", val: fmt(res.hfTotal, 4), unit: "m", hl: true },
        ]);

        const fricShare = res.hfTotal > 0 ? (res.hfManning / res.hfTotal) * 100 : 0;
        renderDiagnosis(elDiag, {
          tone: "info",
          title: `Pérdida total $h_f = ${fmt(res.hfTotal, 4)}\\text{ m}$ en $L = ${fmt(s.lengthM, 0)}\\text{ m}$`,
          summary: `La fricción continua de Manning representa el <strong>${fricShare.toFixed(1)}%</strong> ($${fmt(res.hfManning, 4)}\\text{ m}$) y las pérdidas singulares el <strong>${(100 - fricShare).toFixed(1)}%</strong> ($${fmt(res.hfLocal, 4)}\\text{ m}$).`,
          bullets: [
            `<strong>Régimen turbulento:</strong> $\\mathrm{Re} = ${fmt(res.Re, 0)}$, $f_{\\text{DW}} = ${fmt(res.fDw, 5)}$, $C_{\\text{Chézy}} = ${fmt(res.cChezy, 2)}\\text{ m}^{0.5}/\\text{s}$.`,
            `<strong>Comparación entre modelos:</strong> Manning ($${fmt(res.hfManning, 4)}\\text{ m}$) vs Darcy–Weisbach ($${fmt(res.hfDw, 4)}\\text{ m}$) vs Chézy ($${fmt(res.hfChezy, 4)}\\text{ m}$).`,
          ],
        });

        const stepsHtml = [
          stepItem(
            1,
            "Velocidad, radio hidráulico y número de Reynolds",
            texBlock(`V = ${fmt(res.V, 3)}\\text{ m/s}, \\quad R = ${fmt(res.R, 4)}\\text{ m}, \\quad \\mathrm{Re} = \\frac{V(4R)}{\\nu} = ${fmt(res.Re, 0)}`),
            `$C_{\\text{Chézy}} = ${fmt(res.cChezy, 2)}\\text{ m}^{0.5}/\\text{s}$ · $f_{\\text{DW}} = ${fmt(res.fDw, 5)}$`
          ),
          stepItem(
            2,
            "Pérdidas por fricción (Manning vs Darcy–Weisbach)",
            texBlock(`h_{f,\\text{Manning}} = \\left(\\frac{n V}{R^{2/3}}\\right)^2 L = \\left(\\frac{${fmt(s.n, 3)} \\cdot ${fmt(res.V, 3)}}{${fmt(res.R, 4)}^{2/3}}\\right)^2 \\cdot ${fmt(s.lengthM, 1)}`),
            `$h_{f,\\text{Manning}} = ${fmt(res.hfManning, 4)}\\text{ m}$ · $h_{f,\\text{DW}} = ${fmt(res.hfDw, 4)}\\text{ m}$ · $h_{f,\\text{Chézy}} = ${fmt(res.hfChezy, 4)}\\text{ m}$`
          ),
          stepItem(
            3,
            "Pérdidas locales y pérdida total del tramo",
            texBlock(`h_{\\text{local}} = K \\frac{V^2}{2g} = ${fmt(s.kLocal, 2)} \\frac{${fmt(res.V, 3)}^2}{2 \\cdot ${fmt(g, 2)}} = ${fmt(res.hfLocal, 4)}\\text{ m}, \\quad h_{\\text{total}} = ${fmt(res.hfTotal, 4)}\\text{ m}`),
            `Pérdida total de diseño: $h_{\\text{total}} = ${fmt(res.hfTotal, 4)}\\text{ m}$`
          ),
        ].join("");

        renderStudyPanel(elStudy, { topicKey, stepsHtml });
      } else {
        setStatusAndLatency(res, `Infiltración promedio: ${fmt(res.qAvg, 4)} m³/s (${fmt(res.pctLoss, 2)}%)`);
        elResTitle.textContent = "Pérdidas por Infiltración en Canales sin Revestir";
        elBadge.className = `badge ${res.pctLoss > 15 ? "badge-warn" : "badge-ok"}`;
        elBadge.textContent = `Pérdida media: ${fmt(res.pctLoss, 2)} %`;

        renderKpiCards(elKpis, [
          { label: "Fórmula de Moritz", tip: "Q", val: fmt(res.qMoritz, 5), unit: "m³/s" },
          { label: "Fórmula de Etcheverry", tip: "Q", val: fmt(res.qEtcheverry, 5), unit: "m³/s" },
          { label: "Fórmula Davis-Wilson", tip: "Q", val: fmt(res.qDavisWilson, 5), unit: "m³/s" },
          { label: "Fórmula de Kostiakov", tip: "Q", val: fmt(res.qKostiakov, 5), unit: "m³/s" },
          { label: "Pérdida promedio Q_inf", tip: "Q", val: fmt(res.qAvg, 5), unit: "m³/s", hl: true },
          { label: "Porcentaje de pérdida", val: `${fmt(res.pctLoss, 2)} %`, unit: `de Q = ${fmt(s.q, 2)} m³/s`, hl: true },
          { label: "Área hidráulica A", tip: "A", val: fmt(res.A, 4), unit: "m²" },
          { label: "Perímetro mojado P", tip: "P", val: fmt(res.P, 4), unit: "m" },
        ]);

        const soilName = SOIL_TYPES[s.soilIdx] || "Suelo seleccionado";
        const highLoss = res.pctLoss > 15;
        renderDiagnosis(elDiag, {
          tone: highLoss ? "warn" : "ok",
          title: `Infiltración en ${soilName} (${fmt(res.pctLoss, 2)}% en $L = ${fmt(s.lengthKm, 1)}\\text{ km}$)`,
          summary: highLoss
            ? `Se infiltra aproximadamente <strong>$Q_{\\text{inf}} = ${fmt(res.qAvg, 4)}\\text{ m}^3/\\text{s}$</strong> (${fmt(res.pctLoss, 2)}% del caudal captado $Q_{\\text{entrada}}$). Conviene evaluar el revestimiento de concreto o geomembrana para reducir estas pérdidas.`
            : `La pérdida promedio de <strong>$Q_{\\text{inf}} = ${fmt(res.qAvg, 4)}\\text{ m}^3/\\text{s}$</strong> (${fmt(res.pctLoss, 2)}%) es moderada para un canal en <strong>${escapeHtml(soilName)}</strong> de $${fmt(s.lengthKm, 1)}\\text{ km}$.`,
          bullets: [
            `<strong>Eficiencia de conducción:</strong> Llega al final del tramo el ${(100 - res.pctLoss).toFixed(2)}% del caudal ($${fmt(Math.max(0, s.q - res.qAvg), 4)}\\text{ m}^3/\\text{s}$).`,
            `<strong>Superficie permeable:</strong> El perímetro mojado es $P = ${fmt(res.P, 3)}\\text{ m}$, generando un área de contacto suelo-agua de $${fmt(res.P * s.lengthKm * 1000, 0)}\\text{ m}^2$.`,
          ],
        });

        const vMean = res.A > 0 ? s.q / res.A : 0;
        const stepsHtml = [
          stepItem(
            1,
            "Geometría mojada y velocidad en el canal de tierra",
            texBlock(`A = ${fmt(res.A, 4)}\\text{ m}^2, \\quad P = ${fmt(res.P, 4)}\\text{ m}, \\quad V = \\frac{Q}{A} = ${fmt(vMean, 3)}\\text{ m/s}`),
            `Tramo $L = ${fmt(s.lengthKm, 2)}\\text{ km}$ · Suelo: ${escapeHtml(soilName)}`
          ),
          stepItem(
            2,
            "Estimación por 4 fórmulas empíricas",
            texBlock(`Q_{\\text{Moritz}} = ${fmt(res.qMoritz, 5)}, \\quad Q_{\\text{Etch}} = ${fmt(res.qEtcheverry, 5)}, \\quad Q_{\\text{DW}} = ${fmt(res.qDavisWilson, 5)}, \\quad Q_{\\text{Kost}} = ${fmt(res.qKostiakov, 5)}`),
            `Unidades en $\\text{m}^3/\\text{s}$ para los $${fmt(s.lengthKm, 2)}\\text{ km}$`
          ),
          stepItem(
            3,
            "Pérdida media y eficiencia de conducción",
            texBlock(`Q_{\\text{inf}} = ${fmt(res.qAvg, 5)}\\text{ m}^3/\\text{s}, \\quad \\% = \\frac{Q_{\\text{inf}}}{Q} \\cdot 100 = ${fmt(res.pctLoss, 2)}\\%`),
            `Caudal útil al final del tramo $\\approx ${fmt(Math.max(0, s.q - res.qAvg), 4)}\\text{ m}^3/\\text{s}$`
          ),
        ].join("");

        renderStudyPanel(elStudy, { topicKey, stepsHtml });
      }

      ctx.renderer.drawCrossSection(elCanvas, {
        secType: s.secType,
        p1: drawP1,
        p2: drawP2,
        p3: drawP3,
        y: s.y,
      });
      if (elRefCanvas) {
        if (s.lossType === 0) {
          ctx.renderer.drawLongitudinalProfile(elRefCanvas, {
            mode: "losses_friction",
            y: s.y,
            V: res.V,
            lengthM: s.lengthM,
            hfManning: res.hfManning,
            hfLocal: res.hfLocal,
            hfTotal: res.hfTotal,
          });
        } else {
          ctx.renderer.drawLongitudinalProfile(elRefCanvas, {
            mode: "losses_seepage",
            y: s.y,
            q: s.q,
            qAvg: res.qAvg,
            pctLoss: res.pctLoss,
            lengthKm: s.lengthKm,
          });
        }
      }
    } catch (err) {
      showError(err, null, null, null, topicKey);
      ctx.renderer.drawCrossSection(elCanvas, {
        secType: s.secType,
        p1: drawP1,
        p2: drawP2,
        p3: drawP3,
        y: 0,
      });
      if (elRefCanvas) {
        ctx.renderer.drawLongitudinalProfile(elRefCanvas, {
          mode: s.lossType === 0 ? "losses_friction" : "losses_seepage",
          y: 0,
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // Tab routing, presets & bindings
  // --------------------------------------------------------------------------
  function applyPreset(id) {
    if (id === "ori_free") {
      Object.assign(state.orifice, { subMode: 0, solveFor: 0, area: 0.05, h1: 2.5, cd: 0.61, cv: 0.98, presetId: id });
    } else if (id === "ori_sub") {
      Object.assign(state.orifice, { subMode: 1, solveFor: 0, area: 0.05, h1: 3.5, h2: 1.0, cd: 0.61, cv: 0.98, presetId: id });
    } else if (id === "ori_head") {
      Object.assign(state.orifice, { subMode: 0, solveFor: 1, q: 0.2136, area: 0.05, cd: 0.61, cv: 0.98, presetId: id });
    } else if (id === "ori_area") {
      Object.assign(state.orifice, { subMode: 0, solveFor: 2, q: 0.2136, h1: 2.5, cd: 0.61, cv: 0.98, presetId: id });
    } else if (id === "gate_free") {
      Object.assign(state.gate, { solveFor: 0, b: 2.0, a: 0.4, y1: 3.0, yTail: 0.8, cc: 0.61, presetId: id });
    } else if (id === "gate_sub") {
      Object.assign(state.gate, { solveFor: 0, b: 2.0, a: 0.4, y1: 3.0, yTail: 2.0, cc: 0.61, presetId: id });
    } else if (id === "gate_open") {
      Object.assign(state.gate, { solveFor: 1, q: 3.55, b: 2.0, y1: 3.0, yTail: 0.8, cc: 0.61, presetId: id });
    } else if (id === "weir_francis") {
      Object.assign(state.weir, { weirType: 0, solveFor: 0, l: 2.0, h: 0.5, pCrest: 0.6, cdOrC: 1.84, yTail: 0, presetId: id });
    } else if (id === "weir_thomson") {
      Object.assign(state.weir, { weirType: 2, solveFor: 0, thetaDeg: 90, h: 0.4, pCrest: 0.5, cdOrC: 0.585, yTail: 0, presetId: id });
    } else if (id === "weir_cip") {
      Object.assign(state.weir, { weirType: 3, solveFor: 0, l: 1.5, h: 0.4, pCrest: 0.5, cdOrC: 1.86, yTail: 0, presetId: id });
    } else if (id === "weir_parshall") {
      Object.assign(state.weir, { weirType: 5, solveFor: 0, parshallIdx: 5, h: 0.4, yTail: 0.25, presetId: id });
    } else if (id === "lat_rect") {
      Object.assign(state.lateral_weir, { secType: 1, q1: 6.0, q2: 4.0, p1: 3.0, n: 0.014, s0: 0.0005, pCrest: 0.8, cd: 0.45, nSteps: 25, presetId: id });
    } else if (id === "lat_trap") {
      Object.assign(state.lateral_weir, { secType: 0, q1: 7.0, q2: 5.0, p1: 3.0, p2: 1.5, p3: 1.5, n: 0.015, s0: 0.0003, pCrest: 0.7, cd: 0.45, nSteps: 25, presetId: id });
    } else if (id === "trans_in") {
      Object.assign(state.transition, { transType: 0, q: 8.0, bRect: 2.0, yRect: 1.5, bTrap: 3.0, zTrap: 1.5, yTrap: 1.4, angleDeg: 12.5, kLoss: 0.1, nManning: 0.014, nSteps: 20, zBedStart: 100.0, presetId: id });
    } else if (id === "trans_out") {
      Object.assign(state.transition, { transType: 1, q: 8.0, bRect: 2.0, yRect: 1.5, bTrap: 3.0, zTrap: 1.5, yTrap: 1.4, angleDeg: 12.5, kLoss: 0.2, nManning: 0.014, nSteps: 20, zBedStart: 99.5, presetId: id });
    }
    mountActiveTab();
  }

  function runRecalc(ev) {
    const targetId = ev?.target?.id;
    if (activeTab === "orifice") recalcOrifice();
    else if (activeTab === "gate") recalcGate();
    else if (activeTab === "weir") recalcWeir(targetId === "weir-type");
    else if (activeTab === "lateral_weir") recalcLateralWeir();
    else if (activeTab === "transition") recalcTransition(targetId === "tr-type");
    else if (activeTab === "losses") recalcLosses();
  }

  function bindTabSliders() {
    activeGateSliderSync = null;
    if (activeTab === "orifice") {
      bindSlider({
        sliderEl: elBody.querySelector("#ori-h1-slider"),
        inputEl: elBody.querySelector("#ori-h1"),
        valueEl: elBody.querySelector("#ori-h1-val"),
        onChange: () => recalcOrifice(),
      });
    } else if (activeTab === "gate") {
      activeGateSliderSync = bindSlider({
        sliderEl: elBody.querySelector("#gate-ytail-slider"),
        inputEl: elBody.querySelector("#gate-ytail"),
        valueEl: elBody.querySelector("#gate-ytail-val"),
        onChange: () => recalcGate(),
      });
    } else if (activeTab === "weir") {
      bindSlider({
        sliderEl: elBody.querySelector("#weir-h-slider"),
        inputEl: elBody.querySelector("#weir-h"),
        valueEl: elBody.querySelector("#weir-h-val"),
        onChange: () => recalcWeir(false),
      });
    } else if (activeTab === "lateral_weir") {
      bindSlider({
        sliderEl: elBody.querySelector("#lat-pcrest-slider"),
        inputEl: elBody.querySelector("#lat-pcrest"),
        valueEl: elBody.querySelector("#lat-pcrest-val"),
        onChange: () => recalcLateralWeir(),
      });
    } else if (activeTab === "transition") {
      bindSlider({
        sliderEl: elBody.querySelector("#tr-ang-slider"),
        inputEl: elBody.querySelector("#tr-ang"),
        valueEl: elBody.querySelector("#tr-ang-val"),
        format: (v) => `${Number(v).toFixed(1)}°`,
        onChange: () => recalcTransition(false),
      });
    } else if (activeTab === "losses") {
      bindSlider({
        sliderEl: elBody.querySelector("#loss-lm-slider"),
        inputEl: elBody.querySelector("#loss-lm"),
        valueEl: elBody.querySelector("#loss-lm-val"),
        onChange: () => recalcLosses(),
      });
      bindSlider({
        sliderEl: elBody.querySelector("#loss-lkm-slider"),
        inputEl: elBody.querySelector("#loss-lkm"),
        valueEl: elBody.querySelector("#loss-lkm-val"),
        onChange: () => recalcLosses(),
      });
    }
  }

  function mountActiveTab() {
    if (activeTab === "orifice") renderOrificePane();
    else if (activeTab === "gate") renderGatePane();
    else if (activeTab === "weir") renderWeirPane();
    else if (activeTab === "lateral_weir") renderLateralWeirPane();
    else if (activeTab === "transition") renderTransitionPane();
    else if (activeTab === "losses") renderLossesPane();

    const storyEl = elBody.querySelector("#str-preset-story");
    const storyKey = storyEl?.dataset.storyKey;
    if (storyEl && storyKey && PRESET_STORIES[storyKey]) {
      renderStory(storyEl, `<strong>Escenario:</strong> ${PRESET_STORIES[storyKey]}`);
    }

    bindTabSliders();

    const form = elBody.querySelector("#str-form");
    form?.addEventListener("input", runRecalc);
    form?.addEventListener("change", runRecalc);
    elBody.querySelector("#str-calc-btn")?.addEventListener("click", () => runRecalc());

    elBody.querySelector("#str-pick-n")?.addEventListener("click", () => {
      const nInput = elBody.querySelector('input[name="n"]');
      ctx.openManningPicker((val) => {
        if (nInput) {
          nInput.value = val.toFixed(3);
          runRecalc();
        }
      });
    });

    elBody.querySelector("#str-csv-btn")?.addEventListener("click", () => {
      if (!lastTableData.rows.length) return;
      ctx.exportCSV(lastTableData.filename, lastTableData.headers, lastTableData.rows);
    });

    runRecalc();
    if (activeGateSliderSync) activeGateSliderSync.syncFromInput();
  }

  elTabs.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-tab]");
    if (!btn) return;
    activeTab = btn.dataset.tab;
    for (const tabBtn of elTabs.querySelectorAll(".subtab")) {
      tabBtn.classList.toggle("active", tabBtn.dataset.tab === activeTab);
    }
    mountActiveTab();
  });

  elBody.addEventListener("click", (ev) => {
    const presetBtn = ev.target.closest("[data-preset]");
    if (presetBtn) {
      applyPreset(presetBtn.dataset.preset);
      return;
    }
    const lossBtn = ev.target.closest("[data-losstype]");
    if (lossBtn && activeTab === "losses") {
      state.losses.lossType = Number(lossBtn.dataset.losstype);
      recalcLosses();
    }
  });

  mountActiveTab();
  return {
    recalc: () => runRecalc(),
  };
}
