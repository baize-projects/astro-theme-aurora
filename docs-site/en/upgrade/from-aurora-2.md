# Migrating from Aurora 2.x to Aurora 3.0

Aurora 3.0 re-engineers the original Hexo + Vue SPA Aurora theme (`hexo-theme-aurora` + `hexo-plugin-aurora`) onto **Astro 5 Content Collections + Focused Vue 3 Islands**. Every post, taxonomy page, feed, search index, and legacy redirect compiles to static HTML at build time—eliminating the client-side `/api/articles/*.json` runtime fetch waterfall while preserving Aurora's visual identity, Frontmatter shapes, MD5 legacy UIDs, `.html`/`.htm` permalinks, and comment thread keys.

---

## 1. Architectural Shift at a Glance

| Subsystem | Aurora 2.x (Hexo + Vue SPA) | Aurora 3.0 (Astro 5 + Vue Islands) |
| --- | --- | --- |
| **Rendering Model** | Client-side Vue Router SPA fetching `/api/*.json` payloads | Build-time static HTML (`output: 'static'`); readable with JavaScript disabled |
| **Content Pipeline** | Hexo generators + `hexo-plugin-aurora` filters | Typed Astro Content Collections (`src/content/posts/` & `src/content/pages/`) |
| **Search** | Large client-side JSON index downloaded upfront | Chunked WASM **Pagefind** index (`dist/pagefind/`) isolated by language (`en`, `zh-cn`, `zh-tw`) |
| **Math & Code** | Legacy Hexo math/highlight plugins | Build-time **KaTeX** (on-demand local CSS) + **Shiki** dual-theme CSS variables & line directives |
| **Mascot (`dia`)** | `aurora_bot` Dia orb | `dia` supporting both **DeepSeek-chan (`whale` Live2D + streaming AI chat)** and **`classic` Aurora orb** |
| **GitHub Comments** | Gitalk (browser-exposed OAuth `clientSecret`) | **[giscus](/comments/giscus)** (GitHub App + GitHub Discussions; see [Gitalk Migration](/comments/gitalk-migration)) |
| **Same-Origin CN Mode** | Partial public-CDN swap | Strict zero-external-origin `site_meta.cdn: cn` bundling local Waline, Twikoo, Prism, OwO & Cap WASM |

---

## 2. Pre-Migration Backup Checklist

Before moving files or switching DNS:

1. **Snapshot Existing URLs & Comment Keys**: Archive your old Hexo `public/` output and `_config.aurora.yml` / `_config.yml`. Record the exact deployed URLs (e.g. `/post/slug/`, `/2023/08/slug.html`, or `/post/<uid>/`) and comment database paths (`_Comment` in LeanCloud, `Comment` in Waline/Twikoo, or Issue titles/labels in GitHub).
2. **Preserve Exact Titles or Lock `legacyUid`**: Aurora 2 computed post UIDs as `MD5("post_uid___" + exactRawTitle)` (`page_uid___` for pages). Aurora 3's `legacyUid()` reproduces this hash byte-for-byte. If you plan to reword an old post's `title` during migration, record its original hash in `legacyUid: <md5>` first!

---

## 3. `_config.yml` Field Mapping & Automatic Normalization

Aurora 3's `normalizeLegacyConfig()` (`src/lib/config-loader/legacy-normalizer.ts`) automatically normalizes common Aurora 2 YAML shapes (emitting console warnings where structure changed), while clean canonical Aurora 3 syntax is recommended for ongoing maintenance:

| Aurora 2.x Setting | Aurora 3.0 Canonical Destination | Migration Behavior |
| --- | --- | --- |
| `site.{title, subtitle, author, description, avatar, logo, language}` | `site.*` | Preserved; legacy locale codes (`cn`, `zh`, `tw`) normalize to `zh-CN` / `zh-TW`. |
| `site.startedDate` / `site.multiLanguage` | `site.started_date` / `site.multi_language` | Automatically mapped from camelCase to snake_case. |
| `site.nick`, `site.link`, `site.pathSlug` | *(Removed from `site`)* | Stripped with a warning; use `ASTRO_PATH_SLUG=uid` env var if your site used `pathSlug: uid`. |
| `site.beian`, `site.police_beian`, root `police_beian` | `footer.beian.{number, link, police_number, police_link}` | Automatically moved to `footer.beian` with a warning. |
| `site_meta.{description, favicon, author, keywords}` | `site.{description, logo, author}` & `seo.keywords` | Automatically mapped with a warning; `site_meta.cdn` (`en` \| `cn`) remains in `site_meta`. |
| `menu.{Home, Tags, Categories, Archives, About, Friends, Moments}` | `menu.{home, tags, categories, archives, about, links, moments}` | Uppercase boolean keys map to lowercase booleans; extra custom entries normalize into `menu.custom`. |
| `socials` key-value map (and `socials.customs`) | `socials` array of `{ label, href, icon }` | Automatically converted with icon auto-detection across all 18 built-in SVG icons; raw HTML icons are not imported. |
| `authors` map (`nick`, `url`, map `socials`) | `authors.<id>.{name, slug, avatar, description, link, socials}` | Automatically normalized and generates `/authors/<slug>/` pages! |
| `aurora_bot` (`enable`, `locale`, `tips`) | `dia.{enabled, mascot, locale, tips, ai}` | Normalized to `dia` with a warning (`bot_type` is discarded). |
| Root `waline`, `twikoo`, `valine` blocks | `comments.provider` + `comments.<provider>.*` | Moved under `comments` with camelCase → snake_case normalization (`valine.admin` and `waline.imageUploader` are dropped with warnings). |
| Root `gitalk` block | **Removed runtime** | Discarded immediately without reading secret fields; follow [Gitalk Migration](/comments/gitalk-migration) to set up `comments.giscus`. |
| `plugins.copy_protection` / `copy_protection.enable` | `copy_protection.enabled` (+ `{ author, link, license }`) | Automatically normalized to top-level `copy_protection`. |
| `plugins.busuanzi` / `busuanzi.enable` | `busuanzi.enabled` | Automatically normalized to top-level `busuanzi`. |
| `footer_links.data` (`name`, `url`) | `footer_links` array of `{ title, links: [{ label, href }] }` | Automatically normalized to multi-column `footer_links`. |
| `injects.{headCss, style, script}` | `injects.{head_css, scripts}` | Normalized to site-relative `/...` paths under `public/`. |
| Unbundled `shiki.theme` name | `shiki.theme` (8 bundled themes) | Falls back safely to `github-dark` with a warning if the old theme name is not bundled. |

---

## 4. Step-by-Step Content & Asset Migration

### Step 1: Copy Posts, Pages & Static Files

1. Copy your Hexo `source/_posts/**/*.md` files into **`src/content/posts/`**.
2. Copy standalone pages (such as `source/about/index.md` or `source/links/index.md`) into **`src/content/pages/about.md`** and **`src/content/pages/links.md`**.
3. Copy static images and files from Hexo `source/images/` (or theme `source/`) into **`public/images/`** so root-relative references like `/images/cover.jpg` resolve cleanly.

### Step 2: Review Frontmatter & Historical Permalinks

Aurora's `normalizeLegacyData()` natively accepts Hexo / Aurora 2 frontmatter without manual rewriting:
- Scalar or list `tags`, `categories`, `keywords`, and `cover`
- String or object `author`
- `sticky` (mapped to `pinned`), `abstracts` (mapped to `excerpt`), `comment` (mapped to `comments`), `uid` (mapped to `legacyUid`)

If your Hexo site previously used date-based `.html` URLs (such as `/:year/:month/:day/:title.html`), add the old path to `legacyPermalinks` on migrated posts:

```yaml
legacyPermalinks:
  - /2023/08/15/raft-notes.html
```

Aurora will:
1. Emit a static redirect file at `dist/2023/08/15/raft-notes.html` pointing to `/post/raft-notes/`.
2. Automatically pass `/2023/08/15/raft-notes.html` as `commentPath` to Waline/Twikoo (or `/2023/08/15/raft-notes.html` without trailing slash for Valine) so existing comment threads stay attached!

### Step 3: Verify Raw HTML & Scripts in Old Posts

For security, Aurora 3's `remarkAurora` and `rehypeSecurity` strip `<script>`, `<iframe>`, `<form>`, and `<style>` tags embedded directly inside Markdown files:
- Replace raw YouTube, Bilibili, or CodePen `<iframe>` snippets with Aurora's privacy-friendly `:::youtube`, `:::bilibili`, or `:::codepen` directives (see [Markdown & Rich Syntax](/guide/markdown-syntax)).
- Move legitimate global styles or scripts into `public/` and register them via `injects.head_css` / `injects.scripts` in `_config.yml`.

### Step 4: Audit `route-manifest.json` & Run Verification Gates

Build your migrated site and inspect `dist/route-manifest.json` before deploying:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm build
pnpm preview
```

Verify 3–5 representative articles (including `.html` redirects, math/code posts, `/cn/` posts, Pagefind search `Cmd/Ctrl + K`, and live comment threads) before switching production traffic.
