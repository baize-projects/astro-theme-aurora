# Waline

[Waline](https://waline.js.org/) is a full-featured, first-class comment integration in Aurora 3.0 supporting guest comments, optional account login, markdown formatting, article pageview & comment-count badges, sidebar **Recent Comments**, and both `en` and `cn` same-origin asset delivery modes.

## 1. Deploy the Waline Server

Aurora bundles the **Waline client** (`@waline/client@3.15.2`), while you host the **Waline backend server and database** separately:

1. Follow Waline's official [Get Started](https://waline.js.org/en/guide/get-started/) guide to deploy the Waline server (for example on Vercel + Neon PostgreSQL, Railway, Zeabur, or your own Docker / Node.js VPS) and initialize its database schema. Waline also supports MySQL, MariaDB, SQLite, TiDB, MongoDB, and LeanCloud ([supported databases](https://waline.js.org/en/guide/database.html)).
2. Open `<your-server-url>/ui/register` immediately after deploying: **the first registered account becomes the Waline administrator**.
3. Keep all database credentials, `JWT_TOKEN`, SMTP notification passwords, and webhook tokens inside your **Waline server environment variables**—never inside Aurora's `_config.yml`.

## 2. Connect Aurora in `_config.yml`

```yaml
comments:
  provider: waline
  recent_comments:
    enabled: true
    count: 5
  waline:
    server_url: https://comments.example.com # Or `/api/waline` when reverse-proxied on same origin
    language: auto                           # auto | en | zh-CN | zh-TW
    reaction: false
    login: disable                           # enable | disable | force
    meta: [nick, mail]
    required_meta: [nick]
    comment_sorting: latest                  # latest | oldest | hottest
    word_limit: 0                            # 0 (unlimited) .. 10000
    page_size: 10                            # 1 .. 100
```

You can also override `comments.waline.server_url` at build time via `PUBLIC_WALINE_SERVER_URL`.

### Complete Field Reference (`comments.waline`)

| Key | Type | Default | Constraints & Behavior |
| --- | --- | --- | --- |
| `server_url` | `http(s)://` URL, `/...` local path, or `''` | `''` | Public Waline backend endpoint (env override: `PUBLIC_WALINE_SERVER_URL`). In `site_meta.cdn: cn` mode, **must** be a `/...` site-relative reverse-proxy path or share the exact same origin as `site.url`. |
| `language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | `auto` follows the active route's locale (`en`, `zh-CN`, or `zh-TW`). |
| `reaction` | `boolean` | `false` | Enables Waline's article reaction bar in `site_meta.cdn: en` mode. Automatically disabled with a build warning when `site_meta.cdn: cn` is active. |
| `login` | `'enable' \| 'disable' \| 'force'` | `'disable'` | Controls whether visitor login is optional (`enable`), hidden (`disable`), or required (`force`). |
| `meta` | Array of `'nick' \| 'mail' \| 'link'` (`max 3`) | `[nick, mail]` | Visible commenter profile fields. |
| `required_meta` | Array of `'nick' \| 'mail' \| 'link'` (`max 3`) | `[nick]` | Required commenter profile fields before submitting. |
| `comment_sorting` | `'latest' \| 'oldest' \| 'hottest'` | `'latest'` | Default comment thread sort order. |
| `word_limit` | `integer` (`0..10000`) | `0` | Maximum comment character count (`0` disables the limit). |
| `page_size` | `integer` (`1..100`) | `10` | Number of root comments loaded per page. |

---

## 3. Built-in Theme Integrations

When `comments.provider: waline` and `server_url` are configured, Aurora automatically unlocks three extra UI features:

1. **Article Header Pageview Counter**: Renders `.waline-pageview-count` in the article hero banner and updates views via Waline's `pageview: true` client binding.
2. **Article Header Comment Counter**: Renders `.waline-comment-count` next to the **Comments** jump link in the article hero banner.
3. **Sidebar Recent Comments**: `RecentCommentsIsland` queries `<server_url>/api/comment?type=recent&count=<N>` when the sidebar enters the viewport and maps comment URLs back to localized post titles.

---

## 4. `site_meta.cdn: cn` Same-Origin & License Notes

When `site_meta.cdn: cn` is configured:
- **Same-Origin Backend Requirement**: `comments.waline.server_url` must either share `site.url`'s exact `protocol://host:port` origin (e.g. `https://blog.example.cn/waline`) or be a site-relative reverse-proxy path such as `/api/waline` (which Aurora resolves against `site.url` at runtime). Cross-origin Waline URLs fail Zod validation at build time.
- **Bundled Client & CSS**: Aurora serves the Waline JavaScript module and stylesheet directly from your built `dist/` assets without contacting external CDNs.
- **Emojis & Reactions in CN Mode**: With `site_meta.cdn: cn`, Aurora disables Waline's built-in emoji set and reaction images because those defaults request external public static CDNs. If you set `reaction: true`, the build prints a configuration warning and normalizes `reaction` to `false`. Standard `site_meta.cdn: en` keeps Waline's upstream behavior. The default `@waline/emojis@1.1.0` package declares `GPL-3.0-or-later`; Aurora does not redistribute that asset set in CN mode. This engineering choice does not determine license compatibility.
