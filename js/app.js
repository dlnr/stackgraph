/**
 * StackGraph — Visual Tech Stack Blueprint Generator
 * Copyright 2026 Niels Roozemond — Apache License 2.0
 */

// 1. Progressive Enhancement Fallbacks (Modern Web Guidance)
if (!("commandForElement" in HTMLButtonElement.prototype)) {
  import("https://esm.run/invokers-polyfill");
}

const DOMAIN_META = {
  languages: { label: "Languages & Runtime", short: "LANGUAGES" },
  frontend: { label: "UI & Frontend Systems", short: "UI & FRONTEND" },
  apis: { label: "APIs & Architecture", short: "APIS & ARCH" },
  data: { label: "Data & Persistence", short: "DATA & STORAGE" },
  cloud: { label: "Cloud & Infrastructure", short: "CLOUD & INFRA" },
  delivery: { label: "CI/CD & Delivery", short: "CI/CD & DELIVERY" },
  quality: { label: "Observability & Quality", short: "QUALITY & OBS" },
  security: { label: "Security & Identity", short: "SECURITY & IAM" },
  mobile: { label: "Mobile & Client Edge", short: "MOBILE & EDGE" },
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
  1: { label: "01 Exposure", short: "EXPO", desc: "Nice to have / reading literacy" },
  2: { label: "02 Working", short: "WORK", desc: "Autonomous day-to-week usage" },
  3: { label: "03 Core / Daily", short: "CORE", desc: "Primary craft & architecture ownership" },
};

const PALETTES = {
  light: {
    canvas: "#f3efe6",
    surface: "#ffffff",
    surfaceMuted: "#e6e0d2",
    ink: "#111111",
    inkMuted: "#44423c",
    accent: "#c82800",
    accentInk: "#ffffff",
    secondary: "#0044cc",
    secondaryInk: "#ffffff",
    warn: "#ffcf00",
    warnInk: "#111111",
    ok: "#0d6e3a",
    okInk: "#ffffff",
    grid: "#c7bfb0",
  },
  dark: {
    canvas: "#0e1013",
    surface: "#171a20",
    surfaceMuted: "#232730",
    ink: "#f2efe9",
    inkMuted: "#b8b4aa",
    accent: "#ff6a3d",
    accentInk: "#0e1013",
    secondary: "#4cc9ff",
    secondaryInk: "#0e1013",
    warn: "#ffd833",
    warnInk: "#0e1013",
    ok: "#3be88a",
    okInk: "#0e1013",
    grid: "#353c4a",
  },
};

const VAGUE_TITLE_RE = /\b(full[\s-]?stack|rockstar|ninja|wizard|guru|10x|unicorn)\b/i;

// DOM references
const form = document.getElementById("stack-form");
const layersContainer = document.getElementById("stack-layers");
const graphStage = document.getElementById("graph-stage");
const graphCaption = document.getElementById("graph-caption");
const stackTableEl = document.getElementById("stack-table");
const mermaidPreviewEl = document.getElementById("mermaid-preview");
const announcer = document.getElementById("live-announcer");
const fullstackNudge = document.getElementById("fullstack-nudge");
const specificityVerdictEl = document.getElementById("specificity-verdict");
const specificityMeterEl = document.getElementById("specificity-meter");
const specificitySummaryEl = document.getElementById("specificity-summary");
const exportDialog = document.getElementById("export-dialog");
const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
const systemDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

let lastRenderedSvg = "";
let lastRenderedMermaid = "";

// ==========================================================================
// Theme Management (dark-mode-toggle two-state pattern)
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

  renderAll();
  announce(`Switched to ${target} theme.`);
}

// Keep in sync with OS changes (never clear stored override!) and other tabs
systemDarkQuery.addEventListener("change", () => {
  renderAll();
});

window.addEventListener("storage", (event) => {
  if (event.key === "color-scheme") {
    applySchemeMeta(getStoredScheme());
    renderAll();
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
  // Truncate final line cleanly if overflow remains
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

function morphTarget(target, htmlContent) {
  if (!target) return;
  target.innerHTML = htmlContent;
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

function readState() {
  const title = document.getElementById("role-title")?.value.trim() || "Untitled Engineering Role";
  const org = document.getElementById("role-org")?.value.trim() || "Engineering Team";
  const discipline = document.getElementById("role-discipline")?.value || "frontend-systems";
  const seniority = document.getElementById("role-seniority")?.value || "senior";
  const topology = document.getElementById("role-topology")?.value || "platform";
  const layout = getSelectedLayout();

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
      domainShort: DOMAIN_META[domain]?.short || domain.toUpperCase(),
      tech,
      depth: Math.min(3, Math.max(1, depth)),
    };
  });

  return { title, org, discipline, seniority, topology, layout, layers };
}

// ==========================================================================
// Role Specificity Diagnostic (Anti-"Fullstack" Realism Meter)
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

  if (vagueTitle) {
    score -= 42;
  }
  if (coreCount >= 5) {
    score -= (coreCount - 3) * 18;
  } else if (coreCount === 4) {
    score -= 18;
  } else if (coreCount === 0) {
    score -= 35;
  }
  if (state.layers.length > 8) {
    score -= (state.layers.length - 8) * 8;
  }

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
// Brutalist SVG Blueprint Renderers (Radar & Matrix)
// ==========================================================================

function renderTitleBlock(state, diag, palette, width) {
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const badgeBg =
    diag.verdict === "unicorn"
      ? palette.accent
      : diag.verdict === "broad"
        ? palette.warn
        : palette.ok;
  const badgeInk =
    diag.verdict === "unicorn"
      ? palette.accentInk
      : diag.verdict === "broad"
        ? palette.warnInk
        : palette.okInk;

  const safeTitle = state.title.length > 44 ? `${state.title.slice(0, 43)}…` : state.title;
  const metaLine = `${state.org} · ${seniorLabel} · ${topoLabel}`;
  const safeMeta = metaLine.length > 68 ? `${metaLine.slice(0, 67)}…` : metaLine;

  return `
    <!-- Architectural Title Block -->
    <rect x="0" y="0" width="${width}" height="104" fill="${palette.surface}"/>
    <line x1="0" y1="104" x2="${width}" y2="104" stroke="${palette.ink}" stroke-width="3"/>
    <text x="28" y="30" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="800" letter-spacing="1.5" fill="${palette.accent}">STACKGRAPH BLUEPRINT // SPECIFIC ROLE SPEC</text>
    <text x="28" y="62" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="25" font-weight="900" fill="${palette.ink}">${escapeXml(safeTitle.toUpperCase())}</text>
    <text x="28" y="86" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12.5" font-weight="600" fill="${palette.inkMuted}">${escapeXml(safeMeta)}</text>

    <!-- Specificity Stamp -->
    <g transform="translate(${width - 214}, 20)">
      <rect x="4" y="4" width="186" height="64" fill="${palette.ink}"/>
      <rect x="0" y="0" width="186" height="64" fill="${badgeBg}" stroke="${palette.ink}" stroke-width="2.5"/>
      <text x="12" y="22" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" font-weight="800" letter-spacing="1" fill="${badgeInk}">SPECIFICITY ${diag.score}/100</text>
      <text x="12" y="47" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" font-weight="900" fill="${badgeInk}">${escapeXml(diag.verdictText.toUpperCase())}</text>
    </g>
  `;
}

function renderFooterStamp(palette, width, height) {
  const y = height - 44;
  return `
    <g transform="translate(0, ${y})">
      <rect x="0" y="0" width="${width}" height="44" fill="${palette.surface}"/>
      <line x1="0" y1="0" x2="${width}" y2="0" stroke="${palette.ink}" stroke-width="3"/>

      <!-- Shape Legend (non-color cues) -->
      <rect x="28" y="16" width="11" height="11" fill="${palette.accent}" stroke="${palette.ink}" stroke-width="2"/>
      <text x="46" y="26" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="800" fill="${palette.ink}">03 CORE</text>

      <circle cx="130" cy="21.5" r="5.5" fill="${palette.surface}" stroke="${palette.secondary}" stroke-width="3"/>
      <text x="143" y="26" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="800" fill="${palette.ink}">02 WORKING</text>

      <polygon points="246,15 252.5,21.5 246,28 239.5,21.5" fill="${palette.surfaceMuted}" stroke="${palette.ink}" stroke-width="2"/>
      <text x="260" y="26" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="800" fill="${palette.ink}">01 EXPOSURE</text>

      <text x="${width - 28}" y="26" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" font-weight="700" fill="${palette.inkMuted}">STACKGRAPH · BY NIELS ROOZEMOND · MAKE IT SPECIFIC</text>
    </g>
  `;
}

function renderRadarSvg(state, diag, palette) {
  const width = 920;
  const height = 740;
  const cx = 460;
  const cy = 420;
  const maxR = 168;
  const rings = [
    { level: 1, r: maxR * 0.36, tag: "01 EXPO" },
    { level: 2, r: maxR * 0.68, tag: "02 WORK" },
    { level: 3, r: maxR * 1.0, tag: "03 CORE" },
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

  // Concentric polygon grid rings
  const ringMarkup = rings
    .map((ring) => {
      const pts = Array.from({ length: count }, (_, i) => {
        const p = pointAt(i, ring.r);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(" ");
      const strokeW = ring.level === 3 ? 2.5 : 1.5;
      const dash = ring.level === 3 ? "" : ' stroke-dasharray="5 4"';
      return `<polygon points="${pts}" fill="none" stroke="${ring.level === 3 ? palette.ink : palette.grid}" stroke-width="${strokeW}"${dash}/>`;
    })
    .join("\n");

  // Spokes + Data points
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

  // Vertex markers (distinct shape per depth level)
  const markerMarkup = dataPoints
    .map((pt) => {
      const x = pt.x.toFixed(1);
      const y = pt.y.toFixed(1);
      if (pt.layer.depth === 3) {
        return `<rect x="${(pt.x - 6.5).toFixed(1)}" y="${(pt.y - 6.5).toFixed(1)}" width="13" height="13" fill="${palette.accent}" stroke="${palette.ink}" stroke-width="2.5"/>`;
      }
      if (pt.layer.depth === 2) {
        return `<circle cx="${x}" cy="${y}" r="6.5" fill="${palette.surface}" stroke="${palette.secondary}" stroke-width="3.2"/>`;
      }
      return `<polygon points="${x},${(pt.y - 7).toFixed(1)} ${(pt.x + 7).toFixed(1)},${y} ${x},${(pt.y + 7).toFixed(1)} ${(pt.x - 7).toFixed(1)},${y}" fill="${palette.surfaceMuted}" stroke="${palette.ink}" stroke-width="2.2"/>`;
    })
    .join("\n");

  // Perimeter callouts
  const calloutMarkup = dataPoints
    .map((pt) => {
      const cos = Math.cos(pt.angle);
      const sin = Math.sin(pt.angle);
      const labelDist = Math.abs(sin) > 0.85 ? maxR + 30 : maxR + 32;
      let lx = cx + cos * labelDist;
      let ly = cy + sin * labelDist;

      let anchor = "middle";
      let boxOffsetX = 0;
      if (cos > 0.22) {
        anchor = "start";
        boxOffsetX = 6;
      } else if (cos < -0.22) {
        anchor = "end";
        boxOffsetX = -6;
      }

      // Clamp gently inside 920×740 frame with extra clearance above 12 o'clock marker
      const techLines = wrapText(pt.layer.tech, anchor === "middle" ? 34 : 26, 2);
      if (anchor === "middle" && sin < -0.5) {
        ly = Math.max(132, cy - maxR - 28 - techLines.length * 14);
      } else if (anchor === "middle" && sin > 0.5) {
        ly = Math.min(646, cy + maxR + 34);
      }

      lx = Math.max(24, Math.min(width - 24, lx + boxOffsetX));
      const depthMeta = DEPTH_LABELS[pt.layer.depth];
      const tagColor =
        pt.layer.depth === 3
          ? palette.accent
          : pt.layer.depth === 2
            ? palette.secondary
            : palette.inkMuted;

      const techTspans = techLines
        .map(
          (line, idx) =>
            `<tspan x="${lx.toFixed(1)}" dy="${idx === 0 ? 16 : 14}">${escapeXml(line)}</tspan>`
        )
        .join("");

      return `
        <g>
          <line x1="${pt.outer.x.toFixed(1)}" y1="${pt.outer.y.toFixed(1)}" x2="${(cx + cos * (maxR + 16)).toFixed(1)}" y2="${(cy + sin * (maxR + 16)).toFixed(1)}" stroke="${palette.ink}" stroke-width="2"/>
          <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="900" fill="${palette.ink}">
            ${escapeXml(pt.layer.domainShort)} <tspan fill="${tagColor}">[${depthMeta.short}]</tspan>
          </text>
          <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="600" fill="${palette.inkMuted}">
            ${techTspans}
          </text>
        </g>
      `;
    })
    .join("\n");

  // Ring depth scale tags along slight offset
  const ringTags = rings
    .map(
      (ring) =>
        `<rect x="${cx + 6}" y="${(cy - ring.r - 9).toFixed(1)}" width="54" height="16" fill="${palette.canvas}" stroke="${palette.grid}" stroke-width="1"/>
         <text x="${cx + 10}" y="${(cy - ring.r + 3).toFixed(1)}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9.5" font-weight="800" fill="${palette.inkMuted}">${ring.tag}</text>`
    )
    .join("\n");

  const svgTitle = `StackGraph Radar Blueprint for ${state.title}`;
  const svgDesc = `${state.title} at ${state.org}: ${layers
    .map((l) => `${l.domainLabel} (${DEPTH_LABELS[l.depth].label}): ${l.tech}`)
    .join("; ")}.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="sg-svg-title sg-svg-desc">
  <title id="sg-svg-title">${escapeXml(svgTitle)}</title>
  <desc id="sg-svg-desc">${escapeXml(svgDesc)}</desc>
  <defs>
    <pattern id="sg-grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${palette.grid}" stroke-opacity="0.45" stroke-width="1"/>
    </pattern>
    <pattern id="sg-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="10" stroke="${palette.accent}" stroke-width="2" stroke-opacity="0.45"/>
    </pattern>
  </defs>

  <!-- Canvas & Drafting Grid -->
  <rect x="0" y="0" width="${width}" height="${height}" fill="${palette.canvas}"/>
  <rect x="0" y="104" width="${width}" height="${height - 148}" fill="url(#sg-grid)"/>

  ${renderTitleBlock(state, diag, palette, width)}

  <!-- Radar Plot -->
  <g>
    <line x1="${cx - maxR - 14}" y1="${cy}" x2="${cx + maxR + 14}" y2="${cy}" stroke="${palette.grid}" stroke-width="1" stroke-dasharray="3 4"/>
    <line x1="${cx}" y1="${cy - maxR - 14}" x2="${cx}" y2="${cy + maxR + 14}" stroke="${palette.grid}" stroke-width="1" stroke-dasharray="3 4"/>
    ${ringMarkup}
    ${spokeMarkup}
    <polygon points="${dataPolyPts}" fill="${palette.accent}" fill-opacity="0.16" stroke="none"/>
    <polygon points="${dataPolyPts}" fill="url(#sg-hatch)" stroke="${palette.accent}" stroke-width="3.5" stroke-linejoin="miter"/>
    ${ringTags}
    ${markerMarkup}
    <circle cx="${cx}" cy="${cy}" r="3.5" fill="${palette.ink}"/>
    ${calloutMarkup}
  </g>

  ${renderFooterStamp(palette, width, height)}
  <rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" fill="none" stroke="${palette.ink}" stroke-width="3"/>
</svg>`;
}

function renderMatrixSvg(state, diag, palette) {
  const width = 920;
  const rowHeight = 76;
  const topOffset = 128;
  const footerHeight = 56;
  const height = Math.max(520, topOffset + state.layers.length * rowHeight + footerHeight + 20);

  const rowsMarkup = state.layers
    .map((layer, idx) => {
      const y = topOffset + idx * rowHeight;
      const techLines = wrapText(layer.tech, 46, 2);
      const depthMeta = DEPTH_LABELS[layer.depth];
      const segColor =
        layer.depth === 3
          ? palette.accent
          : layer.depth === 2
            ? palette.secondary
            : palette.inkMuted;

      const segments = [1, 2, 3]
        .map((lvl) => {
          const sx = 668 + (lvl - 1) * 66;
          const active = layer.depth >= lvl;
          return `<rect x="${sx}" y="${y + 18}" width="58" height="28" fill="${active ? segColor : palette.surface}" stroke="${palette.ink}" stroke-width="2"/>`;
        })
        .join("");

      const techTspans = techLines
        .map(
          (line, li) =>
            `<tspan x="284" dy="${li === 0 ? 0 : 17}">${escapeXml(line)}</tspan>`
        )
        .join("");

      return `
        <g>
          <rect x="28" y="${y}" width="${width - 56}" height="${rowHeight - 12}" fill="${palette.surface}" stroke="${palette.ink}" stroke-width="2.5"/>
          <rect x="28" y="${y}" width="8" height="${rowHeight - 12}" fill="${segColor}"/>
          <text x="48" y="${y + 26}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="800" fill="${palette.inkMuted}">LAYER ${String(layer.index).padStart(2, "0")}</text>
          <text x="48" y="${y + 47}" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="14.5" font-weight="900" fill="${palette.ink}">${escapeXml(layer.domainLabel)}</text>

          <line x1="266" y1="${y}" x2="266" y2="${y + rowHeight - 12}" stroke="${palette.ink}" stroke-width="2"/>
          <text x="284" y="${y + (techLines.length > 1 ? 27 : 37)}" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="13.5" font-weight="600" fill="${palette.ink}">
            ${techTspans}
          </text>

          <line x1="652" y1="${y}" x2="652" y2="${y + rowHeight - 12}" stroke="${palette.ink}" stroke-width="2"/>
          ${segments}
          <text x="860" y="${y + 57}" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" font-weight="900" fill="${palette.ink}">${escapeXml(depthMeta.label.toUpperCase())}</text>
        </g>
      `;
    })
    .join("\n");

  const svgTitle = `StackGraph Layered Matrix for ${state.title}`;
  const svgDesc = `${state.title} at ${state.org}: ${state.layers
    .map((l) => `${l.domainLabel} (${DEPTH_LABELS[l.depth].label}): ${l.tech}`)
    .join("; ")}.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="sg-svg-title sg-svg-desc">
  <title id="sg-svg-title">${escapeXml(svgTitle)}</title>
  <desc id="sg-svg-desc">${escapeXml(svgDesc)}</desc>
  <defs>
    <pattern id="sg-grid-m" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${palette.grid}" stroke-opacity="0.45" stroke-width="1"/>
    </pattern>
  </defs>

  <rect x="0" y="0" width="${width}" height="${height}" fill="${palette.canvas}"/>
  <rect x="0" y="104" width="${width}" height="${height - 148}" fill="url(#sg-grid-m)"/>

  ${renderTitleBlock(state, diag, palette, width)}
  ${rowsMarkup}
  ${renderFooterStamp(palette, width, height)}
  <rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" fill="none" stroke="${palette.ink}" stroke-width="3"/>
</svg>`;
}

// ==========================================================================
// Accessible Data Table + Markdown + Stateful URL Serialization
// ==========================================================================

function renderAccessibleTable(state) {
  const rows = state.layers
    .map((layer) => {
      const depth = DEPTH_LABELS[layer.depth];
      return `<tr>
        <th scope="row">${escapeXml(layer.domainLabel)}</th>
        <td>${escapeXml(layer.tech)}</td>
        <td><strong>${escapeXml(depth.label)}</strong> — ${escapeXml(depth.desc)}</td>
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

function encodeStateToUrl(state) {
  const compact = {
    t: state.title,
    o: state.org,
    d: state.discipline,
    s: state.seniority,
    p: state.topology,
    m: state.layout,
    l: state.layers.map((l) => [l.domain, l.tech, l.depth]),
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const encoded = btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  const url = new URL(window.location.href);
  url.searchParams.set("s", encoded);
  url.hash = "";
  return url.toString();
}

function decodeStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const encoded = params.get("s");
  if (!encoded) return null;
  try {
    const padded = encoded.replaceAll("-", "+").replaceAll("_", "/");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || !Array.isArray(parsed.l) || parsed.l.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

// ==========================================================================
// Mermaid Graph Generator (flowchart LR grouped by Expected Depth)
// ==========================================================================

function sanitizeMermaidLabel(text) {
  return String(text ?? "")
    .replaceAll('"', "'")
    .replaceAll("`", "'")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildMermaidGraph(state, diag, palette) {
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const roleLabel = sanitizeMermaidLabel(
    `${state.title} — ${state.org} (${seniorLabel} · ${topoLabel})`
  );

  const lines = [
    `%% StackGraph Blueprint — Specific Role Spec (Apache-2.0, by Niels Roozemond)`,
    `%% Specificity: ${diag.score}/100 (${diag.verdictText})`,
    `flowchart LR`,
    `  role["${roleLabel}"]:::role`,
  ];

  const tiers = [
    { depth: 3, id: "core", title: "03 CORE / DAILY", edge: "==>", cls: "core" },
    { depth: 2, id: "working", title: "02 WORKING KNOWLEDGE", edge: "-->", cls: "working" },
    { depth: 1, id: "exposure", title: "01 EXPOSURE / NICE TO HAVE", edge: "-.->", cls: "exposure" },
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
    `  classDef role fill:${palette.ink},stroke:${palette.accent},color:${palette.canvas},stroke-width:3px`
  );
  lines.push(
    `  classDef core fill:${palette.accent},stroke:${palette.ink},color:${palette.accentInk},stroke-width:3px`
  );
  lines.push(
    `  classDef working fill:${palette.surface},stroke:${palette.secondary},color:${palette.ink},stroke-width:2px`
  );
  lines.push(
    `  classDef exposure fill:${palette.surfaceMuted},stroke:${palette.ink},color:${palette.ink},stroke-width:1.5px,stroke-dasharray: 5 5`
  );

  return lines.join("\n");
}

function buildMarkdownSnippet(state, diag, shareUrl, mermaidCode) {
  const seniorLabel = SENIORITY_LABELS[state.seniority] || state.seniority;
  const topoLabel = TOPOLOGY_LABELS[state.topology] || state.topology;
  const rows = state.layers
    .map((l) => `| ${l.domainLabel} | ${l.tech} | **${DEPTH_LABELS[l.depth].label}** |`)
    .join("\n");

  return [
    `## Tech Stack Blueprint: ${state.title}`,
    `**Team:** ${state.org} · **Level:** ${seniorLabel} · **Environment:** ${topoLabel}`,
    `**Role Specificity:** ${diag.verdictText} (${diag.score}/100)`,
    "",
    "```mermaid",
    mermaidCode,
    "```",
    "",
    "| Domain | Specific Stack & Tools | Expected Depth |",
    "| :--- | :--- | :--- |",
    rows,
    "",
    `[View Interactive StackGraph](${shareUrl}) · Generated with StackGraph (Apache-2.0, by Niels Roozemond)`,
  ].join("\n");
}

function syncExportDialog(state, diag) {
  const shareUrl = encodeStateToUrl(state);
  const urlInput = document.getElementById("export-url");
  const mermaidArea = document.getElementById("export-mermaid");
  const mdArea = document.getElementById("export-markdown");
  const svgArea = document.getElementById("export-svg-code");
  if (urlInput) urlInput.value = shareUrl;
  if (mermaidArea) mermaidArea.value = lastRenderedMermaid;
  if (mdArea) mdArea.value = buildMarkdownSnippet(state, diag, shareUrl, lastRenderedMermaid);
  if (svgArea) svgArea.value = lastRenderedSvg;
  return shareUrl;
}

// ==========================================================================
// Main Render Cycle
// ==========================================================================

function renderAll() {
  normalizeLayerCards();
  const state = readState();
  const diag = evaluateSpecificity(state);
  const palette = PALETTES[getRenderedScheme()];

  if (fullstackNudge) {
    fullstackNudge.hidden = !diag.vagueTitle;
  }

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

  lastRenderedSvg =
    state.layout === "matrix"
      ? renderMatrixSvg(state, diag, palette)
      : renderRadarSvg(state, diag, palette);

  lastRenderedMermaid = buildMermaidGraph(state, diag, palette);

  morphTarget(graphStage, lastRenderedSvg);
  morphTarget(stackTableEl, renderAccessibleTable(state));
  if (mermaidPreviewEl) {
    mermaidPreviewEl.textContent = lastRenderedMermaid;
  }

  if (graphCaption) {
    graphCaption.textContent = `StackGraph ${state.layout === "matrix" ? "matrix" : "radar"} blueprint for ${state.title} — ${state.org} (${diag.coreCount} Core, ${diag.workCount} Working, ${diag.expoCount} Exposure).`;
  }

  syncExportDialog(state, diag);
}

// ==========================================================================
// Downloads & Clipboard Helpers
// ==========================================================================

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
  announce(`Downloaded SVG blueprint for ${state.title}.`);
}

function renderSvgToPngBlob() {
  return new Promise((resolve, reject) => {
    const svgEl = graphStage?.querySelector("svg");
    const vb = svgEl?.viewBox?.baseVal;
    const w = vb?.width || 920;
    const h = vb?.height || 740;
    const scale = 2;

    const blob = new Blob([lastRenderedSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);

      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          resolve(pngBlob);
        } else {
          reject(new Error("Canvas toBlob returned null"));
        }
      }, "image/png");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("SVG image decode failed"));
    };
    img.src = url;
  });
}

async function downloadPng() {
  const state = readState();
  try {
    const pngBlob = await renderSvgToPngBlob();
    const pngUrl = URL.createObjectURL(pngBlob);
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = `${slugify(state.title)}-stackgraph.png`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(pngUrl);
    announce(`Downloaded 2x PNG image for ${state.title}.`);
  } catch {
    announce("Could not render PNG in this browser; please use Download SVG instead.");
  }
}

async function copyPngImage() {
  const state = readState();
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    announce("Direct PNG clipboard copy is not supported in this browser; use Download PNG instead.");
    return;
  }
  try {
    const pngBlob = await renderSvgToPngBlob();
    await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
    announce(`Copied 2x PNG image for ${state.title} to clipboard.`);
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
    announce("Clipboard access blocked. Open Embed & Code to copy manually.");
  }
}

// ==========================================================================
// Hydrate Form From Shared Stateful URL (?s=...)
// ==========================================================================

function hydrateFromUrl() {
  const data = decodeStateFromUrl();
  if (!data) return false;

  const titleEl = document.getElementById("role-title");
  const orgEl = document.getElementById("role-org");
  const discEl = document.getElementById("role-discipline");
  const senEl = document.getElementById("role-seniority");
  const topoEl = document.getElementById("role-topology");

  if (titleEl && typeof data.t === "string") titleEl.value = data.t;
  if (orgEl && typeof data.o === "string") orgEl.value = data.o;
  if (discEl && typeof data.d === "string") discEl.value = data.d;
  if (senEl && typeof data.s === "string") senEl.value = data.s;
  if (topoEl && typeof data.p === "string") topoEl.value = data.p;
  if (data.m === "matrix" || data.m === "radar") {
    const radio = document.querySelector(`input[name="graph_layout"][value="${data.m}"]`);
    if (radio) radio.checked = true;
  }

  const templateCard = layersContainer.querySelector("[data-layer-card]");
  if (templateCard && Array.isArray(data.l)) {
    const fragment = document.createDocumentFragment();
    data.l.slice(0, 10).forEach(([domain, tech, depth]) => {
      const clone = templateCard.cloneNode(true);
      const sel = clone.querySelector('select[name="layer_domain"]');
      if (sel && DOMAIN_META[domain]) sel.value = domain;
      const inp = clone.querySelector('input[name="layer_tech"]');
      if (inp) inp.value = String(tech ?? "");
      const targetDepth = Math.min(3, Math.max(1, Number(depth) || 2));
      clone.querySelectorAll('input[type="radio"]').forEach((r) => {
        r.checked = Number(r.value) === targetDepth;
      });
      fragment.append(clone);
    });
    layersContainer.replaceChildren(fragment);
  }

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.setAttribute("aria-pressed", "false");
  });

  announce(`Restored shared StackGraph for ${data.t || "vacancy"}.`);
  return true;
}

// ==========================================================================
// Event Wiring (Form, HTMX v4 Lifecycle, Buttons)
// ==========================================================================

// Instant live graph preview on form edits (never auto-submits or navigates)
form?.addEventListener("input", renderAll);
form?.addEventListener("change", renderAll);

document.querySelectorAll('input[name="graph_layout"]').forEach((radio) => {
  radio.addEventListener("change", renderAll);
});

// Explicit form submit validates, updates URL cleanly, and announces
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
  const url = encodeStateToUrl(state);
  window.history.replaceState(null, "", url);
  announce(`StackGraph updated and synced to URL for ${state.title}.`);
});

// Remove layer card handler (delegated)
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

    // Clear bridge marker so adding individual rows doesn't overwrite user edits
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
    // If a single new layer row was appended via + Add Stack Layer, focus its domain select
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
document.getElementById("copy-link-btn")?.addEventListener("click", () => {
  const state = readState();
  const url = encodeStateToUrl(state);
  window.history.replaceState(null, "", url);
  copyText(url, "Shareable StackGraph URL copied to clipboard.");
});

// Refresh dialog fields when opened
document.getElementById("open-export-btn")?.addEventListener("click", () => {
  const state = readState();
  syncExportDialog(state, evaluateSpecificity(state));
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
hydrateFromUrl();
renderAll();
