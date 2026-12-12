# Markdown & Rich Syntax

Aurora 3.0 compiles Markdown through an integrated, zero-client-parser build pipeline configured in `astro.config.ts`:

```text
Markdown Source
  → remark-gfm (tables, task lists, strikethrough, footnotes, autolinks)
  → remark-math ($...$ and $$...$$ AST extraction)
  → remarkAurora (:::containers, :::code-group, media embeds, GFM alerts, static Mermaid SVG, base-path rewriting)
  → rehype-raw + rehypeSecurity (safe semantic HTML & strict XSS / CN same-origin sanitization)
  → rehype-katex (accessible HTML + MathML math typesetting)
  → rehypeBasePath + rehypeCodeMeta + Shiki (dual-theme syntax highlighting & line directives)
```

Every capability below works out of the box on both posts (`src/content/posts/`) and standalone pages (`src/content/pages/`).

---

## Headings, Inline Typography & GFM Essentials

- **Headings (`# H1` through `###### H6`)**: Receive styled auroral accents (`H1` short gradient underline, `H3` left capsule bar), hoverable copy-anchor buttons, and automatic inclusion in the inline and sticky sidebar Table of Contents (up to `H4` when `toc: true` is set in frontmatter).
- **Safe Semantic HTML**: Inline elements such as `<kbd>⌘</kbd> + <kbd>K</kbd>`, `<mark>highlighted text</mark>`, `<abbr title="Static Site Generation">SSG</abbr>`, subscripts (`H<sub>2</sub>O`), and superscripts (`2<sup>16</sup>`) are preserved cleanly by `rehypeSecurity`.
- **GFM Tables, Blockquotes & Task Lists**: Standard GitHub Flavored Markdown tables (with `:---`, `:---:`, `---:` column alignment), multi-level nested blockquotes, and read-only task checkboxes render natively:

````md
- [x] Compile Markdown and KaTeX at build time
- [x] Generate locale-isolated Pagefind indexes
- [ ] Publish next engineering deep dive

| Stage | Engine | Client JS Cost |
| :--- | :---: | ---: |
| Math Typesetting | `rehype-katex` | `0 KB` |
| Syntax Highlighting | `Shiki` | `0 KB` |
````

---

## Code Blocks & Shiki Dual-Theme Highlighting

Aurora uses Shiki CSS-variable dual themes (`github-light` for light mode paired with your configured `shiki.theme`—default `github-dark`—for dark mode) inside a macOS-styled window frame with language badge and one-click copy button.

### Fence Metadata (`title`, `line-numbers`, `{ranges}`, `collapse`, `expand`)

Attach metadata attributes directly to the opening code fence:

| Token | Accepted Aliases | Effect |
| --- | --- | --- |
| `title="src/app.ts"` | `filename="..."`, `file="..."` | Displays a file path or title in the code window header (quotes optional when no spaces). |
| `line-numbers` | `lineNumbers`, `ln` | Enables CSS line numbers in the left gutter (`data-line-numbers`). |
| `{2,5-7}` | — | Highlights specific 1-based line numbers and ranges (`highlighted-line`). |
| `collapse` / `collapse=16` | — | Forces the block to fold at the global threshold or at a custom line count `16`. |
| `expand` | — | Prevents auto-collapsing even when the block exceeds `article.code.collapse_lines`. |

````md
```ts title="src/utils/stats.ts" line-numbers {2,6-7}
export interface SampleStats {
  mean: number
  variance: number
}

export function computeMean(values: readonly number[]): number {
  return values.reduce((acc, cur) => acc + cur, 0) / Math.max(1, values.length)
}
```
````

### Line-Level Directives (`[!code ++/--/focus/warning/error]`)

Place Shiki directive annotations in a trailing comment at the end of any line (`// ...`, `# ...`, `-- ...`, `/* ... */`, or `<!-- ... -->`). `shikiAuroraTransformer` strips the directive comment before rendering so **it never pollutes the visual code or copied clipboard text**:

| Directive | Visual Class | Effect |
| --- | --- | --- |
| `[!code ++]` | `diff-add` | Green diff insertion highlight |
| `[!code --]` | `diff-remove` | Red diff deletion highlight |
| `[!code focus]` | `focused-line` | Dims all non-focused lines in the block until the reader hovers over it |
| `[!code warning]` | `warning-line` | Amber warning line highlight |
| `[!code error]` | `error-line` | Rose error line highlight |

Multiple directives can be combined on the same line:

````md
```ts title="src/lib/katex-loader.ts" line-numbers
export function resolveMathStylesheet(hasMath: boolean): string | null {
  return '/_astro/katex/katex.min.css' // [!code --]
  if (!hasMath) return null // [!code ++] [!code focus]
  return '/_astro/katex/katex.min.css' // [!code ++] [!code focus]
}
```
````

### Smart Auto-Collapsing Long Code Blocks

By default, code blocks longer than **28 lines** (`article.code.collapse_lines: 28` in `_config.yml`) automatically fold behind a smooth gradient curtain with an interactive **Expand / Collapse** pill button at the bottom:

- Set `article.code.collapse_lines: 0` in `_config.yml` to disable automatic code folding globally.
- Add `expand` to a specific code fence (` ```ts expand `) to keep a long block fully expanded, or `collapse=12` to fold a shorter block at line 12.

### Multi-Tab Code Groups (`:::code-group`)

Wrap two or more fenced code blocks inside `:::code-group` ... `:::` to render an accessible ARIA tablist (`role="tablist"`). Tab labels are automatically taken from each fence's `title` / `filename` / `file` attribute, falling back to the uppercase language name (`BASH`, `TS`, `PYTHON`) or `Code N`:

````md
:::code-group
```bash title="pnpm"
pnpm install --frozen-lockfile
pnpm dev
```

```bash title="npm"
npm ci
npm run dev
```

```python title="Python"
def greet(name: str) -> str:
    return f"Hello, {name}!"
```
:::
````

---

## Custom Containers & GitHub Alerts

### Aurora Containers (`:::tip`, `:::warning`, `:::danger`, `:::details`)

Aurora supports classic triple-colon containers with optional inline Markdown titles and arbitrary nesting:

````md
:::tip Performance Tip
Use `pnpm build` to verify static output and math stylesheets like $\eta = \frac{P_{\text{out}}}{P_{\text{in}}}$.
:::

:::warning Migration Notice
Check your `site.base` setting before deploying under a project subdirectory.
:::

:::danger Security Boundary
Never store private API secrets in `_config.yml` or `PUBLIC_*` environment variables.
:::

:::details Click to expand implementation notes
`:::details` compiles to native HTML `<details>` and `<summary>`, so it expands and collapses even when JavaScript is disabled!
- Supports nested lists, code spans, and math formulas.
:::
````

Standard HTML `<details><summary>...</summary>...</details>` blocks are also styled identically.

### Five-Color GitHub Alerts (`> [!NOTE]` ... `> [!CAUTION]`)

Standard GitHub blockquote alerts are transformed into color-coded callout cards. You can optionally supply a custom title right after the `[!KIND]` tag on the first line:

````md
> [!NOTE]
> Contextual background information that readers can skim or reference.

> [!TIP] Custom Tip Heading
> You can append a custom title directly after `[!TIP]`.

> [!IMPORTANT]
> Critical prerequisite required before running a production deployment.

> [!WARNING]
> Potential breaking change or configuration mismatch to watch out for.

> [!CAUTION]
> High-risk action that could cause data loss or expose credentials.
````

---

## Mathematical Typesetting (KaTeX)

Inline (`$...$`) and display (`$$...$$`) LaTeX equations are compiled at build time via `remark-math` and `rehype-katex` into accessible HTML + hidden MathML:

````md
Inline Euler identity: $e^{i\pi} + 1 = 0$ and Gaussian complexity $\mathcal{O}(n \log n)$.

$$
\begin{aligned}
\nabla \cdot \mathbf{E} &= \frac{\rho}{\varepsilon_0} \\
\nabla \times \mathbf{B} &= \mu_0 \left(\mathbf{J} + \varepsilon_0 \frac{\partial \mathbf{E}}{\partial t}\right)
\end{aligned}
$$
````

- **On-Demand Stylesheet Loading**: `remarkAurora` automatically detects whether a post or page contains math AST nodes (`hasMath`) and injects `/_astro/katex/katex.min.css` (copied locally during build—never fetched from an external CDN) **only** on pages that actually use math.
- **Literal Dollar Signs**: Escape currency values as `\$100` in prose, or place them inside inline backticks (`` `$100` ``) so two `$` symbols in the same paragraph are not parsed as inline math.

---

## Mermaid Diagrams (`flowchart` & `sequenceDiagram`)

Write diagrams inside standard ` ```mermaid ` fences:

````md
```mermaid
flowchart LR
  MD["Markdown + LaTeX"] --> AST["Remark / Rehype"]
  AST --> HTML["Static HTML + SVG"]
  HTML --> SEARCH["Pagefind Index"]
```

```mermaid
sequenceDiagram
  participant Browser as Reader Browser
  participant Host as Static Host
  Browser->>Host: GET /post/hello-aurora/
  Host-->>Browser: Pre-rendered HTML + Inline SVG
```
````

Aurora uses a **two-tier hybrid Mermaid architecture**:

1. **Zero-JS Build-Time Static SVG (`mermaid-lite`)**: Common `flowchart` / `graph` (`LR`, `RL`, `TD`, `TB`) and `sequenceDiagram` blocks are compiled directly into theme-variable-driven inline `<svg>` elements during `astro build`. They adapt automatically to light/dark mode, pass strict `rehypeSecurity`, can be zoomed inside the Lightbox, and work 100% offline—even with JavaScript disabled or `site_meta.cdn: cn` active!
2. **Client-Side Mermaid v11 Upgrade (`MermaidIsland`)**: For specialized Mermaid diagram types not covered by the build-time renderer (such as `gantt`, `classDiagram`, `stateDiagram-v2`, or `erDiagram`), `MermaidIsland` lazily loads Mermaid v11 in `site_meta.cdn: en` mode and re-renders on theme changes. In `site_meta.cdn: cn` mode (or when offline), external CDN loading is skipped and the clean formatted diagram source remains readable.

---

## Privacy-Friendly Media Embeds

Embed YouTube videos, Bilibili videos, and CodePen sandboxes without leaking visitor IP addresses or cookies on page load. Both single-line self-closing (`:::provider target Title :::`) and multi-line container syntaxes are supported:

````md
:::youtube dQw4w9WgXcQ Optional Custom Video Title :::

:::bilibili BV1GJ411x7h7 Bilibili Architecture Walkthrough :::

:::codepen chriscoyier/pen/gOEqYzB Interactive CSS Grid Demo :::
````

- **Accepted Targets**:
  - `:::youtube`: 11-character video ID (`dQw4w9WgXcQ`) or full `youtube.com/watch?v=...` / `youtu.be/...` / `youtube.com/shorts/...` URL (resolved via privacy-enhanced `youtube-nocookie.com`).
  - `:::bilibili`: `BV...` 12-character ID (`BV1GJ411x7h7`) or full `bilibili.com/video/BV...` URL (`autoplay=0`).
  - `:::codepen`: `<user>/pen/<slug>` (or `<user>/embed/<slug>`) or full `codepen.io/...` URL.
- **Click-to-Load & CN Compliance**: At build time, Aurora emits a static card with title, provider badge, and direct external link (`↗`). In `site_meta.cdn: en` mode, `RichEmbedIsland` mounts a **Load embedded player** button that creates the sandboxed `<iframe>` only after an explicit user click. In `site_meta.cdn: cn` mode, iframe injection is completely disabled so zero third-party requests can fire, while the external link remains accessible.

---

## Footnote Popovers, Images, Galleries & Lightbox

### Interactive Footnote Popovers

Write standard GFM footnotes anywhere in your article:

````md
Aurora renders math and syntax highlighting purely at build time[^build].

[^build]: Zero client-side Markdown parsing or runtime layout shift occurs in the browser.
````

Hovering or focusing the superscript reference (`[1]`) opens a floating tooltip preview (`setupFootnotePopovers`) positioned automatically within the viewport, while clicking jumps smoothly to the footnote list at the bottom of the page. Press `Escape` or scroll to dismiss.

### Images, Semantic Figures, `.media-gallery` & Lightbox

Every image inside `.post-html` (as well as rendered Mermaid SVG diagrams!) automatically binds to `LightboxIsland`:

````md
![Aurora vector cover](/demo/aurora-cover.svg "Click to inspect in the interactive Lightbox")

<figure>
  <img src="/demo/gallery.svg" alt="Architecture overview" />
  <figcaption>Figure 1: Semantic captions centered beneath the image.</figcaption>
</figure>

<div class="media-gallery">
  <figure>
    <img src="/demo/aurora-cover.svg" alt="Left panel" />
    <figcaption>Dark theme preview</figcaption>
  </figure>
  <figure>
    <img src="/assets/default-cover.jpg" alt="Right panel" />
    <figcaption>Default hero banner</figcaption>
  </figure>
</div>
````

- **Lightbox Controls**: Click any image or diagram to open the modal `<dialog>` viewer with `1×` to `2.5×` zoom (`+` / `-` buttons or click-to-zoom), gallery counter (`1 / N`), previous/next navigation (`←` / `→` arrow keys), and `Escape` / backdrop click to close.

---

## Markdown Security & Sanitization Boundary

Aurora treats Markdown content with defense-in-depth sanitization (`remarkAurora` + `rehypeSecurity`):

- Raw `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<style>`, `<link>`, `<meta>`, `<base>`, and SVG `<foreignObject>` / animation tags inside Markdown are stripped at build time. Use `:::youtube` / `:::bilibili` / `:::codepen` for embeds, or `injects.head_css` / `injects.scripts` in `_config.yml` for trusted site-owned assets under `public/`.
- Inline `on*` event attributes, `javascript:` / `data:` URLs, `srcdoc`, and arbitrary `style="..."` attributes (other than Shiki's validated token color declarations) are removed.
- External links with `target="_blank"` automatically receive `rel="noopener noreferrer"`.
- When `site_meta.cdn: cn` is enabled, any cross-origin auto-loaded media attribute (`src`, `srcset`, `imagesrcset`, `poster`, SVG `<image href>`) in Markdown HTML is stripped during build so third-party origins are never requested automatically.
