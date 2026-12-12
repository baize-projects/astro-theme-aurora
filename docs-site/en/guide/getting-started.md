# Getting Started

Aurora 3.0 is a static-first Astro blog theme engineered for expressive technical and personal publishing. It preserves the signature auroral gradient aesthetic while moving content collections, taxonomy routing, math rendering, syntax highlighting, OpenGraph card generation, and local full-text search into a deterministic build-time pipeline. Vue 3 islands hydrate only where client interactivity genuinely adds value.

## System Requirements

Before cloning the repository, verify that your local development and CI environments satisfy the pinned engine constraints declared in `package.json`:

| Dependency | Version Requirement | Purpose |
| --- | --- | --- |
| **Node.js** | `>= 22.13.0` | Astro 5 static build pipeline, native `Intl.Segmenter`, and verification scripts |
| **pnpm** | `>= 11.19.0` | Deterministic lockfile resolution (`pnpm@11.19.0`) |
| **Git** | `>= 2.30` | Repository cloning, branch workflow, and VitePress `lastUpdated` timestamps |

::: tip Package Manager Recommendation
Always install dependencies with `pnpm install --frozen-lockfile` so build-time packages (Astro, Shiki, KaTeX, Pagefind, and pinned local comment assets) match the audited release versions.
:::

## Quick Start

Clone the repository, install dependencies, edit `_config.yml`, and start the local development server:

```bash
git clone https://github.com/yanpuzhen/astro-theme-aurora.git my-aurora-blog
cd my-aurora-blog
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:4321` in your browser. During `pnpm dev`, Astro watches `_config.yml`, `src/content/posts/`, and `src/content/pages/`, and mounts local development middlewares for KaTeX fonts, Pagefind assets, and (when `site_meta.cdn: cn` is active) local comment runtime bundles.

## Project Directory Layout

```text
astro-theme-aurora/
├── _config.yml                 # Primary user configuration file (validated at build time)
├── .env.example                # Optional CI / platform environment override template
├── astro.config.ts             # Astro, Remark/Rehype/KaTeX/Shiki pipeline & base-path wiring
├── public/                     # Static files served as-is (avatars, logos, QR images, custom CSS/JS)
│   ├── assets/                 # Default article covers and DeepSeek-chan static fallback sprite
│   └── favicon.svg             # Default site logo and browser icon
├── src/
│   ├── content.config.ts       # Astro Content Collections schema & legacy normalizer wiring
│   ├── content/
│   │   ├── posts/              # Blog articles (.md, supports nested subdirectories)
│   │   └── pages/              # Standalone pages such as about.md, links.md, projects.md
│   ├── components/             # Zero-JS static Astro components (cards, heatmaps, footers, OG)
│   ├── islands/                # Focused Vue 3 interactive islands (Search, Dia, Share, Lightbox)
│   ├── layouts/                # BaseLayout.astro (SEO meta, JSON-LD, ClientRouter, theme boot)
│   └── lib/                    # Typed Zod config schemas, Remark/Rehype plugins, routing & i18n
└── docs-site/                  # Bilingual VitePress documentation site
```

## Essential First Edits

### 1. Set Your Site Identity in `_config.yml`

Open the root `_config.yml` and update your title, author profile, and production URL:

```yaml
site:
  title: My Aurora Blog
  subtitle: Systems, math, and design notes
  author: Alex Rivera
  description: A static-first multilingual engineering blog.
  avatar: /images/avatar.png # Place file at public/images/avatar.png
  logo: /favicon.svg
  language: en               # en | zh-CN | zh-TW
  multi_language: true       # Set false for an English-only single-locale site
  timezone: Asia/Shanghai    # Valid IANA timezone for dates, archives & heatmap
  started_date: '2025-01-01' # Optional YYYY-MM-DD for footer running-day count
  url: https://blog.example.com
  base: /
```

### 2. Create Your First Post

Add a Markdown file at `src/content/posts/hello-aurora.md`:

````md
---
title: Hello Aurora 3.0
date: '2026-12-13'
description: First build-time rendered post with Shiki and KaTeX.
tags: [Astro, Aurora]
categories: [Engineering]
toc: true
feature: true
---

Welcome to **Aurora 3.0**! Inline math like $e^{i\pi} + 1 = 0$ and syntax-highlighted code render purely at build time:

```ts title="src/greeting.ts" line-numbers {2}
export function greet(reader: string): string {
  return `Welcome aboard, ${reader}!` // [!code ++]
}
```
````

Save the file and visit `http://localhost:4321/post/hello-aurora/` to preview the rendered article, table of contents, reading time, and automatic SVG OpenGraph metadata.

### 3. Build and Verify Production Output

Run a full production build before deploying:

```bash
pnpm build
pnpm preview
```

Look closely at what `pnpm build` executes behind the scenes:
1. **`astro check`**: Validates TypeScript types, Astro templates, and Content Collection frontmatter schemas.
2. **`astro build`**: Compiles all static HTML routes, localized RSS feeds (`/rss.xml`, `/cn/rss.xml`, `/tw/rss.xml`), `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/og/<slug>.svg` social cards, and `/route-manifest.json`.
3. **`copy-prism-assets.mjs`**: Copies KaTeX stylesheets/fonts to `dist/_astro/katex/` (and local Prism grammars when `site_meta.cdn: cn` is enabled).
4. **`pagefind --site dist`**: Indexes generated static HTML per language (`en`, `zh-cn`, `zh-tw`) into `dist/pagefind/` so search works immediately in `pnpm preview` and static hosts.
5. **`copy-comment-assets.mjs` & `verify-distribution-inventory.mjs`**: Bundles local CN comment assets (when enabled) and emits `dist/THIRD_PARTY_NOTICES.txt` plus `dist/_licenses/`.

::: warning Full-Text Search in Development vs Production
Pagefind indexes the compiled HTML inside `dist/`. After adding or editing articles, run `pnpm build` once so local search results (`Cmd/Ctrl + K` or `/search/`) reflect your latest posts.
:::

## Core NPM Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Astro development server with hot module replacement |
| `pnpm check` | Run `astro check` for TypeScript and frontmatter validation |
| `pnpm build` | Run the full production build, Pagefind indexing, and license audit |
| `pnpm preview` | Serve the compiled `dist/` directory locally |
| `pnpm test` | Build and execute static build assertions, RC checks, and preflight suites |
| `pnpm docs:dev` | Start the local VitePress documentation server |
| `pnpm docs:build` | Build the bilingual documentation site under `docs-site/` |

## Next Steps

- Read the [Configuration Guide](/guide/configuration) to understand configuration precedence, safe defaults, and `en` vs `cn` asset delivery.
- Explore [Writing Posts & Pages](/guide/writing-content) and [Markdown & Rich Syntax](/guide/markdown-syntax) to master code groups, alerts, math, Mermaid diagrams, and media embeds.
- Discover [Interactive & Content Features](/guide/features) to configure DeepSeek-chan (`dia`), Zen reading mode, article sharing, Moments, Friend Links, and multi-author profiles.
- Follow a platform walkthrough under [Deployment](/deploy/) when you are ready to publish.
