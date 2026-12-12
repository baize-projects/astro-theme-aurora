<div align="center">
  <a href="https://yanpuzhen.github.io/astro-theme-aurora/" target="_blank" rel="noopener noreferrer">
    <img width="120" alt="Aurora 3.0 logo" src="./public/favicon.svg">
  </a>
  <br/>
  <h1>🏳️‍🌈 <b>Aurora 3.0</b> 🏳️‍🌈</h1>
  <strong>Futuristic static-first auroral blog theme powered by Astro 5 &amp; Vue 3 Islands</strong>
</div>

<br/>

<p align="center">
  <a href="https://github.com/yanpuzhen/astro-theme-aurora"><img alt="GitHub stars" src="https://img.shields.io/github/stars/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/network/members"><img alt="GitHub forks" src="https://img.shields.io/github/forks/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/issues"><img alt="GitHub issues" src="https://img.shields.io/github/issues/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/releases"><img alt="GitHub release" src="https://img.shields.io/github/v/release/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/yanpuzhen/astro-theme-aurora/main"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/github/license/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/actions/workflows/rc.yml"><img alt="CI" src="https://github.com/yanpuzhen/astro-theme-aurora/actions/workflows/rc.yml/badge.svg"></a>
</p>

<div align="center">

**English** | **[简体中文](./README.zh-CN.md)**

**[Live Demo](https://yanpuzhen.github.io/astro-theme-aurora/demo/)** |
**[Documentation](https://yanpuzhen.github.io/astro-theme-aurora/)** |
**[中文文档](https://yanpuzhen.github.io/astro-theme-aurora/cn/)** |
**[Changelog](./CHANGELOG.md)**

</div>

---

Aurora 3.0 is a static-first Astro 5 theme crafted for expressive technical and personal publishing. It preserves Aurora's signature gradient-led visual identity while moving content collections, taxonomy routing, KaTeX math, Shiki dual-theme code blocks, vector OpenGraph cards, and Pagefind full-text search into a deterministic build-time pipeline. Vue 3 islands hydrate only where focused interaction adds value.

![Home Page](./previews/home-page.png)

![Article Section](./previews/article-section.png)

![Article Detail](./previews/article-detail.png)

![Mobile](./previews/mobile.png)

## ✨ Highlights

- **Static-First Astro 5 Rendering**: Posts, standalone pages, hierarchical categories, tags, archives, 52-week contribution heatmaps, and multi-author profiles compile to pure HTML—readable even with JavaScript disabled.
- **Rich Technical Markdown Pipeline**:
  - **Shiki Dual-Theme Code Blocks**: 8 bundled dark palettes paired with `github-light`, `title="..."`, `line-numbers`, `{1,4-6}` line ranges, `[!code ++/--/focus/warning/error]` directives, smart auto-collapse (`collapse_lines`), and `:::code-group` tabs.
  - **Build-Time KaTeX & Hybrid Mermaid**: Zero-JS LaTeX typesetting (on-demand local CSS) and zero-dependency build-time SVG rendering for `flowchart` / `sequenceDiagram` (plus Mermaid v11 client upgrade in `en` mode).
  - **Containers, GFM Alerts & Media**: `:::tip` / `warning` / `danger` / `details`, 5-color GitHub Alerts (`> [!NOTE]` … `> [!CAUTION]`), click-to-load `:::youtube` / `:::bilibili` / `:::codepen` embeds, hover footnote popovers, `.media-gallery`, and zoomable SVG/image Lightbox.
- **DeepSeek-chan (`dia`) & Immersive Reading**:
  - **Live2D Companion & AI Reading Drawer**: Choose between `mascot: whale` (DeepSeek-chan Cubism 4 Live2D stage, 9 expressions, rice-feeding counter, and page-context streaming OpenAI-compatible SSE Q&A with collapsible reasoning) or `mascot: classic` (Aurora floating orb).
  - **Zen Mode & Developer Share Bar**: Focus reading toggle (`Alt + Z`), one-click **Copy Markdown**, **AI Summary** prompts & launchers (ChatGPT / Claude / Perplexity), zero-dependency offline SVG QR codes, multi-part `series` navigation, outdated notices, related posts, prose copy attribution, and multi-tab Sponsor popovers.
- **Multilingual & Local WASM Search**: Built-in `en` (`/`), `zh-CN` (`/cn/`), and `zh-TW` (`/tw/`) routes with `translationKey` pairing, verified `hreflang` alternates, and locale-isolated **Pagefind** search (`Cmd/Ctrl + K` & `/search/`).
- **SEO, Feeds, Auto SVG OG Cards & `llms.txt`**: Automatic `/rss.xml` (per active locale), `/sitemap.xml`, `/robots.txt`, dynamic `1200×630` `/og/<slug>.svg` social preview cards, `/llms.txt`, and `/llms-full.txt` AI citation corpus.
- **Comments, Subpaths & Strict CN Same-Origin Mode**:
  - First-class **giscus**, **Waline**, and **Twikoo** integrations (plus legacy **Valine** compatibility and sidebar Recent Comments for Waline/Twikoo).
  - Clean `site.base` subdirectory support, automatic `.html` / `.htm` / `index.htm` legacy redirects, and strict **`site_meta.cdn: cn`** zero-external-origin bundling (self-hosting Waline, Twikoo, Prism, OwO, and Cap WASM locally in `dist/`).

## 🚀 Quick Start

Requires **Node.js `>= 22.13.0`** and **pnpm `>= 11.19.0`**:

```sh
git clone https://github.com/yanpuzhen/astro-theme-aurora.git my-aurora-blog
cd my-aurora-blog
pnpm install --frozen-lockfile
${EDITOR:-vi} _config.yml
pnpm dev
```

Build for production (or pass deployment origin/base overrides via environment variables):

```sh
ASTRO_SITE=https://yanpuzhen.github.io \
ASTRO_BASE=/astro-theme-aurora/ \
pnpm build
```

> **Security Note**: `_config.yml` and `PUBLIC_*` variables are static build inputs visible to site visitors—never store private credentials, database URLs, or OAuth client secrets in them. Gitalk's browser runtime is removed; migrate GitHub Issue comments to giscus Discussions.

## 📚 Documentation

Full bilingual guides and schema tables are published on the official documentation site:

- **Getting Started & Configuration**: [Getting Started](https://yanpuzhen.github.io/astro-theme-aurora/guide/getting-started) · [Configuration Guide](https://yanpuzhen.github.io/astro-theme-aurora/guide/configuration) · [Full `_config.yml` Schema](https://yanpuzhen.github.io/astro-theme-aurora/configs/general)
- **Writing & Features**: [Writing Posts & Pages](https://yanpuzhen.github.io/astro-theme-aurora/guide/writing-content) · [Markdown & Rich Syntax](https://yanpuzhen.github.io/astro-theme-aurora/guide/markdown-syntax) · [Interactive & Content Features](https://yanpuzhen.github.io/astro-theme-aurora/guide/features) · [Dia & DeepSeek-chan](https://yanpuzhen.github.io/astro-theme-aurora/configs/dia) · [Internationalization](https://yanpuzhen.github.io/astro-theme-aurora/guide/internationalization)
- **Deployment & Compliance**: [Deployment Overview](https://yanpuzhen.github.io/astro-theme-aurora/deploy/) · [Domains, Base Paths & CN Mode](https://yanpuzhen.github.io/astro-theme-aurora/deploy/domains-and-base)
- **Comments & Reference**: [Comment Systems](https://yanpuzhen.github.io/astro-theme-aurora/comments/) · [Frontmatter Reference](https://yanpuzhen.github.io/astro-theme-aurora/reference/frontmatter) · [Environment Variables](https://yanpuzhen.github.io/astro-theme-aurora/reference/environment) · [SEO, Feeds & LLMs.txt](https://yanpuzhen.github.io/astro-theme-aurora/reference/seo-feeds) · [Troubleshooting](https://yanpuzhen.github.io/astro-theme-aurora/reference/troubleshooting) · [Migrate from Aurora 2.x](https://yanpuzhen.github.io/astro-theme-aurora/upgrade/from-aurora-2)
- **中文文档快捷入口**：[开始使用](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/getting-started) · [配置指南](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/configuration) · [Markdown 扩展语法](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/markdown-syntax) · [现代特性与内容页面](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/features) · [部署指南](https://yanpuzhen.github.io/astro-theme-aurora/cn/deploy/) · [评论系统](https://yanpuzhen.github.io/astro-theme-aurora/cn/comments/)

## 🏛 Architecture Boundaries

Aurora 3.0 does not run the legacy Vue SPA shell, Vue Router, `/api/articles/*.json` runtime API, or Hexo plugin hooks. Executable raw HTML (`<script>`, `<iframe>`, `<form>`, `<style>`) inside Markdown is stripped by `rehypeSecurity` at build time. All showcase data shown on `/demo/` (`Aurora Demo` profile, recent comments, friend links, moments, and footer counters) is strictly gated behind `ASTRO_DEMO_BUILD=true` so user sites publish only real configured content.

## 🛠 Theme Development & Verification

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm docs:dev

# Pre-release verification suite
pnpm check
pnpm build
pnpm test
pnpm docs:build && pnpm test:docs && pnpm test:readme
pnpm pages:build && pnpm test:pages && pnpm test:browser:pages
pnpm run test:browser
```

Development integrates on `dev`; `main` is the release-ready branch. For bug reports and feature requests, please search [existing Issues](https://github.com/yanpuzhen/astro-theme-aurora/issues) or open a [new Issue](https://github.com/yanpuzhen/astro-theme-aurora/issues/new).

## 🙏 Credits & License

Aurora 3.0 preserves attribution to the original [Aurora project](https://github.com/auroral-ui/hexo-theme-aurora) and [original documentation](https://github.com/auroral-ui/hexo-theme-aurora-docs) created by TriDiamond / Benny Guo (MIT notices preserved for reused visual/upstream material), as well as [DeepSeek-chan](https://github.com/YJackie-Li/DeepSeek-chan) for the default `whale` Live2D mascot model. Current repository code is released under [GPL-2.0-only](./LICENSE).
