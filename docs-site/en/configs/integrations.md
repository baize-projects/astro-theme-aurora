# Integrations: Comments, Analytics, Busuanzi & Injects

This reference documents the four external and custom-asset integration sections in `_config.yml`:
- **`comments`**: Comment provider selection, sidebar Recent Comments, and provider client options.
- **`analytics`**: Privacy-respecting Umami, Plausible, and Cloudflare Web Analytics scripts.
- **`busuanzi`**: Optional live Busuanzi pageview and unique-visitor counters.
- **`injects`**: Safe site-relative (`/public/...`) custom CSS stylesheets and deferred JavaScript files.

---

## Comments (`comments`)

For step-by-step backend deployment and migration guides, see [Choose a Comment System](/comments/). Below is the complete Zod validation schema across all four supported providers:

```yaml
comments:
  provider: none # none | giscus | waline | twikoo | valine
  recent_comments:
    enabled: true
    count: 5
  giscus:
    repo: ''
    repo_id: ''
    category: ''
    category_id: ''
    mapping: pathname
    term: ''
    strict: false
    reactions_enabled: true
    emit_metadata: false
    input_position: bottom
    theme: auto
    lang: auto
    loading: eager
  waline:
    server_url: ''
    language: auto
    reaction: false
    login: disable
    meta: [nick, mail]
    required_meta: [nick]
    comment_sorting: latest
    word_limit: 0
    page_size: 10
  twikoo:
    env_id: ''
    region: ''
    language: auto
  valine:
    app_id: ''
    app_key: ''
    avatar: mp
    placeholder: Leave your thoughts behind~
    visitor: false
    avatar_force: false
    language: auto
    meta: [nick, mail]
    required_fields: [nick]
```

| Field | Type | Schema Default | Validation Limits & Notes |
| --- | --- | --- | --- |
| `comments.provider` | `'none' \| 'giscus' \| 'waline' \| 'twikoo' \| 'valine'` | `'none'` | Env override: `PUBLIC_COMMENT_PROVIDER`. Setting `'gitalk'` fails with migration guidance. In `site_meta.cdn: cn` mode, `'giscus'` and `'valine'` fail validation. |
| `comments.recent_comments.enabled` | `boolean` | `true` | Enables sidebar `RecentCommentsIsland` when `provider` is `'waline'` or `'twikoo'`. |
| `comments.recent_comments.count` | `integer` | `5` | Range `1..20`. |
| `comments.giscus.{repo,repo_id,category,category_id}` | `string` | `''` | When `provider: giscus`, `repo` (`owner/repo`) and `repo_id` are required; `category_id` is required unless `mapping: number`. |
| `comments.giscus.mapping` | `'pathname' \| 'url' \| 'title' \| 'og:title' \| 'specific' \| 'number'` | `'pathname'` | Discussion matching mode. |
| `comments.giscus.term` | `string` (`<= 500`) | `''` | Required for `specific` (supports `{legacyUid}`) and `number` (positive integer string). |
| `comments.giscus.{strict,reactions_enabled,emit_metadata}` | `boolean` | `false`, `true`, `false` | Giscus matching, reactions, and `postMessage` metadata toggles. |
| `comments.giscus.input_position` | `'top' \| 'bottom'` | `'bottom'` | Composer box placement. |
| `comments.giscus.theme` | `'auto' \| 'light' \| 'dark' \| 'dark_dimmed'` | `'auto'` | `auto` syncs live with Aurora's theme switcher. |
| `comments.giscus.lang` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | `auto` follows the active route locale. |
| `comments.giscus.loading` | `'eager' \| 'lazy'` | `'eager'` | Keep `eager` (Aurora already lazy-hydrates `CommentIsland` on viewport entry). |
| `comments.waline.server_url` | `httpUrl \| localAssetPath \| ''` | `''` | Env override: `PUBLIC_WALINE_SERVER_URL`. Must be same-origin or `/...` path in `cn` mode. |
| `comments.waline.language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | Client UI locale. |
| `comments.waline.reaction` | `boolean` | `false` | Forced `false` with warning in `cn` mode. |
| `comments.waline.login` | `'enable' \| 'disable' \| 'force'` | `'disable'` | Visitor login mode. |
| `comments.waline.{meta,required_meta}` | `Array<'nick' \| 'mail' \| 'link'>` | `[nick, mail]`, `[nick]` | Up to `3` fields each. |
| `comments.waline.comment_sorting` | `'latest' \| 'oldest' \| 'hottest'` | `'latest'` | Default thread sort order. |
| `comments.waline.word_limit` | `integer` (`0..10000`) | `0` | Max comment length (`0` = unlimited). |
| `comments.waline.page_size` | `integer` (`1..100`) | `10` | Comments per page. |
| `comments.twikoo.env_id` | `string` (`<= 500`) | `''` | Env override: `PUBLIC_TWIKOO_ENV_ID`. HTTP(S) URL, `/...` path, or (`en` mode only) CloudBase env ID. Must be same-origin or `/...` path in `cn` mode. |
| `comments.twikoo.region` | `string` (`<= 80`) | `''` | Env override: `PUBLIC_TWIKOO_REGION`. Optional CloudBase region. |
| `comments.twikoo.language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | Client UI locale. |
| `comments.valine.{app_id,app_key}` | `string` (`<= 256`) | `''` | Env overrides: `PUBLIC_VALINE_APP_ID`, `PUBLIC_VALINE_APP_KEY`. Public LeanCloud keys only—never Master Key. |
| `comments.valine.avatar` | `'mp' \| 'identicon' \| 'monsterid' \| 'wavatar' \| 'retro' \| 'robohash' \| 'blank' \| 'mm'` | `'mp'` | Gravatar fallback style. |
| `comments.valine.placeholder` | `string` (`<= 500`) | `'Leave your thoughts behind~'` | Textarea placeholder. |
| `comments.valine.{visitor,avatar_force}` | `boolean` | `false`, `false` | LeanCloud `Counter` pageview badge and avatar refresh toggles. |
| `comments.valine.language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | Client UI locale. |
| `comments.valine.{meta,required_fields}` | `Array<'nick' \| 'mail' \| 'link'>` | `[nick, mail]`, `[nick]` | Up to `3` fields each. |

---

## Web Analytics (`analytics`)

Aurora's `AnalyticsIsland` (`transition:persist="aurora-analytics"`) loads enabled analytics providers once per session so client-side View Transitions never duplicate script tags:

```yaml
analytics:
  umami:
    enabled: true
    script_url: https://analytics.example.com/script.js
    website_id: 9f8e7d6c-5b4a-3210-fedc-ba9876543210
  plausible:
    enabled: false
    script_url: https://plausible.io/js/script.js
    domain: blog.example.com
  cloudflare:
    enabled: false
    token: 0123456789abcdef0123456789abcdef
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `analytics.umami.enabled` | `boolean` | `false` | Injects `<script defer src="..." data-website-id="...">` when `enabled`, `script_url`, and `website_id` are all non-empty. |
| `analytics.umami.script_url` | `httpUrl \| ''` | `''` | Absolute `http(s)://` URL to your Umami tracker script. |
| `analytics.umami.website_id` | `string` (`0..120`) | `''` | Umami website UUID. |
| `analytics.plausible.enabled` | `boolean` | `false` | Injects `<script defer src="..." data-domain="...">` when `enabled`, `script_url`, and `domain` are all non-empty. |
| `analytics.plausible.script_url` | `httpUrl \| ''` | `''` | Absolute `http(s)://` URL to Plausible's `script.js`. |
| `analytics.plausible.domain` | `string` (`0..160`) | `''` | Tracked domain name registered in Plausible. |
| `analytics.cloudflare.enabled` | `boolean` | `false` | Injects `https://static.cloudflareinsights.com/beacon.min.js` with `data-cf-beacon='{"token":"..."}'` when `enabled` and `token` are non-empty. |
| `analytics.cloudflare.token` | `string` (`0..120`) | `''` | Cloudflare Web Analytics site token. |

### Privacy & CN Mode Guarantees

- **Respects Visitor Privacy Signals**: If `navigator.doNotTrack === '1'`, `window.doNotTrack === '1'`, or `navigator.globalPrivacyControl === true`, `AnalyticsIsland` aborts before injecting **any** analytics or Busuanzi script.
- **Disabled in `site_meta.cdn: cn`**: When `site_meta.cdn: cn` is set, `AnalyticsIsland` does not load any external script. (If you self-host an internal analytics script on the same origin under `public/`, load it via `injects.scripts` below instead.)

---

## Busuanzi Visitor Counters (`busuanzi`)

```yaml
busuanzi:
  enabled: false
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `busuanzi.enabled` | `boolean` | `false` | Legacy alias `enable` (and `plugins.busuanzi`) normalizes automatically. Loads `busuanzi.pure.mini.js` asynchronously via `AnalyticsIsland`, populating `#busuanzi_value_site_pv` and `#busuanzi_value_site_uv` in the footer and `#busuanzi_value_page_pv` in article headers (when no Waline/Twikoo/Valine visitor counter is already active). Respects DNT/GPC and is disabled in `site_meta.cdn: cn` mode and Demo builds. |

---

## Custom Stylesheets & Scripts (`injects`)

Safely attach site-owned CSS overrides or deferred client scripts stored inside your `public/` directory:

```yaml
injects:
  head_css:
    - /styles/custom-typography.css
  scripts:
    - /js/custom-shortcuts.js
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `injects.head_css` | `localAssetPath[]` | `[]` | Up to `10` site-relative `/...` paths (e.g. `/styles/custom.css` backed by `public/styles/custom.css`). Automatically prefixed with `site.base` and emitted as `<link rel="stylesheet">` right after KaTeX in `<head>`. Legacy aliases `headCss` and `style` normalize automatically. |
| `injects.scripts` | `localAssetPath[]` | `[]` | Up to `10` site-relative `/...` paths (e.g. `/js/app.js` backed by `public/js/app.js`). Automatically prefixed with `site.base` and emitted as `<script src="..." defer></script>` right before `</body>`. Legacy alias `script` normalizes automatically. |

::: warning Local Paths Only by Design
`injects` accepts `localAssetPath` values only (`/...`, rejecting `http://`, `https://`, `//`, and `..` traversal segments). Storing custom CSS and JS inside `public/` ensures your custom enhancements work identically under `site.base` subpaths and comply automatically with `site_meta.cdn: cn`!
:::
