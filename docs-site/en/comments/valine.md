# Valine (Legacy Runtime)

Aurora 3.0 retains a pinned **Valine 1.5.3** (`valine@1.5.3` + `leancloud-storage@3.15.0`) compatibility adapter primarily for existing Aurora 2.x blogs that already store historical comment threads in LeanCloud and want to migrate to Astro without re-platforming comments immediately.

::: tip Recommended Alternatives for New Sites
For newly created blogs, prefer **[giscus](/comments/giscus)** (zero-server GitHub Discussions), **[Waline](/comments/waline)** (actively maintained Valine successor with server-side moderation and database portability), or **[Twikoo](/comments/twikoo)**. Note that Waline can even connect directly to an existing LeanCloud comment database!
:::

## 1. LeanCloud Setup & Security Rules

1. Create or open your LeanCloud application and locate your public **`App ID`** and **`App Key`** (Client Key).
2. **Never put your LeanCloud `Master Key` in `_config.yml` or `PUBLIC_*` variables!** Every value passed to Valine runs inside visitors' browsers.
3. Configure **Web Security Domains (安全域名)** in your LeanCloud dashboard to restrict API requests to your production blog origin (e.g. `https://blog.example.com`), and review `_Comment` / `Counter` class ACL permissions regularly.

## 2. Connect Aurora in `_config.yml`

```yaml
comments:
  provider: valine
  valine:
    app_id: your-public-leancloud-app-id
    app_key: your-public-leancloud-app-key
    avatar: mp                                # mp | identicon | monsterid | wavatar | retro | robohash | blank | mm
    placeholder: Leave your thoughts behind~
    visitor: false                            # true enables LeanCloud Counter article pageview badge
    avatar_force: false
    language: auto                            # auto | en | zh-CN | zh-TW
    meta: [nick, mail]
    required_fields: [nick]
```

Build-time environment overrides `PUBLIC_VALINE_APP_ID` and `PUBLIC_VALINE_APP_KEY` are also supported.

### Complete Field Reference (`comments.valine`)

| Key | Type | Default | Constraints & Behavior |
| --- | --- | --- | --- |
| `app_id` | `string` (`<= 256` chars) | `''` | Public LeanCloud Application ID (env override: `PUBLIC_VALINE_APP_ID`). |
| `app_key` | `string` (`<= 256` chars) | `''` | Public LeanCloud Client App Key—**never** the Master Key (env override: `PUBLIC_VALINE_APP_KEY`). |
| `avatar` | `'mp' \| 'identicon' \| 'monsterid' \| 'wavatar' \| 'retro' \| 'robohash' \| 'blank' \| 'mm'` | `'mp'` | Gravatar fallback style for commenters. |
| `placeholder` | `string` (`<= 500` chars) | `'Leave your thoughts behind~'` | Comment textarea placeholder prompt. |
| `visitor` | `boolean` | `false` | Enables Valine's LeanCloud `Counter` pageview tracker and displays `.leancloud_visitors` in the article hero banner. |
| `avatar_force` | `boolean` | `false` | Forces fresh avatar lookup when rendering comments. |
| `language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | `auto` follows the active route's locale (`en`, `zh-CN`, or `zh-TW`). |
| `meta` | Array of `'nick' \| 'mail' \| 'link'` (`max 3`) | `[nick, mail]` | Visible commenter metadata inputs. |
| `required_fields` | Array of `'nick' \| 'mail' \| 'link'` (`max 3`) | `[nick]` | Required commenter inputs before submitting. |

---

## 3. Migration Identity & Operational Boundaries

- **Trailing-Slash Compatibility with Aurora 2.x**: Aurora 2.x called `cleanPath()` before initializing Valine, stripping the trailing slash from non-root paths (e.g. `/post/hello` rather than `/post/hello/`). Aurora 3's `commentIdentity('valine', ...)` reproduces this exact slash-free key automatically—both for the Valine comment thread and for `.leancloud_visitors` (`id="/post/hello"`)—so existing LeanCloud `_Comment` and `Counter` rows match seamlessly!
- **Unavailable in `site_meta.cdn: cn`**: Because Valine communicates directly with external LeanCloud API servers (and third-party avatar/IP endpoints), `AuroraConfigSchema` rejects `comments.provider: valine` when `site_meta.cdn: cn` is set. Migrate to self-hosted [Waline](/comments/waline) or [Twikoo](/comments/twikoo) if you require `site_meta.cdn: cn`.
- **No Sidebar Recent Comments & No `valine.admin`**: Aurora 3 does not query LeanCloud directly for sidebar Recent Comments (the sidebar displays an empty state), and legacy `valine.admin` YAML keys are ignored with a migration warning.
