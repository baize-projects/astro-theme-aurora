# Content Pages & Multi-Author (`links`, `moments` & `authors`)

This reference documents the `_config.yml` schemas for Aurora's community and publishing surfaces—**Friend Links (`links`)**, **Moments (`moments`)**, and **Multi-Author Profiles (`authors`)**—along with how standalone pages in `src/content/pages/` and the 52-week contribution heatmap integrate with them.

---

## Friend Links (`links`)

Populates the hexagonal avatar wall, categorized cards, and **Random Visit** launcher at `/links/` (and `/cn/links/`, `/tw/links/`). Remember to set `menu.links: true` to show `/links/` in the navigation bar.

```yaml
menu:
  links: true

links:
  - name: Astro
    url: https://astro.build
    avatar: /images/friends/astro.svg
    description: The web framework for content-driven websites.
    category: Ecosystem
    color: '#ff5d01'
  - name: Mira Chen
    url: https://mira.example.com
    avatar: /images/friends/mira.png
    description: Distributed storage and Rust compiler notes.
    category: Friends
    color: '#24c6dc'
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `links` | `FriendLink[]` | `[]` | Up to `200` friend-link records. |
| `links[].name` | `string` | *required* | Trimmed non-empty name (`1..100` chars). |
| `links[].url` | `httpUrl` | *required* | Absolute `http://` or `https://` destination URL (no embedded credentials). |
| `links[].avatar` | `assetReference` | `''` | Card & hexagon wall avatar (`''` falls back to `site.logo`). Subject to `site_meta.cdn: cn` same-origin validation! |
| `links[].description` | `string` | `''` | Short subtitle/bio displayed on the card (`0..500` chars). |
| `links[].category` | `string` | `'Friends'` | Group heading (`1..80` chars). Cards are grouped in order of first appearance with item counts, e.g. `Friends (6)`. |
| `links[].color` | `color` (hex) | `'#5433ff'` | Per-card and hexagon hover accent color (`--link-color`). Quote `#` colors in YAML. |

### Adding a `#link-apply` Application Section & Comments

Create `src/content/pages/links.md` (and optional localized files such as `src/content/pages/links-cn.md` with `lang: zh-CN` and `slug: links`). Its rendered Markdown—complete with code blocks, math, Mermaid, and page comments (`comments: true` by default)—appears directly beneath the friend cards under `#link-apply`, and activates the **Apply for Link** scroll button in the `/links/` hero!

---

## Moments Microblog (`moments`)

Populates the chronological microblog feed at `/moments/` (and `/cn/moments/`, `/tw/moments/`). Set `menu.moments: true` to display Moments in the header navigation.

```yaml
menu:
  moments: true

moments:
  - date: '2026-12-13'
    mood: '🚀'
    content: Finished migrating 80 technical posts to Aurora 3.0 with zero broken .html permalinks!
    tags: [aurora, astro]
    images:
      - /images/moments/lighthouse-100.png
      - /images/moments/heatmap.png
    lang: en
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `moments` | `MomentEntry[]` | `[]` | Up to `500` entries, sorted automatically from newest `date` to oldest. |
| `moments[].content` | `string` | *required* | Trimmed non-empty plain text status update (`1..1200` chars). |
| `moments[].date` | `configDate` (`YYYY-MM-DD`) | *required* | Real calendar date in `YYYY-MM-DD` format (quote in YAML). |
| `moments[].mood` | `string` | `''` | Optional emoji or short mood pill displayed in the card header (`0..40` chars). |
| `moments[].tags` | `string[]` | `[]` | Up to `8` tags per entry (`1..40` chars each), rendered as `#tag` pills in the card footer. |
| `moments[].images` | `assetReference[]` | `[]` | Up to `9` images per entry. Subject to `site_meta.cdn: cn` same-origin validation; automatically binds to `LightboxIsland` for click-to-zoom gallery viewing! |
| `moments[].lang` | `'en' \| 'zh-CN' \| 'zh-TW'` *(optional)* | *omitted (all locales)* | When omitted, the moment appears on every locale's `/moments/` page. When specified, it appears only on that locale's `/moments/` route. |

---

## Multi-Author Profiles (`authors`)

For multi-author blogs or guest contributors, define centralized author profiles keyed by author ID (`1..60` chars) under `authors` in `_config.yml`:

```yaml
authors:
  alex:
    name: Alex Rivera
    slug: alex-rivera
    avatar: /images/authors/alex.png
    description: Systems engineer writing about Raft, consensus, and Zig.
    link: '' # Leave '' to link to /authors/alex-rivera/, or set an external https:// URL
    socials:
      - { label: GitHub, href: 'https://github.com/alex', icon: github }
      - { label: Mastodon, href: 'https://fosstodon.org/@alex', icon: mastodon }
  guest-lin:
    name: Lin Zhou
    avatar: /images/authors/lin.png
    description: Graphics programmer and WebGPU contributor.
    socials:
      - { label: Website, href: 'https://lin.example.com', icon: link }
```

Then reference the key in any post's frontmatter:

```yaml
---
title: WebGPU Compute Shaders in Practice
date: '2026-12-13'
author: guest-lin
---
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `authors.<id>` | `AuthorProfile` | `{}` | Record keyed by author ID (`1..60` chars). Posts match by ID, `slug`, or case-insensitive `name`. |
| `authors.<id>.name` | `string` | *required* | Display name (`1..120` chars). Legacy alias `nick` normalizes automatically. |
| `authors.<id>.slug` | `string` | `''` | URL slug (`0..80` chars) for `/authors/<slug>/`. Falls back to slugified `<id>` or `name`. |
| `authors.<id>.avatar` | `assetReference` | `''` | Author avatar (`''` falls back to `site.avatar` → `site.logo` → `/favicon.svg`). Subject to `cn` same-origin validation. |
| `authors.<id>.description` | `string` | `''` | Bio shown in the sidebar profile card when viewing that author's posts or `/authors/<slug>/` page (`0..500` chars). |
| `authors.<id>.link` | `safeNavigationHref \| ''` | `''` | Legacy alias `url` normalizes automatically. When empty (or internal), clicking the author's name opens their generated `/authors/<slug>/` archive page; when set to an external `http(s)://` URL, opens externally in a new tab. |
| `authors.<id>.socials` | `SocialItem[]` | `[]` | Up to `32` social links (same schema as top-level `socials`; legacy Aurora 2 `{ github: url }` maps normalize automatically). |

---

## Standalone Pages (`src/content/pages/`) & 52-Week Heatmap

- **About Page (`/about/`)**: Authored via `src/content/pages/about.md` (plus optional `lang: zh-CN` / `lang: zh-TW` counterparts with `slug: about`). Falls back to `<AboutShowcase />` when omitted.
- **Custom Pages (`/page/<slug>/`)**: Any other `.md` file in `src/content/pages/` renders at `/page/<slug>/` and supports frontmatter `toc: true` and `navbar: [{ label, href }]` right-rail sub-navigation.
- **52-Week Contribution Heatmap**: Automatically rendered at the top of `/archives/` (`/cn/archives/`, `/tw/archives/`) from public post dates bucketed in `site.timezone`—zero configuration required.
