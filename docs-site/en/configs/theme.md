# Theme & Appearance (`theme`)

The `theme` section controls Aurora 3.0's home hero layout, default light/dark appearance, smooth page transitions, avatar framing geometry, and three-stop auroral gradient palette.

## Full YAML Example

```yaml
theme:
  feature: true
  dark_mode: true
  view_transitions: true
  profile_shape: diamond # circle | diamond | rounded
  gradient:
    color_1: '#24c6dc'
    color_2: '#5433ff'
    color_3: '#ff0099'
```

## Complete Field Reference (`theme`)

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `theme.feature` | `boolean` | `true` | Enables the 3-card Hero Feature showcase at the top of the home page (`/`). When `true` and eligible featured posts exist, subsequent home feed pages paginate at **12** posts per page; when `false` (or no featured mode applies), home feed pages paginate at **13** posts per page. |
| `theme.dark_mode` | `boolean` | `true` | Sets the default initial theme (`true` = `dark`, `false` = `light`) rendered into `<html data-theme="..." data-default-theme="...">` before visitor overrides run. |
| `theme.view_transitions` | `boolean` | `true` | Mounts Astro's `<ClientRouter />` (`astro:transitions`) for smooth SPA-like page navigations while keeping `DiaIsland` (`transition:persist="aurora-dia"`) and `AnalyticsIsland` (`transition:persist="aurora-analytics"`) alive across route swaps without re-initializing WebGL or re-running analytics SDKs. Set `false` for traditional full-page browser navigations. |
| `theme.profile_shape` | `'circle' \| 'diamond' \| 'rounded'` | `'diamond'` | Controls the avatar frame geometry across the sidebar profile card, Moments feed cards, and footer avatar (`diamond` → `.diamond-avatar`, `circle` → `.profile-shape-circle`, `rounded` → `.profile-shape-rounded`). |
| `theme.gradient.color_1` | `color` (hex) | `'#24c6dc'` | First auroral gradient stop (`--gradient-color-1`). Must match `^#[\da-f]{3,4}(?:[\da-f]{2}){0,2}$` (always quote `#` strings in YAML). |
| `theme.gradient.color_2` | `color` (hex) | `'#5433ff'` | Middle auroral gradient stop (`--gradient-color-2`). |
| `theme.gradient.color_3` | `color` (hex) | `'#ff0099'` | Final auroral gradient stop (`--gradient-color-3`). |

---

## How Theme Resolution & Persistence Work

Aurora prevents Flash of Incorrect Theme (FOIT) using a tiny synchronous inline script at the top of `<head>` in `BaseLayout.astro` (re-applied automatically on `astro:after-swap` during View Transitions). Theme precedence is resolved in three tiers:

1. **URL Query Override (`?theme=light` or `?theme=dark`)**: Useful for sharing a specific preview screenshot or embedding a link in dark/light mode without mutating stored preferences.
2. **Visitor Stored Choice (`localStorage.getItem('aurora-theme')`)**: Saved whenever a reader clicks `ThemeIsland` in the top navigation bar.
3. **Site Default (`theme.dark_mode`)**: Used on first visit or when `localStorage` is unavailable / disabled. Because `<html data-theme="...">` is emitted statically at build time, pages remain 100% styled and readable when JavaScript is disabled.

---

## Where `theme.gradient` Colors Appear

Updating `theme.gradient.{color_1, color_2, color_3}` recolors the entire visual system consistently at both runtime and build time:

- **CSS Custom Properties**: Injected on `<html>` as `--gradient-color-1`, `--gradient-color-2`, and `--gradient-color-3`, driving ambient background aurora orbs (`.aurora-orb--1/2/3`), `.highlighted` card borders, heading underlines, active navigation indicators, scroll progress bars, and tag/category accents.
- **Build-Time SVG OpenGraph Cards (`/og/<slug>.svg`)**: `renderOgCardSvg()` embeds `color_1`, `color_2`, and `color_3` directly into the generated `1200×630` SVG radial glow orbs, border stroke, category eyebrow, and author badge!

### Curated Gradient Palette Presets

::: code-group
```yaml [Classic Aurora (Default)]
theme:
  gradient:
    color_1: '#24c6dc'
    color_2: '#5433ff'
    color_3: '#ff0099'
```

```yaml [Northern Borealis]
theme:
  gradient:
    color_1: '#10b981'
    color_2: '#0ea5e9'
    color_3: '#6366f1'
```

```yaml [Solar Dusk]
theme:
  gradient:
    color_1: '#f59e0b'
    color_2: '#ef4444'
    color_3: '#ec4899'
```
:::
