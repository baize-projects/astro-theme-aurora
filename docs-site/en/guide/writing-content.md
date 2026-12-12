# Writing Posts & Pages

Aurora 3.0 organizes all authored Markdown through Astro Content Collections defined in `src/content.config.ts`:

- **Posts (`src/content/posts/**/*.md`)**: Blog articles that appear on the home page, archives timeline, 52-week contribution heatmap, tag/category directories, author pages, related-post cards, series navigation, RSS feeds, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, and Pagefind search.
- **Pages (`src/content/pages/**/*.md`)**: Standalone content pages such as `/about/`, `/links/` application instructions, or custom pages like `/page/projects/` and `/page/uses/`.

## Organizing Post Files

You can organize `src/content/posts/` flatly or into arbitrary nested folders by year, language, or topic:

```text
src/content/posts/
├── 2026/
│   ├── distributed-consensus.md       # Default slug: distributed-consensus
│   └── distributed-consensus.zh.md    # Override slug in frontmatter: slug: distributed-consensus
├── notes/
│   └── zig-allocators.md              # Default slug: zig-allocators
└── hello-aurora.md                    # Default slug: hello-aurora
```

### How Post URLs Are Resolved

Unless overridden in frontmatter, a post's canonical URL follows its `lang` and resolved slug:

| Locale (`lang`) | Default Canonical Route (`permalinkMode: slug`) | UID Mode (`permalinkMode: uid`) | Explicit Permalink (`permalink: /notes/raft/`) |
| --- | --- | --- | --- |
| `en` (default) | `/post/<slug>/` | `/post/<legacyUid>/` | `/notes/raft/` |
| `zh-CN` | `/cn/post/<slug>/` | `/cn/post/<legacyUid>/` | `/cn/notes/raft/` |
| `zh-TW` | `/tw/post/<slug>/` | `/tw/post/<legacyUid>/` | `/tw/notes/raft/` |

When `site.base` is set to a subdirectory like `/blog/`, Aurora automatically prepends `/blog` to every generated route, canonical link, asset reference, and internal Markdown link. Always write logical base-free paths (e.g. `/images/diagram.png` or `/about/`) inside your Markdown files.

## Authoring a Blog Post

Every post requires only `title` and `date`. Add optional frontmatter fields as needed for taxonomies, cover images, series grouping, table of contents, or translations:

```md
---
title: Designing Zero-Runtime Static Search
date: '2026-12-13'
updated: '2026-12-14'
slug: zero-runtime-static-search
lang: en
translationKey: static-search-architecture
description: How Aurora combines Astro build-time rendering with locale-isolated Pagefind indexes.
cover: /images/search-architecture.webp
tags:
  - Astro
  - Pagefind
  - Performance
categories:
  - Engineering/Frontend
series: Aurora 3 Architecture Deep Dive
seriesOrder: 2
author: alex
feature: true
pinned: false
toc: true
comments: true
outdatedNotice: true
---

Article body starts here...
```

### Hierarchical Categories & Tags

- **Tags (`tags`)**: Accepts either a single string (`tags: Astro`) or a YAML list (`tags: [Astro, Search]`). Each tag generates a static index at `/tags/<slug>/` (and localized equivalents `/cn/tags/<slug>/`, `/tw/tags/<slug>/`).
- **Categories (`categories`)**: Supports flat names (`Engineering`) as well as slash-separated hierarchies (`Engineering/Frontend`). Hierarchical categories generate clean nested routes such as `/categories/engineering/frontend/` and interactive category tabs on the home page and `/categories/`.

### Featured & Pinned Posts

- **`feature: true`**: Marks the post as eligible for the 3-card Aurora Hero Feature showcase at the top of the home page when `theme.feature: true` is active in `_config.yml`.
- **`pinned: true`** (or legacy alias `sticky: true`): Displays a **Pinned** badge on post cards and prioritizes the post in home listings.

### Multi-Part Article Series (`series` & `seriesOrder`)

Posts that share the same `series` name (matched case-insensitively within the same locale) automatically render an ordered `<SeriesNav />` box above the article body showing all parts in the series and highlighting the reader's current position:

```yaml
series: Compiler Design from Scratch
seriesOrder: 1 # Optional numeric order (alias: series_order); ties sort chronologically by `date`
```

Posts in the same `series` also receive the highest relevance boost (`+4` points) in the automatic **Related Posts** recommender at the bottom of the article.

## Drafts, Visibility & Feed Controls

Aurora provides fine-grained boolean flags in frontmatter to control where an entry appears:

| Frontmatter Flag | Default | Behavior |
| --- | --- | --- |
| `draft` | `false` | When `true`, completely excludes the entry from all public routes, search, feeds, and sitemaps. |
| `published` | `true` | When `false`, excludes the entry identically to `draft: true`. |
| `hidden` | `false` | When `true`, excludes the entry from public listings, archives, taxonomies, feeds, and sitemaps. |
| `rss` | `true` | Set `false` on a public post to omit it from `/rss.xml` (and `/llms.txt` / `/llms-full.txt`) while keeping its HTML page public. |
| `sitemap` | `true` | Set `false` on a public post or page to omit its URL from `/sitemap.xml` (note: this does not add an HTML `noindex` meta tag). |
| `demo` | `false` | Reserved for Aurora Demo showcase fixtures; excluded from ordinary user builds unless `ASTRO_DEMO_BUILD=true`. |

## Authoring Standalone Pages

Files inside `src/content/pages/` use the exact same frontmatter schema as posts and render through `PageDetailView.astro` with full support for KaTeX math, Shiki code blocks, Mermaid diagrams, media embeds, image lightbox, table of contents, sub-navigation sidebars, and comments.

### Built-in Special Pages: `about` and `links`

Two page slugs integrate directly with Aurora's built-in routes:

1. **About Page (`/about/`, `/cn/about/`, `/tw/about/`)**:
   - Create `src/content/pages/about.md` for English, `src/content/pages/about-cn.md` (with `lang: zh-CN`, `slug: about` or `permalink: /about/`) for Simplified Chinese, and `about-tw.md` (`lang: zh-TW`) for Traditional Chinese.
   - If no custom `about` page exists in `src/content/pages/`, Aurora renders a clean built-in `<AboutShowcase />` fallback so `/about/` never 404s.
2. **Friend Links Application Section (`/links/`, `/cn/links/`, `/tw/links/`)**:
   - Create `src/content/pages/links.md` (and localized counterparts with `lang: zh-CN` / `lang: zh-TW` and `slug: links`) to display your link-exchange criteria and site card snippet right below the Friend Links wall (`#link-apply`), alongside optional page comments!

### Custom Pages & Sidebar Sub-Navigation (`navbar`)

Any other Markdown file placed in `src/content/pages/<name>.md` is published at `/page/<slug>/` (and `/cn/page/<slug>/` or `/tw/page/<slug>/` according to its `lang`). You can attach a sticky right-hand sub-navigation rail (`navbar`) and table of contents (`toc: true`) directly in frontmatter:

```md
---
title: Open Source Projects
date: '2026-12-13'
slug: projects
description: Libraries, CLI tools, and papers I maintain.
toc: true
comments: false
navbar:
  - label: All Projects
    href: /page/projects/
  - label: Hardware & Uses
    href: /page/uses/
  - label: GitHub Profile
    href: https://github.com/example
---

## Featured Repositories

Write standard or extended Aurora Markdown here...
```

To link custom pages from your site header or footer, add `/page/projects/` to `menu.custom` or `footer_links` in `_config.yml`—Aurora automatically resolves `/page/projects/` to `/cn/page/projects/` or `/tw/page/projects/` when visitors browse localized routes!

## Static Assets & Images

Store local images, downloadable PDFs, and custom icons under `public/` (for example, `public/images/posts/raft-state.svg`) and reference them with root-relative paths starting with `/`:

```md
![Raft state transition diagram](/images/posts/raft-state.svg)
```

- When `site.base` is configured (e.g. `/blog/`), `remarkAurora` and `rehypeBasePath` automatically rewrite `/images/posts/raft-state.svg` to `/blog/images/posts/raft-state.svg` across Markdown images, links, raw `<figure>` / `<picture>` HTML tags, `poster`, and `srcset` attributes!
- When `cover` is omitted on a post and `seo.auto_og_image: true` (the default) is active, Aurora automatically generates a branded `1200×630` SVG OpenGraph card at `/og/<slug>.svg` for social sharing while using `/assets/default-cover.jpg` for the visual hero banner.

Continue to [Markdown & Rich Syntax](/guide/markdown-syntax) for a complete tour of Aurora's code blocks, containers, math, diagrams, and embeds, or consult the [Frontmatter Reference](/reference/frontmatter) for every accepted field.
