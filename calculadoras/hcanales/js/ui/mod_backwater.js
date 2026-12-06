/**
 * Módulo 5: Curvas de Remanso / Flujo Gradualmente Variado (5 métodos).
 */

import {
  helpTip,
  renderDiagnosis,
  renderStory,
  renderStudyPanel,
  stepItem,
  texBlock,
  bindSlider,
  renderBackwaterMatrix,
} from "./didactic_kit.js";

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmt(val, dec = 4) {
  if (!Number.isFinite(val)) return "∞";
  if (Math.abs(val) >= 10000) return val.toFixed(1);
  if (Math.abs(val) >= 1000) return val.toFixed(2);
  if (Math.abs(val) > 0 && Math.abs(val) < 0.0001) return val.toExponential(3);
  return val.toFixed(dec);
}

const METHODS = [
  { id: 0, label: "Directo por tramos", applicability: "Cualquier sección prismática" },
  { id: 1, label: "Tramos fijos (L)", applicability: "Cualquier sección (paso Δx fijo)" },
  { id: 2, label: "Integración (Simpson)", applicability: "Alta precisión (referencia numérica)" },
  { id: 3, label: "Bresse (Rectangular)", applicability: "Solo rectangular, Chézy cte, S₀ > 0" },
  { id: 4, label: "Bakhmeteff", applicability: "Prismática con exponentes N, M (S₀ > 0)" },
];

const BACKWATER_PRESETS = [
  {
    id: "m1",
    label: "M1 (Remanso presa)",
    secType: 1,
    q: 20,
    p1: 10,
    p2: 1.5,
    p3: 1.5,
    n: 0.015,
    s0: 0.0005,
    y1: 2.2,
    y2: 1.8,
    nSteps: 40,
    direction: 0,
    story:
      "Un canal rectangular de pendiente suave ($S_0 = 0.0005 < S_c$) es represado por un vertedor que eleva el tirante a $y_1 = 2.20\\text{ m}$ por encima del normal ($y_n$). Se evalúa hasta dónde alcanza la curva de remanso M1.",
  },
  {
    id: "m1_trap",
    label: "M1 Trapecial",
    secType: 0,
    q: 15,
    p1: 4,
    p2: 1.5,
    p3: 1.5,
    n: 0.015,
    s0: 0.0005,
    y1: 2.8,
    y2: 2.0,
    nSteps: 40,
    direction: 0,
    story:
      "Canal trapezoidal revestido ($b = 4\\text{ m}$, $Z = 1.5$) con sobreelevación controlada aguas abajo a $y_1 = 2.80\\text{ m}$; calcula el perfil de remanso M1 entre $2.80\\text{ m}$ y $2.00\\text{ m}$.",
  },
  {
    id: "m2",
    label: "M2 (Caída)",
    secType: 1,
    q: 10,
    p1: 5,
    p2: 1.5,
    p3: 1.5,
    n: 0.015,
    s0: 0.0005,
    y1: 1.2,
    y2: 0.85,
    nSteps: 40,
    direction: 0,
    story:
      "Canal de pendiente suave que descarga hacia una caída libre o cambio a rápida empinada: la lámina se abate desde $y_n$ hacia el tirante crítico $y_c$ formando una curva de caída M2.",
  },
  {
    id: "s1",
    label: "S1 (Fuerte + presa)",
    secType: 1,
    q: 12,
    p1: 3,
    p2: 1.5,
    p3: 1.5,
    n: 0.013,
    s0: 0.02,
    y1: 2.0,
    y2: 1.3,
    nSteps: 40,
    direction: 0,
    story:
      "Canal de pendiente fuerte ($S_0 = 0.02 > S_c$) obstruido por una presa al final: tras un resalto hidráulico el flujo subcrítico asciende en curva S1 hacia el muro.",
  },
  {
    id: "s2",
    label: "S2 (Caída fuerte)",
    secType: 1,
    q: 10,
    p1: 3,
    p2: 1.5,
    p3: 1.5,
    n: 0.013,
    s0: 0.02,
    y1: 0.9,
    y2: 0.62,
    nSteps: 40,
    direction: 0,
    story:
      "Entrada desde un depósito o canal suave hacia una rápida empinada ($S_0 = 0.02$): el flujo supercrítico acelera desde cerca de $y_c$ ($0.90\\text{ m}$) hacia $y_n$ (curva S2).",
  },
];

const SLOPE_CLASS_INFO = {
  M: "Pendiente Suave ($0 < S_0 < S_c$, $y_n > y_c$)",
  S: "Pendiente Fuerte ($S_0 > S_c$, $y_c > y_n$)",
  C: "Pendiente Crítica ($S_0 = S_c$, $y_n = y_c$)",
  H: "Pendiente Horizontal ($S_0 = 0$, $y_n \\to \\infty$)",
  A: "Pendiente Adversa ($S_0 < 0$, sin $y_n$ real)",
};

const ZONE_INFO = {
  "1": "Zona 1 ($y > y_n, y_c$): flujo subcrítico profundo por encima de ambos tirantes de referencia.",
  "2": "Zona 2 (entre $y_n$ y $y_c$): región intermedia de transición hacia $y_n$ o $y_c$.",
  "3": "Zona 3 ($y < y_n, y_c$): flujo supercrítico somero por debajo de ambos tirantes de referencia.",
};

function profileBadgeClass(name) {
  if (!name) return "";
  if (name.startsWith("M")) return "badge-ok";
  if (name.startsWith("S")) return "badge-danger";
  if (name.startsWith("C")) return "badge-warn";
  return "badge-engine";
}

export function mountBackwater(container, ctx) {
  let activeMethod = 0;
  let lastRows = [];
  let lastMeta = { profileName: "" };
  let compareOpen = false;
  const defaultPreset = BACKWATER_PRESETS[0];

  container.innerHTML = `
    <div class="subtabs" id="bw-method-tabs" role="tablist" aria-label="Métodos de curvas de remanso">
      ${METHODS.map(
        (m, idx) =>
          `<button type="button" class="subtab${idx === 0 ? " active" : ""}" data-method="${m.id}">${escapeHtml(m.label)}</button>`
      ).join("")}
    </div>

    <div class="module-grid">
      <div class="module-col">
        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Datos del Canal y Condiciones</h2>
            <button type="button" class="btn btn-primary btn-sm" id="bw-calc-btn">Calcular</button>
          </div>

          <div class="preset-bar" style="margin-bottom: 4px;">
            ${BACKWATER_PRESETS.map(
              (p) =>
                `<button type="button" class="btn btn-ghost btn-sm${p.id === defaultPreset.id ? " active" : ""}" data-preset="${p.id}">${escapeHtml(p.label)}</button>`
            ).join("")}
          </div>
          <div id="bw-preset-story" class="preset-story" style="margin-bottom: 12px;"></div>

          <form id="bw-form" class="form-grid" autocomplete="off">
            <div class="field field-full">
              <label for="bw-sec-type">
                <span>Sección transversal</span>
                <span id="bw-bresse-note" class="hidden" style="color:var(--warn);">Bloqueado: Bresse requiere Rectangular</span>
              </label>
              <select id="bw-sec-type">
                <option value="0">Trapezoidal</option>
                <option value="1" selected>Rectangular</option>
                <option value="2">Triangular</option>
                <option value="3">Parabólica</option>
                <option value="4">Circular</option>
              </select>
            </div>

            <div class="field">
              <label for="bw-q">
                <span class="label-text">Caudal Q ${helpTip("Q")}</span>
              </label>
              <div class="input-group">
                <input id="bw-q" type="number" step="any" min="0" value="20" />
                <span class="unit">m³/s</span>
              </div>
            </div>

            <div class="field">
              <label for="bw-n">
                <span class="label-text">Rugosidad Manning n ${helpTip("n")}</span>
              </label>
              <div class="input-group">
                <input id="bw-n" name="n" data-field="n" type="number" step="0.001" min="0.001" value="0.015" />
                <button type="button" class="btn btn-sm" id="bw-pick-n" title="Abrir tabla de Manning">Tabla n</button>
              </div>
            </div>

            <div class="field field-full slider-row">
              <label for="bw-s0">
                <span class="label-text">Pendiente S₀ (desliza para cruzar S_c) ${helpTip("S0")}</span>
              </label>
              <div class="input-group">
                <input id="bw-s0" type="number" step="any" value="0.0005" />
                <span class="unit">m/m</span>
              </div>
              <div class="slider-wrap">
                <span class="slider-bound">-0.002</span>
                <input id="bw-s0-slider" type="range" min="-0.002" max="0.03" step="0.0002" value="0.0005" aria-label="Deslizador de pendiente longitudinal S0" />
                <span class="slider-bound" id="bw-s0-val">0.0005</span>
              </div>
            </div>

            <div class="field" id="bw-p1-wrap">
              <label for="bw-p1" id="bw-p1-label">
                <span class="label-text">Ancho de solera b ${helpTip("b")}</span>
              </label>
              <div class="input-group">
                <input id="bw-p1" type="number" step="any" min="0" value="10" />
                <span class="unit" id="bw-p1-unit">m</span>
              </div>
            </div>

            <div class="field" id="bw-p2-wrap">
              <label for="bw-p2">
                <span class="label-text">Talud izquierdo Z₁ ${helpTip("Z")}</span>
              </label>
              <div class="input-group">
                <input id="bw-p2" type="number" step="any" min="0" value="1.5" />
                <span class="unit">H:V</span>
              </div>
            </div>

            <div class="field" id="bw-p3-wrap">
              <label for="bw-p3">
                <span class="label-text">Talud derecho Z₂ ${helpTip("Z")}</span>
              </label>
              <div class="input-group">
                <input id="bw-p3" type="number" step="any" min="0" value="1.5" />
                <span class="unit">H:V</span>
              </div>
            </div>

            <div class="field">
              <label for="bw-y1">
                <span class="label-text">Tirante inicial y₁ ${helpTip("y")}</span>
              </label>
              <div class="input-group">
                <input id="bw-y1" type="number" step="any" min="0" value="2.2" />
                <span class="unit">m</span>
              </div>
            </div>

            <div class="field">
              <label for="bw-y2" id="bw-y2-label">
                <span class="label-text">Tirante final y₂ ${helpTip("y")}</span>
              </label>
              <div class="input-group">
                <input id="bw-y2" type="number" step="any" value="1.8" />
                <span class="unit" id="bw-y2-unit">m</span>
              </div>
            </div>

            <div class="field">
              <label for="bw-steps">Número de tramos</label>
              <div class="input-group">
                <input id="bw-steps" type="number" step="1" min="2" max="500" value="40" />
                <span class="unit">tramos</span>
              </div>
            </div>

            <div class="field">
              <label for="bw-direction">Dirección integración</label>
              <select id="bw-direction">
                <option value="0" selected>Automática</option>
                <option value="1">Aguas abajo (+x)</option>
                <option value="-1">Aguas arriba (-x)</option>
              </select>
            </div>
          </form>
        </section>
      </div>

      <div class="results-stack">
        <div id="bw-error" class="alert alert-error hidden"></div>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Perfil Longitudinal de Lámina de Agua (FGV)</h2>
            <span id="bw-profile-badge" class="badge">Perfil: --</span>
          </div>
          <div class="canvas-wrap">
            <canvas id="bw-canvas"></canvas>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Sección Transversal de Referencia (y_ini, y_fin, yₙ, y_c)</h2>
            <span class="schematic-tag">Referencia esquemática</span>
          </div>
          <div class="canvas-wrap-sm">
            <canvas id="bw-sec-canvas"></canvas>
          </div>
        </section>

        <div id="bw-diagnosis"></div>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Resumen Hidráulico</h2>
            <div class="panel-actions">
              <button type="button" class="btn btn-sm btn-ghost" id="bw-compare-btn">Comparar los 5 métodos</button>
            </div>
          </div>
          <div class="kpi-grid" id="bw-kpis"></div>
          <div id="bw-compare-wrap" class="hidden" style="margin-top: 12px;"></div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Matriz de Clasificación (12 Perfiles FGV)</h2>
          </div>
          <div id="bw-matrix"></div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Tabla de Estaciones del Perfil</h2>
            <div class="panel-actions">
              <button type="button" class="btn btn-sm" id="bw-csv-btn">Exportar CSV</button>
            </div>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th class="num">#</th>
                  <th class="num">x (m)</th>
                  <th class="num">y (m)</th>
                  <th class="num">Z_fondo</th>
                  <th class="num">Z_agua</th>
                  <th class="num">Z_energía</th>
                  <th class="num">A (m²)</th>
                  <th class="num">V (m/s)</th>
                  <th class="num">Fr</th>
                  <th class="num">E (m)</th>
                </tr>
              </thead>
              <tbody id="bw-tbody"></tbody>
            </table>
          </div>
        </section>

        <div id="bw-study"></div>
      </div>
    </div>
  `;

  const elMethodTabs = container.querySelector("#bw-method-tabs");
  const elSec = container.querySelector("#bw-sec-type");
  const elBresseNote = container.querySelector("#bw-bresse-note");
  const elQ = container.querySelector("#bw-q");
  const elS0 = container.querySelector("#bw-s0");
  const elS0Slider = container.querySelector("#bw-s0-slider");
  const elS0Val = container.querySelector("#bw-s0-val");
  const elP1Wrap = container.querySelector("#bw-p1-wrap");
  const elP1Label = container.querySelector("#bw-p1-label");
  const elP1Unit = container.querySelector("#bw-p1-unit");
  const elP1 = container.querySelector("#bw-p1");
  const elP2Wrap = container.querySelector("#bw-p2-wrap");
  const elP2 = container.querySelector("#bw-p2");
  const elP3Wrap = container.querySelector("#bw-p3-wrap");
  const elP3 = container.querySelector("#bw-p3");
  const elN = container.querySelector("#bw-n");
  const elPickN = container.querySelector("#bw-pick-n");
  const elY1 = container.querySelector("#bw-y1");
  const elY2 = container.querySelector("#bw-y2");
  const elY2Label = container.querySelector("#bw-y2-label");
  const elY2Unit = container.querySelector("#bw-y2-unit");
  const elSteps = container.querySelector("#bw-steps");
  const elDir = container.querySelector("#bw-direction");
  const elStory = container.querySelector("#bw-preset-story");
  const elError = container.querySelector("#bw-error");
  const elBadge = container.querySelector("#bw-profile-badge");
  const elDiagnosis = container.querySelector("#bw-diagnosis");
  const elKpis = container.querySelector("#bw-kpis");
  const elCompareBtn = container.querySelector("#bw-compare-btn");
  const elCompareWrap = container.querySelector("#bw-compare-wrap");
  const elMatrix = container.querySelector("#bw-matrix");
  const elCanvas = container.querySelector("#bw-canvas");
  const elSecCanvas = container.querySelector("#bw-sec-canvas");
  const elTbody = container.querySelector("#bw-tbody");
  const elCsvBtn = container.querySelector("#bw-csv-btn");
  const elCalcBtn = container.querySelector("#bw-calc-btn");
  const elStudy = container.querySelector("#bw-study");

  renderStory(elStory, `<strong>Escenario:</strong> ${defaultPreset.story}`);

  const s0SliderSync = bindSlider({
    sliderEl: elS0Slider,
    inputEl: elS0,
    valueEl: elS0Val,
    format: (v) => Number(v).toFixed(4),
    onChange: () => recalc(),
  });

  function syncUiState() {
    if (activeMethod === 3) {
      elSec.value = "1";
      elSec.disabled = true;
      elBresseNote.classList.remove("hidden");
    } else {
      elSec.disabled = false;
      elBresseNote.classList.add("hidden");
    }

    if (activeMethod === 1) {
      elY2Label.innerHTML = `<span class="label-text">Longitud del tramo L</span>`;
      elY2Unit.textContent = "m";
    } else {
      elY2Label.innerHTML = `<span class="label-text">Tirante final y₂ ${helpTip("y")}</span>`;
      elY2Unit.textContent = "m";
    }
    elDir.disabled = activeMethod !== 1;

    const secType = Number(elSec.value);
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
    } else {
      elP1Wrap.classList.remove("hidden");
      elP2Wrap.classList.add("hidden");
      elP3Wrap.classList.add("hidden");
      elP1Label.innerHTML = `<span class="label-text">Diámetro D ${helpTip("D")}</span>`;
      elP1Unit.textContent = "m";
    }
  }

  function renderResults(res) {
    const kpis = [
      { label: "Perfil", val: res.profileName, unit: "clasificación FGV", hl: true },
      {
        label: "Tirante normal yₙ",
        tip: "yn",
        val: Number.isFinite(res.yn) ? fmt(res.yn, 4) : "∞",
        unit: Number.isFinite(res.yn) ? "m" : "pendiente S₀ ≤ 0",
      },
      { label: "Tirante crítico y_c", tip: "yc", val: fmt(res.yc, 4), unit: "m" },
      { label: "Pendiente crítica S_c", tip: "Sc", val: fmt(res.sc, 6), unit: "m/m" },
      { label: "Longitud total L", val: fmt(res.totalLength, 2), unit: "m", hl: true },
      { label: "Estaciones", val: String(res.rows.length), unit: "puntos calculados" },
    ];

    if (activeMethod === 4) {
      kpis.push(
        { label: "Exponente hidráulico N", tip: "N_bakh", val: fmt(res.bakhN, 4), unit: "Bakhmeteff" },
        { label: "Exponente crítico M", tip: "M_bakh", val: fmt(res.bakhM, 4), unit: "Bakhmeteff" }
      );
    }

    elKpis.innerHTML = kpis
      .map(
        (c) => `
        <div class="kpi-card${c.hl ? " highlight" : ""}">
          <span class="kpi-label">${escapeHtml(c.label)}${c.tip ? ` ${helpTip(c.tip)}` : ""}</span>
          <span class="kpi-value">${escapeHtml(c.val)}</span>
          <span class="kpi-unit">${escapeHtml(c.unit)}</span>
        </div>`
      )
      .join("");

    elTbody.innerHTML = res.rows
      .map(
        (r, i) => `
        <tr>
          <td class="num">${i + 1}</td>
          <td class="num">${fmt(r.x, 2)}</td>
          <td class="num">${fmt(r.y, 4)}</td>
          <td class="num">${fmt(r.zBed, 4)}</td>
          <td class="num">${fmt(r.zWse, 4)}</td>
          <td class="num">${fmt(r.zEgl, 4)}</td>
          <td class="num">${fmt(r.A, 4)}</td>
          <td class="num">${fmt(r.V, 3)}</td>
          <td class="num">${fmt(r.F, 3)}</td>
          <td class="num">${fmt(r.E, 4)}</td>
        </tr>`
      )
      .join("");
  }

  function renderBwDiagnosisAndStudy(res, params) {
    const code = (res.profileName || "").toUpperCase();
    const slopeChar = code[0] || "";
    const zoneChar = code[1] || "";
    const slopeDesc = SLOPE_CLASS_INFO[slopeChar] || "Clasificación no estándar";
    const zoneDesc = ZONE_INFO[zoneChar] || "Zona de transición";

    const rows = res.rows || [];
    const sorted = [...rows].sort((a, b) => a.x - b.x);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const isSubcritical = first ? first.F < 1 : zoneChar === "1" || (zoneChar === "2" && ["M", "H", "A"].includes(slopeChar));
    const dyDxPositive = first && last ? last.y >= first.y : ["1", "3"].includes(zoneChar);

    const curveType = dyDxPositive
      ? "curva de remanso (tirante creciente hacia aguas abajo, $dy/dx > 0$)"
      : "curva de caída o abatimiento (tirante decreciente hacia aguas abajo, $dy/dx < 0$)";

    const controlText = isSubcritical
      ? "Flujo subcrítico ($\\mathrm{Fr} < 1$): la energía y las ondas viajan hacia aguas arriba; el control hidráulico está aguas abajo y la integración avanza hacia aguas arriba ($-x$)."
      : "Flujo supercrítico ($\\mathrm{Fr} > 1$): la velocidad supera la celeridad de onda; el control hidráulico está aguas arriba y la integración avanza hacia aguas abajo ($+x$).";

    const tone = slopeChar === "S" ? "warn" : slopeChar === "A" || slopeChar === "H" ? "info" : "ok";

    renderDiagnosis(elDiagnosis, {
      tone,
      title: `Perfil ${code || "--"} · ${slopeDesc}`,
      summary: `Con pendiente <strong>$S_0 = ${fmt(params.s0, 5)}$</strong> frente a <strong>$S_c = ${fmt(res.sc, 5)}$</strong>, el canal clasifica en <strong>${slopeDesc}</strong> y <strong>${zoneDesc}</strong> Físicamente desarrolla una <strong>${curveType}</strong>.`,
      bullets: [
        `<strong>Sentido de integración y control:</strong> ${controlText}`,
        `<strong>Asíntotas y alcance:</strong> En $${fmt(res.totalLength, 2)}\\text{ m}$ el tirante evoluciona de $${first ? fmt(first.y, 3) : "--"}\\text{ m}$ (aguas arriba) a $${last ? fmt(last.y, 3) : "--"}\\text{ m}$ (aguas abajo).`,
      ],
    });

    let stepsHtml = "";
    if (rows.length >= 2) {
      const r0 = rows[0];
      const r1 = rows[1];
      const rEnd = rows[rows.length - 1];
      const dE = r1.E - r0.E;
      const dx = r1.x - r0.x;
      const sfAvg = Math.abs(dx) > 1e-9 ? Math.abs(r1.zEgl - r0.zEgl) / Math.abs(dx) : NaN;

      const methodExtra =
        activeMethod === 3 && Number.isFinite(res.yn) && res.yn > 0
          ? ` · $u_0 = y_0 / y_n = ${fmt(r0.y / res.yn, 4)}$, $u_1 = ${fmt(r1.y / res.yn, 4)}$`
          : activeMethod === 4 && Number.isFinite(res.yn) && res.yn > 0
          ? ` · $N = ${fmt(res.bakhN, 3)}$, $M = ${fmt(res.bakhM, 3)}$, $u_0 = ${fmt(r0.y / res.yn, 4)}$`
          : "";

      stepsHtml = [
        stepItem(
          1,
          "Clasificación del perfil ($y_n$, $y_c$, $S_c$)",
          texBlock(`S_0 = ${fmt(params.s0, 5)}, \\quad S_c = ${fmt(res.sc, 5)}, \\quad y_n = ${Number.isFinite(res.yn) ? fmt(res.yn, 4) : "\\infty"}\\text{ m}, \\quad y_c = ${fmt(res.yc, 4)}\\text{ m}`),
          `Perfil ${escapeHtml(res.profileName)} · Régimen inicial $\\mathrm{Fr}_0 = ${fmt(r0.F, 3)}$${methodExtra}`
        ),
        stepItem(
          2,
          "Primer tramo de cálculo: estación 1 → estación 2 ($y_0 \\to y_1$)",
          texBlock(`y_0 = ${fmt(r0.y, 4)}\\text{ m} \\to y_1 = ${fmt(r1.y, 4)}\\text{ m}, \\quad \\Delta E = E_1 - E_0 = ${fmt(r1.E, 4)} - ${fmt(r0.E, 4)} = ${fmt(dE, 5)}\\text{ m}`),
          `$V_0 = ${fmt(r0.V, 3)}\\text{ m/s} \\to V_1 = ${fmt(r1.V, 3)}\\text{ m/s}$`
        ),
        stepItem(
          3,
          "Pendiente media de fricción y abscisa del primer paso $\\Delta x$",
          texBlock(`\\overline{S}_f \\approx \\frac{|\\Delta Z_E|}{|\\Delta x|} = ${fmt(sfAvg, 6)}, \\quad \\Delta x = \\frac{\\Delta E}{S_0 - \\overline{S}_f} = \\frac{${fmt(dE, 5)}}{${fmt(params.s0, 5)} - ${fmt(sfAvg, 6)}}`),
          `Primer paso $\\Delta x = ${fmt(dx, 3)}\\text{ m}$ (desde $x_0 = ${fmt(r0.x, 2)}\\text{ m}$ hasta $x_1 = ${fmt(r1.x, 2)}\\text{ m}$)`
        ),
        stepItem(
          4,
          "Integración acumulada a lo largo de los tramos",
          texBlock(`L_{\\text{total}} = \\sum_{i=1}^{${rows.length - 1}} |\\Delta x_i| = ${fmt(res.totalLength, 2)}\\text{ m}`),
          `Tirante final $y_{\\text{fin}} = ${fmt(rEnd.y, 4)}\\text{ m}$ en $x_{\\text{fin}} = ${fmt(rEnd.x, 2)}\\text{ m}$`
        ),
      ].join("");
    }

    renderStudyPanel(elStudy, {
      topicKey: `backwater_${activeMethod}`,
      stepsHtml,
    });
  }

  function renderMethodComparison() {
    const base = readParams();
    let y2Target = base.y2OrL;

    if (activeMethod === 1) {
      if (lastRows.length >= 2) {
        y2Target = lastRows[lastRows.length - 1].y;
      } else {
        try {
          const tmp = ctx.engine.calcBackwater(base);
          y2Target = tmp.rows[tmp.rows.length - 1].y;
        } catch {
          elCompareWrap.innerHTML = `<div class="alert alert-error">No se puede comparar hasta obtener una corrida válida de Tramos Fijos.</div>`;
          return;
        }
      }
    }

    let directLength = activeMethod === 1 ? base.y2OrL : NaN;
    try {
      const r0 = ctx.engine.calcBackwater({ ...base, method: 0, y2OrL: y2Target, direction: 0 });
      directLength = r0.totalLength;
    } catch {
      // Fallback if direct step fails
    }

    const results = [];
    for (const m of METHODS) {
      if (m.id === 3 && base.secType !== 1) {
        results.push({
          ...m,
          status: "na",
          naText: "N/A (solo rect.)",
          length: NaN,
          elapsedUs: NaN,
        });
        continue;
      }
      if ((m.id === 3 || m.id === 4) && base.s0 <= 0) {
        results.push({
          ...m,
          status: "na",
          naText: "N/A (requiere S₀ > 0)",
          length: NaN,
          elapsedUs: NaN,
        });
        continue;
      }
      if (m.id === 1 && !Number.isFinite(directLength)) {
        results.push({
          ...m,
          status: "err",
          naText: "Sin L de referencia",
          length: NaN,
          elapsedUs: NaN,
        });
        continue;
      }

      try {
        const res = ctx.engine.calcBackwater({
          ...base,
          method: m.id,
          y2OrL: m.id === 1 ? directLength : y2Target,
          direction: 0,
        });
        results.push({
          ...m,
          status: "ok",
          length: res.totalLength,
          elapsedUs: res.elapsedUs,
        });
      } catch (err) {
        results.push({
          ...m,
          status: "err",
          naText: err?.message || "Sin convergencia",
          length: NaN,
          elapsedUs: NaN,
        });
      }
    }

    const simpsonRes = results.find((r) => r.id === 2 && r.status === "ok");
    const refL = simpsonRes ? simpsonRes.length : NaN;

    const rowsHtml = results
      .map((r) => {
        const isActive = r.id === activeMethod;
        const isSimpson = r.id === 2;
        const rowCls = [isActive ? "active" : "", isSimpson ? "is-best" : ""].filter(Boolean).join(" ");

        let lenText = r.naText || "--";
        let diffText = "--";
        let latText = "--";

        if (r.status === "ok") {
          lenText = fmt(r.length, 2);
          latText = Number.isFinite(r.elapsedUs) ? `${r.elapsedUs.toFixed(1)}` : "--";
          if (r.id === 2) {
            diffText = "0.00 % (ref.)";
          } else if (Number.isFinite(refL) && refL > 0) {
            const pct = ((r.length - refL) / refL) * 100;
            diffText = `${pct >= 0 ? "+" : ""}${pct.toFixed(2)} %`;
          }
        }

        return `
          <tr${rowCls ? ` class="${rowCls}"` : ""}>
            <td>${escapeHtml(r.label)}</td>
            <td class="num">${escapeHtml(lenText)}</td>
            <td class="num">${escapeHtml(diffText)}</td>
            <td class="num">${escapeHtml(latText)}</td>
            <td>${escapeHtml(r.applicability)}</td>
          </tr>
        `;
      })
      .join("");

    elCompareWrap.innerHTML = `
      <div class="table-scroll">
        <table class="compare-table" aria-label="Comparativa de los 5 métodos de flujo gradualmente variado">
          <thead>
            <tr>
              <th>Método</th>
              <th class="num">Longitud L (m)</th>
              <th class="num">Dif. vs Simpson (%)</th>
              <th class="num">Latencia (µs)</th>
              <th>Aplicabilidad</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  }

  function readParams() {
    const secType = activeMethod === 3 ? 1 : Number(elSec.value);
    return {
      method: activeMethod,
      secType,
      q: Number(elQ.value),
      p1: secType === 2 ? 0 : Number(elP1.value),
      p2: secType === 0 || secType === 2 ? Number(elP2.value) : 0,
      p3: secType === 0 || secType === 2 ? Number(elP3.value) : 0,
      n: Number(elN.value),
      s0: Number(elS0.value),
      y1: Number(elY1.value),
      y2OrL: Number(elY2.value),
      nSteps: Number(elSteps.value),
      direction: Number(elDir.value),
    };
  }

  function recalc() {
    syncUiState();
    const params = readParams();
    try {
      const res = ctx.engine.calcBackwater(params);
      ctx.updateLatency(res.elapsedUs);
      elError.classList.add("hidden");
      elError.textContent = "";

      lastRows = res.rows;
      lastMeta = { profileName: res.profileName };

      elBadge.className = `badge ${profileBadgeClass(res.profileName)}`.trim();
      elBadge.textContent = `Perfil ${res.profileName} · L = ${fmt(res.totalLength, 2)} m`;

      renderResults(res);
      renderBackwaterMatrix(elMatrix, res.profileName);
      renderBwDiagnosisAndStudy(res, params);

      if (compareOpen) {
        renderMethodComparison();
      }

      ctx.renderer.drawBackwaterProfile(
        elCanvas,
        res.rows,
        res.yn,
        res.yc,
        res.profileName
      );

      const yIni = res.rows[0]?.y;
      const yFin = res.rows[res.rows.length - 1]?.y;
      const maxY = Math.max(
        yIni || 0,
        yFin || 0,
        Number.isFinite(res.yn) ? res.yn : 0,
        res.yc || 0
      );
      const rawSecY = Math.max(yIni || 0, yFin || 0);
      const secY =
        params.secType === 4 && params.p1 > 0
          ? Math.min(rawSecY, 0.979 * params.p1)
          : rawSecY;

      ctx.renderer.drawCrossSection(elSecCanvas, {
        secType: params.secType,
        p1: params.secType === 2 ? params.p2 : params.p1,
        p2: params.secType === 2 ? params.p3 : params.p2,
        p3: params.secType === 2 ? 0 : params.p3,
        y: maxY > 0 ? secY : 0,
        yn: res.yn,
        yc: res.yc,
        refLevels: [
          { y: yIni, label: "y_ini", color: "accent", dashed: true },
          { y: yFin, label: "y_fin", color: "success", dashed: true },
        ],
      });

      ctx.setStatus?.(`Perfil ${res.profileName}: L = ${fmt(res.totalLength, 2)} m (${res.rows.length} estaciones)`);
    } catch (err) {
      lastRows = [];
      elError.textContent = err?.message || "Error al calcular la curva de remanso.";
      elError.classList.remove("hidden");
      elBadge.className = "badge badge-danger";
      elBadge.textContent = "Error en cálculo";
      elKpis.innerHTML = "";
      elTbody.innerHTML = "";
      elDiagnosis.innerHTML = "";
      renderBackwaterMatrix(elMatrix, "");
      renderStudyPanel(elStudy, { topicKey: `backwater_${activeMethod}`, stepsHtml: "" });
      ctx.renderer.drawBackwaterProfile(elCanvas, [], NaN, NaN, "");
      ctx.renderer.drawCrossSection(elSecCanvas, {
        secType: params.secType,
        p1: params.secType === 2 ? params.p2 : params.p1,
        p2: params.secType === 2 ? params.p3 : params.p2,
        p3: params.secType === 2 ? 0 : params.p3,
        y: 0,
      });
      ctx.setStatus?.(elError.textContent, true);
    }
  }

  function switchMethod(newMethod) {
    const prevMethod = activeMethod;
    activeMethod = Number(newMethod);

    for (const btn of elMethodTabs.querySelectorAll(".subtab")) {
      btn.classList.toggle("active", Number(btn.dataset.method) === activeMethod);
    }

    // Si pasamos desde un método basado en y2 hacia Tramos Fijos (L), pre-calculamos L para mantener continuidad
    if (activeMethod === 1 && prevMethod !== 1) {
      try {
        const p = readParams();
        p.method = 0;
        const preview = ctx.engine.calcBackwater(p);
        if (Number.isFinite(preview.totalLength) && preview.totalLength > 0) {
          elY2.value = preview.totalLength.toFixed(2);
        }
      } catch {
        elY2.value = "500";
      }
    } else if (prevMethod === 1 && activeMethod !== 1 && lastRows.length >= 2) {
      const yEnd = lastRows[lastRows.length - 1].y;
      if (Number.isFinite(yEnd) && yEnd > 0) {
        elY2.value = yEnd.toFixed(4);
      }
    }

    recalc();
  }

  function applyPreset(presetId) {
    const p = BACKWATER_PRESETS.find((item) => item.id === presetId);
    if (!p) return;

    for (const btn of container.querySelectorAll("[data-preset]")) {
      btn.classList.toggle("active", btn.dataset.preset === presetId);
    }
    renderStory(elStory, `<strong>Escenario:</strong> ${p.story}`);

    if (activeMethod === 3 && p.secType !== 1) {
      activeMethod = 0;
      for (const btn of elMethodTabs.querySelectorAll(".subtab")) {
        btn.classList.toggle("active", Number(btn.dataset.method) === 0);
      }
    }

    elSec.value = String(p.secType);
    elQ.value = String(p.q);
    elP1.value = String(p.p1);
    elP2.value = String(p.p2);
    elP3.value = String(p.p3);
    elN.value = String(p.n);
    elS0.value = String(p.s0);
    elY1.value = String(p.y1);
    elSteps.value = String(p.nSteps);
    elDir.value = String(p.direction);
    s0SliderSync.syncFromInput();

    if (activeMethod === 1) {
      try {
        const tmp = ctx.engine.calcBackwater({
          method: 0,
          secType: p.secType,
          q: p.q,
          p1: p.secType === 2 ? 0 : p.p1,
          p2: p.secType === 0 || p.secType === 2 ? p.p2 : 0,
          p3: p.secType === 0 || p.secType === 2 ? p.p3 : 0,
          n: p.n,
          s0: p.s0,
          y1: p.y1,
          y2OrL: p.y2,
          nSteps: p.nSteps,
          direction: p.direction,
        });
        elY2.value = tmp.totalLength.toFixed(2);
      } catch {
        elY2.value = "500";
      }
    } else {
      elY2.value = String(p.y2);
    }

    recalc();
  }

  elMethodTabs.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-method]");
    if (!btn) return;
    switchMethod(btn.dataset.method);
  });

  elCompareBtn.addEventListener("click", () => {
    compareOpen = !compareOpen;
    elCompareWrap.classList.toggle("hidden", !compareOpen);
    elCompareBtn.textContent = compareOpen ? "Ocultar comparativa" : "Comparar los 5 métodos";
    if (compareOpen) {
      renderMethodComparison();
    }
  });

  container.querySelector("#bw-form").addEventListener("input", recalc);
  container.querySelector("#bw-form").addEventListener("change", recalc);
  elCalcBtn.addEventListener("click", recalc);

  elPickN.addEventListener("click", () => {
    ctx.openManningPicker((val) => {
      elN.value = val.toFixed(3);
      recalc();
    });
  });

  container.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-preset]");
    if (btn) applyPreset(btn.dataset.preset);
  });

  elCsvBtn.addEventListener("click", () => {
    if (!lastRows.length) return;
    const headers = [
      "#",
      "x (m)",
      "y (m)",
      "Z_fondo (m)",
      "Z_agua (m)",
      "Z_energia (m)",
      "A (m2)",
      "V (m/s)",
      "Fr",
      "E (m)",
    ];
    const rows = lastRows.map((r, i) => [
      i + 1,
      r.x.toFixed(4),
      r.y.toFixed(5),
      r.zBed.toFixed(5),
      r.zWse.toFixed(5),
      r.zEgl.toFixed(5),
      r.A.toFixed(5),
      r.V.toFixed(4),
      r.F.toFixed(4),
      r.E.toFixed(5),
    ]);
    const prof = lastMeta.profileName || "remanso";
    ctx.exportCSV(`curva_remanso_${prof}.csv`, headers, rows);
  });

  recalc();
  return { recalc };
}
