# Markdown & Shiki Configuration (`shiki`)

In Aurora 3.0, CommonMark, GitHub Flavored Markdown (`remark-gfm`), KaTeX math (`remark-math` + `rehype-katex`), Aurora custom containers (`:::tip`, `:::warning`, `:::danger`, `:::details`, `:::code-group`), media embeds (`:::youtube`, `:::bilibili`, `:::codepen`), five-color GitHub Alerts, and build-time static Mermaid SVG rendering (`mermaid-lite`) are **always-on build-time capabilities**—there are no fake toggles that break content rendering when turned off.

Two `_config.yml` settings customize how code blocks render and fold across your site:
1. **`shiki.theme`**: Selects the build-time dark-mode syntax highlighting palette.
2. **`article.code.collapse_lines`**: Sets the default line threshold for smart auto-collapsing code blocks (documented in [Article & Reading](/configs/post)).

---

## Shiki Syntax Highlighting Theme (`shiki`)

```yaml
shiki:
  theme: github-dark
```

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `shiki.theme` | `ShikiTheme` (enum below) | `'github-dark'` | Configures the dark-mode Shiki theme inside `astro.config.ts` (`themes: { light: 'github-light', dark: config.shiki.theme }`). |

### All 8 Bundled `shiki.theme` Options

Aurora pairs `github-light` (for light appearance) with your chosen `shiki.theme` (for dark appearance) using zero-runtime Shiki CSS custom properties (`--shiki-dark`, `--shiki-dark-bg`):

| `shiki.theme` Value | Palette Character |
| --- | --- |
| `github-dark` *(default)* | Crisp high-contrast GitHub Dark palette |
| `one-dark-pro` | Iconic Atom One Dark warm syntax tones |
| `catppuccin-mocha` | Soothing pastel Catppuccin Mocha dark palette |
| `vitesse-dark` | Clean green/teal Vitesse minimalist dark theme |
| `dracula` | Vibrant purple/pink/cyan Dracula palette |
| `nord` | Arctic blue-gray Nord palette |
| `monokai` | Classic high-saturation Monokai dark theme |
| `github-light` | Keeps a light code surface even when the page is in dark mode |

::: tip Legacy Aurora 2.x `shiki.theme` Migration Fallback
If `normalizeLegacyConfig()` encounters an unbundled Aurora 2 Shiki theme name in `_config.yml`, it prints a build warning (`is not in the bundled Shiki theme list; falling back to github-dark`) and falls back safely to `github-dark` rather than crashing migration builds.
:::

---

## Summary of Build-Time Markdown Capabilities & Security

For complete authoring syntax and copy-pasteable examples, see [Markdown & Rich Syntax](/guide/markdown-syntax). Below is the architectural reference for each stage of the pipeline:

| Pipeline Stage | Source Module | Key Capabilities & Guarantees |
| --- | --- | --- |
| **GFM & Footnotes** | `remark-gfm` + `footnote-popovers.ts` | Tables, strikethrough, autolinks, disabled task checkboxes (`- [x]`), and hover/focus accessible footnote tooltip previews. |
| **Aurora Containers & Alerts** | `src/lib/remark-aurora/` | `:::tip`, `:::warning`, `:::danger`, `:::details`, `:::code-group`, `:::youtube`, `:::bilibili`, `:::codepen`, and `> [!NOTE\|TIP\|IMPORTANT\|WARNING\|CAUTION]` with nested fence boundary normalization. |
| **Build-Time Math** | `remark-math` + `rehype-katex` | Compiles `$...$` and `$$...$$` to static HTML + MathML; injects local `/_astro/katex/katex.min.css` **only** on pages where `hasMath === true`. |
| **Hybrid Mermaid** | `src/lib/mermaid-lite/` + `MermaidIsland.vue` | Compiles `flowchart`/`graph` (`LR`, `RL`, `TD`, `TB`) and `sequenceDiagram` to zero-JS inline `<svg>` at build time; upgrades other diagram types client-side via Mermaid v11 in `site_meta.cdn: en` mode only. |
| **Shiki Transformer** | `src/lib/shiki-aurora.ts` + `rehype-code-meta.ts` | Parses `title`/`filename`/`file`, `line-numbers`/`lineNumbers`/`ln`, `{1,3-5}` line ranges, `collapse`/`collapse=N`, `expand`, and strips trailing `[!code ++/--/focus/warning/error]` comment directives cleanly. |
| **Base-Path Rewriting** | `remarkAurora` + `rehype-base-path.ts` | Prefixes root-relative `/...` Markdown URLs and raw HTML `href`, `src`, `poster`, `srcset`, and `imagesrcset` attributes with `site.base`. |
| **HTML Sanitization** | `src/lib/rehype-security.ts` | Removes `<script>`, `<iframe>`, `<form>`, `<style>`, `<object>`, `<embed>`, `<foreignObject>`, inline `on*` handlers, `srcdoc`, and unsafe URL protocols (`javascript:`, `data:`); strips cross-origin auto-loaded media attributes when `site_meta.cdn: cn` is active. |
