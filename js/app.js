/**
 * StackGraph — Visual Tech Stack Blueprint Generator
 * Copyright 2026 Niels Roozemond — Apache License 2.0
 */

// 1. Progressive Enhancement Fallbacks (Modern Web Guidance)
if (!("commandForElement" in HTMLButtonElement.prototype)) {
  import("https://esm.run/invokers-polyfill");
}

const supportsHtmlInCanvas =
  "content" in HTMLCanvasElement.prototype &&
  typeof CanvasRenderingContext2D !== "undefined" &&
  typeof CanvasRenderingContext2D.prototype.drawElementImage === "function";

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
  1: { label: "Exposure", full: "Exposure", desc: "Nice to have / reading literacy" },
  2: { label: "Working", full: "Working", desc: "Autonomous day-to-week usage" },
  3: { label: "Core / Daily", full: "Core / Daily", desc: "Primary craft & architecture ownership" },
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
  "ai-engineer": {
    owns: "applied LLM workflows, agent orchestration, evaluation harnesses, retrieval quality, and structured tool integrations",
    excludes: "pre-training foundation models from scratch, CUDA kernel engineering, or managing bare-metal GPU clusters",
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

// Original full brutalist StackGraph Blueprint palettes
const EXPORT_PALETTES = {
  light: {
    bg: "#f3efe6",
    surface: "#ffffff",
    surfaceMuted: "#e6e0d2",
    border: "#111111",
    grid: "#c7bfb0",
    ringOuter: "#111111",
    ringInner: "#c7bfb0",
    text: "#111111",
    muted: "#44423c",
    core: "#c82800",
    coreInk: "#ffffff",
    work: "#0044cc",
    workInk: "#ffffff",
    expo: "#44423c",
    warn: "#ffcf00",
    warnInk: "#111111",
    ok: "#0d6e3a",
    okInk: "#ffffff",
  },
  dark: {
    bg: "#0e1013",
    surface: "#171a20",
    surfaceMuted: "#232730",
    border: "#f2efe9",
    grid: "#353c4a",
    ringOuter: "#f2efe9",
    ringInner: "#353c4a",
    text: "#f2efe9",
    muted: "#b8b4aa",
    core: "#ff6a3d",
    coreInk: "#0e1013",
    work: "#4cc9ff",
    workInk: "#0e1013",
    expo: "#b8b4aa",
    warn: "#ffd833",
    warnInk: "#0e1013",
    ok: "#3be88a",
    okInk: "#0e1013",
  },
};

const VAGUE_TITLE_RE = /\b(full[\s-]?stack|rockstar|ninja|wizard|guru|10x|unicorn)\b/i;
const SANS_FONT = 'ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';
const MONO_FONT = 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace';

// DOM references
const form = document.getElementById("stack-form");
const layersContainer = document.getElementById("stack-layers");
const graphCanvas = document.getElementById("graph-canvas");
const graphCtx = graphCanvas?.getContext("2d");
const exportCard = document.getElementById("export-card");
const cardTitleEl = document.getElementById("card-title");
const cardMetaEl = document.getElementById("card-meta");
const cardChartEl = document.getElementById("card-chart");
const graphCaption = document.getElementById("graph-caption");
const stackTableEl = document.getElementById("stack-table");
const mermaidPreviewEl = document.getElementById("mermaid-preview");
const announcer = document.getElementById("live-announcer");
const fullstackNudge = document.getElementById("fullstack-nudge");
const roleScopeNote = document.getElementById("role-scope-note");
const updateGraphBtn = document.getElementById("update-graph-btn");
const graphPreviewSection = document.getElementById("graph-preview");
const exportDialog = document.getElementById("export-dialog");
const techPickerDialog = document.getElementById("tech-picker-dialog");
const techPickerTitleEl = document.getElementById("tech-picker-title");
const techPickerContextEl = document.getElementById("tech-picker-context");
const techPickerOptionsEl = document.getElementById("tech-picker-options");
const techPickerSummaryEl = document.getElementById("tech-picker-summary");
const techPickerClearBtn = document.getElementById("tech-picker-clear-btn");
const techDatalistsEl = document.getElementById("tech-datalists");
const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
const systemDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

let lastRenderedSvg = "";
let lastRenderedMermaid = "";
let stackOptionsCatalog = null;
let activeDatalistRole = "";
let activeTechPickerCard = null;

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

if (!("closedBy" in HTMLDialogElement.prototype)) {
  const isOutsideDialog = (event, dialog) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (event) => {
      pressedOutside = isOutsideDialog(event, dialog);
    });
    dialog.addEventListener("pointerup", (event) => {
      if (pressedOutside && isOutsideDialog(event, dialog)) {
        dialog.close();
      }
      pressedOutside = false;
    });
  });
}

// ==========================================================================
// HTML-in-Canvas Setup (content="drawable") & Regular 2D Canvas Fallback
// ==========================================================================

function createHatchPattern(ctx, color) {
  const tile = document.createElement("canvas");
  tile.width = 10;
  tile.height = 10;
  const tctx = tile.getContext("2d");
  if (!tctx) return null;
  tctx.strokeStyle = color;
  tctx.globalAlpha = 0.45;
  tctx.lineWidth = 2;
  tctx.beginPath();
  tctx.moveTo(-2, 8);
  tctx.lineTo(8, -2);
  tctx.moveTo(2, 12);
  tctx.lineTo(12, 2);
  tctx.stroke();
  return ctx.createPattern(tile, "repeat");
}

function drawFallbackCanvas2D(state, palette) {
  if (!graphCanvas || !graphCtx) return;

  const width = 920;
  const headerH = 84;
  const footerH = 44;
  const isMatrix = state.layout === "matrix";
  const rowHeight = 76;
  const chartH = isMatrix ? Math.max(360, 28 + state.layers.length * rowHeight) : 592;
  const totalH = headerH + chartH + footerH;

  // Use a fixed high-DPI backing buffer; CSS width:100% + height:auto scales cleanly on Android/mobile
  const scale = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));
  const pixelW = Math.round(width * scale);
  const pixelH = Math.round(totalH * scale);
  if (graphCanvas.width !== pixelW || graphCanvas.height !== pixelH) {
    graphCanvas.width = pixelW;
    graphCanvas.height = pixelH;
  }

  const ctx = graphCtx;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, totalH);

  // Outer drafting-paper / carbon canvas background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, totalH);

  // Architectural Title Block
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, width, headerH);

  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const safeTitle = state.title.length > 56 ? `${state.title.slice(0, 55)}…` : state.title;
  const metaLine = `${state.org} · ${seniorLabel} · ${topoLabel}`;
  const safeMeta = metaLine.length > 86 ? `${metaLine.slice(0, 85)}…` : metaLine;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = palette.text;
  ctx.font = `900 25px ${SANS_FONT}`;
  ctx.fillText(safeTitle.toUpperCase(), 28, 40);

  ctx.fillStyle = palette.muted;
  ctx.font = `600 12.5px ${MONO_FONT}`;
  ctx.fillText(safeMeta, 28, 65);

  // Header divider (3px)
  ctx.beginPath();
  ctx.moveTo(0, headerH);
  ctx.lineTo(width, headerH);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Chart area
  ctx.save();

  if (isMatrix) {
    const topOffset = headerH + 24;
    state.layers.forEach((layer, idx) => {
      const y = topOffset + idx * rowHeight;
      const boxH = rowHeight - 12;
      const techLines = wrapText(layer.tech, 46, 2);
      const depthMeta = DEPTH_LABELS[layer.depth];
      const segColor =
        layer.depth === 3 ? palette.core : layer.depth === 2 ? palette.work : palette.muted;

      ctx.fillStyle = palette.surface;
      ctx.fillRect(28, y, width - 56, boxH);
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(28, y, width - 56, boxH);

      ctx.fillStyle = segColor;
      ctx.fillRect(28, y, 8, boxH);

      ctx.textAlign = "left";
      ctx.fillStyle = palette.muted;
      ctx.font = `800 11px ${MONO_FONT}`;
      ctx.fillText(`LAYER ${String(layer.index).padStart(2, "0")}`, 48, y + 26);

      ctx.fillStyle = palette.text;
      ctx.font = `900 14.5px ${SANS_FONT}`;
      ctx.fillText(layer.domainLabel, 48, y + 47);

      ctx.beginPath();
      ctx.moveTo(266, y);
      ctx.lineTo(266, y + boxH);
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = palette.text;
      ctx.font = `600 13.5px ${SANS_FONT}`;
      const baseTechY = y + (techLines.length > 1 ? 27 : 37);
      techLines.forEach((line, li) => {
        ctx.fillText(line, 284, baseTechY + li * 17);
      });

      ctx.beginPath();
      ctx.moveTo(652, y);
      ctx.lineTo(652, y + boxH);
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      for (let lvl = 1; lvl <= 3; lvl++) {
        const sx = 668 + (lvl - 1) * 66;
        ctx.fillStyle = layer.depth >= lvl ? segColor : palette.surface;
        ctx.fillRect(sx, y + 18, 58, 28);
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, y + 18, 58, 28);
      }

      ctx.textAlign = "right";
      ctx.fillStyle = palette.text;
      ctx.font = `900 10.5px ${MONO_FONT}`;
      ctx.fillText(depthMeta.full.toUpperCase(), 860, y + 57);
    });
  } else {
    const cx = 460;
    const cy = 400;
    const maxR = 168;
    const rings = [
      { level: 1, r: maxR * 0.36, tag: "EXPO" },
      { level: 2, r: maxR * 0.68, tag: "WORK" },
      { level: 3, r: maxR * 1.0, tag: "CORE" },
    ];
    const layers = state.layers;
    const count = Math.max(layers.length, 3);
    const startAngle = -Math.PI / 2;

    const pointAt = (i, r) => {
      const angle = startAngle + (i * 2 * Math.PI) / count;
      return { angle, x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
    };

    // Drafting crosshair
    ctx.save();
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - maxR - 14, cy);
    ctx.lineTo(cx + maxR + 14, cy);
    ctx.moveTo(cx, cy - maxR - 14);
    ctx.lineTo(cx, cy + maxR + 14);
    ctx.stroke();
    ctx.restore();

    // Concentric polygon grid rings
    rings.forEach((ring) => {
      ctx.save();
      if (ring.level < 3) ctx.setLineDash([5, 4]);
      ctx.strokeStyle = ring.level === 3 ? palette.border : palette.grid;
      ctx.lineWidth = ring.level === 3 ? 2.5 : 1.5;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const p = pointAt(i, ring.r);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    });

    const dataPoints = layers.map((layer, i) => ({
      layer,
      ...pointAt(i, rings[layer.depth - 1].r),
      outer: pointAt(i, maxR),
    }));

    // Spokes
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1.5;
    dataPoints.forEach((pt) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pt.outer.x, pt.outer.y);
      ctx.stroke();
    });

    // Data polygon fill + hatch + bold stroke
    ctx.beginPath();
    dataPoints.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();

    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = palette.core;
    ctx.fill();
    ctx.restore();

    const hatch = createHatchPattern(ctx, palette.core);
    if (hatch) {
      ctx.fillStyle = hatch;
      ctx.fill();
    }

    ctx.strokeStyle = palette.core;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "miter";
    ctx.stroke();

    // Ring depth tags
    rings.forEach((ring) => {
      const rx = cx + 6;
      const ry = cy - ring.r - 9;
      ctx.fillStyle = palette.bg;
      ctx.fillRect(rx, ry, 40, 16);
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.strokeRect(rx, ry, 40, 16);
      ctx.textAlign = "left";
      ctx.fillStyle = palette.muted;
      ctx.font = `800 9.5px ${MONO_FONT}`;
      ctx.fillText(ring.tag, cx + 11, cy - ring.r + 3);
    });

    // Distinct shape vertex markers
    dataPoints.forEach((pt) => {
      if (pt.layer.depth === 3) {
        ctx.fillStyle = palette.core;
        ctx.fillRect(pt.x - 6.5, pt.y - 6.5, 13, 13);
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(pt.x - 6.5, pt.y - 6.5, 13, 13);
      } else if (pt.layer.depth === 2) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = palette.surface;
        ctx.fill();
        ctx.strokeStyle = palette.work;
        ctx.lineWidth = 3.2;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 7);
        ctx.lineTo(pt.x + 7, pt.y);
        ctx.lineTo(pt.x, pt.y + 7);
        ctx.lineTo(pt.x - 7, pt.y);
        ctx.closePath();
        ctx.fillStyle = palette.surfaceMuted;
        ctx.fill();
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    });

    // Center dot
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = palette.border;
    ctx.fill();

    // Perimeter callout labels
    dataPoints.forEach((pt) => {
      const cos = Math.cos(pt.angle);
      const sin = Math.sin(pt.angle);
      const labelDist = Math.abs(sin) > 0.85 ? maxR + 30 : maxR + 32;
      let lx = cx + cos * labelDist;
      let ly = cy + sin * labelDist;

      let align = "center";
      let offsetX = 0;
      if (cos > 0.22) {
        align = "left";
        offsetX = 6;
      } else if (cos < -0.22) {
        align = "right";
        offsetX = -6;
      }

      const techLines = wrapText(pt.layer.tech, align === "center" ? 34 : 26, 2);
      if (align === "center" && sin < -0.5) {
        ly = Math.max(112, cy - maxR - 28 - techLines.length * 14);
      } else if (align === "center" && sin > 0.5) {
        ly = Math.min(626, cy + maxR + 34);
      }
      lx = Math.max(24, Math.min(width - 24, lx + offsetX));

      ctx.beginPath();
      ctx.moveTo(pt.outer.x, pt.outer.y);
      ctx.lineTo(cx + cos * (maxR + 16), cy + sin * (maxR + 16));
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      const domainText = pt.layer.domainShort.toUpperCase();
      const depthTag = `[${pt.layer.depth === 3 ? "CORE" : pt.layer.depth === 2 ? "WORK" : "EXPO"}]`;
      const tagColor =
        pt.layer.depth === 3 ? palette.core : pt.layer.depth === 2 ? palette.work : palette.muted;

      ctx.font = `900 12px ${MONO_FONT}`;
      const domainW = ctx.measureText(`${domainText} `).width;
      const tagW = ctx.measureText(depthTag).width;
      const totalLabelW = domainW + tagW;

      let startX = lx;
      if (align === "center") startX = lx - totalLabelW / 2;
      else if (align === "right") startX = lx - totalLabelW;

      ctx.textAlign = "left";
      ctx.fillStyle = palette.text;
      ctx.fillText(`${domainText} `, startX, ly);
      ctx.fillStyle = tagColor;
      ctx.fillText(depthTag, startX + domainW, ly);

      ctx.textAlign = align;
      ctx.fillStyle = palette.muted;
      ctx.font = `600 11.5px ${SANS_FONT}`;
      techLines.forEach((line, idx) => {
        ctx.fillText(line, lx, ly + 16 + idx * 14);
      });
    });
  }

  ctx.restore();

  // Footer Stamp
  const fy = totalH - footerH;
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, fy, width, footerH);
  ctx.beginPath();
  ctx.moveTo(0, fy);
  ctx.lineTo(width, fy);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = palette.core;
  ctx.fillRect(28, fy + 16, 11, 11);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(28, fy + 16, 11, 11);

  ctx.textAlign = "left";
  ctx.fillStyle = palette.text;
  ctx.font = `800 11px ${MONO_FONT}`;
  ctx.fillText("CORE", 46, fy + 26);

  ctx.beginPath();
  ctx.arc(106, fy + 21.5, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = palette.surface;
  ctx.fill();
  ctx.strokeStyle = palette.work;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = palette.text;
  ctx.fillText("WORKING", 119, fy + 26);

  ctx.beginPath();
  ctx.moveTo(202, fy + 15);
  ctx.lineTo(208.5, fy + 21.5);
  ctx.lineTo(202, fy + 28);
  ctx.lineTo(195.5, fy + 21.5);
  ctx.closePath();
  ctx.fillStyle = palette.surfaceMuted;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = palette.text;
  ctx.fillText("EXPOSURE", 216, fy + 26);

  ctx.textAlign = "right";
  ctx.fillStyle = palette.muted;
  ctx.font = `700 10.5px ${MONO_FONT}`;
  ctx.fillText("dlnr.github.io/stackgraph/", width - 28, fy + 26);

  // Outer 3px brutalist frame
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, width - 3, totalH - 3);
}

if (graphCanvas && graphCtx) {
  if (supportsHtmlInCanvas && exportCard) {
    graphCanvas.onpaint = () => {
      if (typeof graphCtx.reset === "function") {
        graphCtx.reset();
      } else {
        graphCtx.setTransform(1, 0, 0, 1, 0, 0);
        graphCtx.clearRect(0, 0, graphCanvas.width, graphCanvas.height);
      }
      graphCtx.drawElementImage(exportCard, 0, 0);
    };

    // Scale HTML-in-Canvas grid to match device pixels (initialized once outside onpaint)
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
        graphCanvas.requestPaint();
      }
    });

    const supportsDevicePixelContentBox =
      typeof ResizeObserverEntry !== "undefined" &&
      "devicePixelContentBoxSize" in ResizeObserverEntry.prototype;
    const observerOptions = supportsDevicePixelContentBox
      ? { box: "device-pixel-content-box" }
      : {};
    canvasResizeObserver.observe(graphCanvas, observerOptions);
  } else {
    // Fallback for browsers without HTML-in-Canvas (e.g. Android mobile, iOS Safari, Firefox):
    // use a standard 2D <canvas> and reveal the explicit Update Graph button.
    graphCanvas.removeAttribute("content");
    if (updateGraphBtn) {
      updateGraphBtn.hidden = false;
    }
  }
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
// Role & Domain Stack Suggestions (loaded from ./data/stack-options.json)
// ==========================================================================

function getOptionsForRoleDomain(discipline, domain) {
  if (!stackOptionsCatalog) return [];
  const roleSpecific = stackOptionsCatalog.roles?.[discipline]?.[domain] || [];
  const domainGeneral = stackOptionsCatalog.domains?.[domain] || [];
  return [...new Set([...roleSpecific, ...domainGeneral])];
}

function splitTechTokens(text) {
  const tokens = [];
  let current = "";
  let parenDepth = 0;
  for (const ch of String(text || "")) {
    if (ch === "(") parenDepth += 1;
    else if (ch === ")" && parenDepth > 0) parenDepth -= 1;
    if (ch === "," && parenDepth === 0) {
      const trimmed = current.trim();
      if (trimmed) tokens.push(trimmed);
      current = "";
    } else {
      current += ch;
    }
  }
  const trailing = current.trim();
  if (trailing) tokens.push(trailing);
  return tokens;
}

function getPopularTechChoices(discipline, domain, currentValue) {
  const seen = new Map();
  const addToken = (raw) => {
    const clean = String(raw || "").trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) seen.set(key, clean);
  };

  getOptionsForRoleDomain(discipline, domain).forEach((bundle) => {
    splitTechTokens(bundle).forEach(addToken);
  });

  // Preserve any custom tools already typed in the input so the user can toggle them too
  splitTechTokens(currentValue).forEach(addToken);

  return [...seen.values()];
}

function updateTechPickerSummary() {
  if (!techPickerOptionsEl || !techPickerSummaryEl) return;
  const selected = [...techPickerOptionsEl.querySelectorAll('input[type="checkbox"]:checked')].map(
    (cb) => cb.value
  );
  const joined = selected.join(", ");
  const maxLen = Number(activeTechPickerCard?.querySelector('input[name="layer_tech"]')?.maxLength || 120);
  techPickerSummaryEl.textContent =
    selected.length > 0
      ? `${selected.length} selected · ${joined.length}/${maxLen} chars`
      : "No options selected";
  techPickerSummaryEl.dataset.overLimit = String(joined.length > maxLen);
}

function openTechPickerForCard(card) {
  if (!techPickerDialog || !techPickerOptionsEl || !card) return;
  activeTechPickerCard = card;

  const discipline = document.getElementById("role-discipline")?.value || "frontend-systems";
  const domain = card.querySelector('select[name="layer_domain"]')?.value || "languages";
  const domainLabel = DOMAIN_META[domain]?.label || domain;
  const layerLabel = card.querySelector("[data-layer-index]")?.textContent || "Layer";
  const techInput = card.querySelector('input[name="layer_tech"]');
  const currentValue = techInput?.value || "";
  const currentKeys = new Set(splitTechTokens(currentValue).map((t) => t.toLowerCase()));
  const choices = getPopularTechChoices(discipline, domain, currentValue);

  if (techPickerTitleEl) {
    techPickerTitleEl.textContent = `${layerLabel}: ${domainLabel}`;
  }
  if (techPickerContextEl) {
    techPickerContextEl.textContent =
      "Check the popular tools and technologies to include in this layer, then apply.";
  }

  const fragment = document.createDocumentFragment();
  choices.forEach((item, idx) => {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "popular_tech";
    checkbox.value = item;
    checkbox.checked = currentKeys.has(item.toLowerCase());
    if (idx === 0) checkbox.autofocus = true;

    const span = document.createElement("span");
    span.textContent = item;

    label.append(checkbox, span);
    fragment.append(label);
  });

  techPickerOptionsEl.replaceChildren(fragment);
  updateTechPickerSummary();
}

function syncTechDatalists(discipline) {
  if (!techDatalistsEl || !stackOptionsCatalog) return;
  if (activeDatalistRole === discipline) return;
  activeDatalistRole = discipline;

  const fragment = document.createDocumentFragment();
  const allOptions = new Set();

  Object.keys(DOMAIN_META).forEach((domain) => {
    const dl = document.createElement("datalist");
    dl.id = `tech-suggestions-${domain}`;
    const options = getOptionsForRoleDomain(discipline, domain);
    options.forEach((value) => {
      const opt = document.createElement("option");
      opt.value = value;
      dl.append(opt);
      allOptions.add(value);
    });
    fragment.append(dl);
  });

  const fallbackDl = document.createElement("datalist");
  fallbackDl.id = "tech-suggestions";
  allOptions.forEach((value) => {
    const opt = document.createElement("option");
    opt.value = value;
    fallbackDl.append(opt);
  });
  fragment.append(fallbackDl);

  techDatalistsEl.replaceChildren(fragment);
}

async function loadStackOptions() {
  try {
    const res = await fetch("./data/stack-options.json");
    if (!res.ok) return;
    stackOptionsCatalog = await res.json();
    activeDatalistRole = "";
    renderAll();
  } catch {
    // Graceful no-op if static catalog cannot be fetched
  }
}

// ==========================================================================
// Layer Card Normalization & State Extraction
// ==========================================================================

function normalizeLayerCards(discipline) {
  const activeRole = discipline || document.getElementById("role-discipline")?.value || "frontend-systems";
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
    const domainField = domainSelect?.closest(".field");
    const domainLabel = domainField?.querySelector("label");
    const domain = domainSelect?.value || "languages";
    const domainMetaLabel = DOMAIN_META[domain]?.label || domain;
    if (domainSelect) {
      const id = `layer-domain-${num}`;
      domainSelect.id = id;
      if (domainLabel) domainLabel.setAttribute("for", id);
    }

    const techInput = card.querySelector('input[name="layer_tech"]');
    const techField = techInput?.closest(".field");
    const techLabel = techField?.querySelector("label");
    if (techInput) {
      const id = `layer-tech-${num}`;
      techInput.id = id;
      if (techLabel) techLabel.setAttribute("for", id);

      if (stackOptionsCatalog) {
        techInput.setAttribute("list", `tech-suggestions-${domain}`);
        const topOption = getOptionsForRoleDomain(activeRole, domain)[0];
        if (topOption) {
          techInput.placeholder = `e.g. ${topOption}`;
        }
      }

      if (techField && techPickerDialog) {
        let pickerBtn = card.querySelector("[data-open-tech-picker]");
        if (!pickerBtn) {
          pickerBtn = document.createElement("button");
          pickerBtn.type = "button";
          pickerBtn.setAttribute("commandfor", "tech-picker-dialog");
          pickerBtn.setAttribute("command", "show-modal");
          pickerBtn.setAttribute("data-open-tech-picker", "");
          pickerBtn.textContent = "Pick Popular Stack";
        }
        if (pickerBtn.parentElement !== techField) {
          techField.append(pickerBtn);
        }
        pickerBtn.setAttribute(
          "aria-label",
          `Select popular tech stack for Layer ${padded} (${domainMetaLabel})`
        );
      }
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
// Original Full Brutalist StackGraph Blueprint SVG Renderers (Radar & Matrix)
// ==========================================================================

function buildRadarPlotInner(state, palette, width, height, patternPrefix = "sg") {
  const cx = width / 2;
  const cy = height / 2 + 16;
  const maxR = Math.min(width, height) * 0.29;
  const rings = [
    { level: 1, r: maxR * 0.36, tag: "EXPO" },
    { level: 2, r: maxR * 0.68, tag: "WORK" },
    { level: 3, r: maxR * 1.0, tag: "CORE" },
  ];

  const layers = state.layers;
  const count = Math.max(layers.length, 3);
  const startAngle = -Math.PI / 2;
  const hatchId = `${patternPrefix}-hatch`;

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
      const strokeW = ring.level === 3 ? 2.5 : 1.5;
      const dash = ring.level === 3 ? "" : ' stroke-dasharray="5 4"';
      return `<polygon points="${pts}" fill="none" stroke="${ring.level === 3 ? palette.border : palette.grid}" stroke-width="${strokeW}"${dash}/>`;
    })
    .join("\n");

  const dataPoints = layers.map((layer, i) => {
    const r = rings[layer.depth - 1].r;
    return { layer, ...pointAt(i, r), outer: pointAt(i, maxR) };
  });

  const spokeMarkup = dataPoints
    .map(
      (pt) =>
        `<line x1="${cx}" y1="${cy}" x2="${pt.outer.x.toFixed(1)}" y2="${pt.outer.y.toFixed(1)}" stroke="${palette.grid}" stroke-width="1.5"/>`
    )
    .join("\n");

  const dataPolyPts = dataPoints.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");

  const markerMarkup = dataPoints
    .map((pt) => {
      const x = pt.x.toFixed(1);
      const y = pt.y.toFixed(1);
      if (pt.layer.depth === 3) {
        return `<rect x="${(pt.x - 6.5).toFixed(1)}" y="${(pt.y - 6.5).toFixed(1)}" width="13" height="13" fill="${palette.core}" stroke="${palette.border}" stroke-width="2.5"/>`;
      }
      if (pt.layer.depth === 2) {
        return `<circle cx="${x}" cy="${y}" r="6.5" fill="${palette.surface}" stroke="${palette.work}" stroke-width="3.2"/>`;
      }
      return `<polygon points="${x},${(pt.y - 7).toFixed(1)} ${(pt.x + 7).toFixed(1)},${y} ${x},${(pt.y + 7).toFixed(1)} ${(pt.x - 7).toFixed(1)},${y}" fill="${palette.surfaceMuted}" stroke="${palette.border}" stroke-width="2.2"/>`;
    })
    .join("\n");

  const calloutMarkup = dataPoints
    .map((pt) => {
      const cos = Math.cos(pt.angle);
      const sin = Math.sin(pt.angle);
      const labelDist = Math.abs(sin) > 0.85 ? maxR + 30 : maxR + 32;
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

      const techLines = wrapText(pt.layer.tech, anchor === "middle" ? 34 : 26, 2);
      if (anchor === "middle" && sin < -0.5) {
        ly = Math.max(26, cy - maxR - 28 - techLines.length * 14);
      } else if (anchor === "middle" && sin > 0.5) {
        ly = Math.min(height - 34, cy + maxR + 34);
      }

      lx = Math.max(24, Math.min(width - 24, lx + offsetX));
      const depthShort = pt.layer.depth === 3 ? "CORE" : pt.layer.depth === 2 ? "WORK" : "EXPO";
      const tagColor =
        pt.layer.depth === 3 ? palette.core : pt.layer.depth === 2 ? palette.work : palette.muted;

      const techTspans = techLines
        .map(
          (line, idx) =>
            `<tspan x="${lx.toFixed(1)}" dy="${idx === 0 ? 16 : 14}">${escapeXml(line)}</tspan>`
        )
        .join("");

      return `
        <g>
          <line x1="${pt.outer.x.toFixed(1)}" y1="${pt.outer.y.toFixed(1)}" x2="${(cx + cos * (maxR + 16)).toFixed(1)}" y2="${(cy + sin * (maxR + 16)).toFixed(1)}" stroke="${palette.border}" stroke-width="2"/>
          <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family='${MONO_FONT}' font-size="12" font-weight="900" fill="${palette.text}">
            ${escapeXml(pt.layer.domainShort.toUpperCase())} <tspan fill="${tagColor}">[${depthShort}]</tspan>
          </text>
          <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family='${SANS_FONT}' font-size="11.5" font-weight="600" fill="${palette.muted}">
            ${techTspans}
          </text>
        </g>
      `;
    })
    .join("\n");

  const ringTags = rings
    .map(
      (ring) =>
        `<rect x="${cx + 6}" y="${(cy - ring.r - 9).toFixed(1)}" width="40" height="16" fill="${palette.bg}" stroke="${palette.grid}" stroke-width="1"/>
         <text x="${cx + 11}" y="${(cy - ring.r + 3).toFixed(1)}" font-family='${MONO_FONT}' font-size="9.5" font-weight="800" fill="${palette.muted}">${ring.tag}</text>`
    )
    .join("\n");

  return `
    <defs>
      <pattern id="${hatchId}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="10" stroke="${palette.core}" stroke-width="2" stroke-opacity="0.45"/>
      </pattern>
    </defs>
    <line x1="${cx - maxR - 14}" y1="${cy}" x2="${cx + maxR + 14}" y2="${cy}" stroke="${palette.grid}" stroke-width="1" stroke-dasharray="3 4"/>
    <line x1="${cx}" y1="${cy - maxR - 14}" x2="${cx}" y2="${cy + maxR + 14}" stroke="${palette.grid}" stroke-width="1" stroke-dasharray="3 4"/>
    ${ringMarkup}
    ${spokeMarkup}
    <polygon points="${dataPolyPts}" fill="${palette.core}" fill-opacity="0.16" stroke="none"/>
    <polygon points="${dataPolyPts}" fill="url(#${hatchId})" stroke="${palette.core}" stroke-width="3.5" stroke-linejoin="miter"/>
    ${ringTags}
    ${markerMarkup}
    <circle cx="${cx}" cy="${cy}" r="3.5" fill="${palette.border}"/>
    ${calloutMarkup}
  `;
}

function buildMatrixPlotInner(state, palette, width) {
  const rowHeight = 76;
  const padX = 28;
  const padY = 24;
  const height = Math.max(360, padY + state.layers.length * rowHeight + 16);

  const rowsMarkup = state.layers
    .map((layer, idx) => {
      const y = padY + idx * rowHeight;
      const techLines = wrapText(layer.tech, 46, 2);
      const depthMeta = DEPTH_LABELS[layer.depth];
      const segColor =
        layer.depth === 3 ? palette.core : layer.depth === 2 ? palette.work : palette.muted;

      const segments = [1, 2, 3]
        .map((lvl) => {
          const sx = 668 + (lvl - 1) * 66;
          const active = layer.depth >= lvl;
          return `<rect x="${sx}" y="${y + 18}" width="58" height="28" fill="${active ? segColor : palette.surface}" stroke="${palette.border}" stroke-width="2"/>`;
        })
        .join("");

      const techTspans = techLines
        .map((line, li) => `<tspan x="284" dy="${li === 0 ? 0 : 17}">${escapeXml(line)}</tspan>`)
        .join("");

      return `
        <g>
          <rect x="${padX}" y="${y}" width="${width - padX * 2}" height="${rowHeight - 12}" fill="${palette.surface}" stroke="${palette.border}" stroke-width="2.5"/>
          <rect x="${padX}" y="${y}" width="8" height="${rowHeight - 12}" fill="${segColor}"/>
          <text x="48" y="${y + 26}" font-family='${MONO_FONT}' font-size="11" font-weight="800" fill="${palette.muted}">LAYER ${String(layer.index).padStart(2, "0")}</text>
          <text x="48" y="${y + 47}" font-family='${SANS_FONT}' font-size="14.5" font-weight="900" fill="${palette.text}">${escapeXml(layer.domainLabel)}</text>

          <line x1="266" y1="${y}" x2="266" y2="${y + rowHeight - 12}" stroke="${palette.border}" stroke-width="2"/>
          <text x="284" y="${y + (techLines.length > 1 ? 27 : 37)}" font-family='${SANS_FONT}' font-size="13.5" font-weight="600" fill="${palette.text}">
            ${techTspans}
          </text>

          <line x1="652" y1="${y}" x2="652" y2="${y + rowHeight - 12}" stroke="${palette.border}" stroke-width="2"/>
          ${segments}
          <text x="860" y="${y + 57}" text-anchor="end" font-family='${MONO_FONT}' font-size="10.5" font-weight="900" fill="${palette.text}">${escapeXml(depthMeta.full.toUpperCase())}</text>
        </g>
      `;
    })
    .join("\n");

  return { inner: rowsMarkup, height };
}

function renderInnerChartSvg(state, palette) {
  const width = 920;
  if (state.layout === "matrix") {
    const { inner, height } = buildMatrixPlotInner(state, palette, width);
    return {
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">${inner}</svg>`,
      chartHeight: height,
    };
  }
  const height = 592;
  const inner = buildRadarPlotInner(state, palette, width, height, "sg-live");
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">${inner}</svg>`,
    chartHeight: height,
  };
}

function renderStandaloneExportSvg(state, palette) {
  const width = 920;
  const headerH = 84;
  const footerH = 44;
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const safeTitle = state.title.length > 56 ? `${state.title.slice(0, 55)}…` : state.title;
  const metaLine = `${state.org} · ${seniorLabel} · ${topoLabel}`;
  const safeMeta = metaLine.length > 86 ? `${metaLine.slice(0, 85)}…` : metaLine;

  let chartMarkup = "";
  let chartH = 592;
  if (state.layout === "matrix") {
    const built = buildMatrixPlotInner(state, palette, width);
    chartMarkup = built.inner;
    chartH = built.height;
  } else {
    chartH = 592;
    chartMarkup = buildRadarPlotInner(state, palette, width, chartH, "sg-exp");
  }

  const totalH = headerH + chartH + footerH;
  const svgTitle = `StackGraph Blueprint for ${state.title}`;
  const svgDesc = `${state.title} at ${state.org}: ${state.layers
    .map((l) => `${l.domainLabel} (${DEPTH_LABELS[l.depth].label}): ${l.tech}`)
    .join("; ")}.`;

  return {
    width,
    height: totalH,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${totalH}" viewBox="0 0 ${width} ${totalH}" role="img" aria-labelledby="sg-svg-title sg-svg-desc">
  <title id="sg-svg-title">${escapeXml(svgTitle)}</title>
  <desc id="sg-svg-desc">${escapeXml(svgDesc)}</desc>

  <!-- Canvas Background -->
  <rect x="0" y="0" width="${width}" height="${totalH}" fill="${palette.bg}"/>

  <!-- Architectural Title Block -->
  <rect x="0" y="0" width="${width}" height="${headerH}" fill="${palette.surface}"/>
  <line x1="0" y1="${headerH}" x2="${width}" y2="${headerH}" stroke="${palette.border}" stroke-width="3"/>
  <text x="28" y="40" font-family='${SANS_FONT}' font-size="25" font-weight="900" fill="${palette.text}">${escapeXml(safeTitle.toUpperCase())}</text>
  <text x="28" y="65" font-family='${MONO_FONT}' font-size="12.5" font-weight="600" fill="${palette.muted}">${escapeXml(safeMeta)}</text>

  <!-- Chart Plot -->
  <g transform="translate(0, ${headerH})">
    ${chartMarkup}
  </g>

  <!-- Footer Stamp -->
  <g transform="translate(0, ${totalH - footerH})">
    <rect x="0" y="0" width="${width}" height="${footerH}" fill="${palette.surface}"/>
    <line x1="0" y1="0" x2="${width}" y2="0" stroke="${palette.border}" stroke-width="3"/>

    <rect x="28" y="16" width="11" height="11" fill="${palette.core}" stroke="${palette.border}" stroke-width="2"/>
    <text x="46" y="26" font-family='${MONO_FONT}' font-size="11" font-weight="800" fill="${palette.text}">CORE</text>

    <circle cx="106" cy="21.5" r="5.5" fill="${palette.surface}" stroke="${palette.work}" stroke-width="3"/>
    <text x="119" y="26" font-family='${MONO_FONT}' font-size="11" font-weight="800" fill="${palette.text}">WORKING</text>

    <polygon points="202,15 208.5,21.5 202,28 195.5,21.5" fill="${palette.surfaceMuted}" stroke="${palette.border}" stroke-width="2"/>
    <text x="216" y="26" font-family='${MONO_FONT}' font-size="11" font-weight="800" fill="${palette.text}">EXPOSURE</text>

    <text x="${width - 28}" y="26" text-anchor="end" font-family='${MONO_FONT}' font-size="10.5" font-weight="700" fill="${palette.muted}">dlnr.github.io/stackgraph/</text>
  </g>

  <rect x="1.5" y="1.5" width="${width - 3}" height="${totalH - 3}" fill="none" stroke="${palette.border}" stroke-width="3"/>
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
    .replaceAll("[", "(")
    .replaceAll("]", ")")
    .replaceAll("{", "(")
    .replaceAll("}", ")")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const MERMAID_DOMAIN_SHORT = {
  languages: "Languages",
  frontend: "Frontend",
  apis: "APIs",
  data: "Data",
  cloud: "Cloud",
  delivery: "CI/CD",
  quality: "Quality",
  security: "Security",
  mobile: "Mobile",
  ai: "AI & ML",
};

function extractLeadTech(techText, maxLen = 16) {
  const first = String(techText || "")
    .split(/[,/|]+/)[0]
    ?.trim();
  if (!first || /^unspecified/i.test(first)) return "";
  return first.length > maxLen ? `${first.slice(0, maxLen - 1).trimEnd()}…` : first;
}

function buildMermaidGraph(state, palette) {
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const headerRaw = state.org ? `${state.title} · ${state.org}` : state.title;
  const shortTitle =
    headerRaw.length > 56 ? `${headerRaw.slice(0, 55).trimEnd()}…` : headerRaw;
  const titleText = sanitizeMermaidLabel(shortTitle);
  const curveTitle = sanitizeMermaidLabel(
    `${seniorLabel} · ${topoLabel} · 1=Exposure 2=Working 3=Core`
  );

  const lines = [
    `---`,
    `title: "${titleText}"`,
    `config:`,
    `  theme: base`,
    `  themeVariables:`,
    `    background: "${palette.bg}"`,
    `    primaryTextColor: "${palette.text}"`,
    `    textColor: "${palette.text}"`,
    `    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"`,
    `    cScale0: "${palette.core}"`,
    `    cScalePeer0: "${palette.core}"`,
    `    radar:`,
    `      axisColor: "${palette.border}"`,
    `      axisStrokeWidth: 2`,
    `      axisLabelFontSize: 11`,
    `      curveOpacity: 0.25`,
    `      curveStrokeWidth: 3.5`,
    `      graticuleColor: "${palette.grid}"`,
    `      graticuleStrokeWidth: 1.5`,
    `      graticuleOpacity: 0.85`,
    `      legendBoxSize: 12`,
    `      legendFontSize: 11`,
    `  radar:`,
    `    width: 780`,
    `    height: 580`,
    `    marginTop: 65`,
    `    marginRight: 130`,
    `    marginBottom: 65`,
    `    marginLeft: 130`,
    `    axisScaleFactor: 0.86`,
    `    axisLabelFactor: 1.12`,
    `---`,
    `radar-beta`,
  ];

  const domainCounts = {};
  const depthValues = [];

  state.layers.forEach((layer) => {
    const id = `l${layer.index}`;
    const base = MERMAID_DOMAIN_SHORT[layer.domain] || layer.domainShort;
    domainCounts[base] = (domainCounts[base] || 0) + 1;
    const domainPart = domainCounts[base] > 1 ? `${base} ${domainCounts[base]}` : base;
    const leadTech = extractLeadTech(layer.tech, 16);
    const label = sanitizeMermaidLabel(leadTech ? `${domainPart}: ${leadTech}` : domainPart);
    depthValues.push(layer.depth);
    lines.push(`  axis ${id}["${label}"]`);
  });

  lines.push(`  curve stack["${curveTitle}"]{${depthValues.join(", ")}}`);
  lines.push(`  graticule polygon`);
  lines.push(`  max 3`);
  lines.push(`  min 0`);
  lines.push(`  ticks 3`);
  lines.push(`  showLegend true`);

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
  const currentDiscipline = document.getElementById("role-discipline")?.value || "frontend-systems";
  syncTechDatalists(currentDiscipline);
  normalizeLayerCards(currentDiscipline);
  const state = readState();
  const palette = EXPORT_PALETTES[state.exportTheme];

  if (fullstackNudge) {
    fullstackNudge.hidden = !VAGUE_TITLE_RE.test(state.title);
  }

  renderScopeBoundary(state);

  // Update standalone SVG & Mermaid outputs
  const standalone = renderStandaloneExportSvg(state, palette);
  lastRenderedSvg = standalone.svg;
  lastRenderedMermaid = buildMermaidGraph(state, palette);

  // Sync the HTML-in-Canvas <article id="export-card" drawable> DOM subtree
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  if (exportCard) {
    exportCard.dataset.exportTheme = state.exportTheme;
  }
  if (cardTitleEl) cardTitleEl.textContent = state.title.toUpperCase();
  if (cardMetaEl) cardMetaEl.textContent = `${state.org} · ${seniorLabel} · ${topoLabel}`;
  if (cardChartEl) {
    const innerChart = renderInnerChartSvg(state, palette);
    cardChartEl.innerHTML = innerChart.svg;
  }

  // Paint live canvas: HTML-in-Canvas where supported, native 2D Canvas fallback otherwise
  if (graphCanvas) {
    if (supportsHtmlInCanvas) {
      graphCanvas.style.setProperty("--export-ratio", `${standalone.width} / ${standalone.height}`);
      graphCanvas.requestPaint();
    } else {
      drawFallbackCanvas2D(state, palette);
    }
  }

  if (stackTableEl) {
    stackTableEl.innerHTML = renderAccessibleTable(state);
  }
  if (mermaidPreviewEl) {
    mermaidPreviewEl.textContent = lastRenderedMermaid;
  }
  if (graphCaption) {
    graphCaption.textContent = `${state.layout === "matrix" ? "Matrix" : "Radar"} preview (${state.exportTheme} card) for ${state.title} — ${state.org}.`;
  }

  syncExportDialog(state);
}

// ==========================================================================
// Downloads & Clipboard Helpers (Direct Canvas Export — Zero Stored Links)
// ==========================================================================

function exportCanvasToPngBlob() {
  return new Promise((resolve, reject) => {
    // Export directly from the live canvas (works for both HTML-in-Canvas and 2D Canvas fallback)
    if (graphCanvas && graphCanvas.width > 0 && graphCanvas.height > 0) {
      graphCanvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas toBlob returned null"));
      }, "image/png");
      return;
    }
    reject(new Error("Canvas is not ready"));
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
  const pickerBtn = event.target.closest("[data-open-tech-picker]");
  if (pickerBtn) {
    const card = pickerBtn.closest("[data-layer-card]");
    openTechPickerForCard(card);
    return;
  }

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

techPickerOptionsEl?.addEventListener("change", updateTechPickerSummary);

techPickerClearBtn?.addEventListener("click", () => {
  techPickerOptionsEl?.querySelectorAll('input[type="checkbox"]:checked').forEach((cb) => {
    cb.checked = false;
  });
  updateTechPickerSummary();
});

techPickerDialog?.addEventListener("close", () => {
  const action = techPickerDialog.returnValue;
  techPickerDialog.returnValue = "";

  if (action === "apply" && activeTechPickerCard) {
    const techInput = activeTechPickerCard.querySelector('input[name="layer_tech"]');
    const selected = [
      ...(techPickerOptionsEl?.querySelectorAll('input[type="checkbox"]:checked') || []),
    ].map((cb) => cb.value);

    if (techInput) {
      const maxLen = Number(techInput.maxLength || 120);
      let nextVal = "";
      for (const item of selected) {
        const candidate = nextVal ? `${nextVal}, ${item}` : item;
        if (candidate.length <= maxLen) nextVal = candidate;
        else if (!nextVal) nextVal = item.slice(0, maxLen);
      }
      techInput.value = nextVal;
      renderAll();
      const layerLabel = activeTechPickerCard.querySelector("[data-layer-index]")?.textContent || "Layer";
      announce(
        selected.length > 0
          ? `Updated ${layerLabel} stack with ${selected.length} selected options.`
          : `Cleared ${layerLabel} stack selection.`
      );
    }
  }
  activeTechPickerCard = null;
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

// Fallback Update Graph button (shown when HTML-in-Canvas is not supported)
updateGraphBtn?.addEventListener("click", () => {
  if (form && !form.checkValidity()) {
    form.reportValidity();
    form.querySelector(":invalid")?.focus();
    return;
  }
  renderAll();
  graphPreviewSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  announce(`Updated graph preview for ${readState().title}.`);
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
loadStackOptions();
