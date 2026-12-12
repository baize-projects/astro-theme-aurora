# SEO, RSS Feeds, Sitemap, SVG OG Cards & LLMs.txt

Aurora 3.0 generates a complete suite of search-engine, social-preview, feed-reader, and AI-citation endpoints statically during `pnpm build`. Always set `site.url` (or `ASTRO_SITE`) to your production origin and `site.base` (or `ASTRO_BASE`) to your deployed base path before building so every emitted absolute URL is accurate.

---

## Summary of Generated Discovery Endpoints

When `site.base` is `/`, the following static resources are emitted at the root (for a subpath such as `site.base: /blog/`, every path below is automatically served under `/blog/...` without unwanted trailing slashes):

| Endpoint | Controlled By | Contents & Behavior |
| --- | --- | --- |
| `/rss.xml` | Automatic (per-post `rss: true`) | RSS 2.0 feed of public English (`lang: en`) posts (`<language>en-US</language>`). |
| `/cn/rss.xml` | `zh-CN` in `activeLocales()` | RSS 2.0 feed of public Simplified Chinese (`lang: zh-CN`) posts (`<language>zh-CN</language>`). |
| `/tw/rss.xml` | `zh-TW` in `activeLocales()` | RSS 2.0 feed of public Traditional Chinese (`lang: zh-TW`) posts (`<language>zh-TW</language>`). |
| `/sitemap.xml` | Automatic (per-entry `sitemap: true`) | XML sitemap covering built-in routes, pagination, taxonomies, public posts, and standalone pages across all active locales. |
| `/robots.txt` | Automatic | `User-agent: *` / `Allow: /` plus the absolute `Sitemap:` URL pointing to `/sitemap.xml`. |
| `/og/<slug>.svg` *(and `/og/cn/<slug>.svg`, `/og/tw/<slug>.svg`)* | `seo.auto_og_image` (default `true`) | Build-time `1200×630` vector OpenGraph preview card for every public post. |
| `/llms.txt` | `seo.llms_txt` (default `true`) | Concise AI discovery index containing navigation links, `/llms-full.txt` pointer, and per-locale post links with 160-char summaries. |
| `/llms-full.txt` | `seo.llms_txt` (default `true`) | Complete sanitized Markdown corpus of all public `rss !== false` posts across active locales, with relative asset/link URLs resolved to absolute URLs. |
| `/route-manifest.json` | Automatic | JSON audit index listing `id`, `title`, `canonicalPath`, `canonicalUrlPath`, `aliases`, `legacyUid`, `commentId`, `commentPath`, `locale`, and `translationKey` for every public post. |

---

## HTML `<head>` SEO, `hreflang` & Structured Data

`BaseLayout.astro` emits comprehensive metadata on every generated HTML page:

1. **Canonical & Feed Autodiscovery**:
   - `<link rel="canonical" href="...">` composed from `site.url` + `site.base` + normalized canonical route.
   - `<link rel="alternate" type="application/rss+xml">` tags advertising `/rss.xml` and active `/cn/rss.xml` / `/tw/rss.xml` feeds.
2. **Verified `hreflang` Alternates**:
   - Emits `<link rel="alternate" hreflang="en|zh-CN|zh-TW">` (plus `hreflang="x-default"` pointing to the English counterpart when available) **only** when two or more real localized counterparts exist (e.g. posts paired via `translationKey`, shared static routes, or authors with posts in multiple locales). Unpaired posts never emit phantom `hreflang` links.
3. **OpenGraph & Twitter Cards**:
   - Emits `og:title`, `og:type` (`article` on posts, `website` elsewhere), `og:url`, `og:locale` (`en_US`, `zh_CN`, `zh_TW`), `og:locale:alternate`, `og:site_name`, `og:description`, `og:image`, and `twitter:card` (`summary_large_image` when an image exists, `summary` otherwise).
   - Article pages additionally emit `article:published_time`, `article:modified_time` (when `updated` is set), and `article:tag` for every tag.
4. **JSON-LD (`application/ld+json`)**:
   - Emits XSS-escaped Schema.org `Article` (on blog posts, including `headline`, `datePublished`, `dateModified`, `author`, `image`, `keywords`, and `url`) or `WebSite` structured data on index and page routes.

---

## Automatic `1200×630` SVG OpenGraph Cards (`seo.auto_og_image`)

When `seo.auto_og_image: true` (the default), `src/pages/og/[...slug].svg.ts` pre-renders a crisp `1200×630` vector card for every public post across all active locales:

- **Visual Design**: Dark auroral canvas (`#0d0b12` / `#171622`) accented by radial glow orbs and a rounded gradient border drawn directly from your `theme.gradient` (`color_1`, `color_2`, `color_3`).
- **Smart CJK & Emoji Grapheme Wrapping (`wrapOgTitleLines`)**: Uses `Intl.Segmenter` (`granularity: 'grapheme'`) with visual-width weighting for CJK ideographs, emojis, and wide Latin capitals to wrap titles cleanly across up to 3 lines without overflowing `1200px`.
- **Metadata Displayed**: Primary category eyebrow, wrapped post title, up to 4 `#tags`, author name, site title, and localized date (formatted in `site.timezone`).
- **Fallback Priority**: Explicit post frontmatter `cover` always wins over `/og/<slug>.svg`; `/og/<slug>.svg` is used automatically whenever `cover` is omitted (or blocked by `site_meta.cdn: cn` cross-origin rules).

---

## `llms.txt` & `llms-full.txt` (`seo.llms_txt`)

Following the community [`llms.txt` specification](https://llmstxt.org/), Aurora makes your technical writing cleanly citable by AI search engines and coding assistants without HTML scraping noise:

- **Inclusion Rules**: Includes only public posts where `draft: false`, `hidden: false`, `published: true`, `demo` matches build mode, and **`rss: true`**. Setting `rss: false` on a post excludes it from RSS, `/llms.txt`, **and** `/llms-full.txt` simultaneously.
- **Markdown Sanitization (`sanitizeMarkdownForShare`)**: In `/llms-full.txt` (and the article Share Bar's **Copy Markdown** / **AI Summary** exports), root-relative Markdown links and image URLs (`/images/foo.png`, `/post/bar/`) are resolved into full absolute URLs using `site.url` and `site.base` so external tools never encounter broken relative paths.
- **Opting Out**: Set `seo.llms_txt: false` in `_config.yml` to replace the article listings in both files with a single `# <site.title>` header line.

---

## Visibility & Indexing Matrix

| Post / Page Frontmatter | HTML Page Built? | In Pagefind Search? | In `/rss.xml` & `/llms*.txt`? | In `/sitemap.xml`? |
| --- | --- | --- | --- | --- |
| Default (`published: true`) | Yes | Yes | Yes *(posts only)* | Yes |
| `rss: false` | Yes | Yes | **No** | Yes |
| `sitemap: false` | Yes *(no `noindex` tag)* | Yes | Yes *(posts only)* | **No** |
| `draft: true` / `published: false` / `hidden: true` | **No** | **No** | **No** | **No** |
