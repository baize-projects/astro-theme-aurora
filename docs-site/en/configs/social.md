# Social Links (`socials`)

The `socials` list in `_config.yml` (and per-author `authors.<id>.socials`) configures the social icon row inside the sidebar profile card (`Sidebar.astro`).

## Full YAML Example

```yaml
socials:
  - label: GitHub
    href: https://github.com/yourname
    icon: github
  - label: X
    href: https://x.com/yourname
    icon: twitter
  - label: Bilibili
    href: https://space.bilibili.com/123456
    icon: bilibili
  - label: RSS Feed
    href: https://blog.example.com/rss.xml
    icon: rss
  - label: Email
    href: mailto:hello@example.com
    icon: mail
```

## Complete Field Reference (`socials`)

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `socials` | `SocialLink[]` | `[]` | Array of up to `32` social profile items. |
| `socials[].label` | `string` | *required* | Trimmed non-empty accessible label (`1..40` chars), applied to both `aria-label` and hover `title`. |
| `socials[].href` | `safeExternalHref` | *required* | Must use `https://`, `http://` (without embedded `username:password`), `mailto:`, or `tel:`. Dangerous schemes such as `javascript:` fail validation at build time. |
| `socials[].icon` | `SocialIconName` | `'link'` | One of the **18 built-in vector icon identifiers** listed below. |

---

## All 18 Built-in `SocialIconName` Identifiers

Every icon is rendered inline by `src/components/Icon.astro` as a zero-network-request SVG—requiring zero external icon fonts or third-party CDNs (100% compatible with `site_meta.cdn: cn`):

| `icon` Value | Platform / Meaning | `icon` Value | Platform / Meaning |
| --- | --- | --- | --- |
| `github` | GitHub | `telegram` | Telegram |
| `twitter` | X / Twitter | `discord` | Discord |
| `weibo` | Sina Weibo (新浪微博) | `youtube` | YouTube |
| `zhihu` | Zhihu (知乎) | `instagram` | Instagram |
| `juejin` | Juejin (稀土掘金) | `linkedin` | LinkedIn |
| `bilibili` | Bilibili (哔哩哔哩) | `mastodon` | Mastodon / Fediverse |
| `csdn` | CSDN | `rss` | RSS / Atom Feed |
| `qq` | Tencent QQ | `mail` | Email (`mailto:`) |
| `wechat` | WeChat (微信) | `link` | Generic website / globe link *(default)* |

---

## Precedence & Legacy Aurora 2.x Map Compatibility

### Social Links Resolution Precedence on Pages

When rendering the sidebar profile card (`Sidebar.astro`):
1. **Active Author Socials**: On an article page or `/authors/<slug>/` page where the resolved author defines non-empty `socials` (via `authors.<id>.socials` in `_config.yml` or frontmatter `author.socials`), that author's social links are displayed.
2. **Site-Wide `socials`**: Otherwise, top-level `socials` from `_config.yml` are displayed.

### Automatic Migration of Aurora 2.x `socials` Maps

If you paste an Aurora 2.x key-value `socials` object (including nested `customs`), `normalizeSocialsMap()` automatically converts it into the canonical Aurora 3 array and infers the best matching `SocialIconName` from the key and URL (`detectSocialIcon()`), emitting a one-line migration notice:

```yaml
# Legacy Aurora 2.x map (auto-normalized with a warning; prefer canonical array above):
socials:
  GitHub: https://github.com/yourname
  Twitter: https://x.com/yourname
```

Note that raw custom HTML/FontAwesome icon snippets from Aurora 2.x are intentionally not executed; pick one of the 18 built-in SVG icons above instead.
