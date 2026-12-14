/**
 * StackGraph — Visual Tech Stack Blueprint Generator
 * Copyright 2026 Niels Roozemond — Apache License 2.0
 */

// 1. Progressive Enhancement Fallbacks (Modern Web Guidance)
if (!("commandForElement" in HTMLButtonElement.prototype)) {
  import("https://esm.run/invokers-polyfill");
}

const supportsHtmlInCanvas = "content" in HTMLCanvasElement.prototype;

const DOMAIN_META = {
  languages: { label: "Languages & Runtime", short: "Languages" },
  frontend: { label: "UI & Frontend Systems", short: "UI & Frontend" },
  apis: { label: "APIs & Architecture", short: "APIs & Arch" },
  data: { label: "Data & Persistence", short: "Data & Storage" },
  cloud: { label: "Cloud & Infrastructure", short: "Cloud & Infra" },
  delivery: { label: "CI/CD & Delivery", short: "CI/CD & Delivery" },
  quality: { label: "Observability & Quality", short: "Quality & Obs" },
  security: { label: "Security & Identity", short: "Security & IAM" },
  mobile: { label: "Mobile & Client Edge", short: "Mobile & Edge" },
  ai: { label: "AI & ML Systems", short: "AI & ML" },
};

const SENIORITY_LABELS = {
  junior: "Junior / Associate",
  mid: "Mid-Level",
  senior: "Senior",
  staff: "Staff",
  principal: "Principal",
  lead: "Tech Lead",
};

const TOPOLOGY_LABELS = {
  platform: "Platform Team",
  "stream-aligned": "Stream-Aligned Squad",
  enabling: "Enabling Specialist Team",
  "complicated-subsystem": "Complicated-Subsystem",
  startup: "Early-Stage Startup",
  regulated: "Public / Regulated Org",
};

const DEPTH_LABELS = {
  1: { label: "Exposure", full: "01 Exposure", desc: "Nice to have / reading literacy" },
  2: { label: "Working", full: "02 Working", desc: "Autonomous day-to-week usage" },
  3: { label: "Core / Daily", full: "03 Core / Daily", desc: "Primary craft & architecture ownership" },
};

const DISCIPLINE_SCOPE = {
  "frontend-systems": {
    owns: "browser architecture, semantic HTML/CSS, accessibility, and design-system ergonomics",
    excludes: "Kubernetes clusters, database tuning, or on-call backend pagers",
  },
  "backend-services": {
    owns: "service boundaries, relational schema integrity, API reliability, and production telemetry",
    excludes: "CSS design systems, brand layouts, or pixel-level UI animations",
  },
  "platform-sre": {
    owns: "paved-road cloud primitives, deployment pipelines, and reliability SLOs",
    excludes: "customer-facing product UIs or marketing funnels",
  },
  "data-engineer": {
    owns: "batch/streaming ingestion, dimensional modeling, and data quality contracts",
    excludes: "frontend SPAs, visual design systems, or mobile app store releases",
  },
  "security-appsec": {
    owns: "threat modeling, auth architecture, and automated CI security guardrails",
    excludes: "routine product feature backlogs or UI layout work",
  },
  "mobile-engineer": {
    owns: "native client architecture, offline-first persistence, accessibility, and store releases",
    excludes: "backend database clusters or cloud infrastructure administration",
  },
  "ai-ml-systems": {
    owns: "model serving, evaluation harnesses, inference latency, and retrieval pipelines",
    excludes: "general frontend styling or unrelated CRUD back-office apps",
  },
  "qa-automation": {
    owns: "E2E test harnesses, contract testing, release confidence, and quality telemetry",
    excludes: "production infrastructure ops or owning feature design specs",
  },
};

const SENIORITY_SCOPE = {
  junior: "delivers well-scoped tasks with active mentorship",
  mid: "delivers independently within a clear surface",
  senior: "owns technical trade-offs, quality bars, and mentoring",
  staff: "sets multi-team architecture, standards, and risk reduction",
  principal: "drives org-wide technical direction and multi-year system bets",
  lead: "aligns hands-on delivery and architectural decisions across the team",
};

const TOPOLOGY_SCOPE = {
  platform: "inside a platform team building shared internal foundations",
  "stream-aligned": "inside a stream-aligned squad shipping a customer value stream",
  enabling: "inside an enabling team coaching delivery squads",
  "complicated-subsystem": "inside a specialist subsystem team with deep domain focus",
  startup: "in an early-stage startup with pragmatic, explicit boundaries",
  regulated: "in a regulated environment with strict compliance and reliability bars",
};

// Neutral, unopinionated palettes for candidate-facing vacancy exports
const EXPORT_PALETTES = {
  light: {
    bg: "#ffffff",
    surface: "#f8fafc",
    border: "#e2e8f0",
    ringOuter: "#94a3b8",
    ringInner: "#cbd5e1",
    text: "#0f172a",
    muted: "#475569",
    core: "#1d4ed8",
    coreSoft: "#eff6ff",
    coreInk: "#ffffff",
    work: "#0f766e",
    workSoft: "#f0fdfa",
    expo: "#64748b",
    expoSoft: "#f1f5f9",
  },
  dark: {
    bg: "#0f172a",
    surface: "#1e293b",
    border: "#334155",
    ringOuter: "#64748b",
    ringInner: "#334155",
    text: "#f8fafc",
    muted: "#94a3b8",
    core: "#60a5fa",
    coreSoft: "#172554",
    coreInk: "#0f172a",
    work: "#2dd4bf",
    workSoft: "#134e4a",
    expo: "#94a3b8",
    expoSoft: "#1e293b",
  },
};

const VAGUE_TITLE_RE = /\b(full[\s-]?stack|rockstar|ninja|wizard|guru|10x|unicorn)\b/i;

// DOM references
const form = document.getElementById("stack-form");
const layersContainer = document.getElementById("stack-layers");
const graphCanvas = document.getElementById("graph-canvas");
const graphCtx = graphCanvas?.getContext("2d");
const exportCard = document.getElementById("export-card");
const cardTitleEl = document.getElementById("card-title");
const cardMetaEl = document.getElementById("card-meta");
const cardCountsEl = document.getElementById("card-counts");
const cardChartEl = document.getElementById("card-chart");
const graphCaption = document.getElementById("graph-caption");
const stackTableEl = document.getElementById("stack-table");
const mermaidPreviewEl = document.getElementById("mermaid-preview");
const announcer = document.getElementById("live-announcer");
const fullstackNudge = document.getElementById("fullstack-nudge");
const roleScopeNote = document.getElementById("role-scope-note");
const specificityVerdictEl = document.getElementById("specificity-verdict");
const specificityMeterEl = document.getElementById("specificity-meter");
const specificitySummaryEl = document.getElementById("specificity-summary");
const exportDialog = document.getElementById("export-dialog");
const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
const systemDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

let lastRenderedSvg = "";
let lastRenderedMermaid = "";
let fallbackRenderToken = 0;

// ==========================================================================
// Website Theme Management (dark-mode-toggle two-state pattern)
// ==========================================================================

function getSystemScheme() {
  return systemDarkQuery.matches ? "dark" : "light";
}

function getStoredScheme() {
  try {
    const val = localStorage.getItem("color-scheme");
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

function getRenderedScheme() {
  return getStoredScheme() ?? getSystemScheme();
}

function applySchemeMeta(stored) {
  if (colorSchemeMeta) {
    colorSchemeMeta.content = stored ?? "light dark";
  }
}

function toggleColorScheme() {
  const current = getRenderedScheme();
  const target = current === "dark" ? "light" : "dark";
  const system = getSystemScheme();

  try {
    if (target !== system) {
      localStorage.setItem("color-scheme", target);
      applySchemeMeta(target);
    } else {
      localStorage.removeItem("color-scheme");
      applySchemeMeta(null);
    }
  } catch {
    applySchemeMeta(target);
  }

  announce(`Switched page theme to ${target} mode.`);
}

systemDarkQuery.addEventListener("change", () => {
  // CSS color-scheme & light-dark() adapt automatically; keep export card neutral
});

window.addEventListener("storage", (event) => {
  if (event.key === "color-scheme") {
    applySchemeMeta(getStoredScheme());
  }
});

document.getElementById("theme-toggle")?.addEventListener("click", toggleColorScheme);

// ==========================================================================
// Dialog closedby="any" Fallback for Browsers Without Native Support
// ==========================================================================

if (exportDialog && !("closedBy" in HTMLDialogElement.prototype)) {
  exportDialog.addEventListener("click", (event) => {
    if (event.target !== exportDialog) return;
    const rect = exportDialog.getBoundingClientRect();
    const isDialogContent =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!isDialogContent) {
      exportDialog.close();
    }
  });
}

// ==========================================================================
// HTML-in-Canvas Setup (content="drawable" + ResizeObserver + Fallback)
// ==========================================================================

function paintFallbackCanvas() {
  if (!graphCanvas || !graphCtx || !lastRenderedSvg) return;
  const w = graphCanvas.width;
  const h = graphCanvas.height;
  if (w === 0 || h === 0) return;

  const token = ++fallbackRenderToken;
  const blob = new Blob([lastRenderedSvg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    if (token !== fallbackRenderToken) return;
    graphCtx.reset();
    graphCtx.drawImage(img, 0, 0, graphCanvas.width, graphCanvas.height);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

if (graphCanvas && graphCtx) {
  if (supportsHtmlInCanvas && exportCard) {
    graphCanvas.onpaint = () => {
      graphCtx.reset();
      graphCtx.drawElementImage(exportCard, 0, 0);
    };
  }

  // Scale canvas grid to match device pixels (initialized once outside onpaint)
  const canvasResizeObserver = new ResizeObserver(([entry]) => {
    const dpc = entry.devicePixelContentBoxSize;
    const nextWidth = dpc
      ? dpc[0].inlineSize
      : Math.round(entry.contentRect.width * window.devicePixelRatio);
    const nextHeight = dpc
      ? dpc[0].blockSize
      : Math.round(entry.contentRect.height * window.devicePixelRatio);

    if (nextWidth > 0 && nextHeight > 0) {
      graphCanvas.width = nextWidth;
      graphCanvas.height = nextHeight;
      if (supportsHtmlInCanvas) {
        graphCanvas.requestPaint();
      } else {
        paintFallbackCanvas();
      }
    }
  });

  const supportsDevicePixelContentBox =
    typeof ResizeObserverEntry !== "undefined" &&
    "devicePixelContentBoxSize" in ResizeObserverEntry.prototype;
  const observerOptions = supportsDevicePixelContentBox
    ? { box: "device-pixel-content-box" }
    : {};
  canvasResizeObserver.observe(graphCanvas, observerOptions);
}

// ==========================================================================
// Utilities
// ==========================================================================

function escapeXml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function announce(message) {
  if (!announcer) return;
  announcer.textContent = "";
  window.setTimeout(() => {
    announcer.textContent = message;
  }, 40);
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ["(unspecified)"];
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  const joinedWords = words.join(" ");
  const shown = lines.join(" ");
  if (shown.length < joinedWords.length || lines[lines.length - 1].length > maxChars + 2) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] =
      last.length > maxChars - 1 ? `${last.slice(0, maxChars - 1).trimEnd()}…` : `${last}…`;
  }
  return lines;
}

function slugify(text) {
  return (
    String(text || "stackgraph")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "stackgraph"
  );
}

// ==========================================================================
// Layer Card Normalization & State Extraction
// ==========================================================================

function normalizeLayerCards() {
  const cards = [...layersContainer.querySelectorAll("[data-layer-card]")];
  cards.forEach((card, index) => {
    const num = index + 1;
    const padded = String(num).padStart(2, "0");
    card.id = `layer-card-${num}`;

    const headerLabel = card.querySelector("[data-layer-index]");
    if (headerLabel) headerLabel.textContent = `Layer ${padded}`;

    const removeBtn = card.querySelector("[data-remove-layer]");
    if (removeBtn) {
      removeBtn.setAttribute("aria-label", `Remove stack layer ${num}`);
      removeBtn.disabled = cards.length <= 3;
    }

    const domainSelect = card.querySelector('select[name="layer_domain"]');
    const domainLabel = domainSelect?.closest(".field")?.querySelector("label");
    if (domainSelect) {
      const id = `layer-domain-${num}`;
      domainSelect.id = id;
      if (domainLabel) domainLabel.setAttribute("for", id);
    }

    const techInput = card.querySelector('input[name="layer_tech"]');
    const techLabel = techInput?.closest(".field")?.querySelector("label");
    if (techInput) {
      const id = `layer-tech-${num}`;
      techInput.id = id;
      if (techLabel) techLabel.setAttribute("for", id);
    }

    const legend = card.querySelector("fieldset > legend");
    if (legend) legend.textContent = `Expected Depth for Layer ${padded}`;

    const radios = [...card.querySelectorAll('input[type="radio"]')];
    radios.forEach((radio, rIdx) => {
      const rid = `layer-depth-${num}-${rIdx + 1}`;
      radio.id = rid;
      radio.name = `layer_depth_${num}`;
      const label = radio.closest("label");
      if (label) label.setAttribute("for", rid);
    });
  });

  const addBtn = document.getElementById("add-layer-btn");
  if (addBtn) {
    addBtn.disabled = cards.length >= 10;
  }
}

function getSelectedLayout() {
  const checked = document.querySelector('input[name="graph_layout"]:checked');
  return checked ? checked.value : "radar";
}

function getSelectedExportTheme() {
  const checked = document.querySelector('input[name="export_theme"]:checked');
  return checked?.value === "dark" ? "dark" : "light";
}

function readState() {
  const title = document.getElementById("role-title")?.value.trim() || "Untitled Engineering Role";
  const org = document.getElementById("role-org")?.value.trim() || "Engineering Team";
  const discipline = document.getElementById("role-discipline")?.value || "frontend-systems";
  const seniority = document.getElementById("role-seniority")?.value || "senior";
  const topology = document.getElementById("role-topology")?.value || "platform";
  const layout = getSelectedLayout();
  const exportTheme = getSelectedExportTheme();

  const cards = [...layersContainer.querySelectorAll("[data-layer-card]")];
  const layers = cards.map((card, i) => {
    const domain = card.querySelector('select[name="layer_domain"]')?.value || "languages";
    const tech = card.querySelector('input[name="layer_tech"]')?.value.trim() || "Unspecified tools";
    const checkedRadio = card.querySelector('input[type="radio"]:checked');
    const depth = Number(checkedRadio?.value || 2);
    return {
      index: i + 1,
      domain,
      domainLabel: DOMAIN_META[domain]?.label || domain,
      domainShort: DOMAIN_META[domain]?.short || domain,
      tech,
      depth: Math.min(3, Math.max(1, depth)),
    };
  });

  return { title, org, discipline, seniority, topology, layout, exportTheme, layers };
}

// ==========================================================================
// Role Specificity Diagnostic (Builder UI Guidance Only)
// ==========================================================================

function evaluateSpecificity(state) {
  const coreCount = state.layers.filter((l) => l.depth === 3).length;
  const workCount = state.layers.filter((l) => l.depth === 2).length;
  const expoCount = state.layers.filter((l) => l.depth === 1).length;
  const vagueTitle = VAGUE_TITLE_RE.test(state.title);

  let score = 96;
  let verdict = "focused";
  let verdictText = "Sharp Specialist";
  let summary = `${coreCount} Core, ${workCount} Working, ${expoCount} Exposure — realistic T-shaped scope candidates can trust.`;

  if (vagueTitle) score -= 42;
  if (coreCount >= 5) score -= (coreCount - 3) * 18;
  else if (coreCount === 4) score -= 18;
  else if (coreCount === 0) score -= 35;
  if (state.layers.length > 8) score -= (state.layers.length - 8) * 8;

  score = Math.max(12, Math.min(100, score));

  if (vagueTitle || coreCount >= 5) {
    verdict = "unicorn";
    verdictText = "Unicorn Alert";
    summary = vagueTitle
      ? `Vague catch-all title detected (${coreCount} Core domains). Split the role or name the real primary craft.`
      : `${coreCount} Core/Daily domains exceeds realistic human depth. Split into 2 distinct vacancies or demote secondary layers to Working/Exposure.`;
  } else if (coreCount === 0) {
    verdict = "broad";
    verdictText = "Missing Core Focus";
    summary = `No domain is marked 03 Core / Daily. Pick 1–3 primary areas so candidates know where they will spend 70%+ of their week.`;
  } else if (coreCount === 4) {
    verdict = "broad";
    verdictText = "Broad Scope";
    summary = `${coreCount} Core, ${workCount} Working, ${expoCount} Exposure — borderline wide. Confirm whether one Core layer is actually Working knowledge.`;
  }

  return { score, verdict, verdictText, summary, coreCount, workCount, expoCount, vagueTitle };
}

// ==========================================================================
// Neutral, Unopinionated Vacancy Chart Renderers (Radar & Matrix)
// ==========================================================================

const SANS_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

function buildRadarPlotInner(state, palette, width, height) {
  const cx = width / 2;
  const cy = height / 2 + 8;
  const maxR = Math.min(width, height) * 0.31;
  const rings = [
    { level: 1, r: maxR * 0.36, tag: "Exposure" },
    { level: 2, r: maxR * 0.68, tag: "Working" },
    { level: 3, r: maxR * 1.0, tag: "Core" },
  ];

  const layers = state.layers;
  const count = Math.max(layers.length, 3);
  const startAngle = -Math.PI / 2;

  const pointAt = (i, r) => {
    const angle = startAngle + (i * 2 * Math.PI) / count;
    return {
      angle,
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const ringMarkup = rings
    .map((ring) => {
      const pts = Array.from({ length: count }, (_, i) => {
        const p = pointAt(i, ring.r);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(" ");
      const strokeW = ring.level === 3 ? 1.5 : 1;
      const dash = ring.level === 3 ? "" : ' stroke-dasharray="4 4"';
      return `<polygon points="${pts}" fill="none" stroke="${ring.level === 3 ? palette.ringOuter : palette.ringInner}" stroke-width="${strokeW}"${dash}/>`;
    })
    .join("\n");

  const dataPoints = layers.map((layer, i) => {
    const r = rings[layer.depth - 1].r;
    return { layer, ...pointAt(i, r), outer: pointAt(i, maxR) };
  });

  const spokeMarkup = dataPoints
    .map(
      (pt) =>
        `<line x1="${cx}" y1="${cy}" x2="${pt.outer.x.toFixed(1)}" y2="${pt.outer.y.toFixed(1)}" stroke="${palette.ringInner}" stroke-width="1"/>`
    )
    .join("\n");

  const dataPolyPts = dataPoints.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");

  const markerMarkup = dataPoints
    .map((pt) => {
      const x = pt.x.toFixed(1);
      const y = pt.y.toFixed(1);
      if (pt.layer.depth === 3) {
        return `<rect x="${(pt.x - 5.5).toFixed(1)}" y="${(pt.y - 5.5).toFixed(1)}" width="11" height="11" rx="2" fill="${palette.core}" stroke="${palette.bg}" stroke-width="2"/>`;
      }
      if (pt.layer.depth === 2) {
        return `<circle cx="${x}" cy="${y}" r="5.5" fill="${palette.bg}" stroke="${palette.work}" stroke-width="2.8"/>`;
      }
      return `<polygon points="${x},${(pt.y - 6).toFixed(1)} ${(pt.x + 6).toFixed(1)},${y} ${x},${(pt.y + 6).toFixed(1)} ${(pt.x - 6).toFixed(1)},${y}" fill="${palette.expo}" stroke="${palette.bg}" stroke-width="1.5"/>`;
    })
    .join("\n");

  const calloutMarkup = dataPoints
    .map((pt) => {
      const cos = Math.cos(pt.angle);
      const sin = Math.sin(pt.angle);
      const labelDist = maxR + 28;
      let lx = cx + cos * labelDist;
      let ly = cy + sin * labelDist;

      let anchor = "middle";
      let offsetX = 0;
      if (cos > 0.22) {
        anchor = "start";
        offsetX = 6;
      } else if (cos < -0.22) {
        anchor = "end";
        offsetX = -6;
      }

      const techLines = wrapText(pt.layer.tech, anchor === "middle" ? 36 : 27, 2);
      if (anchor === "middle" && sin < -0.5) {
        ly = Math.max(24, cy - maxR - 24 - techLines.length * 15);
      } else if (anchor === "middle" && sin > 0.5) {
        ly = Math.min(height - 34, cy + maxR + 30);
      }

      lx = Math.max(18, Math.min(width - 18, lx + offsetX));
      const depthMeta = DEPTH_LABELS[pt.layer.depth];
      const tagColor =
        pt.layer.depth === 3 ? palette.core : pt.layer.depth === 2 ? palette.work : palette.expo;

      const techTspans = techLines
        .map(
          (line, idx) =>
            `<tspan x="${lx.toFixed(1)}" dy="${idx === 0 ? 17 : 15}">${escapeXml(line)}</tspan>`
        )
        .join("");

      return `
        <g>
          <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family='${SANS_FONT}' font-size="13" font-weight="700" fill="${palette.text}">
            ${escapeXml(pt.layer.domainShort)} <tspan font-weight="600" fill="${tagColor}">· ${escapeXml(depthMeta.label)}</tspan>
          </text>
          <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family='${SANS_FONT}' font-size="11.5" font-weight="400" fill="${palette.muted}">
            ${techTspans}
          </text>
        </g>
      `;
    })
    .join("\n");

  const ringTags = rings
    .map(
      (ring) =>
        `<rect x="${cx + 6}" y="${(cy - ring.r - 8).toFixed(1)}" width="54" height="15" rx="3" fill="${palette.bg}" fill-opacity="0.9"/>
         <text x="${cx + 10}" y="${(cy - ring.r + 3).toFixed(1)}" font-family='${SANS_FONT}' font-size="10" font-weight="600" fill="${palette.muted}">${ring.tag}</text>`
    )
    .join("\n");

  return `
    ${ringMarkup}
    ${spokeMarkup}
    <polygon points="${dataPolyPts}" fill="${palette.core}" fill-opacity="0.12" stroke="${palette.core}" stroke-width="2.2" stroke-linejoin="round"/>
    ${ringTags}
    ${markerMarkup}
    <circle cx="${cx}" cy="${cy}" r="2.5" fill="${palette.ringOuter}"/>
    ${calloutMarkup}
  `;
}

function buildMatrixPlotInner(state, palette, width) {
  const rowHeight = 68;
  const padX = 16;
  const padY = 10;
  const height = Math.max(240, padY * 2 + state.layers.length * rowHeight);

  const rowsMarkup = state.layers
    .map((layer, idx) => {
      const y = padY + idx * rowHeight;
      const techLines = wrapText(layer.tech, 48, 2);
      const depthMeta = DEPTH_LABELS[layer.depth];
      const accent =
        layer.depth === 3 ? palette.core : layer.depth === 2 ? palette.work : palette.expo;
      const pillBg =
        layer.depth === 3
          ? palette.coreSoft
          : layer.depth === 2
            ? palette.workSoft
            : palette.expoSoft;

      const segments = [1, 2, 3]
        .map((lvl) => {
          const sx = width - padX - 188 + (lvl - 1) * 56;
          const active = layer.depth >= lvl;
          return `<rect x="${sx}" y="${y + 15}" width="48" height="10" rx="5" fill="${active ? accent : palette.border}"/>`;
        })
        .join("");

      const techTspans = techLines
        .map((line, li) => `<tspan x="250" dy="${li === 0 ? 0 : 16}">${escapeXml(line)}</tspan>`)
        .join("");

      return `
        <g>
          <rect x="${padX}" y="${y}" width="${width - padX * 2}" height="${rowHeight - 10}" rx="8" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
          <rect x="${padX}" y="${y}" width="4" height="${rowHeight - 10}" rx="2" fill="${accent}"/>
          <text x="${padX + 18}" y="${y + 34}" font-family='${SANS_FONT}' font-size="13.5" font-weight="600" fill="${palette.text}">${escapeXml(layer.domainLabel)}</text>

          <text x="250" y="${y + (techLines.length > 1 ? 25 : 34)}" font-family='${SANS_FONT}' font-size="12.5" font-weight="400" fill="${palette.muted}">
            ${techTspans}
          </text>

          ${segments}
          <rect x="${width - padX - 188}" y="${y + 31}" width="160" height="18" rx="4" fill="${pillBg}"/>
          <text x="${width - padX - 108}" y="${y + 43.5}" text-anchor="middle" font-family='${SANS_FONT}' font-size="10.5" font-weight="600" fill="${accent}">${escapeXml(depthMeta.label)}</text>
        </g>
      `;
    })
    .join("\n");

  return { inner: rowsMarkup, height };
}

function renderInnerChartSvg(state, palette) {
  const width = 880;
  if (state.layout === "matrix") {
    const { inner, height } = buildMatrixPlotInner(state, palette, width);
    return {
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">${inner}</svg>`,
      chartHeight: height,
    };
  }
  const height = 530;
  const inner = buildRadarPlotInner(state, palette, width, height);
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">${inner}</svg>`,
    chartHeight: height,
  };
}

function renderStandaloneExportSvg(state, diag, palette) {
  const width = 920;
  const headerH = 92;
  const footerH = 48;
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const safeTitle = state.title.length > 52 ? `${state.title.slice(0, 51)}…` : state.title;
  const metaLine = `${state.org} · ${seniorLabel} · ${topoLabel}`;
  const safeMeta = metaLine.length > 78 ? `${metaLine.slice(0, 77)}…` : metaLine;
  const countsText = `${diag.coreCount} Core · ${diag.workCount} Working · ${diag.expoCount} Exposure`;

  let chartMarkup = "";
  let chartH = 540;
  if (state.layout === "matrix") {
    const built = buildMatrixPlotInner(state, palette, 880);
    chartMarkup = built.inner;
    chartH = built.height;
  } else {
    chartH = 540;
    chartMarkup = buildRadarPlotInner(state, palette, 880, chartH);
  }

  const totalH = headerH + chartH + footerH + 16;
  const svgTitle = `Tech Stack Overview for ${state.title}`;
  const svgDesc = `${state.title} at ${state.org}: ${state.layers
    .map((l) => `${l.domainLabel} (${DEPTH_LABELS[l.depth].label}): ${l.tech}`)
    .join("; ")}.`;

  return {
    width,
    height: totalH,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${totalH}" viewBox="0 0 ${width} ${totalH}" role="img" aria-labelledby="sg-svg-title sg-svg-desc">
  <title id="sg-svg-title">${escapeXml(svgTitle)}</title>
  <desc id="sg-svg-desc">${escapeXml(svgDesc)}</desc>

  <!-- Clean Neutral Card Surface -->
  <rect x="0.5" y="0.5" width="${width - 1}" height="${totalH - 1}" rx="12" fill="${palette.bg}" stroke="${palette.border}" stroke-width="1"/>

  <!-- Header -->
  <text x="28" y="40" font-family='${SANS_FONT}' font-size="22" font-weight="700" fill="${palette.text}">${escapeXml(safeTitle)}</text>
  <text x="28" y="65" font-family='${SANS_FONT}' font-size="13" font-weight="500" fill="${palette.muted}">${escapeXml(safeMeta)}</text>

  <rect x="${width - 252}" y="28" width="224" height="30" rx="15" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
  <text x="${width - 140}" y="47.5" text-anchor="middle" font-family='${SANS_FONT}' font-size="11.5" font-weight="600" fill="${palette.muted}">${escapeXml(countsText)}</text>

  <line x1="0" y1="${headerH}" x2="${width}" y2="${headerH}" stroke="${palette.border}" stroke-width="1"/>

  <!-- Chart Plot -->
  <g transform="translate(20, ${headerH + 8})">
    ${chartMarkup}
  </g>

  <!-- Footer Legend -->
  <g transform="translate(0, ${totalH - footerH})">
    <path d="M 1 0 H ${width - 1} V ${footerH - 12} A 11 11 0 0 1 ${width - 12} ${footerH - 1} H 12 A 11 11 0 0 1 1 ${footerH - 12} Z" fill="${palette.surface}"/>
    <line x1="0" y1="0" x2="${width}" y2="0" stroke="${palette.border}" stroke-width="1"/>

    <rect x="28" y="18" width="11" height="11" rx="2" fill="${palette.core}"/>
    <text x="46" y="27.5" font-family='${SANS_FONT}' font-size="12" font-weight="600" fill="${palette.muted}">Core / Daily</text>

    <circle cx="144" cy="23.5" r="5" fill="${palette.bg}" stroke="${palette.work}" stroke-width="2.5"/>
    <text x="157" y="27.5" font-family='${SANS_FONT}' font-size="12" font-weight="600" fill="${palette.muted}">Working</text>

    <polygon points="234,17.5 240,23.5 234,29.5 228,23.5" fill="${palette.expo}"/>
    <text x="247" y="27.5" font-family='${SANS_FONT}' font-size="12" font-weight="600" fill="${palette.muted}">Exposure</text>

    <text x="${width - 28}" y="27.5" text-anchor="end" font-family='${SANS_FONT}' font-size="11" font-weight="500" fill="${palette.muted}">StackGraph</text>
  </g>
</svg>`,
  };
}

// ==========================================================================
// Accessible Data Table, Neutral Mermaid Graph & Markdown Summary
// ==========================================================================

function renderAccessibleTable(state) {
  const rows = state.layers
    .map((layer) => {
      const depth = DEPTH_LABELS[layer.depth];
      return `<tr>
        <th scope="row">${escapeXml(layer.domainLabel)}</th>
        <td>${escapeXml(layer.tech)}</td>
        <td><strong>${escapeXml(depth.full)}</strong> — ${escapeXml(depth.desc)}</td>
      </tr>`;
    })
    .join("");

  return `<table>
    <caption>Requested engineering stack for ${escapeXml(state.title)} (${escapeXml(state.org)})</caption>
    <thead>
      <tr>
        <th scope="col">Engineering Domain</th>
        <th scope="col">Specific Stack &amp; Tools</th>
        <th scope="col">Expected Depth</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function sanitizeMermaidLabel(text) {
  return String(text ?? "")
    .replaceAll('"', "'")
    .replaceAll("`", "'")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildMermaidGraph(state, palette) {
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const roleLabel = sanitizeMermaidLabel(
    `${state.title} — ${state.org} (${seniorLabel} · ${topoLabel})`
  );

  const lines = [
    `%% Tech Stack Overview (Generated with StackGraph)`,
    `flowchart LR`,
    `  role["${roleLabel}"]:::role`,
  ];

  const tiers = [
    { depth: 3, id: "core", title: "Core / Daily", edge: "==>", cls: "core" },
    { depth: 2, id: "working", title: "Working Knowledge", edge: "-->", cls: "working" },
    { depth: 1, id: "exposure", title: "Exposure / Nice to Have", edge: "-.->", cls: "exposure" },
  ];

  for (const tier of tiers) {
    const items = state.layers.filter((l) => l.depth === tier.depth);
    if (items.length === 0) continue;

    lines.push("");
    lines.push(`  subgraph ${tier.id}["${tier.title}"]`);
    lines.push(`    direction TB`);
    items.forEach((layer) => {
      const nodeId = `l${layer.index}`;
      const label = sanitizeMermaidLabel(`${layer.domainLabel}: ${layer.tech}`);
      lines.push(`    ${nodeId}["${label}"]:::${tier.cls}`);
    });
    lines.push(`  end`);
    lines.push(`  role ${tier.edge} ${tier.id}`);
  }

  lines.push("");
  lines.push(
    `  classDef role fill:${palette.text},stroke:${palette.border},color:${palette.bg},stroke-width:1.5px`
  );
  lines.push(
    `  classDef core fill:${palette.coreSoft},stroke:${palette.core},color:${palette.text},stroke-width:2px`
  );
  lines.push(
    `  classDef working fill:${palette.workSoft},stroke:${palette.work},color:${palette.text},stroke-width:1.5px`
  );
  lines.push(
    `  classDef exposure fill:${palette.expoSoft},stroke:${palette.expo},color:${palette.muted},stroke-width:1px,stroke-dasharray: 4 4`
  );

  return lines.join("\n");
}

function buildMarkdownSnippet(state, mermaidCode) {
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const rows = state.layers
    .map((l) => `| ${l.domainLabel} | ${l.tech} | **${DEPTH_LABELS[l.depth].label}** |`)
    .join("\n");

  return [
    `## Tech Stack: ${state.title}`,
    `**Team:** ${state.org} · **Level:** ${seniorLabel} · **Environment:** ${topoLabel}`,
    "",
    "```mermaid",
    mermaidCode,
    "```",
    "",
    "| Domain | Specific Stack & Tools | Expected Depth |",
    "| :--- | :--- | :--- |",
    rows,
    "",
    `Generated with StackGraph`,
  ].join("\n");
}

function syncExportDialog(state) {
  const mermaidArea = document.getElementById("export-mermaid");
  const mdArea = document.getElementById("export-markdown");
  const svgArea = document.getElementById("export-svg-code");
  if (mermaidArea) mermaidArea.value = lastRenderedMermaid;
  if (mdArea) mdArea.value = buildMarkdownSnippet(state, lastRenderedMermaid);
  if (svgArea) svgArea.value = lastRenderedSvg;
}

function renderScopeBoundary(state) {
  if (!roleScopeNote) return;
  const track = DISCIPLINE_SCOPE[state.discipline] || DISCIPLINE_SCOPE["frontend-systems"];
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const seniorPhrase = SENIORITY_SCOPE[state.seniority] || "";
  const topoPhrase = TOPOLOGY_SCOPE[state.topology] || "";

  const coreDomains = [...new Set(state.layers.filter((l) => l.depth === 3).map((l) => l.domainLabel))];
  const coreClause =
    coreDomains.length > 0
      ? ` Daily core focus: ${coreDomains.join(", ")}.`
      : " Mark 1–3 layers as Core / Daily to anchor this role.";

  const strong = document.createElement("strong");
  strong.textContent = `Scope Boundary (${state.title} · ${seniorLabel} · ${topoLabel}):`;

  const span = document.createElement("span");
  span.textContent = `Owns ${track.owns} — ${seniorPhrase} ${topoPhrase}.${coreClause} Does NOT own ${track.excludes}.`;

  roleScopeNote.replaceChildren(strong, span);
}

// ==========================================================================
// Main Render Cycle (HTML-in-Canvas Live Preview + Fallback)
// ==========================================================================

function renderAll() {
  normalizeLayerCards();
  const state = readState();
  const diag = evaluateSpecificity(state);
  const palette = EXPORT_PALETTES[state.exportTheme];

  if (fullstackNudge) {
    fullstackNudge.hidden = !diag.vagueTitle;
  }

  renderScopeBoundary(state);

  if (specificityVerdictEl) {
    specificityVerdictEl.textContent = diag.verdictText;
    specificityVerdictEl.dataset.verdict = diag.verdict;
  }
  if (specificityMeterEl) {
    specificityMeterEl.value = diag.score;
    specificityMeterEl.textContent = `${diag.score}%`;
  }
  if (specificitySummaryEl) {
    specificitySummaryEl.textContent = diag.summary;
  }

  // Update standalone SVG & Mermaid outputs
  const standalone = renderStandaloneExportSvg(state, diag, palette);
  lastRenderedSvg = standalone.svg;
  lastRenderedMermaid = buildMermaidGraph(state, palette);

  // Sync the HTML-in-Canvas <article id="export-card" drawable> DOM subtree
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  if (exportCard) {
    exportCard.dataset.exportTheme = state.exportTheme;
  }
  if (cardTitleEl) cardTitleEl.textContent = state.title;
  if (cardMetaEl) cardMetaEl.textContent = `${state.org} · ${seniorLabel} · ${topoLabel}`;
  if (cardCountsEl) {
    cardCountsEl.textContent = `${diag.coreCount} Core · ${diag.workCount} Working · ${diag.expoCount} Exposure`;
  }
  if (cardChartEl) {
    const innerChart = renderInnerChartSvg(state, palette);
    cardChartEl.innerHTML = innerChart.svg;
  }

  // Match canvas aspect ratio to active layout
  if (graphCanvas) {
    graphCanvas.style.setProperty("--export-ratio", `${standalone.width} / ${standalone.height}`);
    if (supportsHtmlInCanvas) {
      graphCanvas.requestPaint();
    } else {
      paintFallbackCanvas();
    }
  }

  if (stackTableEl) {
    stackTableEl.innerHTML = renderAccessibleTable(state);
  }
  if (mermaidPreviewEl) {
    mermaidPreviewEl.textContent = lastRenderedMermaid;
  }
  if (graphCaption) {
    const engineNote = supportsHtmlInCanvas ? "HTML-in-Canvas" : "Canvas preview";
    graphCaption.textContent = `${engineNote} (${state.layout === "matrix" ? "Matrix" : "Radar"}, ${state.exportTheme} card) for ${state.title} — ${state.org}.`;
  }

  syncExportDialog(state);
}

// ==========================================================================
// Downloads & Clipboard Helpers (Direct Canvas Export — Zero Stored Links)
// ==========================================================================

function exportCanvasToPngBlob() {
  return new Promise((resolve, reject) => {
    // When HTML-in-Canvas is active, export directly from the live drawable canvas
    if (supportsHtmlInCanvas && graphCanvas && graphCanvas.width > 0 && graphCanvas.height > 0) {
      graphCanvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas toBlob returned null"));
      }, "image/png");
      return;
    }

    // Fallback: crisp 2x export from the neutral standalone SVG via offscreen canvas
    const blob = new Blob([lastRenderedSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const w = img.naturalWidth || 920;
      const h = img.naturalHeight || 700;
      const offscreen = document.createElement("canvas");
      offscreen.width = w * scale;
      offscreen.height = h * scale;
      const ctx = offscreen.getContext("2d");
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);

      offscreen.toBlob((pngBlob) => {
        if (pngBlob) resolve(pngBlob);
        else reject(new Error("Offscreen canvas toBlob returned null"));
      }, "image/png");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("SVG image decode failed"));
    };
    img.src = url;
  });
}

function downloadSvg() {
  const state = readState();
  const blob = new Blob([lastRenderedSvg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugify(state.title)}-stackgraph.svg`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  announce(`Downloaded neutral SVG graphic for ${state.title}.`);
}

async function downloadPng() {
  const state = readState();
  try {
    const pngBlob = await exportCanvasToPngBlob();
    const pngUrl = URL.createObjectURL(pngBlob);
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = `${slugify(state.title)}-stackgraph.png`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(pngUrl);
    announce(`Downloaded PNG image for ${state.title}.`);
  } catch {
    announce("Could not export PNG in this browser; please use Download SVG instead.");
  }
}

async function copyPngImage() {
  const state = readState();
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    announce("Direct PNG clipboard copy is not supported in this browser; use Download PNG instead.");
    return;
  }
  try {
    const pngBlob = await exportCanvasToPngBlob();
    await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
    announce(`Copied PNG image for ${state.title} to clipboard.`);
  } catch {
    announce("Could not copy PNG image to clipboard; use Download PNG instead.");
  }
}

function downloadMermaid() {
  const state = readState();
  const blob = new Blob([`${lastRenderedMermaid}\n`], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugify(state.title)}-stackgraph.mmd`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  announce(`Downloaded Mermaid graph (.mmd) for ${state.title}.`);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    announce(successMsg);
  } catch {
    announce("Clipboard access blocked. Open Export Code to copy manually.");
  }
}

// ==========================================================================
// Event Wiring (Form, HTMX v4 Lifecycle, Buttons)
// ==========================================================================

form?.addEventListener("input", renderAll);
form?.addEventListener("change", renderAll);

document.querySelectorAll('input[name="graph_layout"], input[name="export_theme"]').forEach((radio) => {
  radio.addEventListener("change", renderAll);
});

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.checkValidity()) {
    form.reportValidity();
    const firstInvalid = form.querySelector(":invalid");
    firstInvalid?.focus();
    return;
  }
  renderAll();
  const state = readState();
  announce(`Updated live canvas preview for ${state.title}.`);
});

layersContainer?.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-remove-layer]");
  if (!btn) return;
  const cards = layersContainer.querySelectorAll("[data-layer-card]");
  if (cards.length <= 3) {
    announce("Keep at least 3 stack layers to produce a meaningful graph.");
    return;
  }
  const card = btn.closest("[data-layer-card]");
  card?.remove();
  renderAll();
  announce("Removed stack layer.");
});

// HTMX v4 lifecycle hook: sync preset metadata & normalize new layer rows
document.body.addEventListener("htmx:after:swap", (event) => {
  const sourceEl = event.target;
  const swapTarget = event.detail?.ctx?.target || sourceEl;
  const presetMeta = document.getElementById("preset-meta");
  let loadedPreset = false;

  if (presetMeta?.dataset.presetSlug) {
    loadedPreset = true;
    const { presetSlug, presetTitle, presetOrg, presetDiscipline, presetSeniority, presetTopology } =
      presetMeta.dataset;

    const titleEl = document.getElementById("role-title");
    const orgEl = document.getElementById("role-org");
    const discEl = document.getElementById("role-discipline");
    const senEl = document.getElementById("role-seniority");
    const topoEl = document.getElementById("role-topology");

    if (titleEl && presetTitle) titleEl.value = presetTitle;
    if (orgEl && presetOrg) orgEl.value = presetOrg;
    if (discEl && presetDiscipline) discEl.value = presetDiscipline;
    if (senEl && presetSeniority) senEl.value = presetSeniority;
    if (topoEl && presetTopology) topoEl.value = presetTopology;

    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.preset === presetSlug));
    });

    delete presetMeta.dataset.presetSlug;
  }

  const touchedLayers =
    loadedPreset ||
    swapTarget === layersContainer ||
    layersContainer?.contains(swapTarget) ||
    sourceEl?.id === "add-layer-btn" ||
    Boolean(sourceEl?.closest?.("[data-preset]"));

  if (touchedLayers) {
    renderAll();
    if (!loadedPreset && sourceEl?.id === "add-layer-btn") {
      const lastCard = layersContainer.lastElementChild;
      lastCard?.querySelector('select[name="layer_domain"]')?.focus();
      announce("Added a new stack layer.");
    }
  }
});

// Export buttons
document.getElementById("download-svg-btn")?.addEventListener("click", downloadSvg);
document.getElementById("download-png-btn")?.addEventListener("click", downloadPng);
document.getElementById("copy-png-btn")?.addEventListener("click", copyPngImage);
document.getElementById("copy-mermaid-btn")?.addEventListener("click", () => {
  copyText(`\`\`\`mermaid\n${lastRenderedMermaid}\n\`\`\``, "Mermaid Markdown graph copied to clipboard.");
});
document.getElementById("copy-mermaid-fence-btn")?.addEventListener("click", () => {
  copyText(`\`\`\`mermaid\n${lastRenderedMermaid}\n\`\`\``, "Mermaid Markdown fence copied to clipboard.");
});
document.getElementById("download-mmd-btn")?.addEventListener("click", downloadMermaid);
document.getElementById("download-mmd-inline-btn")?.addEventListener("click", downloadMermaid);
document.getElementById("dialog-download-mmd-btn")?.addEventListener("click", downloadMermaid);
document.getElementById("dialog-download-png-btn")?.addEventListener("click", downloadPng);

document.getElementById("open-export-btn")?.addEventListener("click", () => {
  syncExportDialog(readState());
});

exportDialog?.addEventListener("click", (event) => {
  const copyBtn = event.target.closest("[data-copy-target]");
  if (!copyBtn) return;
  const field = document.getElementById(copyBtn.dataset.copyTarget);
  if (field) {
    copyText(field.value, `Copied ${field.labels?.[0]?.textContent || "content"} to clipboard.`);
  }
});

// Initial boot
renderAll();
