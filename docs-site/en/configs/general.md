# General Configuration & Full Schema

The root `_config.yml` file is the single source of truth for site-level settings in Aurora 3.0. Every section and field is validated at build time by `AuroraConfigSchema` (`src/lib/config-schema/`).

- **All fields are optional**: Omitted sections or keys receive the exact schema defaults documented below.
- **Strict key checking (`.strict()`)**: Unrecognized keys inside any canonical section fail the build immediately with a precise field path (e.g. `site.unknown_key`) so typos never fail silently.
- **Resolution precedence**: **Environment Overrides > `_config.yml` > Schema Defaults**.

---

## Index of All 21 Top-Level Configuration Sections

| Top-Level Key | Purpose | Detailed Reference |
| --- | --- | --- |
| `site` | Site identity, author, avatar/logo, language, multi-language toggle, IANA timezone, running-day start date, canonical origin, and base path | [Below (`site`)](#site-identity-url-section-site) |
| `site_meta` | Asset delivery policy (`cdn: en` vs strict zero-external `cdn: cn`) | [Site Meta & SEO](/configs/site-meta) |
| `i18n` | Fixed English root locale (`default_locale: en`) and active locale list (`en`, `zh-CN`, `zh-TW`) | [Below (`i18n`)](#internationalization-section-i18n) & [Routing](/configs/routing) |
| `theme` | Home featured layout, initial dark/light mode, Astro View Transitions, avatar shape, and 3-stop auroral gradient | [Theme & Appearance](/configs/theme) |
| `menu` | Built-in navigation toggles (`home`, `tags`, `categories`, `archives`, `about`, `links`, `moments`) and `custom` dropdown menus | [Menu & Footer Links](/configs/menu) |
| `socials` | Up to 32 external social profile links with 18 built-in vector icons | [Social Links](/configs/social) |
| `authors` | Optional multi-author profiles keyed by author ID/slug (`/authors/<slug>/`) | [Content Pages & Authors](/configs/page) |
| `article` | Related posts, outdated content notices, share bar (`copy_markdown`, `ai_summary`, `qrcode`), code auto-collapse threshold, and Zen mode | [Article & Reading](/configs/post) |
| `sponsor` | Multi-method reader sponsorship / tip popover (`qr` images and external `url` buttons) | [Article & Reading](/configs/post#sponsorship-tip-jar-sponsor) |
| `analytics` | Privacy-respecting Umami, Plausible, and Cloudflare Web Analytics integrations | [Integrations & Analytics](/configs/integrations) |
| `moments` | Up to 500 microblog entries rendered at `/moments/` | [Content Pages & Authors](/configs/page#moments-microblog-moments) |
| `comments` | Active comment provider (`none`, `giscus`, `waline`, `twikoo`, `valine`), sidebar Recent Comments, and provider client options | [Integrations & Analytics](/configs/integrations#comments-comments) |
| `dia` | DeepSeek-chan (`whale` Live2D + streaming AI reading assistant) or `classic` Aurora floating orb | [Dia & DeepSeek-chan](/configs/dia) |
| `footer` | Version/avatar toggles, manual display statistics, and ICP / police filing numbers | [Below (`footer`)](#footer-section-footer) |
| `footer_links` | Up to 8 custom multi-column footer navigation groups | [Menu & Footer Links](/configs/menu#multi-column-footer-links-footer-links) |
| `copy_protection` | Localized author, canonical URL, and CC license attribution appended when copying prose | [Article & Reading](/configs/post#prose-copy-protection-copy-protection) |
| `busuanzi` | Optional live Busuanzi PV/UV counters (disabled in `cn` mode) | [Integrations & Analytics](/configs/integrations#busuanzi-visitor-counters-busuanzi) |
| `shiki` | Build-time dark-mode Shiki syntax theme (8 bundled themes) | [Markdown & Shiki](/configs/markdown) |
| `injects` | Up to 10 local `/...` stylesheets (`head_css`) and 10 deferred scripts (`scripts`) from `public/` | [Integrations & Analytics](/configs/integrations#custom-stylesheets-scripts-injects) |
| `links` | Up to 200 categorized friend-link cards rendered at `/links/` | [Content Pages & Authors](/configs/page#friend-links-links) |
| `seo` | Site-wide fallback keywords, automatic `1200×630` SVG OpenGraph cards (`auto_og_image`), and `/llms.txt` + `/llms-full.txt` generation (`llms_txt`) | [Site Meta & SEO](/configs/site-meta#seo-ai-discovery-seo) |

---

## Site Identity & URL Section (`site`)

```yaml
site:
  title: My Aurora Blog
  subtitle: A personal blog powered by Aurora
  author: Your Name
  description: A static-first multilingual blog.
  avatar: /images/avatar.png
  logo: /favicon.svg
  language: en
  multi_language: true
  timezone: Asia/Shanghai
  started_date: '2025-01-01'
  url: https://example.com
  base: /
```

| Field | Type | Schema Default | Validation Limits & Notes |
| --- | --- | --- | --- |
| `site.title` | `string` | `'My Aurora Blog'` | Trimmed non-empty string, `1..120` chars. Env override: `PUBLIC_AURORA_TITLE`. |
| `site.subtitle` | `string` | `''` | Trimmed string, `0..240` chars. Displayed in the header brand beneath `site.author` (falls back to `'AURORA 3.0'` when empty). Env override: `PUBLIC_AURORA_SUBTITLE`. |
| `site.author` | `string` | `'Author'` | Trimmed non-empty string, `1..120` chars. Default author name for posts, sidebar profile card, and copyright notice. Env override: `PUBLIC_AURORA_AUTHOR`. |
| `site.description` | `string` | `''` | Trimmed string, `0..500` chars. Fallback `<meta name="description">`, OpenGraph description, sidebar bio, RSS description, and `llms.txt` header summary. Env override: `PUBLIC_AURORA_DESCRIPTION`. |
| `site.avatar` | `assetReference` | `''` | `''`, local `/...` path under `public/`, or `http(s)://` URL. In `site_meta.cdn: cn` mode, must be local `/...` or same-origin with `site.url`. Env override: `PUBLIC_AURORA_AVATAR`. |
| `site.logo` | `assetReference` | `'/favicon.svg'` | Browser `<link rel="icon">`, header brand logo, and fallback avatar. Subject to `cn` same-origin rule. Env override: `PUBLIC_AURORA_LOGO`. |
| `site.language` | `'en' \| 'zh-CN' \| 'zh-TW'` | `'en'` | Component fallback locale. Legacy aliases (`cn`, `zh`, `tw`, etc.) normalize automatically. Env override: `PUBLIC_AURORA_LOCALE`. |
| `site.multi_language` | `boolean` | `true` | Legacy alias: `multiLanguage`. When `false`, hides the language switcher and builds only default `'en'` routes. |
| `site.timezone` | `string` (IANA TZ) | `'UTC'` | Trimmed string, `1..80` chars, validated via `Intl.DateTimeFormat`. Controls civil dates in archives, the 52-week contribution heatmap, formatted post dates, and `llms-full.txt`. |
| `site.started_date` | `configDate` (`YYYY-MM-DD` or `''`) | `''` | Legacy alias: `startedDate`. Must be a real calendar date (e.g. `'2024-02-30'` is rejected). Drives footer running-day count and copyright start year. Quote in YAML. Env override: `PUBLIC_AURORA_STARTED_DATE`. |
| `site.url` | `siteUrl` | `'https://example.com'` | Origin-only `http(s)://` URL (`pathname === '/'`, no query, no fragment, no `user:pass@`). Env override: `ASTRO_SITE`. |
| `site.base` | `basePath` | `'/'` | `'/'` or slash-bounded subpath such as `'/blog/'` (no `//`, `?`, `#`, spaces, `\`, `.` or `..`). Env override: `ASTRO_BASE`. |

---

## Internationalization Section (`i18n`)

```yaml
i18n:
  default_locale: en
  locales: [en, zh-CN] # Optional third locale: [en, zh-CN, zh-TW]
```

| Field | Type | Schema Default | Validation Limits & Notes |
| --- | --- | --- | --- |
| `i18n.default_locale` | `'en'` (literal) | `'en'` | Fixed to `'en'` so unprefixed root URLs remain canonical and deterministic. |
| `i18n.locales` | `Array<'en' \| 'zh-CN' \| 'zh-TW'>` | `['en', 'zh-CN']` | `1..3` unique locales; **must include `'en'`**. Adding `'zh-CN'` generates `/cn/...` and `/cn/rss.xml`; adding `'zh-TW'` generates `/tw/...` and `/tw/rss.xml`. |

---

## Footer Section (`footer`)

```yaml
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
```

| Field | Type | Schema Default | Validation Limits & Notes |
| --- | --- | --- | --- |
| `footer.show_version` | `boolean` | `true` | Appends the Aurora theme version (e.g. `Aurora v3.0.1`) in the footer attribution line. |
| `footer.show_avatar` | `boolean` | `true` | Displays the shaped author avatar (or `✦` mark when `site.avatar` is empty) in the right column of the footer. |
| `footer.statistics.page_views` | `string` | `''` | Manual static display string (`0..40` chars) shown when `busuanzi.enabled` is `false`. Env override: `PUBLIC_AURORA_PAGE_VIEWS`. |
| `footer.statistics.unique_visitors` | `string` | `''` | Manual static display string (`0..40` chars) shown when `busuanzi.enabled` is `false`. Env override: `PUBLIC_AURORA_UNIQUE_VISITORS`. |
| `footer.beian.number` | `string` | `''` | Optional ICP filing number (`0..100` chars). Legacy `site.beian.number` normalizes here automatically. Env override: `PUBLIC_AURORA_BEIAN_NUMBER`. |
| `footer.beian.link` | `httpUrl \| ''` | `''` | Optional absolute `http(s)://` URL (e.g. `https://beian.miit.gov.cn/`). Env override: `PUBLIC_AURORA_BEIAN_LINK`. |
| `footer.beian.police_number` | `string` | `''` | Optional public-security filing number (`0..120` chars). Legacy `site.police_beian` / `police_beian` normalizes here. Env override: `PUBLIC_AURORA_POLICE_BEIAN_NUMBER`. |
| `footer.beian.police_link` | `httpUrl \| ''` | `''` | Optional absolute `http(s)://` URL for the police filing record. Env override: `PUBLIC_AURORA_POLICE_BEIAN_LINK`. |

---

## Primitive Validation Types Reference

Throughout the Configuration Reference, schema tables refer to these shared Zod primitives from `src/lib/config-schema/primitives.ts`:

| Primitive Name | Accepted Format |
| --- | --- |
| `httpUrl` | Trimmed absolute `http://` or `https://` URL without embedded `username` or `password`. |
| `localAssetPath` | Safe site-relative path starting with `/` (must not start with `//`, contain `\`, control characters, or `.` / `..` path segments). |
| `assetReference` | Empty string `''`, a `localAssetPath` (`/images/foo.png`), or an `httpUrl` (`https://...`). In `site_meta.cdn: cn` mode, non-empty values must be local or match `site.url`'s origin. |
| `safeExternalHref` | `httpUrl`, `mailto:...`, or `tel:...`. |
| `safeNavigationHref` | `localAssetPath` (`/about/`), `httpUrl`, `mailto:...`, or `tel:...`. |
| `color` | Hexadecimal CSS color matching `^#[\da-f]{3,4}(?:[\da-f]{2}){0,2}$` (`#RGB`, `#RGBA`, `#RRGGBB`, or `#RRGGBBAA`). Always quote in YAML! |
| `localizedLabel` | Either a non-empty string (`1..60` chars) OR a strict object `{ en: string(1..60), 'zh-CN'?: string(0..60), 'zh-TW'?: string(0..60) }`. |
| `configDate` | Empty string `''` or a real calendar date in `YYYY-MM-DD` format verified against UTC calendar rollover. |
