# Article & Reading Experience (`article`, `sponsor` & `copy_protection`)

This reference covers the three top-level configuration sections in `_config.yml` that shape the article detail reading, sharing, sponsorship, and prose attribution experience:
- **`article`**: Related posts, outdated content notices, share toolbar, code block auto-collapsing, and Zen reading mode.
- **`sponsor`**: Multi-method sponsorship / tip popover integrated into the article share bar.
- **`copy_protection`**: Localized attribution appended when visitors copy article prose.

---

## Article Features (`article`)

```yaml
article:
  related_posts:
    enabled: true
    count: 3
  outdated_notice:
    enabled: true
    days: 365
  share:
    enabled: true
    copy_markdown: true
    ai_summary: true
    qrcode: true
  code:
    collapse_lines: 28
  zen_mode: true
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `article.related_posts.enabled` | `boolean` | `true` | Displays the **Related Posts** recommendation grid beneath the previous/next navigation on article pages. |
| `article.related_posts.count` | `integer` | `3` | Range `1..6`. Scored deterministically within the active locale: same `series` (`+4`), each shared `tag` (`+3`), each shared `category` (`+2`), tie-broken by newer `date`. |
| `article.outdated_notice.enabled` | `boolean` | `true` | Global default for the client-side `OutdatedNoticeIsland` banner. Can be overridden per post via frontmatter `outdatedNotice` (or `outdated_notice`). |
| `article.outdated_notice.days` | `integer` | `365` | Range `30..3650`. Elapsed days measured from `updated` (or `date` when `updated` is absent) to the reader's current date. |
| `article.share.enabled` | `boolean` | `true` | Master toggle for the share actions inside `ArticleShareBarIsland` (Copy Link, Copy Markdown, AI Summary, QR Code, Web Share, X, and Weibo). Note: if `share.enabled: false` while `sponsor.enabled: true`, the bar still renders the Sponsor button alone. |
| `article.share.copy_markdown` | `boolean` | `true` | Shows the **Copy Markdown (`M↓`)** button (`# Title + Source URL + Base-resolved Clean Markdown`). |
| `article.share.ai_summary` | `boolean` | `true` | Shows the **AI Summary (`✦`)** popover with one-click **Copy AI Summary Prompt + Markdown** and direct links to ChatGPT, Claude, and Perplexity. |
| `article.share.qrcode` | `boolean` | `true` | Shows the **QR Code (`⊞`)** popover powered by Aurora's offline zero-dependency Reed-Solomon SVG QR encoder (`src/lib/qrcode/`). Works offline and in `site_meta.cdn: cn` mode. |
| `article.code.collapse_lines` | `integer` | `28` | Range `0..500`. Code blocks strictly longer than `collapse_lines` fold automatically with an expand/collapse pill button. Set `0` to disable automatic folding globally (individual fences can still use `collapse=N` or `expand`). |
| `article.zen_mode` | `boolean` | `true` | Enables the Zen focus-reading toggle button in the site header, the `Alt + Z` keyboard shortcut on article pages, and the Zen quick button inside Dia's chat drawer. |

---

## Sponsorship & Tip Jar (`sponsor`)

When `sponsor.enabled` is `true` and `sponsor.methods` has at least one entry, `ArticleShareBarIsland` renders an accented **Sponsor (`♥`)** button and multi-tab popover at the bottom of every post:

```yaml
sponsor:
  enabled: true
  message: If this article saved you debugging time, consider fueling the next deep dive!
  methods:
    - name: WeChat Pay
      qr: /images/sponsor/wechat-qr.png
      color: '#07c160'
    - name: Alipay
      qr: /images/sponsor/alipay-qr.png
      color: '#1677ff'
    - name: GitHub Sponsors
      url: https://github.com/sponsors/yourname
      color: '#db61a2'
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `sponsor.enabled` | `boolean` | `false` | Enables the Sponsor button and popover on article pages (when `methods` is non-empty). |
| `sponsor.message` | `string` | `''` | Custom message (`0..240` chars). When empty, falls back to Aurora's built-in localized message (`en`, `zh-CN`, `zh-TW`). |
| `sponsor.methods` | `SponsorMethod[]` | `[]` | Up to `8` sponsorship methods. Each method **must** define at least a non-empty `qr` or a non-empty `url` (or both). |
| `sponsor.methods[].name` | `string` | *required* | Tab & button label (`1..60` chars). |
| `sponsor.methods[].qr` | `assetReference` | `''` | QR code image path (`/images/...` under `public/` or `http(s)://` URL). Subject to `site_meta.cdn: cn` same-origin validation! |
| `sponsor.methods[].url` | `safeExternalHref \| ''` | `''` | Optional external sponsorship link (`http(s)://`, `mailto:`, `tel:`). |
| `sponsor.methods[].color` | `color` (hex) | `'#0fb6d6'` | Active tab accent color (`--sponsor-color`). Remember to quote `#` strings in YAML. |

---

## Prose Copy Protection (`copy_protection`)

Appends author, canonical URL, and license metadata to the clipboard when a visitor copies **24 or more characters** from `.post-html` prose—while leaving `<pre>` and `<code>` selections 100% unmodified so developers can copy clean executable code.

```yaml
copy_protection:
  enabled: true
  author:
    en: Author
    cn: 作者
    tw: 作者
  link:
    en: Link
    cn: 链接
    tw: 連結
  license:
    en: All articles in this blog are licensed under CC BY-NC-SA 4.0 unless stated otherwise.
    cn: 本博客所有文章除特别声明外，均采用 CC BY-NC-SA 4.0 许可协议。转载请注明出处！
    tw: 本部落格所有文章除特別聲明外，均採用 CC BY-NC-SA 4.0 授權條款。轉載請註明出處！
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `copy_protection.enabled` | `boolean` | `false` | Legacy alias `enable` (and legacy `plugins.copy_protection`) normalizes automatically. |
| `copy_protection.author.{en,cn,tw}` | `string` | `'Author'` / `'作者'` / `'作者'` | Localized author label (`0..80` chars each). |
| `copy_protection.link.{en,cn,tw}` | `string` | `'Link'` / `'链接'` / `'連結'` | Localized canonical link label (`0..80` chars each). |
| `copy_protection.license.{en,cn,tw}` | `string` | CC BY-NC-SA 4.0 notice | Localized copyright/license notice (`0..240` chars each). |
