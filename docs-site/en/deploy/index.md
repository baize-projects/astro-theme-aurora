# Deployment Overview

Aurora 3.0 compiles to a self-contained static directory (`dist/`). No Node.js runtime, SSR adapter, or edge database is required to serve the blog—any static web server, CDN, or object storage bucket can host the output directly.

## Build Output Contract

Every production deployment runs the exact same build pipeline:

```bash
pnpm install --frozen-lockfile
pnpm build
```

| Setting | Value |
| --- | --- |
| **Node.js Version** | `22.13.0` or newer (LTS `22.x` recommended) |
| **Package Manager** | `pnpm@11.19.0` (`corepack enable` recommended in CI) |
| **Install Command** | `pnpm install --frozen-lockfile` |
| **Build Command** | `pnpm build` |
| **Publish / Output Directory** | `dist` |

### What `dist/` Contains After `pnpm build`

- **Pre-rendered Static HTML**: Every public post, page, taxonomy index, author profile, pagination page, `/moments/`, `/links/`, `/about/`, `/search/`, and `404.html`.
- **Legacy `.html` & `.htm` Redirect Stubs**: Automatic `noindex` HTML redirect endpoints for `.html` slugs, historical `legacyPermalinks`, and `index.htm` paths so bookmarks and search-engine links never break.
- **Discovery & AI Endpoints**: `/rss.xml`, localized `/cn/rss.xml` (and `/tw/rss.xml`), `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/og/<slug>.svg` vector OpenGraph cards, and `/route-manifest.json`.
- **Local Runtime Assets**:
  - `dist/pagefind/` — Language-segmented WASM full-text search index.
  - `dist/_astro/katex/` — Self-hosted KaTeX CSS and font files.
  - `dist/_astro/prismjs/1.28.0/` & `dist/_astro/twikoo/` — Self-hosted Prism, Twikoo, OwO, and Cap WASM assets (emitted when `site_meta.cdn: cn` is active).
  - `dist/THIRD_PARTY_NOTICES.txt` & `dist/_licenses/` — Verified third-party license notices.

## Platform Guides

Choose the hosting platform that best fits your workflow:

| Platform | Typical URL Shape | Recommended `site.url` | Recommended `site.base` | Guide |
| --- | --- | --- | --- | --- |
| **Vercel** | `https://blog.example.com/` | `https://blog.example.com` | `/` | [Deploy to Vercel](/deploy/vercel) |
| **Cloudflare Pages** | `https://blog.example.com/` | `https://blog.example.com` | `/` | [Deploy to Cloudflare Pages](/deploy/cloudflare-pages) |
| **GitHub Pages (User/Org)** | `https://<user>.github.io/` | `https://<user>.github.io` | `/` | [Deploy to GitHub Pages](/deploy/github-pages) |
| **GitHub Pages (Project)** | `https://<user>.github.io/<repo>/` | `https://<user>.github.io` | `/<repo>/` | [Deploy to GitHub Pages](/deploy/github-pages) |
| **Nginx / Self-Hosted CN** | `https://example.cn/` or `/blog/` | `https://example.cn` | `/` or `/blog/` | [Domains, Base & CN Mode](/deploy/domains-and-base) |

## Pre-Launch Checklist

Before switching production DNS or announcing your site:

1. **Verify `site.url` and `site.base`**: Confirm `site.url` is set to your real production origin (not `https://example.com`) and `site.base` matches your deployment root (`/` or `/subpath/`). Wrong values cause broken CSS/JS URLs or wrong canonical `<link>` and RSS URLs.
2. **Exclude Demo Fixtures**: Do **not** set `ASTRO_DEMO_BUILD=true` in production—that flag is reserved exclusively for Aurora's showcase demo and replaces your profile/comments/links with demo fixtures.
3. **Check `site_meta.cdn` Compliance**: If your target environment requires strict same-origin asset delivery with zero third-party CDN requests, set `site_meta.cdn: cn` and review the [CN Mode Same-Origin Checklist](/deploy/domains-and-base#strict-same-origin-mode-site-meta-cdn-cn).
4. **Smoke-Test Generated Discovery Files**: Open `/rss.xml`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, and `/search/` on your live domain and confirm all links resolve to your production URL.
5. **Verify Comment Mapping**: If comments are enabled, open an English post and a localized post (`/cn/post/...`) and confirm comment thread loading and submission against your live backend.
