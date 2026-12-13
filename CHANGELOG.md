# Changelog

## Unreleased

## [3.1.0] - 2026-12-13

### DeepSeek-chan & Dia companion (`dia`)

- Added dual mascot modes under `dia.mascot`: `whale` (DeepSeek-chan "DaFeiYu" Cubism 4 Live2D WebGL stage with 9 expressions, bust/full camera framing toggle, persistent white-rice feeding counter, and minimize/restore pill) and `classic` (Aurora floating gradient orb with cursor-tracking eyes).
- Added `DiaChatDrawer`, a page-context-aware streaming AI reading assistant supporting OpenAI-compatible SSE (`dia.ai.endpoint` and `dia.ai.model`), collapsible reasoning/thought blocks (`reasoning` / `reasoning_content`), route-scoped conversation history, and Chinese-default persona resolution (`dia.locale`).
- Added custom static portrait override (`dia.avatar`), custom Cubism 4 model descriptor support (`dia.live2d_url`), automatic `prefers-reduced-motion` handling, mobile viewport hiding, and zero-external-request fallback in `site_meta.cdn: cn` mode.

### Extended Markdown, code & diagram pipeline

- Added `:::code-group` accessible multi-tab code blocks, Shiki line-level comment directives (`[!code ++]`, `[!code --]`, `[!code focus]`, `[!code warning]`, `[!code error]`) stripped cleanly before copy, and smart long-code auto-collapsing (`article.code.collapse_lines`, plus per-fence `collapse=N` and `expand` flags).
- Added five-color GitHub Alerts (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), `:::details` collapsible containers, hover/focus accessible footnote popovers, `.media-gallery` grids, and SVG/diagram-zoomable `LightboxIsland`.
- Added zero-dependency build-time static SVG rendering (`mermaid-lite`) for `flowchart`/`graph` and `sequenceDiagram` blocks (working offline, without JavaScript, and in `site_meta.cdn: cn`), paired with lazy Mermaid v11 client upgrades in `en` mode.
- Added privacy-friendly click-to-load media embed cards (`:::youtube`, `:::bilibili`, `:::codepen`) that disable external iframes automatically in `site_meta.cdn: cn` mode.

### Reading experience, community pages & SEO/AI discovery

- Added Zen focus reading mode (`article.zen_mode` header toggle, `Alt + Z` shortcut, and Dia drawer control) and Astro `<ClientRouter />` View Transitions (`theme.view_transitions`) keeping Dia and Analytics islands persistent across navigations.
- Added `ArticleShareBarIsland` (Copy Link, base-resolved Copy Markdown, AI Summary prompt copy + ChatGPT/Claude/Perplexity launchers, zero-dependency offline Reed-Solomon SVG QR code popover, native Web Share, X/Weibo links) and multi-method `sponsor` popovers.
- Added multi-part `series` / `seriesOrder` chapter navigation, client-side `outdated_notice` banners, tag/category/series-scored `related_posts`, and code-safe prose `copy_protection`.
- Added `/moments/` microblog (`moments`), `/links/` hexagonal avatar wall with Random Visit and `#link-apply` page integration, multi-author profiles (`authors`, `/authors/<slug>/`), 52-week `ContributionHeatmap` on `/archives/`, `menu.custom` dropdowns, multi-column `footer_links`, 18 built-in SVG social icons, 8 bundled `shiki.theme` options, `injects` (`head_css` / `scripts`), DNT/GPC-aware `analytics` (Umami, Plausible, Cloudflare), and `busuanzi`.
- Added Traditional Chinese (`zh-TW`, `/tw/`) locale routing alongside `en` and `zh-CN`, `site.multi_language`, IANA `site.timezone`, build-time `1200×630` `/og/<slug>.svg` OpenGraph cards (`seo.auto_og_image`), `/llms.txt` and `/llms-full.txt` AI discovery endpoints (`seo.llms_txt`), `.html` / `.htm` / `index.htm` legacy permalink redirects, and strict zero-external-origin `site_meta.cdn: cn` validation across all configured assets, media, and comment endpoints.

### Documentation & architecture

- Decoupled config schemas, loaders, Remark/Rehype transforms, Dia engine modules, and modular CSS stylesheets for single-responsibility maintainability.
- Rewrote and completed all 71 English and Chinese VitePress documentation pages (`docs-site/en/**` and `docs-site/cn/**`) and synchronized bilingual root `README.md` / `README.zh-CN.md`.

## [3.0.1] - 2026-10-05

### Asset delivery

- Added `site_meta.cdn: en | cn`, independent of site language. The default `en` preserves Aurora 3.0.0 public-CDN provider loading; `cn` serves Aurora-managed static runtime assets from the built site.
- Localized Valine and its LeanCloud SDK, Twikoo HTTP/CloudBase clients, Waline JavaScript/CSS, Twikoo Prism components/themes and OwO data, and Cap CAPTCHA JavaScript/WASM/fallback dependencies.
- Comment backends and service APIs remain external. CN disables Valine's built-in remote emoji picker and Waline's default remote emoji/reaction resources. `@waline/emojis@1.1.0` declares `GPL-3.0-or-later`; Aurora does not redistribute that asset set in CN.

### Compatibility and reliability

- Preserved EN provider behavior, comment identity, Recent Comments, provider code splitting, and the static architecture.
- Added root and nested-base support for CN assets in production and development, safe JavaScript URL generation for special base paths, and default configuration fallback when the optional config file is absent.
- Expanded browser and network regression coverage for comment-provider interactions and optional assets.

### Distribution

- Added generated `THIRD_PARTY_NOTICES.txt`, deployable `_licenses` material, embedded dependency/version provenance, hashwx corresponding source, and artifact-oriented redistribution inventory drift checks.
- Included available upstream license/source material. Some upstream packages supply license declarations without standalone notice files; Aurora preserves those declarations and their provenance.

### Documentation

- Completed bilingual end-user guides for configuration, content, deployment, comments, SEO/feeds, environment variables and troubleshooting; expanded navigation and schema reference.

## [3.0.0] - 2026-09-24

Aurora 3.0 is the Stable Astro release of Aurora. It preserves the auroral visual system while rendering content, routes, search indexes, and metadata at build time. Focused Vue islands provide interaction without making article content depend on JavaScript.

### Experience and publishing

- Restored responsive Aurora layouts across Home, articles, Links, About, taxonomy, archives, pagination, light/dark themes, Dia, and Footer. The Footer can display the package version, manual statistics, and running days.
- Added static English (`en`, unprefixed) and Simplified Chinese (`zh-CN`, `/cn/`) routes, translated UI and content, locale switching, and locale-aware search and metadata.
- Added Pagefind search and one Markdown pipeline with GFM, build-time KaTeX, and Shiki. The bilingual Demo Showcase includes isolated `demo: true` content and fixtures; ordinary builds exclude them.
- Generated English/Chinese RSS, sitemap, robots, canonical and alternate-language metadata with explicit site origin and base-path handling. Root and nested-base deployments, including the combined GitHub Pages Docs/Demo artifact, are supported.

### Configuration and comments

- Added a validated root `_config.yml` with Zod schema errors and selected Aurora 2 aliases. Effective priority is environment overrides > `_config.yml` > defaults.
- Made giscus, Waline, and Twikoo first-class comment integrations. Valine remains a legacy runtime. Waline and Twikoo can populate Recent Comments when their services are configured.
- Removed the Gitalk runtime and its browser secret flow. Bilingual Gitalk-to-giscus guidance covers Discussion mapping and verification; comment records do not migrate automatically.
- Hardened provider configuration, comment identity, giscus term handling, feed output, and generated static assets through release checks.

### Migrating from Aurora 2

- Aurora 2's Hexo/Vue runtime is replaced by Astro's static architecture. The root `_config.yml` remains familiar in concept but uses a different validated schema; review unsupported legacy fields before moving settings.
- Preserve and compare old URLs, permalinks, title-hash identities, and comment records before cutover. Gitalk Issue-to-Discussion conversion requires mapping verification; historical comment continuity is not guaranteed automatically.
- Set the site origin and deployment base explicitly, especially for GitHub Pages or nested paths. Use internal locale identifiers `en` and `zh-CN` when migrating translated content.
- Follow the bilingual [migration guide](docs-site/en/upgrade/from-aurora-2.md) and [configuration reference](docs-site/en/configs/general.md) for deployment details.

## 3.0.0-rc.2

Aurora 3.0 RC2 is a release candidate for migration testing and bilingual site validation. It is not a stable release.

### Internationalization

- Added static English and Simplified Chinese route families while retaining unprefixed English URLs.
- Added localized Aurora UI, accessible desktop/mobile language switching, and translated content pairs through optional `lang` and `translationKey` frontmatter.
- Added locale-aware listings, taxonomy counts, RSS, sitemap, canonical/hreflang metadata, HTML language, OpenGraph locale, and Pagefind indexes.
- Added a bilingual Demo and a bilingual VitePress documentation site with an internationalization guide.

### Compatibility

- Preserved legacy slugs, permalinks, title-hash UID inputs, `.html` aliases, route manifests, and default-locale comment identity behavior.
- Kept Astro responsible for static routing, content, HTML, SEO, taxonomy, and Markdown rendering; Vue remains limited to focused islands.

### Infrastructure and validation

- Updated current repository metadata and Pages links to `yanpuzhen/astro-theme-aurora` and its canonical GitHub Pages site.
- Added static i18n, Docs, Demo, Pages artifact, and README verification gates.
- Verified root and nested-base builds, bilingual browser switching/search, no-JavaScript readability, and the combined GitHub Pages artifact.

### Known limitations

- Production comment-provider records and continuity were not available for direct verification.
- Pixel-level parity against the old runtime remains source-based because the old runtime and production corpus were unavailable.
- Optional author routes, comment counts/recent-comment data, math, complete fence metadata, and responsive image-source coverage remain conditional on a real migration corpus.

## 3.0.0-rc.1 - Release Candidate

Aurora 3.0 is the Astro-based evolution of Aurora. This release candidate is intended for migration testing and feedback; it is not a stable release.

### Highlights

- Static Astro rendering with Content Collections and a single Remark/Rehype/Shiki Markdown pipeline.
- Focused Vue islands for search, comments, lightbox, code copy, Dia, theme persistence, and mobile navigation.
- Pagefind search with Chinese, English, and mixed-language fixture coverage.
- Responsive Aurora styling, dark/light theme support, no-JavaScript-readable pages, and base-path deployment.

### Added

- Legacy frontmatter normalization, MD5 title-hash UIDs, explicit permalinks, `.html` compatibility redirects, and route collision checks.
- Static posts, pages, pagination, tags, categories, archives, RSS, sitemap, robots, canonical metadata, OpenGraph, and JSON-LD.
- Provider adapters and identity aliases for Gitalk, Valine, Twikoo, and Waline.
- Release documentation, environment placeholders, repository metadata, and GitHub Actions validation.

### Changed

- Astro owns routing and HTML generation; the former Hexo/Vue SPA, Vue Router, runtime article API, and `/api/*.json` generation are not included.
- Pagefind replaces the runtime search store.
- Markdown scripts are removed or inert by default. Trusted embeds require an explicit reviewed integration.

### Legacy compatibility

Legacy compatibility is validated with legacy-shaped fixtures and route manifests. Existing production comment threads, changed slugs, and a complete real article corpus still require site-specific verification.

### Validation

The RC validation suite covers clean static output, route and identity regressions, Pagefind, root and nested base paths, browser interaction, and no-JavaScript content. The final release checklist records the exact command results for this publication.

### Known limitations

- Production comment-provider records and continuity were not available for direct verification.
- Pixel-level parity against the old runtime was source-based because the old runtime and production corpus were unavailable.
- Optional author routes, comment counts/recent-comment data, complete fence metadata, and responsive image-source coverage remain conditional on a real migration corpus.
