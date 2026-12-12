# Configuration Guide

Routine customization in Aurora 3.0 lives in a single file at the repository root: `_config.yml`. You never need to edit TypeScript source files under `src/lib/` to change site metadata, colors, menus, reading widgets, analytics, mascot settings, or comment providers.

## Configuration Resolution & Precedence

During every `pnpm dev` and `pnpm build` run, `loadAuroraConfig()` processes settings through a deterministic four-stage pipeline:

1. **YAML Parsing**: Reads `_config.yml` (or the path specified by `ASTRO_CONFIG_FILE`) with `uniqueKeys: true` and bounded alias expansion. If `_config.yml` is absent, Aurora starts from an empty object and applies built-in defaults. If YAML syntax is malformed, the build halts immediately with the exact `(line, column)` location—without echoing raw YAML excerpts to logs, preventing accidental secret leakage from unmigrated files.
2. **Aurora 2.x Legacy Normalization**: Selected documented Aurora 2 aliases (such as `aurora_bot` → `dia`, `site.beian` → `footer.beian`, `menu.Home` → `menu.home`, or root-level `waline`/`twikoo`/`valine` blocks) are normalized into canonical Aurora 3 sections with actionable console warnings.
3. **Environment Variable Overrides**: Build-time variables (`ASTRO_SITE`, `ASTRO_BASE`, `PUBLIC_AURORA_*`, `PUBLIC_COMMENT_PROVIDER`, etc.) override their corresponding YAML fields when set to non-empty values.
4. **Strict Zod Schema Validation**: `AuroraConfigSchema` validates every field, enforces strict object keys (unknown keys fail the build with a clear field path instead of failing silently), checks cross-field rules (such as `giscus` IDs and `site_meta.cdn: cn` same-origin constraints), fills defaults, and deep-freezes the resulting config object.

Effective priority is always:

```text
Environment Overrides  >  _config.yml  >  Aurora Built-in Defaults
```

::: tip Why did my YAML change have no effect?
If editing `site.url` or `site.base` in `_config.yml` appears to be ignored, check your `.env` file or CI workflow environment for `ASTRO_SITE` or `ASTRO_BASE`. Because environment overrides win over YAML, unset or update the environment variable and rebuild. See [Environment Variables](/reference/environment) for the complete mapping table.
:::

## YAML Authoring Rules

To avoid common YAML pitfalls and pass strict validation cleanly:

- **Quote hex colors**: In YAML, an unquoted `#` starts a comment! Always wrap hexadecimal colors in quotes, e.g. `color_1: '#24c6dc'`.
- **Quote ISO dates**: Write calendar dates as quoted `YYYY-MM-DD` strings (e.g. `started_date: '2025-01-01'`) so YAML parsers do not coerce them into `Date` objects.
- **Use native YAML booleans**: Write `true` and `false` unquoted.
- **Keep `site.url` origin-only**: `site.url` must be an origin like `https://example.com` without a trailing path, query string, or hash. Subdirectory prefixes belong exclusively in `site.base` (e.g. `base: /blog/`).
- **Never commit private secrets**: Everything inside `_config.yml` and `PUBLIC_*` variables is compiled into a static site or sent to browsers. Database URLs, admin passwords, OAuth client secrets, and API private keys belong on your backend server only.

## Complete Annotated Starting `_config.yml`

Below is a clean, production-ready `_config.yml` covering all 21 top-level sections with safe defaults:

```yaml
site:
  title: My Aurora Blog
  subtitle: A personal blog powered by Aurora
  author: Your Name
  description: A static-first multilingual blog.
  avatar: ''                 # Local /... path under public/ or http(s):// URL
  logo: /favicon.svg
  language: en               # en | zh-CN | zh-TW
  multi_language: true       # false hides language switcher & builds only 'en' routes
  timezone: UTC              # Any valid IANA timezone, e.g. Asia/Shanghai or America/New_York
  started_date: ''           # Optional 'YYYY-MM-DD' for footer running-day counter
  url: https://example.com   # Origin only (no path, query, or hash)
  base: /                    # '/' for root domain, or '/blog/' for subdirectory deployment

site_meta:
  cdn: en                    # en (public CDNs allowed) | cn (strict same-origin zero-external mode)

i18n:
  default_locale: en
  locales: [en, zh-CN]       # Add zh-TW to enable /tw/ Traditional Chinese routes: [en, zh-CN, zh-TW]

theme:
  feature: true              # Show 3-card hero featured layout on the home page
  dark_mode: true            # Default initial theme (dark: true, light: false)
  view_transitions: true     # Smooth Astro ClientRouter transitions while keeping Dia persistent
  profile_shape: diamond     # circle | diamond | rounded
  gradient:
    color_1: '#24c6dc'
    color_2: '#5433ff'
    color_3: '#ff0099'

menu:
  home: true
  tags: true
  categories: true
  archives: true
  about: true
  links: false               # Enable after populating `links` below
  moments: false             # Enable after populating `moments` below
  custom: []                 # Optional custom links or multi-item dropdown menus

socials: []                  # Up to 32 items: [{ label: GitHub, href: 'https://github.com/you', icon: github }]

authors: {}                  # Optional multi-author profiles keyed by author ID/slug

article:
  related_posts:
    enabled: true
    count: 3                 # 1..6 recommended posts scored by series, tags, and categories
  outdated_notice:
    enabled: true
    days: 365                # 30..3650 days since `updated` (or `date`)
  share:
    enabled: true
    copy_markdown: true
    ai_summary: true
    qrcode: true
  code:
    collapse_lines: 28       # Auto-collapse code blocks exceeding 28 lines (0 disables)
  zen_mode: true             # Focus reading toggle in header, Alt+Z shortcut, and Dia drawer

sponsor:
  enabled: false
  message: ''
  methods: []                # Up to 8 methods: [{ name: Ko-fi, url: 'https://ko-fi.com/you', color: '#0fb6d6' }]

analytics:
  umami:
    enabled: false
    script_url: ''
    website_id: ''
  plausible:
    enabled: false
    script_url: ''
    domain: ''
  cloudflare:
    enabled: false
    token: ''

moments: []                  # Microblog entries rendered at /moments/

comments:
  provider: none             # none | giscus | waline | twikoo | valine
  recent_comments:
    enabled: true
    count: 5

dia:
  enabled: true
  mascot: whale              # whale (DeepSeek-chan Live2D & chat) | classic (Aurora orb)
  avatar: ''                 # Optional custom static image/GIF override
  live2d_url: ''             # Optional custom Cubism 4 .model3.json URL
  locale: auto               # auto | en | zh-CN | zh-TW
  tips: []
  ai:
    enabled: true
    endpoint: https://ai-gateway.kilo.ai/api/v1/chat/completions
    model: nvidia/nemotron-3-ultra-550b-a55b:free

footer:
  show_version: true
  show_avatar: true
  statistics:
    page_views: ''
    unique_visitors: ''
  beian:
    number: ''
    link: ''
    police_number: ''
    police_link: ''

footer_links: []             # Optional multi-column custom footer link groups

copy_protection:
  enabled: false             # Appends author, canonical link & license notice when copying prose

busuanzi:
  enabled: false             # Optional live Busuanzi PV/UV counters (disabled in cn mode)

shiki:
  theme: github-dark         # github-dark | github-light | dracula | nord | one-dark-pro | monokai | vitesse-dark | catppuccin-mocha

injects:
  head_css: []               # Up to 10 local /... stylesheets from public/
  scripts: []                # Up to 10 local /... deferred scripts from public/

links: []                    # Up to 200 friend-link cards rendered at /links/

seo:
  keywords: []
  auto_og_image: true        # Generates /og/<slug>.svg 1200x630 cards when post cover is omitted
  llms_txt: true             # Emits /llms.txt and /llms-full.txt for AI citation & search
```

Every section and field is documented with full constraints in [General & Full Schema](/configs/general) and its sibling pages under **Configuration Reference**.

## Asset Delivery Modes: `en` vs `cn`

`site_meta.cdn` controls how Aurora delivers runtime scripts, stylesheets, media, and third-party integrations:

- **`site_meta.cdn: en` (Default)**: Allows standard public-CDN delivery for comment clients, Live2D WebGL runtime (`cubismcore`, `pixi.js`, `pixi-live2d-display`, DeepSeek-chan model), Mermaid v11 fallback diagrams, privacy-gated media embeds (`:::youtube`, `:::bilibili`, `:::codepen`), analytics beacons, Busuanzi counters, and Dia's streaming AI endpoint.
- **`site_meta.cdn: cn` (Strict Same-Origin Mode)**: Enforces zero unapproved third-party browser connections at both build time and runtime:
  - Bundles local Waline client/CSS, Twikoo client, Prism grammars (`/_astro/prismjs/1.28.0/`), Unicode OwO data, and Cap WASM CAPTCHA assets directly inside your `dist/` artifact.
  - Validates that all configured assets (`site.avatar`, `site.logo`, `dia.avatar`, `dia.live2d_url`, `authors.*.avatar`, `sponsor.methods[].qr`, `links[].avatar`, `moments[].images[]`) and Markdown auto-loaded media (`src`, `srcset`, `poster`) are local `/...` paths or match `site.url`'s exact origin.
  - Restricts `comments.provider` to `waline` or `twikoo` with a same-origin backend URL (or `/...` reverse-proxy path); `giscus`, `valine`, Twikoo CloudBase IDs, analytics scripts, Busuanzi, external media embed iframes, external Live2D SDK loading, and Dia remote AI calls are disabled.
  - Note on Waline assets in CN mode: Waline's default emoji set and reaction images are disabled because they load from external public CDNs. `@waline/emojis@1.1.0` declares `GPL-3.0-or-later`; Aurora does not redistribute that asset set in CN mode. This engineering choice does not determine license compatibility.

`site_meta.cdn` is completely independent of `site.language` and `i18n.locales`—a Chinese blog can use `cdn: en`, and an English intranet or compliance-bound blog can use `cdn: cn`. Changing `site_meta.cdn` requires running `pnpm build` and redeploying the entire `dist/` directory. For the full compliance matrix, see [Domains, Base & CN Mode](/deploy/domains-and-base) and [Site Meta & SEO](/configs/site-meta).

## Common Configuration Recipes

| Goal | What to Configure |
| --- | --- |
| **Enable Traditional Chinese (`/tw/`)** | Set `i18n.locales: [en, zh-CN, zh-TW]` and author posts with `lang: zh-TW`. See [Internationalization](/guide/internationalization). |
| **Single-language English blog** | Set `site.multi_language: false` (or `i18n.locales: [en]`) to hide the locale switcher and omit `/cn/` & `/tw/` routes. |
| **Add dropdown menus to header** | Populate `menu.custom` with `{ label: ..., children: [...] }`. See [Menu & Footer Links](/configs/menu). |
| **Publish a Moments microblog** | Add entries to `moments` and set `menu.moments: true`. See [Content Pages & Authors](/configs/page). |
| **Publish a Friend Links wall** | Add entries to `links`, optionally create `src/content/pages/links.md`, and set `menu.links: true`. |
| **Customize DeepSeek-chan AI or switch to classic orb** | Configure `dia.mascot`, `dia.ai.endpoint`, and `dia.ai.model`. See [Dia & DeepSeek-chan](/configs/dia). |
| **Deploy under a GitHub Pages project subpath** | Set `site.url: https://username.github.io` and `site.base: /repo-name/` (or pass `ASTRO_SITE` / `ASTRO_BASE` in CI). |
| **Add ICP / Police filing numbers** | Set `footer.beian.number`, `footer.beian.link`, `footer.beian.police_number`, and `footer.beian.police_link`. |
