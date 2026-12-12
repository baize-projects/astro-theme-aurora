# Environment Variables Reference

Aurora 3.0 accepts optional **build-time** environment variables (defined in your CI pipeline, hosting dashboard, or local `.env` file based on `.env.example`) to override `_config.yml` values per deployment target.

- **Precedence**: Non-empty environment variables override `_config.yml`, which in turn overrides Aurora's built-in schema defaults.
- **Empty values are ignored**: An unset or empty string variable (`PUBLIC_AURORA_TITLE=`) leaves your `_config.yml` value intact.
- **Post-override Zod validation**: Overrides are applied **before** `AuroraConfigSchema` runs, so invalid environment values (such as a malformed `ASTRO_BASE` without trailing `/` or a cross-origin URL when `site_meta.cdn: cn` is active) fail the build with an actionable field error.

::: danger Static Build Visibility Warning
Aurora 3.0 generates a static site. Every value placed in `_config.yml`, `ASTRO_*`, or `PUBLIC_*` is consumed at build time and/or serialized into public HTML and client bundles. **Never** put private database URLs, LeanCloud Master Keys, OAuth Client Secrets, GitHub PATs, or paid LLM API keys into these variables!
:::

---

## 1. Deployment & Build Pipeline Controls

| Variable | Overrides / Target | Accepted Format | Purpose |
| --- | --- | --- | --- |
| `ASTRO_SITE` | `site.url` | Origin-only `http(s)://` URL (e.g. `https://blog.example.com`) | Sets the canonical production origin for URLs, OpenGraph, RSS, `sitemap.xml`, `robots.txt`, and `llms.txt`. Must not include a path, query, or hash. |
| `ASTRO_BASE` | `site.base` | `'/'` or slash-bounded `'/subpath/'` (e.g. `'/my-blog/'`) | Sets the deployment subdirectory prefix across all routes, assets, and Pagefind requests. |
| `ASTRO_CONFIG_FILE` | Config file path | Relative or absolute path (default `_config.yml`) | Loads an alternate YAML config file (useful for staging, CN vs EN builds, or automated tests). |
| `ASTRO_PATH_SLUG` | Default post permalink mode | `'slug'` (default) or `'uid'` | Switches default post canonical URLs to `/post/<legacyUid>/` when posts do not specify `permalink` or `permalinkMode`. |
| `ASTRO_DEMO_BUILD` | Demo fixture mode | `'true'` or `'false'` (default `'false'`) | **Theme showcase build only.** Excludes user posts (`demo: false`), activates `demo: true` showcase posts, replaces profile/comments/links/stats with `Aurora Demo` fixtures, and disables live external comment providers. Keep unset or `'false'` in real blogs! |

---

## 2. Public Site, Footer & Dia Overrides (`PUBLIC_AURORA_*`)

| Variable | Overrides `_config.yml` Key | Accepted Format |
| --- | --- | --- |
| `PUBLIC_AURORA_TITLE` | `site.title` | Non-empty string (`1..120` chars) |
| `PUBLIC_AURORA_SUBTITLE` | `site.subtitle` | String (`0..240` chars) |
| `PUBLIC_AURORA_AUTHOR` | `site.author` | Non-empty string (`1..120` chars) |
| `PUBLIC_AURORA_DESCRIPTION` | `site.description` | String (`0..500` chars) |
| `PUBLIC_AURORA_LOCALE` | `site.language` | `en`, `zh-CN`, `zh-TW` (legacy `cn`/`zh`/`tw` normalized automatically) |
| `PUBLIC_AURORA_AVATAR` | `site.avatar` | Local `/...` path or `http(s)://` URL (must be same-origin in `cn` mode) |
| `PUBLIC_AURORA_LOGO` | `site.logo` | Local `/...` path or `http(s)://` URL (must be same-origin in `cn` mode) |
| `PUBLIC_AURORA_STARTED_DATE` | `site.started_date` | Real calendar date in `YYYY-MM-DD` format |
| `PUBLIC_AURORA_DIA` | `dia.enabled` | Explicit boolean string: `true`, `false`, `1`, `0`, `yes`, `no`, `on`, `off` (case-insensitive; any other non-empty string fails the build!) |
| `PUBLIC_AURORA_PAGE_VIEWS` | `footer.statistics.page_views` | Static display string (`0..40` chars) |
| `PUBLIC_AURORA_UNIQUE_VISITORS` | `footer.statistics.unique_visitors` | Static display string (`0..40` chars) |
| `PUBLIC_AURORA_BEIAN_NUMBER` | `footer.beian.number` | ICP filing text (`0..100` chars) |
| `PUBLIC_AURORA_BEIAN_LINK` | `footer.beian.link` | Absolute `http(s)://` URL |
| `PUBLIC_AURORA_POLICE_BEIAN_NUMBER` | `footer.beian.police_number` | Public-security filing text (`0..120` chars) |
| `PUBLIC_AURORA_POLICE_BEIAN_LINK` | `footer.beian.police_link` | Absolute `http(s)://` URL |

---

## 3. Public Comment Provider Overrides

| Variable | Overrides `_config.yml` Key | Accepted Format |
| --- | --- | --- |
| `PUBLIC_COMMENT_PROVIDER` | `comments.provider` | `none`, `giscus`, `waline`, `twikoo`, or `valine` |
| `PUBLIC_WALINE_SERVER_URL` | `comments.waline.server_url` | `http(s)://` URL or `/...` reverse-proxy path (same-origin required in `cn` mode) |
| `PUBLIC_TWIKOO_ENV_ID` | `comments.twikoo.env_id` | HTTP(S) URL, `/...` path, or (`en` mode only) CloudBase environment ID |
| `PUBLIC_TWIKOO_REGION` | `comments.twikoo.region` | Optional CloudBase region (`0..80` chars) |
| `PUBLIC_VALINE_APP_ID` | `comments.valine.app_id` | Public LeanCloud `App ID` (`<= 256` chars) |
| `PUBLIC_VALINE_APP_KEY` | `comments.valine.app_key` | Public LeanCloud Client `App Key` (`<= 256` chars — **never** Master Key) |

*(Note: `giscus` public repository/category IDs are configured directly under `comments.giscus` in `_config.yml`; obsolete `GITALK_*` and `PUBLIC_GITALK_*` variables are ignored with a console warning without reading their values.)*

---

## 4. Automated Test & CI Suite Variables

These variables are used exclusively by Playwright browser verification suites (`pnpm test:browser`, `pnpm test:browser:pages`, etc.) and are never needed for deploying a blog:

| Variable | Used By | Purpose |
| --- | --- | --- |
| `PLAYWRIGHT_ORIGIN` | `playwright.config.ts` | Local test server origin (default `http://127.0.0.1:4321`) |
| `PLAYWRIGHT_BASE_PATH` | `tests/browser/*.spec.ts` | Subpath prefix under test (e.g. `/config-smoke`, `/giscus-smoke`) |
| `PLAYWRIGHT_PAGES` | `tests/browser/pages.spec.ts` | Enables the combined VitePress Docs + `/demo/` GitHub Pages artifact browser suite |
| `PLAYWRIGHT_DEV` | `tests/browser/cdn*.spec.ts` | Runs browser tests against `astro dev` middlewares rather than static preview |
| `ASTRO_PREFLIGHT_TESTS` | `src/pages/preflight/[suite].astro` | Emits internal preflight test harness routes during automated test runs |
