# Routing & Permalinks

Aurora 3.0 compiles every route statically at build time from `_config.yml` (`site.url`, `site.base`, `site.multi_language`, `i18n.locales`), environment variables (`ASTRO_SITE`, `ASTRO_BASE`, `ASTRO_PATH_SLUG`), and post/page frontmatter (`slug`, `permalink`, `permalinkMode`, `legacyPermalinks`, `aliases`).

---

## Site-Wide Routing Configuration

```yaml
site:
  multi_language: true       # false builds only unprefixed 'en' routes
  url: https://example.com   # Origin only (overridden by ASTRO_SITE)
  base: /                    # '/' or '/subpath/' (overridden by ASTRO_BASE)

i18n:
  default_locale: en         # Fixed root locale
  locales: [en, zh-CN]       # Add zh-TW for /tw/ routes: [en, zh-CN, zh-TW]
```

| Source | Accepted Values | Default | Effect |
| --- | --- | --- | --- |
| `site.url` / `ASTRO_SITE` | Origin-only `http(s)://` URL | `'https://example.com'` | Base origin for canonical URLs, OpenGraph tags, JSON-LD, `/rss.xml`, `/sitemap.xml`, `/robots.txt`, and `/llms.txt`. |
| `site.base` / `ASTRO_BASE` | `'/'` or `'/subpath/'` | `'/'` | Prepended automatically to every generated route, static file, Pagefind index path, and internal Markdown link/asset. |
| `site.multi_language` | `boolean` | `true` | When `false`, disables `/cn/` and `/tw/` route generation and hides the language switcher. |
| `i18n.locales` | Subset of `[en, zh-CN, zh-TW]` including `en` | `[en, zh-CN]` | Controls which localized route trees are generated when `site.multi_language` is `true`. |
| `ASTRO_PATH_SLUG` *(env)* | `'slug'` or `'uid'` | `'slug'` | Optional build-time default post route mode when a post omits both `permalink` and `permalinkMode`. Setting `ASTRO_PATH_SLUG=uid` switches default canonical post URLs from `/post/<slug>/` to `/post/<legacyUid>/` (reproducing Aurora 2 `site.pathSlug: uid`). |

---

## Generated Site Route Map

For each active locale (`/` for `en`, `/cn/` for `zh-CN`, `/tw/` for `zh-TW`), Aurora generates the following static route hierarchy (all prefixed by `site.base`):

| Route Pattern | Description |
| --- | --- |
| `/` | Home page (featured hero + paginated post feed) |
| `/page/<2..N>/` | Home feed pagination (`12` posts/page in featured mode, `13` otherwise) |
| `/post/<slug>/` | Default canonical post detail page (or `/post/<legacyUid>/` / custom `permalink`) |
| `/archives/` & `/archives/<2..N>/` | 52-week contribution heatmap + chronological timeline (`12` posts/page) |
| `/tags/` & `/tags/<tag-slug>/` | Tag directory and per-tag post listing |
| `/categories/` & `/categories/<cat/subcat>/` | Hierarchical category directory and filtered post listing |
| `/authors/<author-slug>/` | Per-author profile, word/taxonomy stats, and post grid |
| `/moments/` | Moments microblog timeline |
| `/links/` | Friend links hexagonal avatar wall, categorized cards, and `#link-apply` section |
| `/about/` | Custom `src/content/pages/about.md` or built-in `<AboutShowcase />` |
| `/page/<page-slug>/` | Standalone Markdown pages from `src/content/pages/` |
| `/search/` | Full-page Pagefind search interface (also accessible via `Cmd/Ctrl + K` modal) |
| `/rss.xml` | Locale-specific RSS 2.0 feed (`/rss.xml`, `/cn/rss.xml`, `/tw/rss.xml`) |

Global non-prefixed root endpoints (prefixed only by `site.base`):
- `/sitemap.xml` — Combined XML sitemap across all active locales
- `/robots.txt` — Crawler directive referencing the absolute `Sitemap:` URL
- `/llms.txt` & `/llms-full.txt` — AI search & citation Markdown indexes
- `/og/<slug>.svg` (plus `/og/cn/<slug>.svg`, `/og/tw/<slug>.svg`) — `1200×630` vector OpenGraph social cards
- `/route-manifest.json` — Build-time JSON audit manifest of every post's canonical path, aliases, UID, and comment identity
- `/404.html` (and `/cn/404/`, `/tw/404/`) — Static not-found pages

---

## Per-Post Permalink Modes & Compatibility Redirects

Frontmatter fields on individual posts control canonical paths and historical redirects (see [Frontmatter Reference](/reference/frontmatter) for full syntax):

1. **`permalinkMode: slug` (Default)**: Emits `/post/<slug>/` as canonical, plus a static redirect at `/post/<slug>.html` (and `/post/<legacyUid>/` when different).
2. **`permalinkMode: uid` (or `ASTRO_PATH_SLUG=uid`)**: Emits `/post/<legacyUid>/` as canonical, while redirecting `/post/<slug>/` and `/post/<slug>.html` to it.
3. **Explicit `permalink: /custom/path/` (or `/2024/note.html`)**: Normalizes the canonical route to a clean directory URL (`/custom/path/` or `/2024/note/`) while automatically generating static `noindex` HTML redirect endpoints for `.html`, `.htm`, and `/post/<slug>/` aliases!
4. **Historical `legacyPermalinks` / `aliases`**: Accepts directory paths (`/old-slug/`), `.html` paths (`/2022/post.html`), `.htm` paths (`/2022/post.htm`), and `index.htm` paths (`/2022/post/index.htm`).

### Reserved Prefixes & Collision Checks

`assertNoRouteCollisions()` halts `pnpm build` with an explicit error whenever:
- Two posts in the same locale claim the same canonical route, alias, or `translationKey`.
- A custom `permalink` or alias uses a non-HTML file extension (only `/` directory routes, `.html`, and `.htm` are permitted).
- A custom `permalink` or alias collides with a reserved prefix (`/tags/`, `/categories/`, `/archives/`, `/authors/`, `/moments/`, `/og/`, `/search/`, `/about/`, `/links/`, `/page/`, `/preflight/`) or reserved root endpoint (`/`, `/404/`, `/404.html`, `/index.html`, `/llms.txt`, `/llms-full.txt`, `/rss.xml`, `/sitemap.xml`, `/robots.txt`, `/route-manifest.json`).
