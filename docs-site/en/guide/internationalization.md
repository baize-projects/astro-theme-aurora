# Internationalization (i18n)

Aurora 3.0 is built from the ground up for static multilingual publishing across up to **three built-in locales**:

- **`en` (English)** — Default unprefixed root route family (`/`, `/post/<slug>/`, `/archives/`, `/rss.xml`)
- **`zh-CN` (Simplified Chinese)** — `/cn/` route family (`/cn/`, `/cn/post/<slug>/`, `/cn/archives/`, `/cn/rss.xml`)
- **`zh-TW` (Traditional Chinese)** — `/tw/` route family (`/tw/`, `/tw/post/<slug>/`, `/tw/archives/`, `/tw/rss.xml`)

---

## Configuring Site Locales

Multilingual routing is controlled by `i18n` and `site` in `_config.yml`:

```yaml
site:
  language: en           # en | zh-CN | zh-TW (component fallback locale)
  multi_language: true   # Set false to build an English-only site & hide the switcher

i18n:
  default_locale: en     # Fixed to 'en' so root URLs remain stable
  locales:
    - en
    - zh-CN
    # - zh-TW            # Uncomment to also generate /tw/ routes and /tw/rss.xml
```

### Understanding `i18n.locales`, `site.multi_language`, and `site.language`

| Setting | Accepted Values | Role & Behavior |
| --- | --- | --- |
| `i18n.default_locale` | `'en'` (fixed literal) | Keeps root URLs (`/`, `/post/...`, `/tags/...`) unprefixed and canonical for English routes. |
| `i18n.locales` | Array of `en`, `zh-CN`, `zh-TW` (`1..3` items, must include `en`, no duplicates) | Determines which localized route trees Astro generates at build time. Default is `[en, zh-CN]`. |
| `site.multi_language` | `boolean` (default `true`) | Master switch: when `false`, `activeLocales()` returns `['en']` only, hiding the header/mobile language switcher and skipping `/cn/` and `/tw/` generation even if listed in `i18n.locales`. |
| `site.language` | `en` \| `zh-CN` \| `zh-TW` (default `en`) | Component fallback locale when a layout prop omits `lang`. Note that legacy spellings in `_config.yml` or `PUBLIC_AURORA_LOCALE` (such as `cn`, `zh`, `zh-Hans`, `tw`, `zh-Hant`) are automatically normalized to `zh-CN` or `zh-TW`. |

::: tip Publishing a Chinese-First Blog
Because `i18n.default_locale` is fixed to `en`, `/` always serves `lang: en` entries while `/cn/` serves `lang: zh-CN` entries (and `/tw/` serves `lang: zh-TW` entries). For a Chinese-focused blog, write your Chinese articles with `lang: zh-CN` and share `/cn/` as your primary entry link, or publish bilingual pairs linked via `translationKey`.
:::

---

## Linking Translated Posts & Pages (`translationKey`)

In Aurora 3.0, each language version of a post or page is authored as its own standard Markdown file. Pair translations together by giving them the exact same `translationKey` string in frontmatter:

::: code-group
```md [src/content/posts/raft-en.md]
---
title: Understanding Raft Consensus
date: '2026-12-13'
lang: en
slug: understanding-raft
translationKey: raft-consensus-guide
tags: [Distributed Systems, Raft]
categories: [Systems]
---

English article content...
```

```md [src/content/posts/raft-cn.md]
---
title: 深入理解 Raft 共识算法
date: '2026-12-13'
lang: zh-CN
slug: understanding-raft
translationKey: raft-consensus-guide
tags: [分布式系统, Raft]
categories: [系统架构]
---

简体中文正文内容……
```

```md [src/content/posts/raft-tw.md]
---
title: 深入理解 Raft 共識演算法
date: '2026-12-13'
lang: zh-TW
slug: understanding-raft
translationKey: raft-consensus-guide
tags: [分散式系統, Raft]
categories: [系統架構]
---

繁體中文內文……
```
:::

### What `translationKey` Automates

1. **Direct Article-to-Article Language Switching**: Switching languages in the header or mobile menu on `/post/understanding-raft/` navigates directly to `/cn/post/understanding-raft/` (or `/tw/...`)—even if the translated files use completely different `slug` or `permalink` values!
2. **Accurate SEO `hreflang` & `og:locale:alternate` Tags**: `BaseLayout.astro` emits `<link rel="alternate" hreflang="...">` (plus `hreflang="x-default"` pointing to the English version when present) **only** for translations that actually exist. Unpaired articles fall back safely to the target locale's home page in the UI switcher without emitting broken `hreflang` claims to search engines!
3. **Collision Protection**: If two posts in the **same** locale accidentally declare the same `translationKey`, `assertNoRouteCollisions()` fails the build immediately with a clear `Translation key collision` error so no translation is silently shadowed.

---

## Localizing Menus, Footer Columns, Moments & Copy Notices

Beyond post content, `_config.yml` provides localized configuration shapes across UI surfaces:

### 1. Custom Navigation & Footer Link Labels (`localizedLabel`)

Both `menu.custom` and `footer_links` accept either a plain string or an `{ en, 'zh-CN', 'zh-TW' }` label object (when `zh-TW` is omitted on `/tw/` routes, Aurora automatically falls back to `zh-CN` before falling back to `en`!):

```yaml
menu:
  custom:
    - label:
        en: Projects
        'zh-CN': 开源项目
        'zh-TW': 開源專案
      children:
        - label: { en: Theme Repo, 'zh-CN': 主题仓库, 'zh-TW': 主題倉庫 }
          href: https://github.com/yanpuzhen/astro-theme-aurora
        - label: { en: Lab Notes, 'zh-CN': 实验笔记, 'zh-TW': 實驗筆記 }
          href: /page/notes/   # Automatically localized to /cn/page/notes/ and /tw/page/notes/!
```

### 2. Locale-Filtered Moments (`moments[].lang`)

In `moments`, omit `lang` to display an entry across all active locales, or set `lang: zh-CN` / `lang: en` / `lang: zh-TW` so each locale's `/moments/` feed displays entries written in its own language.

### 3. Localized Copy Protection Attribution (`copy_protection`)

`copy_protection.author`, `copy_protection.link`, and `copy_protection.license` each define `{ en, cn, tw }` text fields so copied prose appends attribution in the active page's language.

### 4. Dia Companion & Comment Widget Localization

- **Dia (`dia.locale`)**: Accepts `auto` (default), `en`, `zh-CN`, or `zh-TW`. In `auto` mode, `classic` follows the active page locale, while `whale` (DeepSeek-chan) uses Traditional Chinese on `/tw/` routes and Simplified Chinese elsewhere (set `dia.locale: en` to force English DeepSeek-chan persona across the site).
- **Comments (`lang` / `language: auto`)**: All four comment integrations (`giscus`, `waline`, `twikoo`, `valine`) default to `auto`, automatically matching the active route's locale (`en`, `zh-CN`, or `zh-TW`), while scoping per-locale UID comment keys (`<legacyUid>` on `en`, `<legacyUid>:zh-CN` on `/cn/`, `<legacyUid>:zh-TW` on `/tw/`).

---

## Locale-Isolated Search & Feeds

- **Pagefind Search**: Every page renders `<html lang="en">`, `<html lang="zh-CN">`, or `<html lang="zh-TW">`, allowing Pagefind to build separate language indexes (`en`, `zh-cn`, `zh-tw`). Searching on `/cn/search/` or via `Cmd/Ctrl + K` on a Chinese page queries the Chinese index exclusively so results stay cleanly within the reader's chosen language.
- **RSS Feeds & `llms.txt`**:
  - `/rss.xml` publishes `lang: en` posts (`<language>en-US</language>`).
  - `/cn/rss.xml` publishes `lang: zh-CN` posts when `zh-CN` is enabled (`<language>zh-CN</language>`).
  - `/tw/rss.xml` publishes `lang: zh-TW` posts when `zh-TW` is enabled (`<language>zh-TW</language>`).
  - `/llms.txt` and `/llms-full.txt` organize articles cleanly by active locale (`## Articles (en)`, `## Articles (zh-CN)`, `## Articles (zh-TW)`).
