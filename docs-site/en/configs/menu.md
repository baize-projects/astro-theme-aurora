# Menu & Footer Links (`menu` & `footer_links`)

Aurora 3.0 provides declarative configuration in `_config.yml` for both the **top header / mobile drawer navigation (`menu`)** and **multi-column footer link directories (`footer_links`)**, with automatic base-path and locale-prefix resolution for internal routes.

---

## Header & Mobile Navigation (`menu`)

```yaml
menu:
  home: true
  tags: true
  categories: true
  archives: true
  about: true
  links: true
  moments: true
  custom:
    - label:
        en: Projects
        'zh-CN': 开源项目
        'zh-TW': 開源專案
      children:
        - label: { en: Theme Repo, 'zh-CN': 主题仓库 }
          href: https://github.com/yanpuzhen/astro-theme-aurora
        - label: { en: Lab Notes, 'zh-CN': 实验笔记 }
          href: /page/notes/
    - label: RSS
      href: /rss.xml
```

### Built-in Menu Switches

Built-in routes always appear first in the navigation bar in the canonical order below, using Aurora's built-in localized UI labels (`en`, `zh-CN`, `zh-TW`):

| Field | Type | Schema Default | Target Logical Route | Notes |
| --- | --- | --- | --- | --- |
| `menu.home` | `boolean` | `true` | `/` | Home feed (`/`, `/cn/`, `/tw/`) |
| `menu.tags` | `boolean` | `true` | `/tags/` | Tag cloud & post counts |
| `menu.categories` | `boolean` | `true` | `/categories/` | Category hierarchy & filtered cards |
| `menu.archives` | `boolean` | `true` | `/archives/` | 52-week contribution heatmap & chronological timeline |
| `menu.about` | `boolean` | `true` | `/about/` | Renders `src/content/pages/about.md` (or built-in `<AboutShowcase />` fallback) |
| `menu.links` | `boolean` | `false` | `/links/` | Friend Links avatar wall & categorized cards; enable after populating `links` |
| `menu.moments` | `boolean` | `false` | `/moments/` | Moments microblog timeline; enable after populating `moments` |

::: tip Underlying Route Availability
Setting a built-in menu switch (such as `menu.links: false` or `menu.moments: false`) hides its link from the header, mobile drawer, and default footer quick links—the static route itself is still generated so direct links never 404.
:::

### Custom Links & Dropdown Menus (`menu.custom`)

Append up to **20** custom top-level navigation items or dropdown menus in `menu.custom`:

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `menu.custom` | `CustomMenuItem[]` | `[]` | Maximum `20` items. Each item **must** define either a non-empty `href` or at least one entry in `children` (or both!). |
| `menu.custom[].label` | `localizedLabel` | *required* | Plain string (`1..60` chars) or `{ en: string(1..60), 'zh-CN'?: string(0..60), 'zh-TW'?: string(0..60) }`. |
| `menu.custom[].href` | `safeNavigationHref \| ''` | `''` | Safe internal `/...` path, `http(s)://`, `mailto:`, `tel:`, or `''` (when acting purely as a dropdown button trigger). |
| `menu.custom[].external` | `boolean` *(optional)* | *auto-detected* | Defaults to `true` for URLs with a scheme (`https:`, `mailto:`, `tel:`)—adding `target="_blank" rel="noopener noreferrer"`—and `false` for internal `/...` paths. |
| `menu.custom[].children` | `CustomMenuChild[]` | `[]` | Maximum `16` dropdown links. Renders as an accessible hover/focus dropdown on desktop and indented child items in both `MobileMenuIsland` and the zero-JS `<details>` mobile menu fallback! |
| `menu.custom[].children[].label` | `localizedLabel` | *required* | Plain string (`1..60` chars) or `{ en, 'zh-CN'?, 'zh-TW'? }`. |
| `menu.custom[].children[].href` | `safeNavigationHref` | *required* | Required non-empty internal `/...` path or external URL. |
| `menu.custom[].children[].external` | `boolean` *(optional)* | *auto-detected* | Optional explicit external-tab override. |

### Smart Internal `href` Resolution (`resolveInternalHref`)

When you write an internal site-relative path in `menu.custom` or `footer_links`:
- **HTML Directory Routes** (e.g. `href: /page/projects/`): Automatically gain `site.base` **and** the visitor's active locale prefix (`/page/projects/`, `/cn/page/projects/`, `/tw/page/projects/`), preserving any `?query` or `#hash` suffix!
- **RSS Feed Shortcut (`href: /rss.xml`)**: Automatically resolves to `/rss.xml` on English pages, `/cn/rss.xml` on Simplified Chinese pages, and `/tw/rss.xml` on Traditional Chinese pages (prefixed with `site.base`)!
- **Static Files** (e.g. `href: /resume.pdf` or `/llms.txt`): Automatically gain `site.base` **without** adding `/cn/` or a trailing directory slash!

---

## Multi-Column Footer Links (`footer_links`)

When `footer_links` is empty (`[]`, the default), the footer displays compact quick links to Archives, Tags, and (if enabled) Links. When `footer_links` contains one or more groups (up to **8** columns), Aurora renders a structured multi-column directory at the top of the footer:

```yaml
footer_links:
  - title:
      en: Explore
      'zh-CN': 站内探索
      'zh-TW': 站內探索
    links:
      - label: { en: Archives, 'zh-CN': 文章归档, 'zh-TW': 文章歸檔 }
        href: /archives/
      - label: { en: Moments, 'zh-CN': 日常动态, 'zh-TW': 日常動態 }
        href: /moments/
      - label: { en: RSS Feed, 'zh-CN': RSS 订阅, 'zh-TW': RSS 訂閱 }
        href: /rss.xml
  - title:
      en: Ecosystem
      'zh-CN': 开源生态
    links:
      - label: Astro
        href: https://astro.build
      - label: Aurora 3 GitHub
        href: https://github.com/yanpuzhen/astro-theme-aurora
      - label: /llms.txt
        href: /llms.txt
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `footer_links` | `FooterLinkColumn[]` | `[]` | Up to `8` columns. Legacy Aurora 2 `{ data: [...] }` objects normalize automatically. |
| `footer_links[].title` | `localizedLabel` | *required* | Column heading (`1..60` chars string or `{ en, 'zh-CN'?, 'zh-TW'? }`). |
| `footer_links[].links` | `FooterLinkItem[]` | *required* | `1..20` link items per column. |
| `footer_links[].links[].label` | `localizedLabel` | *required* | Link text (`1..60` chars string or `{ en, 'zh-CN'?, 'zh-TW'? }`). |
| `footer_links[].links[].href` | `safeNavigationHref` | *required* | Resolved through `resolveInternalHref()` identically to `menu.custom`. |
| `footer_links[].links[].external` | `boolean` *(optional)* | *auto-detected* | Optional explicit `target="_blank"` override. |
