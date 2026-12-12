---
layout: home

hero:
  name: Aurora 3.0
  text: Futuristic auroral theme powered by Astro
  tagline: Build-time HTML, KaTeX & Shiki, DeepSeek-chan Live2D companion, bilingual Pagefind search, and zero-external CN compliance.
  image:
    src: /favicon.svg
    alt: Aurora 3.0
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: Live Demo
      link: https://yanpuzhen.github.io/astro-theme-aurora/demo/
    - theme: alt
      text: Configuration
      link: /configs/general

features:
  - icon: ⚡
    title: Static-First Astro 5 Pipeline
    details: Posts, taxonomies, 52-week contribution heatmaps, RSS feeds, sitemaps, SVG OG cards, and llms.txt compile at build time with zero-JS readability.
  - icon: ✍️
    title: Rich Technical Markdown
    details: Shiki dual themes, [!code ++/--/focus] directives, :::code-group tabs, auto-folding blocks, KaTeX math, static Mermaid SVGs, GFM alerts, footnote popovers, and Lightbox.
  - icon: 🐟
    title: DeepSeek-chan & Zen Reading
    details: Optional Live2D whale mascot (or classic Aurora orb) with page-aware streaming AI Q&A, Zen focus mode (Alt+Z), Copy Markdown, AI Summary, and offline SVG QR codes.
  - icon: 🔎
    title: Multilingual & Pagefind Search
    details: Built-in English (/), Simplified Chinese (/cn/), and Traditional Chinese (/tw/) routes with translationKey pairing and locale-isolated WASM search.
  - icon: 💬
    title: Comments & Community Pages
    details: First-class giscus, Waline, and Twikoo adapters (plus legacy Valine), Moments microblog, Friend Links wall with Random Visit, multi-author archives, and Sponsor popovers.
  - icon: 🛡️
    title: Subpath & CN Same-Origin Ready
    details: 'Clean site.base subpath deployment, automatic .html/.htm legacy permalink redirects, and strict site_meta.cdn: cn zero-external-origin bundling.'
---

## Architecture & Quick Navigation

Aurora 3.0 carries forward the auroral gradient aesthetic originally created by TriDiamond / Benny Guo while replacing the legacy Hexo + Vue SPA runtime with typed Astro Content Collections, deterministic static routing, and focused Vue 3 islands.

| Where to Start | Key Documentation Pages |
| --- | --- |
| **New Blog Setup** | [Getting Started](/guide/getting-started) · [Configuration Guide](/guide/configuration) · [Full `_config.yml` Schema](/configs/general) |
| **Authoring & Rich Syntax** | [Writing Posts & Pages](/guide/writing-content) · [Markdown & Rich Syntax](/guide/markdown-syntax) · [Frontmatter Reference](/reference/frontmatter) |
| **Modern Features** | [Interactive & Content Features](/guide/features) · [Dia & DeepSeek-chan](/configs/dia) · [Internationalization](/guide/internationalization) |
| **Deployment & Compliance** | [Deployment Overview](/deploy/) · [Vercel](/deploy/vercel) · [Cloudflare Pages](/deploy/cloudflare-pages) · [GitHub Pages](/deploy/github-pages) · [Domains, Base & CN Mode](/deploy/domains-and-base) |
| **Comments & Migration** | [Choose a Comment System](/comments/) · [giscus](/comments/giscus) · [Waline](/comments/waline) · [Twikoo](/comments/twikoo) · [From Aurora 2.x](/upgrade/from-aurora-2) · [Gitalk Migration](/comments/gitalk-migration) |

Read this documentation in [简体中文](/cn/) or explore the [Live Demo](https://yanpuzhen.github.io/astro-theme-aurora/demo/).
