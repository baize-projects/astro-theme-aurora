# Troubleshooting Handbook

When diagnosing an issue, always reproduce locally first with a clean frozen install and full build:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm build
pnpm preview
```

Most real-world deployment issues trace back to one of four layers: **YAML / Zod schema validation**, **`site.url` + `site.base` path mismatches**, **`site_meta.cdn: cn` same-origin restrictions**, or **external comment / AI CORS configuration**.

---

## 1. Configuration & Build Errors

| Error / Symptom | Root Cause | Resolution |
| --- | --- | --- |
| `Unable to parse _config.yml (line X, column Y): invalid YAML syntax.` | Unquoted `#` hex color treated as a comment, duplicate YAML keys, or mixed tab/space indentation. *(Aurora intentionally omits raw source excerpts so legacy secrets never leak into CI logs.)* | Quote `#RRGGBB` colors (`color_1: '#24c6dc'`) and ISO dates (`started_date: '2025-01-01'`), use 2-space indentation, and remove duplicate keys. |
| `Aurora configuration error: <path>: unknown key: ...` | A typo or unsupported legacy field exists inside a `.strict()` configuration block. | Check the exact field path against [General & Full Schema](/configs/general). |
| `site.url: must be an origin without a path, query, or fragment` | A subdirectory was included inside `site.url` (e.g. `https://user.github.io/blog/`). | Keep `site.url: https://user.github.io` origin-only and move `/blog/` into `site.base: /blog/`. |
| `site.base: must be a safe absolute base path ending in /` | `site.base` (or `ASTRO_BASE`) omitted the leading or trailing slash (e.g. `/blog` or `blog/`). | Always wrap subpaths in leading and trailing slashes: `/blog/`. |
| `site.timezone must be a valid IANA timezone identifier` | Non-IANA timezone abbreviation such as `CST` or `+08:00` was used. | Use a canonical IANA identifier like `Asia/Shanghai`, `Asia/Taipei`, `America/New_York`, or `UTC`. |
| Editing `_config.yml` has no effect on built output | A non-empty `ASTRO_*` or `PUBLIC_AURORA_*` environment variable is overriding YAML. | Inspect `.env` and your hosting dashboard's Environment Variables; remove or update the override and rebuild. |
| `Route collision: /... is claimed by A and B` | Two posts in the same locale share the same `slug`, `permalink`, or `legacyPermalinks` alias, or a custom permalink overlaps a reserved prefix (`/tags/`, `/moments/`, `/og/`, etc.). | Adjust the conflicting `slug` / `permalink` / `aliases`; inspect `dist/route-manifest.json` from a clean build. |
| `Translation key collision: "..." in zh-CN is claimed by A and B` | Two posts with the same `lang` share the same `translationKey`. | Give each post pair a unique `translationKey`, or check whether one of the files forgot to change `lang: en` to `lang: zh-CN`. |

---

## 2. Missing Pages, Assets, Search or Styles

| Symptom | Check & Fix |
| --- | --- |
| **Page loads unstyled (CSS / JS / images return 404)** | Your deployed URL subpath does not match `site.base` / `ASTRO_BASE`. GitHub Project Pages (`https://user.github.io/repo/`) require `base: /repo/`; custom domains (`https://blog.example.com/`) require `base: /`. Rebuild and redeploy after fixing. |
| **A written Markdown post does not appear anywhere** | Check frontmatter: is `draft: true`, `hidden: true`, `published: false`, or `demo: true` set? Also check `lang`: a post with `lang: zh-CN` lives under `/cn/`, not `/`! (And if `site.multi_language: false`, only `lang: en` routes are built.) |
| **Site shows "Aurora Demo" profile, Mira Chen comments, and 7 demo friend links** | `ASTRO_DEMO_BUILD=true` is set in your build environment, or you ran `pnpm demo:build` / `pnpm pages:build` instead of `pnpm build`. Unset `ASTRO_DEMO_BUILD` and deploy `dist/` produced by `pnpm build`. |
| **Search modal (`Cmd/Ctrl + K` or `/search/`) returns "Search index is unavailable" or outdated posts** | You ran bare `astro build` instead of `pnpm build`, so `pagefind --site dist` never ran! Always build with `pnpm build` so `dist/pagefind/` is generated for every active language. |
| **Language switcher jumps to `/cn/` home instead of the translated post** | Both Markdown files must declare the exact same `translationKey` string, have distinct `lang` values (`en` vs `zh-CN` / `zh-TW`), and `i18n.locales` must include that target locale with `site.multi_language: true`. |

---

## 3. `site_meta.cdn: cn` Same-Origin Mode Issues

| Error / Symptom | Explanation & Fix |
| --- | --- |
| `must be same-origin with site.url (or a local /... asset path) when site_meta.cdn is cn` | One of `site.avatar`, `site.logo`, `dia.avatar`, `dia.live2d_url`, `authors.*.avatar`, `sponsor.methods[].qr`, `links[].avatar`, or `moments[].images[]` points to an external domain. Copy the image under `public/images/` and reference `/images/...`. |
| `giscus / valine is unavailable when site_meta.cdn is cn` | Both require external third-party origins (`giscus.app` / LeanCloud). Switch `comments.provider` to `waline`, `twikoo`, or `none`, or switch `site_meta.cdn` back to `en`. |
| `comments.twikoo.env_id` or `comments.waline.server_url` rejected in `cn` mode | In `cn` mode, comment backends must share `site.url`'s exact origin or use a site-relative reverse-proxy path like `/api/twikoo` or `/api/waline` (see the [Nginx reverse-proxy config](/deploy/domains-and-base#same-origin-reverse-proxy-example-nginx-self-hosted-waline-twikoo)). |
| External image in Markdown disappeared or Live2D / AI chat / YouTube iframe is inactive | Expected `site_meta.cdn: cn` zero-external-origin enforcement: `rehypeSecurity` strips cross-origin auto-loaded media attributes, `RichEmbedIsland` disables external iframes, and `DiaIsland` uses its local static sprite and offline mode. Store article images locally under `public/`. |

---

## 4. Dia (DeepSeek-chan) & Comments Troubleshooting

| Symptom | Check & Fix |
| --- | --- |
| **DeepSeek-chan / Dia is not visible** | 1) Confirm `dia.enabled: true` in `_config.yml` (and `PUBLIC_AURORA_DIA` is not `false`).<br>2) Check viewport width: Dia automatically hides on mobile viewports (`<= 767px`).<br>3) Check if you clicked minimize (`−`)—look for the `🐟` restore pill in the bottom-left corner. |
| **DeepSeek-chan shows static PNG instead of animated Live2D** | Live2D WebGL intentionally skips booting when: `dia.avatar` is set to a custom image, `site_meta.cdn` is `cn`, OS **Reduced Motion** (`prefers-reduced-motion: reduce`) is enabled, or `cubism.live2d.com` / `cdn.jsdelivr.net` is blocked by the visitor's network. |
| **Dia AI chat replies with an error or offline notice** | If the header dot is offline, check that `dia.ai.enabled: true` and `site_meta.cdn: en`. If streaming fails (`errorReply`), inspect the browser DevTools Network tab for CORS headers (`Access-Control-Allow-Origin`), HTTP `401`/`429` status codes, or endpoint unavailability on `dia.ai.endpoint`. |
| **giscus creates a brand-new empty Discussion after deployment** | With `mapping: pathname`, changing `site.base` (e.g. `/` → `/blog/`) or `slug` alters `location.pathname`. Verify Discussion titles in GitHub against `dist/route-manifest.json`, or use `mapping: specific` with `term: '{legacyUid}'`. |
| **Sidebar "Recent Comments" card shows empty state** | Only **Waline** and **Twikoo** have live Recent Comments adapters (`giscus` and `valine` always show empty state). For Waline/Twikoo, verify `comments.recent_comments.enabled: true`, CORS headers on your comment server allowing your blog origin, and that non-spam approved comments exist. |
