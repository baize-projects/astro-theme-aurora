# Domains, Base Paths, Legacy Permalinks & CN Mode

This page covers the three deployment boundaries that matter most for real-world production sites:
1. **`site.url` and `site.base` subpath rules**
2. **Legacy `.html` / `.htm` / `index.htm` permalinks and comment identity continuity**
3. **`site_meta.cdn: cn` strict zero-external-origin compliance checklist**

---

## 1. Origin (`site.url`) vs Base Path (`site.base`)

Aurora strictly separates the **HTTP(S) origin** from the **URL path prefix** so canonical metadata, RSS feeds, `sitemap.xml`, `llms.txt`, Pagefind WASM workers, and Markdown assets compose without ambiguity:

| Field / Env Override | Schema Rule | Valid Examples | Invalid Examples (Fails Build) |
| --- | --- | --- | --- |
| `site.url` (`ASTRO_SITE`) | Origin-only `http://` or `https://` URL (`pathname === '/'`, no query, no hash, no `user:pass@`) | `https://example.com`<br>`https://alice.github.io`<br>`http://localhost:4321` | `https://example.com/blog/` *(path in `url`)*<br>`example.com` *(missing protocol)* |
| `site.base` (`ASTRO_BASE`) | Either `'/'` OR a slash-bounded path starting and ending with `'/'` (no `//`, `?`, `#`, spaces, `\`, `.` or `..` segments) | `/`<br>`/blog/`<br>`/team/engineering/` | `blog` *(missing slashes)*<br>`/blog` *(missing trailing `/`)*<br>`/blog//notes/` *(double slash)* |

### Subpath Authoring Rules (`site.base: /blog/`)

When deploying under a subpath such as `/blog/`:

- **Write logical base-free paths in Markdown & `_config.yml`**: Always write `/images/avatar.png` or `href: /about/`—never hard-code `/blog/images/avatar.png`.
- **Automatic Build-Time Rewriting**:
  - `remarkAurora` and `rehypeBasePath` rewrite Markdown links, images, and raw HTML `href`, `src`, `poster`, `srcset`, and `imagesrcset` attributes to include `site.base`.
  - Static files keep their exact extensions without unwanted trailing slashes (`/blog/rss.xml`, `/blog/cn/rss.xml`, `/blog/sitemap.xml`, `/blog/robots.txt`, `/blog/llms.txt`, `/blog/og/my-post.svg`, `/blog/favicon.svg`), while HTML directory routes always end with `/` (`/blog/post/my-post/`, `/blog/cn/archives/`).
  - `SearchIsland` passes `import.meta.env.BASE_URL` directly to Pagefind so `/blog/pagefind/pagefind.js` and localized search result links resolve below `/blog/`.
- **Test Subpath Builds Locally**:
  ```bash
  ASTRO_SITE=https://example.com ASTRO_BASE=/blog/ pnpm build
  node scripts/serve-static-base.mjs
  ```

---

## 2. Historical `.html` / `.htm` / `index.htm` Permalinks & Comment Identity

Sites migrating from Hexo / Aurora 2.x (or Hugo/Jekyll) often have years of indexed `.html` or `.htm` URLs and external comment database records keyed to those historical paths. Aurora 3.0 preserves both **URL reachability** and **comment thread continuity** statically.

### Canonical Directory Routes & Static Redirect Endpoints

In Aurora 3.0, every post renders its primary HTML page at a clean directory route (`dist/<canonical-route>/index.html`, served as `/<canonical-route>/`), while automatically emitting static `<meta http-equiv="refresh">` + `<link rel="canonical">` + `<meta name="robots" content="noindex">` redirect files for historical extensions:

| Input Frontmatter | Canonical Route | Emitted Compatibility Endpoints |
| --- | --- | --- |
| Default `slug: hello` | `/post/hello/` | `/post/hello.html` (plus `/post/<legacyUid>/` when different) |
| `permalink: /2024/08/raft.html` | `/2024/08/raft/` | `/2024/08/raft.html` |
| `permalink: /2024/08/raft.htm` | `/2024/08/raft/` | `/2024/08/raft.htm` and `/2024/08/raft.html` |
| `legacyPermalinks: [/old/index.html]` | Current canonical route | `/old/` (`dist/old/index.html`) |
| `legacyPermalinks: [/old/index.htm]` | Current canonical route | `/old/index.htm` *(explicit `.htm` endpoint preserved because static hosts only auto-serve `index.html`, not `index.htm`!)* |

::: warning Route Collision & Reserved Prefix Protection
`assertNoRouteCollisions()` verifies every canonical path and alias across all posts before emitting files:
- Duplicate canonical or alias paths between two posts fail the build immediately.
- Unsupported non-HTML file extensions in `permalink` or `legacyPermalinks` (anything other than directory `/` or `.html` / `.htm`) fail the build.
- Custom permalinks may not overlap reserved theme prefixes (`/tags/`, `/categories/`, `/archives/`, `/authors/`, `/moments/`, `/og/`, `/search/`, `/about/`, `/links/`, `/page/`, `/preflight/`) or root files (`/rss.xml`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/route-manifest.json`, `/404.html`).
:::

### Comment Thread Identity Preservation

Changing from `/2024/raft.html` to `/post/raft/` will **not** orphan your Waline, Twikoo, or Valine comments if you declare the old path in `legacyPermalinks` (or explicitly set `commentPath` / `commentId`):

1. **Automatic Historical Path Selection**: For default-locale (`en`) posts, `routeManifestEntryForLocale()` automatically sets `commentPath` to:
   - Explicit `commentPath` frontmatter (highest priority), else
   - The first root-relative path in `legacyPermalinks` (or a `.html`/`.htm` `permalink`), else
   - The post's `canonicalPath`.
2. **Provider-Exact Slash Normalization (`commentIdentity`)**:
   - **Waline & Twikoo**: Preserve explicit `.html` / `.htm` file extensions untouched (e.g. `/2024/raft.html`), or keep a trailing `/` on directory paths (`/post/raft/`).
   - **Valine**: Strips non-root trailing slashes (`/post/raft`) to match Aurora 2.x's legacy `cleanPath()` behavior.
   - **giscus**: Uses browser `pathname` by default (which includes `site.base` and `/cn/` or `/tw/`), or `specific` mapping with `term: "{legacyUid}"` to match stable MD5 title hashes (`post_uid___<exact-title>`).
3. **Inspect `/route-manifest.json`**: After running `pnpm build`, inspect `dist/route-manifest.json` to audit every post's `canonicalPath`, `aliases`, `legacyUid`, `commentId`, and `commentPath` before cutover!

---

## 3. Strict Same-Origin Mode (`site_meta.cdn: cn`)

Setting `site_meta.cdn: cn` in `_config.yml` activates Aurora's **Zero-External-Origin Delivery Policy**, designed for Mainland China ICP-compliant servers, corporate intranets, air-gapped networks, and strict privacy/CSP deployments where visitor browsers must never connect to third-party public CDNs (`jsdelivr`, `unpkg`, `cdnjs`, `cubism.live2d.com`, etc.).

```yaml
site:
  url: https://blog.example.cn
  base: /

site_meta:
  cdn: cn
```

### Complete `site_meta.cdn: cn` Constraint & Behavior Matrix

| Subsystem | Behavior in `site_meta.cdn: en` (Default) | Behavior & Hard Constraints in `site_meta.cdn: cn` |
| --- | --- | --- |
| **Config Asset URLs** (`site.avatar`, `site.logo`, `dia.avatar`, `dia.live2d_url`, `authors.*.avatar`, `sponsor.methods[].qr`, `links[].avatar`, `moments[].images[]`) | Local `/...` paths or any external `http(s)://` URL | **Build fails** unless empty, a local `/...` path, or an `http(s)://` URL sharing the **exact same origin** as `site.url`! |
| **Post `cover` & Markdown Media** (`![]()`, `<img src>`, `srcset`, `poster`, SVG `<image href>`) | Local `/...` paths or external `http(s)://` URLs | Cross-origin `cover` falls back to local `/assets/default-cover.jpg`; cross-origin auto-loaded attributes in Markdown HTML are **stripped by `rehypeSecurity`** at build time. |
| **KaTeX Math & Pagefind Search** | Self-hosted in `dist/_astro/katex/` and `dist/pagefind/` | Identical—100% self-hosted in `dist/`, zero external requests. |
| **Mermaid Diagrams** | Build-time SVG (`flowchart`, `sequenceDiagram`) + Mermaid v11 CDN loader for other types | Build-time static SVG works identically; external Mermaid v11 CDN script is **disabled** (unsupported diagram types keep clean source fallback). |
| **Rich Media Embeds** (`:::youtube`, `:::bilibili`, `:::codepen`) | Click-to-load sandboxed `<iframe>` | `RichEmbedIsland` iframe injection is **disabled**; renders static card with external `↗` link only. |
| **Comment Providers** (`comments.provider`) | `none`, `giscus`, `waline`, `twikoo`, `valine` | Only `none`, **`waline`**, or **`twikoo`** are permitted (`giscus` and `valine` **fail Zod build validation**). |
| **Waline & Twikoo Endpoints** (`waline.server_url`, `twikoo.env_id`) | Any `http(s)://` URL (or CloudBase environment ID for Twikoo) | **Build fails** unless empty, a site-relative reverse-proxy path (e.g. `/api/waline`, `/api/twikoo`), or an `http(s)://` URL matching `site.url`'s exact origin! Twikoo CloudBase IDs are rejected. |
| **Comment Client Assets** | Public CDN scripts or bundled packages | 100% self-hosted inside `dist/`: Waline JS/CSS, Twikoo client (`/_astro/twikoo/`), Prism (`/_astro/prismjs/1.28.0/`), Unicode OwO JSON, and Cap WASM CAPTCHA. Waline remote emojis & `reaction: true` are disabled (with warning). |
| **Recent Comments Avatars** | Displayed from comment payload | Cross-origin visitor avatar URLs are filtered so comment widgets do not trigger third-party image fetches. |
| **Dia / DeepSeek-chan (`dia`)** | Loads Live2D WebGL runtime from CDN + streams AI chat from `dia.ai.endpoint` | Skips external Live2D scripts (renders local `/assets/deepseek-chan.png` or `dia.avatar`) and forces `aiOnline = false` (zero external AI calls; local tools & rice counter remain active). |
| **Analytics & Busuanzi** (`analytics.*`, `busuanzi.enabled`) | Injects configured Umami / Plausible / Cloudflare / Busuanzi scripts | `AnalyticsIsland` exits immediately on mount—**zero third-party analytics or Busuanzi requests**. |

### Same-Origin Reverse Proxy Example (Nginx + Self-Hosted Waline / Twikoo)

To run Waline or Twikoo in `site_meta.cdn: cn` mode without cross-origin requests, mount the comment server behind a same-origin path on your Nginx / Caddy host:

::: code-group
```yaml [_config.yml]
site:
  url: https://blog.example.cn
  base: /

site_meta:
  cdn: cn

comments:
  provider: twikoo
  twikoo:
    env_id: /api/twikoo
```

```nginx [nginx.conf]
server {
    listen 443 ssl http2;
    server_name blog.example.cn;

    root /var/www/aurora/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /404.html;
    }

    location /api/twikoo {
        proxy_pass http://127.0.0.1:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
:::
