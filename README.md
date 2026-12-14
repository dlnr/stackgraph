# StackGraph

> **There is no such thing as a "fullstack" engineer in today's software landscape. Make it specific.**

**StackGraph** is an open-source, zero-build-step GitHub Pages web tool that helps hiring managers, engineering leads, and recruiters turn vague buzzword soup into a clear, visual blueprint of the exact technology stack and depth a role requires.

## Why StackGraph?

Too many job descriptions list twenty unrelated languages, clouds, and frameworks at equal priority. Candidates are left guessing what they will actually work on day-to-day, while hiring teams filter out great specialists who don't check every buzzword box.

StackGraph replaces laundry-list job specs with a structured visual map:

- **Specific Role Archetypes** — Start from realistic, domain-focused presets (Frontend Systems, Backend Services, Platform & SRE, Data & Analytics, AppSec, Mobile Systems) rather than generic "Fullstack" templates.
- **Explicit Depth Tiers** — Distinguish between **Core / Daily**, **Working Knowledge**, and **Exposure / Nice to Have** for every stack layer.
- **Specificity & Unicorn Check** — Live feedback warns when a vacancy asks for too many core domains simultaneously or uses vague catch-all titles.
- **Dual Visual Blueprints** — Render either a **Radar Blueprint** (center-of-gravity web) or a **Layered Stack Matrix**, complete with a semantic accessible data table.
- **Export & Share Anywhere** — Download or copy publication-ready **PNG** and **SVG** images (in Light or Dark brutalist themes), export a **Mermaid graph** (`.mmd` file or fenced ```` ```mermaid ```` block for GitHub, GitLab, Notion, and Linear), copy a **Markdown job-ad summary**, or share a **stateful permalink URL**.

## Architecture

Zero build step. Pure web standards. Designed to run straight from GitHub Pages:

- **HTMX v4** (`htmx.org@4.0.1`) — Loads real static HTML role presets and layer partials via `hx-get`, explicit `:inherited` attributes, `<hx-partial>` multi-target updates, built-in `innerMorph` swaps, and `htmx.swap()`.
- **Modern Web Platform** — Customizable `<select>` elements using `appearance: base-select`, `::picker(select)`, and `<selectedcontent>` with graceful degradation; `<meta name="color-scheme">` + `light-dark()` theming; native `<dialog closedby="any">` and Invoker Commands (`commandfor`/`command`) with conditional progressive fallbacks.
- **Classless-First Brutalist CSS** — High-contrast Neo-Brutalist Swiss design styled primarily via semantic HTML elements, native CSS nesting, `:where()`/`:is()`/`:has()`, and CSS custom properties.

## Running Locally

Serve the repository root with any static HTTP server (needed so HTMX v4 can fetch `./partials/*.html` over HTTP):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Deploying to GitHub Pages

1. Push this repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`.
4. `.nojekyll` is already included so static files are served directly.

## License & Attribution

Copyright 2026 **Niels Roozemond**.

Licensed under the **Apache License, Version 2.0** (see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE)). You are free to use, modify, and distribute this project openly, provided you preserve the copyright and attribution notice to **Niels Roozemond**.
