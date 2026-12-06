import { GLOSSARY, THEORY_DB, PROFILE_MATRIX } from "../data/theory_content.js";

const VALID_STUDY_TABS = new Set(["intuition", "equations", "steps"]);
const VALID_TONES = new Set(["info", "ok", "success", "warn", "danger"]);

const TONE_LABELS = {
  info: "Diagnóstico",
  ok: "Óptimo",
  success: "Óptimo",
  warn: "Precaución",
  danger: "Alerta"
};

const SLOPE_ROWS = [
  { code: "M", label: "M · Suave", desc: "$0 < S_0 < S_c$" },
  { code: "S", label: "S · Fuerte", desc: "$S_0 > S_c$" },
  { code: "C", label: "C · Crítica", desc: "$S_0 = S_c$" },
  { code: "H", label: "H · Horizontal", desc: "$S_0 = 0$" },
  { code: "A", label: "A · Adversa", desc: "$S_0 < 0$" }
];

const PROFILE_BY_CODE = new Map(PROFILE_MATRIX.map((item) => [item.code, item]));

let popoversInitialized = false;
let activePopover = null;
let activeTrigger = null;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const INLINE_CACHE = new Map();
const MAX_INLINE_CACHE = 1500;

function renderKatex(latex, displayMode) {
  const src = String(latex ?? "");
  const k = typeof globalThis !== "undefined" ? globalThis.katex : null;
  if (k && typeof k.renderToString === "function") {
    if (displayMode === false && INLINE_CACHE.has(src)) {
      return INLINE_CACHE.get(src);
    }
    try {
      const html = k.renderToString(src, {
        displayMode,
        throwOnError: false,
        strict: false,
        output: "html",
      });
      if (displayMode === false) {
        if (INLINE_CACHE.size >= MAX_INLINE_CACHE) {
          const oldestKey = INLINE_CACHE.keys().next().value;
          if (oldestKey !== undefined) {
            INLINE_CACHE.delete(oldestKey);
          }
        }
        INLINE_CACHE.set(src, html);
      }
      return html;
    } catch {
      // Fallback below
    }
  }
  return `<code>${escapeHtml(src)}</code>`;
}

export function texBlock(latex) {
  return renderKatex(latex, true);
}

export function texInline(latex) {
  return renderKatex(latex, false);
}

function decodeHtmlEntitiesForLatex(expr) {
  return expr
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

/**
 * Renderiza expresiones matemáticas en línea delimitadas por `$...$` usando KaTeX,
 * escapando texto plano salvo que `allowHtml` sea true.
 */
export function renderInlineMath(text, { allowHtml = false } = {}) {
  if (text == null) return "";
  const src = String(text);
  const len = src.length;
  let out = "";
  let plain = "";

  const flushPlain = () => {
    if (!plain) return;
    out += allowHtml ? plain : escapeHtml(plain);
    plain = "";
  };

  let i = 0;
  while (i < len) {
    const ch = src[i];

    if (ch === "\\" && i + 1 < len && src[i + 1] === "$") {
      plain += "$";
      i += 2;
      continue;
    }

    if (ch === "$") {
      if (i + 1 < len && src[i + 1] === "$") {
        plain += "$$";
        i += 2;
        continue;
      }

      let closeIdx = -1;
      for (let j = i + 1; j < len; j++) {
        const c = src[j];
        if (c === "\n" || c === "\r") break;
        if (c === "\\" && j + 1 < len) {
          j += 1;
          continue;
        }
        if (c === "$") {
          closeIdx = j;
          break;
        }
      }

      if (closeIdx !== -1) {
        let expr = src.slice(i + 1, closeIdx).trim();
        if (expr.length > 0) {
          flushPlain();
          if (allowHtml) {
            expr = decodeHtmlEntitiesForLatex(expr);
          }
          out += texInline(expr);
          i = closeIdx + 1;
          continue;
        }
        plain += src.slice(i, closeIdx + 1);
        i = closeIdx + 1;
        continue;
      }

      plain += "$";
      i += 1;
      continue;
    }

    plain += ch;
    i += 1;
  }

  flushPlain();
  return out;
}

/**
 * Renderiza una narrativa contextual permitiendo HTML seguro y matemáticas `$...$` en línea.
 */
export function renderStory(el, htmlOrText) {
  if (!el) return;
  el.classList.add("katex-prose");
  el.innerHTML = renderInlineMath(htmlOrText, { allowHtml: true });
}

function closeActivePopover() {
  if (activePopover) {
    activePopover.remove();
    activePopover = null;
  }
  if (activeTrigger) {
    activeTrigger.setAttribute("aria-expanded", "false");
    activeTrigger = null;
  }
}

function positionPopover(popover, triggerEl) {
  const margin = 10;
  const gap = 8;
  const rect = triggerEl.getBoundingClientRect();
  const popRect = popover.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let left = rect.left + rect.width / 2 - popRect.width / 2;
  left = Math.max(margin, Math.min(left, vw - popRect.width - margin));

  let top = rect.bottom + gap;
  if (top + popRect.height > vh - margin && rect.top - gap - popRect.height >= margin) {
    top = rect.top - gap - popRect.height;
  } else {
    top = Math.max(margin, Math.min(top, vh - popRect.height - margin));
  }

  popover.style.left = `${Math.round(left)}px`;
  popover.style.top = `${Math.round(top)}px`;
}

function openGlossaryPopover(triggerEl, key) {
  const entry = GLOSSARY[key];
  if (!entry) return;

  if (activeTrigger === triggerEl && activePopover) {
    closeActivePopover();
    return;
  }

  closeActivePopover();

  const popover = document.createElement("div");
  popover.className = "glossary-popover";
  popover.setAttribute("role", "dialog");
  popover.setAttribute("aria-label", `Definición de ${entry.name}`);
  popover.style.position = "fixed";
  popover.style.zIndex = "120";
  popover.style.visibility = "hidden";

  popover.innerHTML = `
    <div class="glossary-popover-head">
      <div class="glossary-popover-title">
        <span class="glossary-symbol">${escapeHtml(entry.symbol)}</span>
        <span class="glossary-name">${escapeHtml(entry.name)}</span>
      </div>
      <button type="button" class="glossary-popover-close" aria-label="Cerrar definición">&times;</button>
    </div>
    <div class="glossary-popover-meta">
      <span class="glossary-unit-label">Unidad:</span>
      <span class="glossary-unit">${escapeHtml(entry.unit)}</span>
    </div>
    ${
      entry.formulaLatex || entry.formula
        ? `<div class="glossary-formula">${
            entry.formulaLatex
              ? texInline(entry.formulaLatex)
              : `<code>${escapeHtml(entry.formula)}</code>`
          }</div>`
        : ""
    }
    <p class="glossary-explanation katex-prose">${renderInlineMath(entry.explanation)}</p>
  `;

  document.body.appendChild(popover);
  positionPopover(popover, triggerEl);
  popover.style.visibility = "visible";

  triggerEl.setAttribute("aria-expanded", "true");
  activePopover = popover;
  activeTrigger = triggerEl;
}

/**
 * Genera el botón compacto "?" enlazado al glosario técnico.
 */
export function helpTip(key) {
  const safeKey = escapeHtml(key);
  return `<button type="button" class="help-tip" data-glossary="${safeKey}" aria-label="Explicación de ${safeKey}" aria-expanded="false" title="Ver definición">?</button>`;
}

/**
 * Registra un único listener delegado en document para los popovers del glosario.
 * Es seguro llamarlo múltiples veces.
 */
export function initGlossaryPopovers() {
  if (popoversInitialized || typeof document === "undefined") return;
  popoversInitialized = true;

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    if (target.closest(".glossary-popover-close")) {
      closeActivePopover();
      return;
    }

    const trigger = target.closest(".help-tip[data-glossary]");
    if (trigger) {
      event.preventDefault();
      event.stopPropagation();
      const key = trigger.getAttribute("data-glossary");
      if (key) openGlossaryPopover(trigger, key);
      return;
    }

    if (activePopover && !target.closest(".glossary-popover")) {
      closeActivePopover();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activePopover) {
      const prevTrigger = activeTrigger;
      closeActivePopover();
      if (prevTrigger instanceof HTMLElement) {
        prevTrigger.focus();
      }
    }
  });

  window.addEventListener(
    "resize",
    () => {
      if (activePopover && activeTrigger && document.contains(activeTrigger)) {
        positionPopover(activePopover, activeTrigger);
      } else if (activePopover) {
        closeActivePopover();
      }
    },
    { passive: true }
  );
}

/**
 * Renderiza una tarjeta de diagnóstico físico-hidráulico interpretando el resultado.
 */
export function renderDiagnosis(el, { tone = "info", title = "", summary = "", bullets = [] } = {}) {
  if (!el) return;
  const safeTone = VALID_TONES.has(tone) ? tone : "info";
  const badgeText = TONE_LABELS[safeTone] || TONE_LABELS.info;
  const listHtml = Array.isArray(bullets) && bullets.length
    ? `<ul class="diagnosis-bullets">${bullets.map((b) => `<li>${renderInlineMath(b, { allowHtml: true })}</li>`).join("")}</ul>`
    : "";

  el.innerHTML = `
    <div class="diagnosis-card tone-${safeTone} katex-prose">
      <div class="diagnosis-head">
        <span class="diagnosis-badge">${escapeHtml(badgeText)}</span>
        ${title ? `<h4 class="diagnosis-title">${renderInlineMath(title)}</h4>` : ""}
      </div>
      ${summary ? `<p class="diagnosis-summary">${renderInlineMath(summary, { allowHtml: true })}</p>` : ""}
      ${listHtml}
    </div>
  `;
}

/**
 * Construye el HTML de un paso de la memoria de cálculo sustituida en vivo.
 */
export function stepItem(num, title, mathHtml, resultText = "") {
  return `<div class="step-item"><div class="step-num">${num}</div><div class="step-body"><div class="step-title katex-prose">${renderInlineMath(title)}</div><div class="step-math">${mathHtml}</div>${resultText ? `<div class="step-result katex-prose">${renderInlineMath(resultText, { allowHtml: true })}</div>` : ""}</div></div>`;
}

function activateStudyTab(rootEl, tabName) {
  const safeTab = VALID_STUDY_TABS.has(tabName) ? tabName : "intuition";
  rootEl.dataset.activeStudyTab = safeTab;

  rootEl.querySelectorAll(".study-tab[data-study-tab]").forEach((btn) => {
    const isActive = btn.getAttribute("data-study-tab") === safeTab;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", isActive ? "true" : "false");
  });

  rootEl.querySelectorAll(".study-pane[data-study-pane]").forEach((pane) => {
    const isActive = pane.getAttribute("data-study-pane") === safeTab;
    pane.classList.toggle("hidden", !isActive);
  });
}

/**
 * Renderiza el panel didáctico colapsable/con pestañas preservando la pestaña activa
 * y el estado abierto/cerrado de la caja de reto conceptual entre recálculos.
 */
export function renderStudyPanel(el, { topicKey, stepsHtml = "", extraTheoryHtml = "" } = {}) {
  if (!el) return;

  const topic = THEORY_DB[topicKey];
  if (!topic) {
    el.innerHTML = "";
    return;
  }

  if (el.dataset.topicKey && el.dataset.topicKey !== topicKey) {
    delete el.dataset.challengeOpen;
  }
  el.dataset.topicKey = topicKey;

  const activeTab = VALID_STUDY_TABS.has(el.dataset.activeStudyTab)
    ? el.dataset.activeStudyTab
    : "intuition";
  el.dataset.activeStudyTab = activeTab;

  const challengeOpen = el.dataset.challengeOpen === "true";

  if (!el.dataset.studyBound) {
    el.dataset.studyBound = "1";
    el.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const tabBtn = target ? target.closest(".study-tab[data-study-tab]") : null;
      if (!tabBtn || !el.contains(tabBtn)) return;
      const nextTab = tabBtn.getAttribute("data-study-tab");
      if (nextTab) activateStudyTab(el, nextTab);
    });
  }

  const assumptionsHtml = Array.isArray(topic.assumptions) && topic.assumptions.length
    ? `
      <div class="study-assumptions">
        <h4>Hipótesis y supuestos clave</h4>
        <ul>
          ${topic.assumptions.map((item) => `<li>${renderInlineMath(item)}</li>`).join("")}
        </ul>
      </div>
    `
    : "";

  const challengeHtml = topic.challenge
    ? `
      <details class="challenge-box"${challengeOpen ? " open" : ""}>
        <summary class="challenge-summary">
          <span class="challenge-badge">Reto conceptual</span>
          <span class="challenge-question">${renderInlineMath(topic.challenge.question)}</span>
        </summary>
        <div class="challenge-body">
          <p class="challenge-hint"><strong>Pista:</strong> ${renderInlineMath(topic.challenge.hint)}</p>
          <p class="challenge-answer"><strong>Respuesta:</strong> ${renderInlineMath(topic.challenge.answer)}</p>
        </div>
      </details>
    `
    : "";

  const stepsContent = stepsHtml
    ? stepsHtml
    : `<p class="study-empty">Ajusta los parámetros de entrada para generar la memoria de cálculo sustituida paso a paso.</p>`;

  const equationsList = Array.isArray(topic.equations) ? topic.equations : null;
  const equationsContent = equationsList
    ? equationsList
        .map(
          (eq) => `
            <div class="math-block">
              ${eq.title ? `<div class="math-title">${escapeHtml(eq.title)}</div>` : ""}
              <div class="math-formula">${texBlock(eq.latex)}</div>
              ${eq.legend ? `<div class="math-legend">${renderInlineMath(eq.legend)}</div>` : ""}
            </div>
          `
        )
        .join("")
    : topic.equationsHtml || "";

  el.innerHTML = `
    <div class="study-panel study-only katex-prose">
      <div class="study-header">
        <h3 class="study-title">${escapeHtml(topic.title)}</h3>
        <span class="badge study-ref" title="${escapeHtml(topic.references)}">${escapeHtml(topic.references)}</span>
      </div>

      <div class="study-tabs" role="tablist" aria-label="Secciones de estudio">
        <button type="button" class="study-tab${activeTab === "intuition" ? " active" : ""}" data-study-tab="intuition" role="tab" aria-selected="${activeTab === "intuition"}">
          1. Intuición y Supuestos
        </button>
        <button type="button" class="study-tab${activeTab === "equations" ? " active" : ""}" data-study-tab="equations" role="tab" aria-selected="${activeTab === "equations"}">
          2. Ecuaciones
        </button>
        <button type="button" class="study-tab${activeTab === "steps" ? " active" : ""}" data-study-tab="steps" role="tab" aria-selected="${activeTab === "steps"}">
          3. Paso a Paso con tus Datos
        </button>
      </div>

      <div class="study-panes">
        <div class="study-pane${activeTab === "intuition" ? "" : " hidden"}" data-study-pane="intuition" role="tabpanel">
          <p class="study-intuition">${renderInlineMath(topic.intuition)}</p>
          ${assumptionsHtml}
          ${extraTheoryHtml || ""}
          ${challengeHtml}
        </div>

        <div class="study-pane${activeTab === "equations" ? "" : " hidden"}" data-study-pane="equations" role="tabpanel">
          <div class="study-equations">${equationsContent}</div>
          <div class="study-references">
            <strong>Referencias bibliográficas:</strong> ${escapeHtml(topic.references)}
          </div>
        </div>

        <div class="study-pane${activeTab === "steps" ? "" : " hidden"}" data-study-pane="steps" role="tabpanel">
          <div class="step-list">${stepsContent}</div>
        </div>
      </div>
    </div>
  `;

  const challengeEl = el.querySelector(".challenge-box");
  if (challengeEl) {
    challengeEl.addEventListener("toggle", () => {
      el.dataset.challengeOpen = challengeEl.open ? "true" : "false";
    });
  }
}

function decimalsFromStep(stepAttr) {
  const step = Number(stepAttr);
  if (!Number.isFinite(step) || step <= 0) return 3;
  const text = String(stepAttr).trim().toLowerCase();
  if (text.includes("e-")) {
    const exp = Number(text.split("e-")[1]);
    return Number.isFinite(exp) ? Math.min(8, exp) : 4;
  }
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : Math.min(8, text.length - dot - 1);
}

function formatForNumberInput(num, sliderEl, format) {
  if (typeof format === "function") {
    const formatted = String(format(num));
    if (/^-?\d+(\.\d+)?$/.test(formatted.trim())) {
      return formatted.trim();
    }
  }
  const decimals = decimalsFromStep(sliderEl.step);
  return String(Number(num.toFixed(decimals)));
}

function formatDisplayValue(num, sliderEl, format) {
  if (typeof format === "function") {
    return String(format(num));
  }
  const decimals = decimalsFromStep(sliderEl.step);
  return Number(num.toFixed(decimals)).toString();
}

/**
 * Sincroniza bidireccionalmente un slider (<input type="range">) y un campo numérico
 * (<input type="number">) sin bucles infinitos.
 */
export function bindSlider({ sliderEl, inputEl, valueEl = null, onChange, format = null } = {}) {
  if (!sliderEl || !inputEl) {
    return { syncFromInput() {} };
  }

  let syncing = false;

  const updateValueLabel = (num) => {
    if (!valueEl) return;
    valueEl.textContent = Number.isFinite(num) ? formatDisplayValue(num, sliderEl, format) : "--";
  };

  const syncFromInput = () => {
    if (syncing) return;
    syncing = true;
    try {
      const raw = Number(inputEl.value);
      if (!Number.isFinite(raw)) {
        updateValueLabel(NaN);
        return;
      }
      const min = sliderEl.min !== "" ? Number(sliderEl.min) : -Infinity;
      const max = sliderEl.max !== "" ? Number(sliderEl.max) : Infinity;
      let clamped = raw;
      if (Number.isFinite(min)) clamped = Math.max(min, clamped);
      if (Number.isFinite(max)) clamped = Math.min(max, clamped);
      sliderEl.value = String(clamped);
      updateValueLabel(raw);
    } finally {
      syncing = false;
    }
  };

  sliderEl.addEventListener("input", () => {
    if (syncing) return;
    syncing = true;
    const num = Number(sliderEl.value);
    try {
      inputEl.value = formatForNumberInput(num, sliderEl, format);
      updateValueLabel(num);
    } finally {
      syncing = false;
    }
    if (typeof onChange === "function" && Number.isFinite(num)) {
      onChange(num);
    }
  });

  inputEl.addEventListener("input", syncFromInput);
  inputEl.addEventListener("change", syncFromInput);

  syncFromInput();

  return { syncFromInput };
}

/**
 * Renderiza la matriz 5×3 de clasificación de perfiles de flujo gradualmente variado
 * (M, S, C, H, A × Zonas 1, 2, 3) y la barra resumen del perfil activo.
 */
export function renderBackwaterMatrix(el, activeCode) {
  if (!el) return;

  const normalized = typeof activeCode === "string" ? activeCode.trim().toUpperCase() : "";
  const activeProfile = PROFILE_BY_CODE.get(normalized) || null;

  const rowsHtml = SLOPE_ROWS.map((row) => {
    const cellsHtml = [1, 2, 3]
      .map((zone) => {
        const code = `${row.code}${zone}`;
        const profile = PROFILE_BY_CODE.get(code);
        if (!profile) {
          return `<td class="bw-cell bw-na" title="Combinación físicamente inexistente">--</td>`;
        }
        const isActive = normalized === code;
        return `<td class="bw-cell${isActive ? " active" : ""}"${isActive ? ' aria-current="true"' : ""} title="${escapeHtml(profile.condition)} · ${escapeHtml(profile.slopeDesc)}">${escapeHtml(code)}</td>`;
      })
      .join("");

    return `
      <tr>
        <th scope="row" class="bw-row-head" title="${escapeHtml(row.desc.replaceAll("$", ""))}">
          <span class="bw-slope-name">${escapeHtml(row.label)}</span>
          <span class="bw-slope-cond">${renderInlineMath(row.desc)}</span>
        </th>
        ${cellsHtml}
      </tr>
    `;
  }).join("");

  const summaryHtml = activeProfile
    ? `
      <div class="bw-summary">
        <div class="bw-summary-head">
          <span class="badge badge-engine">${escapeHtml(activeProfile.code)}</span>
          <strong>${renderInlineMath(activeProfile.slopeDesc)}</strong>
          <span class="bw-cond-pill">Zona ${activeProfile.zone}: ${renderInlineMath(activeProfile.condition)}</span>
        </div>
        <p class="bw-summary-behavior">${renderInlineMath(activeProfile.behavior)}</p>
        <div class="bw-summary-meta">
          <span><strong>Control hidráulico:</strong> ${renderInlineMath(activeProfile.controlDir)}</span>
          <span><strong>Ejemplo típico:</strong> ${renderInlineMath(activeProfile.example)}</span>
        </div>
      </div>
    `
    : `
      <div class="bw-summary bw-summary-empty">
        <p class="bw-summary-behavior">Sin perfil FGV activo (flujo uniforme o pendiente por definir).</p>
      </div>
    `;

  el.innerHTML = `
    <div class="bw-matrix-wrap katex-prose">
      <table class="bw-matrix" aria-label="Matriz de clasificación de perfiles de flujo gradualmente variado">
        <thead>
          <tr>
            <th scope="col">Pendiente</th>
            <th scope="col">Zona 1<br><small>${renderInlineMath("$y > y_n, y_c$")}</small></th>
            <th scope="col">Zona 2<br><small>${renderInlineMath("entre $y_n$ y $y_c$")}</small></th>
            <th scope="col">Zona 3<br><small>${renderInlineMath("$y < y_n, y_c$")}</small></th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      ${summaryHtml}
    </div>
  `;
}
