# giscus (GitHub Discussions)

[giscus](https://giscus.app/) stores article comments inside **GitHub Discussions** on a public GitHub repository. Because authentication and comment rendering happen inside giscus's official GitHub App flow, you never need to expose an OAuth client secret or deploy a database server.

## Prerequisites

1. Create or choose a **public** GitHub repository to host your blog's comment threads.
2. Enable **Discussions** in that repository (**Settings → General → Features → Discussions**).
3. Install the official **[giscus GitHub App](https://github.com/apps/giscus)** and grant it access to that repository.
4. Open **[https://giscus.app](https://giscus.app)**, enter your `owner/repo`, select a Discussion category (e.g. `Announcements` or `General`), and copy the generated `data-repo-id` and `data-category-id` values.

## `_config.yml` Configuration

```yaml
comments:
  provider: giscus
  giscus:
    repo: username/blog-comments      # Required: GitHub owner/repository
    repo_id: R_kgDOExample123         # Required: from https://giscus.app
    category: General
    category_id: DIC_kwDOExample456   # Required unless mapping is `number`
    mapping: pathname                 # pathname | url | title | og:title | specific | number
    term: ''                          # Required when mapping is `specific` or `number`
    strict: false
    reactions_enabled: true
    emit_metadata: false
    input_position: bottom            # top | bottom
    theme: auto                       # auto | light | dark | dark_dimmed
    lang: auto                        # auto | en | zh-CN | zh-TW
    loading: eager                    # eager | lazy
```

### Complete Field Reference (`comments.giscus`)

| Key | Type | Default | Constraints & Behavior |
| --- | --- | --- | --- |
| `repo` | `string` | `''` | **Required** when `provider: giscus`. Must match valid GitHub `owner/repository` syntax (`^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$`). |
| `repo_id` | `string` | `''` | **Required** non-empty opaque repository node ID from `giscus.app`. |
| `category` | `string` | `''` | Human-readable Discussion category name (recommended alongside `category_id`). |
| `category_id` | `string` | `''` | **Required** unless `mapping: number` (needed so giscus can create new Discussions automatically). |
| `mapping` | `'pathname' \| 'url' \| 'title' \| 'og:title' \| 'specific' \| 'number'` | `'pathname'` | Controls how each page matches a GitHub Discussion title/number. |
| `term` | `string` (`<= 500` chars) | `''` | **Required** when `mapping: specific` (supports `{legacyUid}` placeholder!) or `mapping: number` (must be a positive integer string like `'42'`). |
| `strict` | `boolean` | `false` | Enables giscus strict SHA-1 title matching to avoid fuzzy substring collisions. |
| `reactions_enabled` | `boolean` | `true` | Shows GitHub reaction emojis at the top of the Discussion widget. |
| `emit_metadata` | `boolean` | `false` | Emits `postMessage` discussion metadata events from the giscus iframe to the parent window. |
| `input_position` | `'top' \| 'bottom'` | `'bottom'` | Places the comment composer box above or below existing replies. |
| `theme` | `'auto' \| 'light' \| 'dark' \| 'dark_dimmed'` | `'auto'` | `auto` dynamically syncs with Aurora's active light/dark theme toggle in real time! |
| `lang` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | `auto` follows the active route's locale (`en`, `zh-CN`, or `zh-TW`). |
| `loading` | `'eager' \| 'lazy'` | `'eager'` | Keep `eager`: Aurora's `CommentIsland` already defers hydration until `#comments` enters the viewport (`client:visible`). |

---

## Choosing the Right `mapping` Strategy

| Mapping Mode | Discussion Key | Stability & Trade-Offs |
| --- | --- | --- |
| `pathname` *(default)* | Browser `location.pathname` (e.g. `/post/raft/` or `/blog/cn/post/raft/`) | Zero manual IDs needed; English and `/cn/` translations naturally get separate Discussions. Changing `site.base` or `slug` changes the key. |
| `url` | Full browser URL (`https://...`) | Sensitive to domain changes and preview deploy hostnames (`*.vercel.app` vs production domain). |
| `title` / `og:title` | HTML `<title>` or `og:title` | Sensitive to post title or `site.title` edits. |
| `specific` + `term: "{legacyUid}"` | Per-page Aurora UID (`<legacyUid>` on `en`, `<legacyUid>:zh-CN` on `/cn/`) | **Best for base-path/slug independence** or matching converted Discussions named by UID. Warning: setting `term` to a fixed literal string (without `{legacyUid}`) makes **every page share a single Discussion**! |
| `number` + `term: "42"` | Discussion `#42` | Pins all pages using that config to one specific Discussion number. |

## Important Boundaries

- **Unavailable in `site_meta.cdn: cn`**: Because giscus renders an external iframe hosted at `https://giscus.app` communicating with `github.com`, Zod validation rejects `comments.provider: giscus` when `site_meta.cdn: cn` is set. Use self-hosted [Waline](/comments/waline) or [Twikoo](/comments/twikoo) for same-origin CN deployments.
- **No Sidebar Recent Comments**: giscus does not expose an unauthenticated cross-discussion recent-comments endpoint, so Aurora's sidebar Recent Comments card displays a clean empty state when giscus is active.
- **Content Security Policy (CSP)**: If your web server sets a custom `Content-Security-Policy` header, allow `https://giscus.app` in `frame-src` (and `script-src` / `style-src` if applicable per giscus's upstream CSP documentation).
