# Site Meta, Asset Delivery & SEO (`site_meta` & `seo`)

This reference documents two closely related top-level sections in `_config.yml`:
- **`site_meta`**: Controls build-time static asset & runtime network delivery (`en` vs `cn`).
- **`seo`**: Controls site-wide meta keywords, automatic `1200×630` SVG OpenGraph card generation, and AI discovery endpoints (`/llms.txt` & `/llms-full.txt`).

---

## Asset Delivery Policy (`site_meta`)

```yaml
site_meta:
  cdn: en # en | cn
```

| Field | Type | Schema Default | Validation Limits & Notes |
| --- | --- | --- | --- |
| `site_meta.cdn` | `'en' \| 'cn'` | `'en'` | Build-time asset and network policy selector. There is **no** environment variable override and no runtime fallback—changing between `en` and `cn` requires running `pnpm build` and redeploying `dist/`. |

### What `site_meta.cdn` Controls

1. **`en` (Default — Standard Public-CDN Mode)**:
   - Allows external `http(s)://` URLs for avatars, logos, post covers, friend-link icons, QR images, Moments photos, and Markdown media.
   - Allows all four comment providers (`giscus`, `waline`, `twikoo`, `valine`), external Live2D SDK loading + streaming AI chat (`dia.ai`), Mermaid v11 CDN fallback diagrams, click-to-load media embed iframes (`:::youtube`, `:::bilibili`, `:::codepen`), third-party `analytics`, and `busuanzi`.
2. **`cn` (Strict Same-Origin Zero-External Mode)**:
   - Enforces at build time (`AuroraConfigSchema.superRefine`) that `site.avatar`, `site.logo`, `dia.avatar`, `dia.live2d_url`, `authors.*.avatar`, `sponsor.methods[].qr`, `links[].avatar`, and `moments[].images[]` are either empty, local `/...` paths, or `http(s)://` URLs matching `site.url`'s exact origin.
   - Copies self-hosted Waline, Twikoo, Prism (`/_astro/prismjs/1.28.0/`), Unicode OwO, and Cap WASM CAPTCHA files into `dist/`.
   - Restricts `comments.provider` to `none`, `waline`, or `twikoo` with a same-origin endpoint or `/...` reverse-proxy path (`giscus`, `valine`, and Twikoo CloudBase IDs fail validation; `comments.waline.reaction: true` normalizes to `false` with a warning).
   - Strips cross-origin auto-loaded media attributes in Markdown HTML (`rehypeSecurity`) and falls back cross-origin post `cover` values to `/assets/default-cover.jpg`.
   - Skips external Live2D scripts, remote `dia.ai` calls, Mermaid v11 CDN scripts, rich media embed `<iframe>` activation, `analytics`, and `busuanzi`.
   - See [Domains, Base & CN Mode](/deploy/domains-and-base#3-strict-same-origin-mode-site-meta-cdn-cn) for the full deployment checklist and Nginx reverse-proxy example.

::: tip Legacy Aurora 2.x `site_meta` Fields
In Aurora 2.x, `site_meta` also held `description`, `favicon`, `author`, and comma-separated `keywords`. If `normalizeLegacyConfig()` encounters those four legacy keys inside `site_meta`, it automatically maps them to `site.description`, `site.logo`, `site.author`, and `seo.keywords` (when those target fields are not already set) and emits a one-line migration warning. New configurations should write them directly under `site` and `seo`.
:::

---

## SEO & AI Discovery (`seo`)

```yaml
seo:
  keywords:
    - Astro
    - Distributed Systems
    - TypeScript
  auto_og_image: true
  llms_txt: true
```

| Field | Type | Schema Default | Validation Limits & Notes |
| --- | --- | --- | --- |
| `seo.keywords` | `string[]` | `[]` | Up to `40` trimmed non-empty strings, each `1..80` characters. Emitted as `<meta name="keywords">` when a post or page does not define its own frontmatter `keywords`. |
| `seo.auto_og_image` | `boolean` | `true` | Generates deterministic `1200×630` vector OpenGraph preview cards at `/og/<slug>.svg` (and `/og/cn/<slug>.svg`, `/og/tw/<slug>.svg`) for every public post and uses them as `og:image` / `twitter:image` whenever frontmatter `cover` is omitted. |
| `seo.llms_txt` | `boolean` | `true` | Populates `/llms.txt` (navigation + per-locale article summary index) and `/llms-full.txt` (complete sanitized Markdown corpus of all public `rss !== false` posts). When `false`, both files emit a minimal `# <site.title>` stub without listing articles. |

### OpenGraph Image Resolution Priority

For any blog post, `sitePostSeoImage()` resolves `<meta property="og:image">` and `<meta name="twitter:image">` in the following order:

1. **Explicit Post `cover`**: Used first (provided it passes same-origin validation when `site_meta.cdn: cn` is active). Also activates the blurred ambient photo backdrop behind the hero header.
2. **Auto-Generated SVG OG Card (`/og/<slug>.svg`)**: Used when `cover` is omitted (or rejected in `cn` mode) and `seo.auto_og_image` is `true`. Note that `BaseLayout.astro` intentionally skips blurring `/og/*.svg` text cards into the ambient page background, keeping the hero clean!
3. **Default Cover (`/assets/default-cover.jpg`)**: Used when both `cover` is absent and `seo.auto_og_image` is `false`.

See [SEO, Feeds, OG & LLMs.txt](/reference/seo-feeds) for full details on generated endpoints, `hreflang`, and JSON-LD structured data.
