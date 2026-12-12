# Choose a Comment System

Because Aurora 3.0 compiles to static HTML, comments are stored in an external discussion or database service of your choice and hydrated lazily (`client:visible`) only when a visitor scrolls near the `#comments` section.

Leave `comments.provider: none` (the default) while setting up your blog; enable a single active provider in `_config.yml` once its backend or repository is ready. Individual posts or pages can always opt out via `comments: false` (or `comment: false`) in frontmatter.

## Supported Providers Comparison

| Provider | Integration Tier | Backing Storage | Visitor Sign-In | Sidebar Recent Comments | Article View Counter | `site_meta.cdn: cn` Support |
| --- | --- | --- | --- | --- | --- | --- |
| **[giscus](/comments/giscus)** | First-class (`@giscus/vue`) | GitHub Discussions | GitHub account required | Not supported | No | Unavailable (external `giscus.app` / GitHub iframe) |
| **[Waline](/comments/waline)** | First-class (`@waline/client`) | Self-hosted Waline server + SQL/NoSQL DB | Guest or optional/forced login | **Supported** | **Supported** (`.waline-pageview-count` + comment count) | **Supported** (requires same-origin `server_url` or `/...` proxy) |
| **[Twikoo](/comments/twikoo)** | First-class (`twikoo`) | Self-hosted Node/Docker/Vercel or CloudBase | Guest or QQ/WeChat avatar helpers | **Supported** | **Supported** (`#twikoo_visitors`) | **Supported** (requires same-origin `env_id` URL or `/...` proxy; local Cap WASM + OwO + Prism bundled) |
| **[Valine](/comments/valine)** | Legacy runtime (`valine`) | LeanCloud Storage | Guest comments | Not supported | Optional (`valine.visitor: true`) | Unavailable (external LeanCloud service) |
| **[Gitalk](/comments/gitalk-migration)** | **Removed runtime** | GitHub Issues | *(Browser OAuth secret unsafe)* | — | — | Migrate Issues to [giscus](/comments/gitalk-migration) |

---

## Global Comment Settings

```yaml
comments:
  provider: none # none | giscus | waline | twikoo | valine
  recent_comments:
    enabled: true
    count: 5     # Integer 1..20 (active when provider is waline or twikoo)
```

- **Environment Override**: `PUBLIC_COMMENT_PROVIDER` overrides `comments.provider` at build time.
- **Sidebar Recent Comments (`comments.recent_comments`)**: When `provider` is `waline` or `twikoo` and `recent_comments.enabled` is `true`, `RecentCommentsIsland` fetches the latest `count` (`1..20`) comments client-side, resolves their pathnames back to localized post titles using the build-time route index, and filters cross-origin avatars automatically in `site_meta.cdn: cn` mode. For `giscus` and `valine`, the sidebar gracefully renders a localized empty state.
- **Demo Showcase Isolation**: The comments shown on Aurora's official Live Demo are deterministic static showcase fixtures (`demoComments`). Your own builds never render fake comment entries.

---

## Comment Thread Identity & Migration Rules

When migrating an existing blog or changing URL structures, keep in mind that **comment records live in your external provider, not inside Markdown files**:

| Provider | Default Thread Key Sent by Aurora | How to Override Per Post / Page |
| --- | --- | --- |
| **Waline** | Normalized `commentPath` (preserves `.html`/`.htm` legacy paths or trailing `/` on directory routes) | `commentPath: /old/2024/post.html` (or `legacyPermalinks: [/old/2024/post.html]`) |
| **Twikoo** | Normalized `commentPath` (preserves `.html`/`.htm` legacy paths or trailing `/` on directory routes) | `commentPath: /old/2024/post.html` (or `legacyPermalinks: [/old/2024/post.html]`) |
| **Valine** | `commentPath` **without** trailing slash (matching Aurora 2.x `cleanPath()`) | `commentPath: /old/2024/post` (or `legacyPermalinks`) |
| **giscus** | Browser `pathname` by default (includes `site.base` and `/cn/` or `/tw/`); or per-page `{legacyUid}` when `mapping: specific` | `commentId: custom-uid` (with `mapping: specific` and `term: "{legacyUid}"`) |

Inspect `dist/route-manifest.json` after `pnpm build` to verify every article's computed `commentPath` and `commentId` before switching traffic.

## Security Boundary

Never place database connection strings, LeanCloud Master Keys, Waline `JWT_TOKEN` / `ADMIN_EMAIL` / SMTP passwords, GitHub Personal Access Tokens, or OAuth Client Secrets inside `_config.yml` or `PUBLIC_*` environment variables. Aurora only accepts public client identifiers (`repo_id`, `server_url`, `env_id`, public `app_id`/`app_key`).
