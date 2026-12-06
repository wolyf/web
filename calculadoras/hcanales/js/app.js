import { HCanalesEngine } from "./engine/index.js";
import { MANNING_TABLE } from "./data/manning_table.js";
import * as renderer from "./canvas/renderer.js";
import { initGlossaryPopovers } from "./ui/didactic_kit.js";
import { mountUniform } from "./ui/mod_uniform.js";
import { mountCritical } from "./ui/mod_critical.js";
import { mountOptimal } from "./ui/mod_optimal.js";
import { mountJump } from "./ui/mod_jump.js";
import { mountBackwater } from "./ui/mod_backwater.js";
import { mountStructures } from "./ui/mod_structures.js";

const MODULES = {
  uniform: {
    title: "1. Flujo Uniforme y Secciones",
    mount: mountUniform,
  },
  critical: {
    title: "2. Flujo Crítico y Energía Específica",
    mount: mountCritical,
  },
  optimal: {
    title: "3. Secciones Óptimas",
    mount: mountOptimal,
  },
  jump: {
    title: "4. Resalto Hidráulico",
    mount: mountJump,
  },
  backwater: {
    title: "5. Curvas de Remanso (FGV)",
    mount: mountBackwater,
  },
  structures: {
    title: "6. Estructuras Hidráulicas y Pérdidas",
    mount: mountStructures,
  },
};

const STUDY_STORAGE_KEY = "hcanales_study_mode";
const ANIM_STORAGE_KEY = "hcanales_anim";

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", () => {
  const sidebarEl = document.getElementById("sidebar");
  const sidebarBackdropEl = document.getElementById("sidebar-backdrop");
  const menuToggleBtn = document.getElementById("menu-toggle");
  const moduleTitleEl = document.getElementById("module-title");
  const moduleRootEl = document.getElementById("module-root");
  const latencyEl = document.getElementById("calc-latency");
  const gravitySelectEl = document.getElementById("gravity-select");
  const studyToggleBtn = document.getElementById("study-toggle");
  const animToggleBtn = document.getElementById("anim-toggle");
  const openManningBtn = document.getElementById("open-manning-btn");
  const printBtn = document.getElementById("print-btn");
  const statusMsgEl = document.getElementById("status-msg");

  const manningModalEl = document.getElementById("manning-modal");
  const closeManningBtn = document.getElementById("close-manning-modal");
  const manningSearchEl = document.getElementById("manning-search");
  const manningBodyEl = document.getElementById("manning-table-body");

  const engine = new HCanalesEngine();
  let currentModKey = "uniform";
  let currentMount = null;
  let activeManningCallback = null;

  function setStatus(msg, isError = false) {
    if (!statusMsgEl) return;
    statusMsgEl.textContent = msg;
    statusMsgEl.style.color = isError ? "var(--danger)" : "";
  }

  function updateLatency(elapsedUs) {
    if (!latencyEl) return;
    if (!Number.isFinite(elapsedUs)) {
      latencyEl.textContent = "JS: -- µs";
      return;
    }
    const formatted = elapsedUs < 10 ? elapsedUs.toFixed(1) : Math.round(elapsedUs);
    latencyEl.textContent = `JS: ${formatted} µs`;
  }

  function getGravity() {
    return engine ? engine.getGravity() : Number(gravitySelectEl?.value || 9.81);
  }

  function exportCSV(filename, headers, rows) {
    const lines = [];
    if (Array.isArray(headers) && headers.length > 0) {
      lines.push(headers.map(escapeCsvCell).join(","));
    }
    for (const row of rows || []) {
      lines.push(row.map(escapeCsvCell).join(","));
    }
    const bom = "\uFEFF";
    const blob = new Blob([bom + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatus(`Exportado ${link.download}`);
  }

  // Redibujo de gráficos al cambiar tema o acento desde ../js/tema.js o el sistema
  let themeRaf = 0;
  const scheduleThemeRedraw = () => {
    if (themeRaf) cancelAnimationFrame(themeRaf);
    themeRaf = requestAnimationFrame(() => {
      themeRaf = 0;
      currentMount?.recalc?.();
    });
  };
  const themeObserver = new MutationObserver(scheduleThemeRedraw);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-tema", "data-acento"],
  });
  window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", scheduleThemeRedraw);

  // Modo Estudio persistente
  function applyStudyMode(mode, shouldRecalc = true) {
    const resolved = mode === "off" ? "off" : "on";
    document.documentElement.dataset.studyMode = resolved;
    try {
      localStorage.setItem(STUDY_STORAGE_KEY, resolved);
    } catch {
      // Ignorar si storage no está disponible
    }
    if (studyToggleBtn) {
      const isOn = resolved === "on";
      studyToggleBtn.textContent = isOn ? "Modo Estudio: ON" : "Modo Estudio: OFF";
      studyToggleBtn.setAttribute("aria-pressed", String(isOn));
      studyToggleBtn.classList.toggle("btn-study-active", isOn);
    }
    if (shouldRecalc) {
      currentMount?.recalc?.();
    }
  }

  let savedStudyMode = "on";
  try {
    savedStudyMode = localStorage.getItem(STUDY_STORAGE_KEY) || "on";
  } catch {
    savedStudyMode = "on";
  }
  applyStudyMode(savedStudyMode, false);

  studyToggleBtn?.addEventListener("click", () => {
    const current = document.documentElement.dataset.studyMode === "off" ? "off" : "on";
    applyStudyMode(current === "on" ? "off" : "on", true);
  });

  // Animación ligera del flujo persistente
  function applyFlowAnim(mode, shouldNotify = false) {
    const resolved = mode === "off" ? "off" : "on";
    const isOn = resolved === "on";
    document.documentElement.dataset.flowAnim = resolved;
    try {
      localStorage.setItem(ANIM_STORAGE_KEY, resolved);
    } catch {
      // Ignorar si storage no está disponible
    }
    renderer.setFlowAnimationEnabled?.(isOn);
    if (animToggleBtn) {
      animToggleBtn.textContent = isOn ? "Animar: ON" : "Animar: OFF";
      animToggleBtn.setAttribute("aria-pressed", String(isOn));
      animToggleBtn.classList.toggle("btn-study-active", isOn);
    }
    if (shouldNotify) {
      setStatus(isOn ? "Animación de flujo activada" : "Animación de flujo desactivada");
    }
  }

  let savedFlowAnim = null;
  try {
    savedFlowAnim = localStorage.getItem(ANIM_STORAGE_KEY);
  } catch {
    savedFlowAnim = null;
  }
  const initialFlowAnim =
    savedFlowAnim === "on" || savedFlowAnim === "off"
      ? savedFlowAnim
      : window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
        ? "off"
        : "on";
  applyFlowAnim(initialFlowAnim, false);

  animToggleBtn?.addEventListener("click", () => {
    const current = document.documentElement.dataset.flowAnim === "off" ? "off" : "on";
    applyFlowAnim(current === "on" ? "off" : "on", true);
  });

  initGlossaryPopovers();

  // Menú móvil
  function closeDrawer() {
    sidebarEl?.classList.remove("open");
    sidebarBackdropEl?.classList.add("hidden");
  }

  menuToggleBtn?.addEventListener("click", () => {
    const willOpen = !sidebarEl?.classList.contains("open");
    sidebarEl?.classList.toggle("open", willOpen);
    sidebarBackdropEl?.classList.toggle("hidden", !willOpen);
  });

  sidebarBackdropEl?.addEventListener("click", closeDrawer);

  // Modal de Tabla de Manning
  function renderManningRows(query = "") {
    if (!manningBodyEl) return;
    const q = query.trim().toLowerCase();
    const filtered = q
      ? MANNING_TABLE.filter(
          (item) =>
            item.category.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q)
        )
      : MANNING_TABLE;

    if (filtered.length === 0) {
      manningBodyEl.innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:18px;">Sin coincidencias para el filtro ingresado.</td></tr>';
      return;
    }

    manningBodyEl.innerHTML = filtered
      .map((item, idx) => {
        const origIdx = MANNING_TABLE.indexOf(item);
        return `<tr class="manning-row" data-idx="${origIdx}" data-val="${item.normal}">
          <td>${escapeHtml(item.category)}</td>
          <td>${escapeHtml(item.description)}</td>
          <td class="num"><span class="manning-pick" data-val="${item.min}" title="Usar valor mínimo">${item.min.toFixed(3)}</span></td>
          <td class="num"><span class="manning-pick" data-val="${item.normal}" title="Usar valor normal">${item.normal.toFixed(3)}</span></td>
          <td class="num"><span class="manning-pick" data-val="${item.max}" title="Usar valor máximo">${item.max.toFixed(3)}</span></td>
        </tr>`;
      })
      .join("");
  }

  function closeManningModal() {
    manningModalEl?.classList.add("hidden");
    activeManningCallback = null;
  }

  function openManningPicker(onSelect) {
    activeManningCallback = typeof onSelect === "function" ? onSelect : null;
    if (manningSearchEl) {
      manningSearchEl.value = "";
    }
    renderManningRows("");
    manningModalEl?.classList.remove("hidden");
    manningSearchEl?.focus();
  }

  manningSearchEl?.addEventListener("input", () => {
    renderManningRows(manningSearchEl.value);
  });

  manningBodyEl?.addEventListener("click", (ev) => {
    const pickEl = ev.target.closest(".manning-pick");
    const rowEl = ev.target.closest(".manning-row");
    if (!rowEl) return;
    const val = Number(pickEl ? pickEl.dataset.val : rowEl.dataset.val);
    const item = MANNING_TABLE[Number(rowEl.dataset.idx)];
    if (Number.isFinite(val)) {
      if (activeManningCallback) {
        activeManningCallback(val, item);
      } else {
        const nInput = moduleRootEl?.querySelector('input[name="n"], #inp-n, [data-field="n"]');
        if (nInput) {
          nInput.value = String(val);
          nInput.dispatchEvent(new Event("input", { bubbles: true }));
          nInput.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
      setStatus(`Rugosidad aplicada: n = ${val.toFixed(3)} (${item?.description || ""})`);
    }
    closeManningModal();
  });

  openManningBtn?.addEventListener("click", () => openManningPicker(null));
  closeManningBtn?.addEventListener("click", closeManningModal);
  manningModalEl?.addEventListener("click", (ev) => {
    if (ev.target.dataset?.closeModal === "true") {
      closeManningModal();
    }
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !manningModalEl?.classList.contains("hidden")) {
      closeManningModal();
    }
  });

  printBtn?.addEventListener("click", () => window.print());

  // Inicialización del motor hidráulico JavaScript
  if (gravitySelectEl) {
    engine.setGravity(Number(gravitySelectEl.value));
  }
  setStatus("Motor hidráulico JS listo");

  const ctx = {
    engine,
    renderer,
    openManningPicker,
    exportCSV,
    updateLatency,
    getGravity,
    setStatus,
    isStudyMode: () => document.documentElement.dataset.studyMode !== "off",
  };

  function switchModule(modKey) {
    const modDef = MODULES[modKey];
    if (!modDef || !moduleRootEl) return;

    currentMount?.destroy?.();
    currentModKey = modKey;

    if (moduleTitleEl) {
      moduleTitleEl.textContent = modDef.title;
    }

    const navButtons = sidebarEl?.querySelectorAll("[data-mod]") || [];
    for (const btn of navButtons) {
      btn.classList.toggle("active", btn.dataset.mod === modKey);
    }

    moduleRootEl.innerHTML = "";
    currentMount = modDef.mount(moduleRootEl, ctx) || null;
    closeDrawer();
  }

  sidebarEl?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-mod]");
    if (!btn) return;
    switchModule(btn.dataset.mod);
  });

  gravitySelectEl?.addEventListener("change", () => {
    const gVal = Number(gravitySelectEl.value);
    if (engine && Number.isFinite(gVal) && gVal > 0) {
      engine.setGravity(gVal);
      setStatus(`Gravedad actualizada: g = ${gVal} m/s²`);
      currentMount?.recalc?.();
    }
  });

  // Redibujo responsivo de canvas cuando cambia el tamaño de ventana
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => currentMount?.recalc?.(), 100);
  });

  switchModule(currentModKey);
});
