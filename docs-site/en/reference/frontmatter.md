# Frontmatter Reference

Both blog posts (`src/content/posts/**/*.md`) and standalone pages (`src/content/pages/**/*.md`) are validated and normalized through `sharedSchema` (`src/content.config.ts`) and `normalizeLegacyData()` (`src/lib/content/normalizer.ts`).

Only **`title`** and **`date`** are required. Unknown custom keys are preserved cleanly in `entry.data.extras` (via `.passthrough()`) without breaking builds.

---

## Type Coercion Conventions

To support smooth migration from Hexo / Aurora 2.x alongside modern Astro authoring, `sharedSchema` accepts flexible YAML input shapes and normalizes them into strict TypeScript types:

- **`scalarOrList`**: Accepts either a single string (`tags: Astro`) or a string array (`tags: [Astro, Search]`) and normalizes to `string[]` (trimmed, empty items removed). For single-string fields using `scalarOrList` (such as `cover` or `legacyPermalink`), the first non-empty string is selected when `cover`, or all entries are merged when `legacyPermalinks`.
- **`booleanLike`**: Accepts native YAML booleans (`true`, `false`), numbers (`1` → `true`, `0` → `false`), or strings (`"true"`, `"yes"`, `"on"`, `"1"` → `true`; `"false"`, `"no"`, `"off"`, `"0"` → `false`). Always prefer native YAML `true` / `false` in new content.

---

## Complete Frontmatter Field Reference

### 1. Core Metadata & Taxonomies

| Field | Accepted YAML Type | Normalized Default | Behavior & Notes |
| --- | --- | --- | --- |
| `title` | `string` (`min 1`) | *required* | Display title, `<title>`, OpenGraph title, and input to the default MD5 `legacyUid` (`post_uid___<exact-title>` or `page_uid___<exact-title>`). |
| `date` | `Date` or ISO date string | *required* | Publication timestamp (`z.coerce.date()`). Quote `'YYYY-MM-DD'` in YAML. Formatted and bucketed in `site.timezone`. |
| `updated` | `Date` or ISO date string | `undefined` | Last-modified timestamp. Emits `article:modified_time`, shows an updated badge in the article hero, and serves as the reference date for `OutdatedNoticeIsland`. |
| `description` | `string` | `undefined` | Meta description, OpenGraph description, article lead summary box, RSS summary source, and `llms.txt` summary. Falls back to `excerpt` or auto-extracted body text when omitted. |
| `excerpt` | `string` | `undefined` | Explicit post card excerpt (`abstracts` is accepted as a legacy fallback alias when `excerpt` is omitted). |
| `abstracts` | `string` | `undefined` | Legacy Aurora 2 alias mapped to `excerpt` if `excerpt` is absent. |
| `preview` | `number` | `undefined` | Custom character limit for the RSS item `<description>` excerpt (defaults to `240` chars when omitted). |
| `tags` | `string \| string[]` | `[]` | Post tags; generates `/tags/<slug>/` pages and contributes `+3` per shared tag in Related Posts scoring. |
| `categories` | `string \| string[]` | `[]` | Post categories; supports slash-separated hierarchies (`Engineering/Frontend` → `/categories/engineering/frontend/`) and contributes `+2` per shared category in Related Posts scoring. |
| `keywords` | `string \| string[]` | `[]` | Page-level `<meta name="keywords">`; overrides site-wide `seo.keywords` when non-empty. |
| `cover` | `string \| string[]` | `undefined` | Hero cover image path or URL (first item used if array). When omitted, OpenGraph falls back to `/og/<slug>.svg` (when `seo.auto_og_image: true`) while the visual banner uses `/assets/default-cover.jpg`. Cross-origin covers fall back to `/assets/default-cover.jpg` in `site_meta.cdn: cn` mode. |
| `photos` | `string[]` | `[]` | Legacy Hexo photo gallery metadata preserved on `data.photos`. |

### 2. Author, Series, Reading UI & Page Navigation

| Field | Accepted YAML Type | Normalized Default | Behavior & Notes |
| --- | --- | --- | --- |
| `author` | `string` or `AuthorObject` | `{ name: 'Aurora', slug: 'blog-author', ... }` (resolves to `site.author`) | Accepts an author ID/name string matching `authors.<id>` in `_config.yml`, or an inline object `{ name?, slug?, avatar?, link?, description?, socials? }`. Generates `/authors/<slug>/` pages automatically. |
| `feature` | `booleanLike` | `false` | Marks the post as eligible for the 3-card Hero Feature showcase when `theme.feature: true`. |
| `pinned` | `booleanLike` | `false` | Displays a **Pinned** badge on cards and pins the post to the top of home listings (`sticky` is accepted as a fallback alias). |
| `sticky` | `booleanLike` | `false` | Legacy Hexo alias mapped to `pinned` when `pinned` is omitted. |
| `series` | `string` | `undefined` | Groups posts sharing the same series name (case-insensitive within the same locale) into an ordered `<SeriesNav />` chapter box above the article prose, and boosts Related Posts score by `+4`. |
| `seriesOrder` | `number` | `undefined` | Numeric chapter position inside `series` (snake_case alias `series_order` also accepted). Ties sort chronologically by `date`. |
| `outdatedNotice` | `booleanLike` | `undefined` (inherits `article.outdated_notice.enabled`) | Per-post override for the outdated content warning banner (snake_case alias `outdated_notice` also accepted). Set `false` on evergreen reference posts. |
| `toc` | `boolean \| string` | `false` | When truthy (e.g. `toc: true`) and headings exist, renders both the collapsible inline TOC and sticky sidebar TOC (`H1`–`H4`). |
| `navbar` | `Array<Record<string, unknown>>` | `[]` | **Pages only (`src/content/pages/`)**: Renders a sticky right-hand sub-navigation sidebar. Each item accepts `{ label \| name \| title, href \| path \| url \| link }`; internal `/...` paths automatically gain `site.base` and locale prefix! |

### 3. Routing, Permalinks & Legacy Identity

| Field | Accepted YAML Type | Normalized Default | Behavior & Notes |
| --- | --- | --- | --- |
| `slug` | `string` | Relative file path without `.md` | Controls the `<slug>` segment in `/post/<slug>/` (posts) or `/page/<slug>/` (pages). Use `slug: about` or `slug: links` on localized files in `src/content/pages/` to target `/cn/about/` or `/cn/links/`. |
| `permalink` | `string` | `undefined` | Explicit custom route path starting with `/` (e.g. `/notes/raft/` or `/2024/raft.html`). Automatically switches `permalinkMode` to `'explicit'`, normalizes canonical URL to a directory route, and emits `.html`/`.htm` redirect files when applicable. |
| `permalinkMode` | `'slug' \| 'uid' \| 'explicit'` | `'slug'` (or `'explicit'` when `permalink` is set) | `'uid'` publishes the post canonically at `/post/<legacyUid>/` while redirecting `/post/<slug>/` to it. |
| `legacyUid` | `string` | `MD5("post_uid___" + title)` (or `"page_uid___" + title`) | Locks a stable historical UID (`uid` is accepted as an alias when `legacyUid` is omitted). Set this before changing an existing post's `title` if you rely on UID routes or `giscus` `{legacyUid}` mapping! |
| `uid` | `string` | Same as `legacyUid` | Alias for `legacyUid` (`legacyUid` takes precedence if both are present). |
| `legacyPermalinks` | `string \| string[]` | `[]` | Historical paths (`/old/post/`, `/2023/post.html`, `/2023/post.htm`, `/2023/post/index.htm`). Merged with `legacyPermalink` and `aliases` to emit static `noindex` HTML redirects and preserve historical `commentPath` on default-locale posts! |
| `legacyPermalink`, `aliases` | `string \| string[]` | `[]` | Merged directly into `legacyPermalinks`. |

### 4. Localization, Comments, Visibility & Migration Passthrough

| Field | Accepted YAML Type | Normalized Default | Behavior & Notes |
| --- | --- | --- | --- |
| `lang` | `string` | `'en'` | Content locale (`en`, `zh-CN`, or `zh-TW`; legacy spellings like `cn`, `zh`, `tw` normalize automatically). Determines whether the entry lives under `/`, `/cn/`, or `/tw/`. |
| `translationKey` | `string` | `undefined` | Links translated files across locales for direct article-to-article language switching and `<link rel="alternate" hreflang="...">` SEO tags. Must be unique per locale. |
| `comments` | `booleanLike` | `true` | Enables or disables the comment widget on this specific post or page (`comment` is accepted and takes precedence when set). |
| `comment` | `booleanLike` | `undefined` | Legacy singular alias for `comments` (takes priority over `comments` if both are present). |
| `commentId` | `string` | `<legacyUid>` (or `<legacyUid>:<locale>` on `/cn/`, `/tw/`) | Explicit override for UID-keyed comment threads (such as `giscus` `mapping: specific` with `term: '{legacyUid}'`). |
| `commentPath` | `string` | First `legacyPermalinks` path (on `en`) or `canonicalPath` | Explicit pathname override passed to Waline, Twikoo, or Valine to attach a historical comment thread after changing URLs. |
| `draft` | `booleanLike` | `false` | When `true`, excludes the entry from all public pages, feeds, search, and sitemaps. |
| `published` | `booleanLike` | `true` | When `false`, excludes the entry from all public output. |
| `hidden` | `booleanLike` | `false` | When `true`, excludes the entry from public listings, routes, feeds, and sitemaps. |
| `rss` | `booleanLike` | `true` | Controls whether a public post appears in localized `/rss.xml` feeds and `/llms.txt` / `/llms-full.txt` (pages never enter RSS). |
| `sitemap` | `booleanLike` | `true` | Controls whether a public post or page appears in `/sitemap.xml` (does not emit HTML `noindex`). |
| `demo` | `booleanLike` | `false` | Internal flag isolating Aurora Live Demo fixtures (`ASTRO_DEMO_BUILD=true`) from ordinary user builds. |
| `rawHtml`, `allowHtml` | `booleanLike` | `true` | Legacy compatibility metadata; executable HTML tags (`<script>`, `<iframe>`, etc.) are always sanitized by `rehypeSecurity`. |
| `type`, `categoryMode`, `data` | `string`, `string`, `unknown` | `undefined` | Accepted without error for Hexo / Aurora 2 frontmatter compatibility. |

---

## Complete Authoring Examples

### Full-Featured Technical Post

```md
---
title: Zero-Copy Serialization in Rust
date: '2026-12-13'
updated: '2026-12-14'
slug: zero-copy-serialization-rust
lang: en
translationKey: zero-copy-rust
description: Designing alignment-safe zero-copy buffers without undefined behavior.
cover: /images/posts/zero-copy.webp
tags: [Rust, Systems, Performance]
categories: [Engineering/Systems]
keywords: [rust, zero-copy, serialization, alignment]
author: alex
series: Low-Latency Rust Systems
seriesOrder: 1
feature: true
pinned: true
toc: true
outdatedNotice: true
comments: true
legacyUid: 7c4a8d09ca3762af61e59520943dc264
legacyPermalinks:
  - /2024/11/zero-copy-rust.html
rss: true
sitemap: true
---

Article prose starts here...
```

### Standalone Page with Sub-Navigation Rail (`src/content/pages/uses.md`)

```md
---
title: Hardware & Software Setup
date: '2026-12-13'
slug: uses
lang: en
translationKey: uses-page
description: My daily editor, terminal, fonts, and desk hardware.
toc: true
comments: false
navbar:
  - label: Open Source Projects
    href: /page/projects/
  - label: Hardware & Uses
    href: /page/uses/
---

## Development Environment

Page content starts here...
```
