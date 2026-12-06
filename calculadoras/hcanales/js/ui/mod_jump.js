/**
 * Módulo 4: Resalto Hidráulico en secciones prismáticas.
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
  if (Math.abs(val) >= 1000) return val.toFixed(2);
  if (Math.abs(val) > 0 && Math.abs(val) < 0.001) return val.toExponential(3);
  return val.toFixed(dec);
}

const JUMP_PRESETS = [
  {
    id: "rect",
    label: "Rect. Belanger",
    secType: 1,
    knownIsY2: 0,
    q: 12,
    yKnown: 0.45,
    p1: 3.0,
    p2: 1.5,
    p3: 1.5,
    story:
      "Salida bajo compuerta en un canal rectangular de concreto ($b = 3.0\\text{ m}$) con lámina supercrítica veloz ($y_1 = 0.45\\text{ m}$, $Q = 12\\text{ m}^3/\\text{s}$). Calcula el tirante conjugado $y_2$, la disipación de energía y la longitud del cuenco amortiguador.",
  },
  {
    id: "trap",
    label: "Trapecial",
    secType: 0,
    knownIsY2: 0,
    q: 15,
    yKnown: 0.4,
    p1: 2.5,
    p2: 1.5,
    p3: 1.5,
    story:
      "Rápida revestida de sección trapezoidal ($b = 2.5\\text{ m}$, $Z = 1.5$) descargando $15\\text{ m}^3/\\text{s}$ con tirante inicial somero ($0.40\\text{ m}$) hacia un tramo subcrítico aguas abajo.",
  },
  {
    id: "tri",
    label: "Triangular",
    secType: 2,
    knownIsY2: 0,
    q: 4.0,
    yKnown: 0.35,
    p1: 2.5,
    p2: 1.5,
    p3: 1.5,
    story:
      "Cuneta o canal triangular simétrico ($Z = 1.5\\text{ H:V}$) que frena un flujo supercrítico ($y_1 = 0.35\\text{ m}$) mediante un resalto hidráulico localizado.",
  },
  {
    id: "para",
    label: "Parabólica",
    secType: 3,
    knownIsY2: 0,
    q: 5.0,
    yKnown: 0.3,
    p1: 3.0,
    p2: 1.5,
    p3: 1.5,
    story:
      "Canal parabólico revestido ($k = 3.0\\text{ m}^{0.5}$) conduciendo $5\\text{ m}^3/\\text{s}$ en transición brusca desde régimen supercrítico ($0.30\\text{ m}$) hacia subcrítico.",
  },
  {
    id: "circ",
    label: "Circular",
    secType: 4,
    knownIsY2: 0,
    q: 2.0,
    yKnown: 0.3,
    p1: 2.0,
    p2: 1.5,
    p3: 1.5,
    story:
      "Alcantarilla circular ($D = 2.0\\text{ m}$) trabajando parcialmente llena a alta velocidad ($y_1 = 0.30\\text{ m}$) antes de formarse un resalto hidráulico dentro del conducto.",
  },
  {
    id: "inv",
    label: "Inverso (y₂)",
    secType: 1,
    knownIsY2: 1,
    q: 12,
    yKnown: 2.15,
    p1: 3.0,
    p2: 1.5,
    p3: 1.5,
    story:
      "Diseño inverso: una obra aguas abajo fija el tirante subcrítico de cola en $y_2 = 2.15\\text{ m}$; se determina qué tirante supercrítico inicial $y_1$ produce la misma fuerza específica $M$.",
  },
];

const USBR_GUIDANCE = {
  1: {
    tone: "info",
    basin: "No requiere cuenco amortiguador especial; bastan protecciones ligeras contra oleaje.",
    desc: "Ondular ($1.0 < \\mathrm{Fr}_1 \\le 1.7$): la superficie libre muestra ondulaciones suaves sin rodillo rompiente marcado.",
  },
  2: {
    tone: "ok",
    basin: "Cuenco USBR Tipo I (solera plana horizontal sin bloques ni umbral dentado).",
    desc: "Débil ($1.7 < \\mathrm{Fr}_1 \\le 2.5$): aparecen pequeños rodillos en la superficie con baja turbulencia y flujo uniforme aguas abajo.",
  },
  3: {
    tone: "warn",
    basin: "Evitar este rango si es posible; si ocurre, usar cuenco USBR Tipo IV con deflectores de oleaje.",
    desc: "Oscilante ($2.5 < \\mathrm{Fr}_1 \\le 4.5$): un chorro pulsante oscila entre el fondo y la superficie generando olas persistentes que viajan aguas abajo.",
  },
  4: {
    tone: "ok",
    basin: "Óptimo para diseño: cuenco USBR Tipo II o Tipo III (con dados amortiguadores y umbral final).",
    desc: "Estable ($4.5 < \\mathrm{Fr}_1 \\le 9.0$): el rodillo queda bien confinado, la disipación es alta y la posición del resalto es poco sensible al nivel de cola.",
  },
  5: {
    tone: "danger",
    basin: "Cuenco profundo revestido USBR Tipo II con bloques de caída, umbral dentado y mayor longitud de protección.",
    desc: "Fuerte ($\\mathrm{Fr}_1 > 9.0$): chorro muy energético con superficie agitada, fuerte aireación y olas irregulares de alta capacidad erosiva.",
  },
};

function jumpBadgeClass(code) {
  if (code === 1 || code === 2) return "badge-warn";
  if (code === 3) return "badge-warn";
  if (code === 4) return "badge-ok";
  if (code === 5) return "badge-danger";
  return "";
}

export function mountJump(container, ctx) {
  const defaultPreset = JUMP_PRESETS[0];
  let activePresetId = defaultPreset.id;

  container.innerHTML = `
    <div class="module-grid">
      <div class="module-col">
        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Parámetros del Resalto</h2>
            <button type="button" class="btn btn-primary btn-sm" id="jump-calc-btn">Calcular</button>
          </div>

          <div class="preset-bar" style="margin-bottom: 4px;">
            ${JUMP_PRESETS.map(
              (p) =>
                `<button type="button" class="btn btn-ghost btn-sm${p.id === activePresetId ? " active" : ""}" data-preset="${p.id}">${escapeHtml(p.label)}</button>`
            ).join("")}
          </div>
          <div id="jump-preset-story" class="preset-story" style="margin-bottom: 12px;"></div>

          <form id="jump-form" class="form-grid" autocomplete="off">
            <div class="field field-full">
              <label for="jump-sec-type">Tipo de sección</label>
              <select id="jump-sec-type">
                <option value="0">Trapezoidal</option>
                <option value="1" selected>Rectangular</option>
                <option value="2">Triangular</option>
                <option value="3">Parabólica</option>
                <option value="4">Circular</option>
              </select>
            </div>

            <div class="field field-full">
              <label for="jump-known-mode">Dato conocido</label>
              <select id="jump-known-mode">
                <option value="0" selected>Conocido y₁ (tirante inicial supercrítico)</option>
                <option value="1">Conocido y₂ (tirante conjugado subcrítico)</option>
              </select>
            </div>

            <div class="field field-full slider-row">
              <label for="jump-q">
                <span class="label-text">Caudal Q ${helpTip("Q")}</span>
              </label>
              <div class="input-group">
                <input id="jump-q" type="number" step="any" min="0" value="12" />
                <span class="unit">m³/s</span>
              </div>
              <div class="slider-wrap">
                <span class="slider-bound">0.2</span>
                <input id="jump-q-slider" type="range" min="0.2" max="50" step="0.1" value="12" aria-label="Deslizador de caudal Q" />
                <span class="slider-bound" id="jump-q-val">12</span>
              </div>
            </div>

            <div class="field field-full slider-row">
              <label for="jump-y-known" id="jump-y-label">
                <span class="label-text">Tirante y₁ (supercrítico) ${helpTip("y")}</span>
              </label>
              <div class="input-group">
                <input id="jump-y-known" type="number" step="any" min="0" value="0.45" />
                <span class="unit">m</span>
              </div>
              <div class="slider-wrap">
                <span class="slider-bound">0.05</span>
                <input id="jump-y-slider" type="range" min="0.05" max="4" step="0.01" value="0.45" aria-label="Deslizador de tirante conocido" />
                <span class="slider-bound" id="jump-y-val">0.45</span>
              </div>
            </div>

            <div class="field" id="jump-p1-wrap">
              <label for="jump-p1" id="jump-p1-label">
                <span class="label-text">Ancho de solera b ${helpTip("b")}</span>
              </label>
              <div class="input-group">
                <input id="jump-p1" type="number" step="any" min="0" value="3.0" />
                <span class="unit" id="jump-p1-unit">m</span>
              </div>
            </div>

            <div class="field" id="jump-p2-wrap">
              <label for="jump-p2">
                <span class="label-text">Talud izquierdo Z₁ ${helpTip("Z")}</span>
              </label>
              <div class="input-group">
                <input id="jump-p2" type="number" step="any" min="0" value="1.5" />
                <span class="unit">H:V</span>
              </div>
            </div>

            <div class="field" id="jump-p3-wrap">
              <label for="jump-p3">
                <span class="label-text">Talud derecho Z₂ ${helpTip("Z")}</span>
              </label>
              <div class="input-group">
                <input id="jump-p3" type="number" step="any" min="0" value="1.5" />
                <span class="unit">H:V</span>
              </div>
            </div>
          </form>
        </section>
      </div>

      <div class="results-stack">
        <div id="jump-error" class="alert alert-error hidden"></div>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Perfil Longitudinal del Resalto</h2>
            <span id="jump-type-badge" class="badge">USBR: --</span>
          </div>
          <div class="canvas-wrap">
            <canvas id="jump-canvas"></canvas>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Fuerza Específica M(y) y Sección Transversal</h2>
            <span class="badge badge-engine">Conservación M₁ = M₂</span>
          </div>
          <div class="schematic-pair">
            <div class="schematic-card">
              <div class="schematic-head">
                <span>Curva de Fuerza Específica M(y) ${helpTip("M")}</span>
                <span class="schematic-tag">M₁ = M₂</span>
              </div>
              <div class="canvas-wrap-sm">
                <canvas id="jump-force-canvas"></canvas>
              </div>
            </div>
            <div class="schematic-card">
              <div class="schematic-head">
                <span>Sección Transversal de Referencia (y₁, y_c, y₂)</span>
                <span class="schematic-tag">Referencia esquemática</span>
              </div>
              <div class="canvas-wrap-sm">
                <canvas id="jump-sec-canvas"></canvas>
              </div>
            </div>
          </div>
        </section>

        <div id="jump-diagnosis"></div>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Resultados Hidráulicos (Belanger / Fuerza Específica)</h2>
          </div>
          <div class="kpi-grid" id="jump-kpis"></div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Longitudes del Resalto (5 Fórmulas Empíricas) ${helpTip("Lj")}</h2>
          </div>
          <div class="kpi-grid" id="jump-lengths"></div>
        </section>

        <div id="jump-study"></div>
      </div>
    </div>
  `;

  const elSec = container.querySelector("#jump-sec-type");
  const elKnown = container.querySelector("#jump-known-mode");
  const elQ = container.querySelector("#jump-q");
  const elQSlider = container.querySelector("#jump-q-slider");
  const elQVal = container.querySelector("#jump-q-val");
  const elY = container.querySelector("#jump-y-known");
  const elYSlider = container.querySelector("#jump-y-slider");
  const elYVal = container.querySelector("#jump-y-val");
  const elYLabel = container.querySelector("#jump-y-label");
  const elP1Wrap = container.querySelector("#jump-p1-wrap");
  const elP1Label = container.querySelector("#jump-p1-label");
  const elP1Unit = container.querySelector("#jump-p1-unit");
  const elP1 = container.querySelector("#jump-p1");
  const elP2Wrap = container.querySelector("#jump-p2-wrap");
  const elP2 = container.querySelector("#jump-p2");
  const elP3Wrap = container.querySelector("#jump-p3-wrap");
  const elP3 = container.querySelector("#jump-p3");
  const elStory = container.querySelector("#jump-preset-story");
  const elError = container.querySelector("#jump-error");
  const elBadge = container.querySelector("#jump-type-badge");
  const elDiagnosis = container.querySelector("#jump-diagnosis");
  const elKpis = container.querySelector("#jump-kpis");
  const elLengths = container.querySelector("#jump-lengths");
  const elStudy = container.querySelector("#jump-study");
  const elCanvas = container.querySelector("#jump-canvas");
  const elForceCanvas = container.querySelector("#jump-force-canvas");
  const elSecCanvas = container.querySelector("#jump-sec-canvas");
  const elCalcBtn = container.querySelector("#jump-calc-btn");

  renderStory(elStory, `<strong>Escenario:</strong> ${defaultPreset.story}`);

  const qSliderSync = bindSlider({
    sliderEl: elQSlider,
    inputEl: elQ,
    valueEl: elQVal,
    onChange: () => recalc(),
  });

  const ySliderSync = bindSlider({
    sliderEl: elYSlider,
    inputEl: elY,
    valueEl: elYVal,
    onChange: () => recalc(),
  });

  function syncFieldVisibility() {
    const secType = Number(elSec.value);
    const knownIsY2 = Number(elKnown.value) === 1;

    elYLabel.innerHTML = knownIsY2
      ? `<span class="label-text">Tirante y₂ (subcrítico) ${helpTip("y")}</span>`
      : `<span class="label-text">Tirante y₁ (supercrítico) ${helpTip("y")}</span>`;

    if (secType === 0) {
      elP1Wrap.classList.remove("hidden");
      elP2Wrap.classList.remove("hidden");
      elP3Wrap.classList.remove("hidden");
      elP1Label.innerHTML = `<span class="label-text">Ancho de solera b ${helpTip("b")}</span>`;
      elP1Unit.textContent = "m";
    } else if (secType === 1) {
      elP1Wrap.classList.remove("hidden");
      elP2Wrap.classList.add("hidden");
      elP3Wrap.classList.add("hidden");
      elP1Label.innerHTML = `<span class="label-text">Ancho de solera b ${helpTip("b")}</span>`;
      elP1Unit.textContent = "m";
    } else if (secType === 2) {
      elP1Wrap.classList.add("hidden");
      elP2Wrap.classList.remove("hidden");
      elP3Wrap.classList.remove("hidden");
    } else if (secType === 3) {
      elP1Wrap.classList.remove("hidden");
      elP2Wrap.classList.add("hidden");
      elP3Wrap.classList.add("hidden");
      elP1Label.innerHTML = `<span class="label-text">Parámetro parabólico k ${helpTip("k")}</span>`;
      elP1Unit.textContent = "m⁰·⁵";
    } else if (secType === 4) {
      elP1Wrap.classList.remove("hidden");
      elP2Wrap.classList.add("hidden");
      elP3Wrap.classList.add("hidden");
      elP1Label.innerHTML = `<span class="label-text">Diámetro D ${helpTip("D")}</span>`;
      elP1Unit.textContent = "m";
    }
  }

  function renderKpis(res, q) {
    const g = ctx.getGravity();
    const powerKw = g * q * res.dE;
    const dissipPct = res.E1 > 0 ? (res.dE / res.E1) * 100 : 0;
    const effPct = Number.isFinite(res.efficiency) ? `${(res.efficiency * 100).toFixed(2)} %` : "--";

    const cards = [
      { label: "Tirante inicial y₁", tip: "y", val: fmt(res.y1, 4), unit: "m", hl: true },
      { label: "Tirante conjugado y₂", tip: "y", val: fmt(res.y2, 4), unit: "m", hl: true },
      { label: "Tirante crítico y_c", tip: "yc", val: fmt(res.yc, 4), unit: "m" },
      { label: "Altura del resalto h_j", tip: "hj", val: fmt(res.hj, 4), unit: "m (y₂ - y₁)" },
      { label: "Velocidad V₁", tip: "V", val: fmt(res.V1, 3), unit: "m/s" },
      { label: "Velocidad V₂", tip: "V", val: fmt(res.V2, 3), unit: "m/s" },
      { label: "Froude Fr₁", tip: "F", val: fmt(res.F1, 3), unit: "supercrítico" },
      { label: "Froude Fr₂", tip: "F", val: fmt(res.F2, 3), unit: "subcrítico" },
      { label: "Energía E₁", tip: "E", val: fmt(res.E1, 4), unit: "m" },
      { label: "Energía E₂", tip: "E", val: fmt(res.E2, 4), unit: "m" },
      { label: "Pérdida ΔE", tip: "E", val: fmt(res.dE, 4), unit: `m (${dissipPct.toFixed(1)}% disipado)` },
      { label: "Potencia disipada P", tip: "E", val: fmt(powerKw, 2), unit: "kW (γ·Q·ΔE)", hl: true },
      { label: "Eficiencia (E₂/E₁)", val: effPct, unit: `razón ${fmt(res.efficiency, 4)}` },
      { label: "Fuerza específica M₁", tip: "M", val: fmt(res.M1, 4), unit: "m³" },
      { label: "Fuerza específica M₂", tip: "M", val: fmt(res.M2, 4), unit: "m³" },
      { label: "Tipo USBR", val: res.jumpTypeName, unit: `Fr₁ = ${fmt(res.F1, 2)}` },
    ];

    elKpis.innerHTML = cards
      .map(
        (c) => `
        <div class="kpi-card${c.hl ? " highlight" : ""}">
          <span class="kpi-label">${escapeHtml(c.label)}${c.tip ? ` ${helpTip(c.tip)}` : ""}</span>
          <span class="kpi-value" title="${escapeHtml(c.val)}">${escapeHtml(c.val)}</span>
          <span class="kpi-unit">${escapeHtml(c.unit)}</span>
        </div>`
      )
      .join("");

    const lengthCards = [
      { label: "Smetana", val: fmt(res.lSmetana, 3), unit: "m · 6(y₂ - y₁)" },
      { label: "Sienchin", val: fmt(res.lSienchin, 3), unit: "m · 5(y₂ - y₁)" },
      { label: "Safranez", val: fmt(res.lSafranez, 3), unit: "m · 5.9·y₁·Fr₁" },
      { label: "USBR (L/y₂)", tip: "Lj", val: fmt(res.lUsbr, 3), unit: "m · tabla USBR", hl: true },
      { label: "Pavlovski", val: fmt(res.lPavlovski, 3), unit: "m · 2.5(1.9y₂ - y₁)" },
    ];

    elLengths.innerHTML = lengthCards
      .map(
        (c) => `
        <div class="kpi-card${c.hl ? " highlight" : ""}">
          <span class="kpi-label">${escapeHtml(c.label)}${c.tip ? ` ${helpTip(c.tip)}` : ""}</span>
          <span class="kpi-value">${escapeHtml(c.val)}</span>
          <span class="kpi-unit">${escapeHtml(c.unit)}</span>
        </div>`
      )
      .join("");
  }

  function renderJumpDiagnosisAndStudy(res, { q, knownIsY2 }) {
    const g = ctx.getGravity();
    const powerKw = g * q * res.dE;
    const dissipPct = res.E1 > 0 ? (res.dE / res.E1) * 100 : 0;
    const guidance = USBR_GUIDANCE[res.jumpTypeCode] || {
      tone: "info",
      basin: "Verificar el nivel de cola respecto al tirante conjugado $y_2$.",
      desc: `Resalto ${escapeHtml(res.jumpTypeName)} ($\\mathrm{Fr}_1 = ${fmt(res.F1, 2)}$).`,
    };

    renderDiagnosis(elDiagnosis, {
      tone: guidance.tone,
      title: `Resalto ${res.jumpTypeName} ($\\mathrm{Fr}_1 = ${fmt(res.F1, 2)}$) · Disipación ${dissipPct.toFixed(1)}%`,
      summary: `A través del resalto hidráulico se conserva la cantidad de movimiento (<strong>$M_1 = M_2 = ${fmt(res.M1, 3)}\\text{ m}^3$</strong>) porque las fuerzas de fricción en un tramo corto son despreciables frente al empuje hidrostático, mientras que la energía mecánica cae <strong>$\\Delta E = ${fmt(res.dE, 3)}\\text{ m}$</strong> (${dissipPct.toFixed(1)}%) transformándose en turbulencia y calor (<strong>${fmt(powerKw, 1)} kW</strong>).`,
      bullets: [
        `<strong>Clasificación USBR:</strong> ${guidance.desc}`,
        `<strong>Recomendación de cuenco amortiguador:</strong> ${guidance.basin}`,
        `<strong>Relación de tirantes conjugados:</strong> $y_2 / y_1 = ${fmt(res.y2 / res.y1, 2)}$ (altura $h_j = ${fmt(res.hj, 3)}\\text{ m}$, longitud USBR $L_j = ${fmt(res.lUsbr, 2)}\\text{ m}$).`,
      ],
    });

    const dh1 = res.F1 > 0 ? (res.V1 * res.V1) / (g * res.F1 * res.F1) : NaN;
    const stepsHtml = [
      stepItem(
        1,
        "Froude inicial $\\mathrm{Fr}_1$ (sección supercrítica)",
        texBlock(`V_1 = \\frac{Q}{A_1} = \\frac{${fmt(q, 3)}}{${fmt(res.A1, 4)}} = ${fmt(res.V1, 3)}\\text{ m/s}, \\quad \\mathrm{Fr}_1 = \\frac{V_1}{\\sqrt{g \\cdot D_{h1}}} = \\frac{${fmt(res.V1, 3)}}{\\sqrt{${fmt(g, 2)} \\cdot ${fmt(dh1, 3)}}}`),
        `$\\mathrm{Fr}_1 = ${fmt(res.F1, 3)}$ ($> 1$, régimen supercrítico) · Tipo USBR: ${escapeHtml(res.jumpTypeName)}`
      ),
      stepItem(
        2,
        knownIsY2
          ? "Conservación de momentum $M_2 = M_1 \\to$ tirante conjugado $y_1$"
          : "Conservación de momentum $M_1 = M_2 \\to$ tirante conjugado $y_2$",
        texBlock(`M_1 = A_1 \\bar{z}_1 + \\frac{Q^2}{g A_1} = ${fmt(res.M1, 4)} = M_2 = ${fmt(res.M2, 4)} \\quad\\Rightarrow\\quad y_1 = ${fmt(res.y1, 4)}, \\; y_2 = ${fmt(res.y2, 4)}`),
        `Altura del resalto $h_j = y_2 - y_1 = ${fmt(res.hj, 4)}\\text{ m}$ · Tirante crítico $y_c = ${fmt(res.yc, 4)}\\text{ m}$`
      ),
      stepItem(
        3,
        "Pérdida de energía $\\Delta E$ y potencia disipada $P$",
        texBlock(`\\Delta E = E_1 - E_2 = ${fmt(res.E1, 4)} - ${fmt(res.E2, 4)} = ${fmt(res.dE, 4)}\\text{ m}, \\quad P = \\gamma \\cdot Q \\cdot \\Delta E = ${fmt(g, 2)} \\cdot ${fmt(q, 3)} \\cdot ${fmt(res.dE, 4)}`),
        `$\\Delta E = ${fmt(res.dE, 4)}\\text{ m}$ (${dissipPct.toFixed(1)}% disipado) · $P = ${fmt(powerKw, 2)}\\text{ kW}$`
      ),
      stepItem(
        4,
        "Longitudes empíricas del resalto $L_j$",
        texBlock(`L_{\\text{USBR}} = ${fmt(res.lUsbr, 2)}\\text{ m}, \\quad L_{\\text{Smetana}} = 6(y_2 - y_1) = ${fmt(res.lSmetana, 2)}\\text{ m}, \\quad L_{\\text{Sienchin}} = ${fmt(res.lSienchin, 2)}\\text{ m}`),
        `Referencia de diseño USBR: $L_j = ${fmt(res.lUsbr, 2)}\\text{ m}$ (Safranez: $${fmt(res.lSafranez, 2)}\\text{ m}$ · Pavlovski: $${fmt(res.lPavlovski, 2)}\\text{ m}$)`
      ),
    ].join("");

    renderStudyPanel(elStudy, {
      topicKey: "jump",
      stepsHtml,
    });
  }

  function recalc() {
    syncFieldVisibility();
    const secType = Number(elSec.value);
    const knownIsY2 = Number(elKnown.value) === 1;
    const q = Number(elQ.value);
    const yKnown = Number(elY.value);
    const p1 = secType === 2 ? 0 : Number(elP1.value);
    const p2 = secType === 0 || secType === 2 ? Number(elP2.value) : 0;
    const p3 = secType === 0 || secType === 2 ? Number(elP3.value) : 0;

    try {
      const res = ctx.engine.calcJump({
        secType,
        knownIsY2,
        q,
        yKnown,
        p1,
        p2,
        p3,
      });

      ctx.updateLatency(res.elapsedUs);
      elError.classList.add("hidden");
      elError.textContent = "";

      elBadge.className = `badge ${jumpBadgeClass(res.jumpTypeCode)}`.trim();
      elBadge.textContent = `Resalto ${res.jumpTypeName} (Fr₁ = ${fmt(res.F1, 2)})`;

      renderKpis(res, q);
      renderJumpDiagnosisAndStudy(res, { q, knownIsY2 });

      ctx.renderer.drawHydraulicJump(elCanvas, {
        y1: res.y1,
        y2: res.y2,
        yc: res.yc,
        E1: res.E1,
        E2: res.E2,
        dE: res.dE,
        Lj: res.lUsbr,
        Fr1: res.F1,
        jumpType: res.jumpTypeName,
      });

      const yMin = Math.max(0.05, Math.min(res.y1 * 0.35, res.yc * 0.25));
      const rawYMax = Math.max(res.y2 * 1.35, res.yc * 2.2);
      const yMax = secType === 4 ? Math.min(rawYMax, Math.max(yMin + 0.1, p1 * 0.98)) : rawYMax;
      const curveRes = ctx.engine.calcSpecificForceCurve({
        secType,
        q,
        p1,
        p2,
        p3,
        yMin,
        yMax,
        nPts: 70,
      });
      const mVals = curveRes.points.map((pt) => pt.M).filter(Number.isFinite);
      const mMin = mVals.length ? Math.min(...mVals) : NaN;
      ctx.renderer.drawSpecificForce(
        elForceCanvas,
        curveRes.points,
        res.yc,
        mMin,
        res.y1,
        res.y2,
        res.M1
      );

      ctx.renderer.drawCrossSection(elSecCanvas, {
        secType,
        p1: secType === 2 ? p2 : p1,
        p2: secType === 2 ? p3 : p2,
        p3: secType === 2 ? 0 : p3,
        y: res.y2,
        yc: res.yc,
        refLevels: [
          { y: res.y1, label: "y₁ (sup)", color: "danger", dashed: true },
          { y: res.y2, label: "y₂ (sub)", color: "accent", dashed: false },
        ],
      });

      ctx.setStatus?.(`Resalto ${res.jumpTypeName}: y₁=${fmt(res.y1, 3)} m → y₂=${fmt(res.y2, 3)} m`);
    } catch (err) {
      elError.textContent = err?.message || "Error al calcular el resalto hidráulico.";
      elError.classList.remove("hidden");
      elBadge.className = "badge badge-danger";
      elBadge.textContent = "Error de régimen / datos";
      elKpis.innerHTML = "";
      elLengths.innerHTML = "";
      elDiagnosis.innerHTML = "";
      renderStudyPanel(elStudy, { topicKey: "jump", stepsHtml: "" });
      ctx.renderer.drawHydraulicJump(elCanvas, {});
      ctx.renderer.drawSpecificForce(elForceCanvas, [], NaN, NaN, NaN, NaN, NaN);
      ctx.renderer.drawCrossSection(elSecCanvas, {
        secType,
        p1: secType === 2 ? p2 : p1,
        p2: secType === 2 ? p3 : p2,
        p3: secType === 2 ? 0 : p3,
        y: 0,
      });
      ctx.setStatus?.(elError.textContent, true);
    }
  }

  function applyPreset(presetId) {
    const p = JUMP_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    activePresetId = p.id;

    for (const btn of container.querySelectorAll("[data-preset]")) {
      btn.classList.toggle("active", btn.dataset.preset === presetId);
    }
    renderStory(elStory, `<strong>Escenario:</strong> ${p.story}`);

    elSec.value = String(p.secType);
    elKnown.value = String(p.knownIsY2);
    elQ.value = String(p.q);
    elY.value = String(p.yKnown);
    elP1.value = String(p.p1);
    elP2.value = String(p.p2);
    elP3.value = String(p.p3);
    qSliderSync.syncFromInput();
    ySliderSync.syncFromInput();
    recalc();
  }

  container.querySelector("#jump-form").addEventListener("input", recalc);
  container.querySelector("#jump-form").addEventListener("change", recalc);
  elCalcBtn.addEventListener("click", recalc);
  container.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-preset]");
    if (btn) applyPreset(btn.dataset.preset);
  });

  recalc();
  return { recalc };
}
