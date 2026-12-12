# Aurora 3 Architecture, Release Notes & Verification

This page documents Aurora 3.0's static-first engineering architecture, third-party redistribution audit pipeline, and pre-release verification suite (`3.0.0` → `3.0.1`). For detailed user-facing change logs across versions, see `CHANGELOG.md` in the repository root.

---

## 1. Static-First Astro + Focused Vue Islands Architecture

Aurora 3.0 is built around three core engineering invariants:

1. **Zero-JS Content Readability**: Every post, page, taxonomy index, archive timeline, 52-week contribution heatmap, KaTeX equation, Shiki dual-theme code block, and common Mermaid diagram (`flowchart` / `sequenceDiagram`) is emitted as complete HTML/SVG during `astro build`. Disabling JavaScript in the browser never hides prose, math, code, or mobile navigation (`<details class="no-js-mobile-nav">`).
2. **Targeted Client Hydration (`src/islands/*.vue`)**: Vue 3 is reserved strictly for interactive widgets, hydrated lazily according to interaction priority:
   - `client:load`: `ThemeIsland`, `SearchIsland` (`Cmd/Ctrl + K` trigger), `MobileMenuIsland`, `CodeCopyIsland` (copy buttons, tab switching, code folding, footnote popovers), and `LightboxIsland` (when images or diagrams exist).
   - `client:idle`: `DiaIsland` (`transition:persist`), `AnalyticsIsland` (`transition:persist`), `ZenModeIsland` (`Alt + Z`), `ScrollProgressIsland`, `TocIsland`, `ArticleShareBarIsland`, `OutdatedNoticeIsland`, `FriendLinksActionsIsland`, `CopyProtectionIsland`, `MermaidIsland`, and `RichEmbedIsland`.
   - `client:visible`: `CommentIsland` and `RecentCommentsIsland` (zero comment SDK cost until scrolled into view).
3. **Strict Showcase Fixture Isolation**: Official Live Demo data (`Aurora Demo` profile, `Mira Chen` recent comments, demo Moments, demo Friend Links, and demo statistics) lives exclusively behind `ASTRO_DEMO_BUILD === 'true'` and `demo: true` frontmatter gates so ordinary user builds never inherit fake data.

---

## 2. Third-Party License & Redistribution Inventory

Every `pnpm build` run executes `scripts/copy-comment-assets.mjs` followed by `scripts/verify-distribution-inventory.mjs --require-complete`:

- Emits **`dist/THIRD_PARTY_NOTICES.txt`** and verbatim upstream license files under **`dist/_licenses/`** covering every runtime asset present in Aurora's deployable output—including KaTeX (`0.18.7`), Pagefind (`1.5.2`, `mark.js`, Svelte runtime helpers), PrismJS, Waline (`@waline/client@3.15.2`), Twikoo (`2.0.8`, DOMPurify, Cap WASM & `hashwx` LGPL-3.0 companion sources/notices), and Valine (`1.5.3` + `leancloud-storage@3.15.0`).
- Verifies SHA-256 source fingerprints and license file completeness automatically so redistributed local CN runtime assets remain transparent and auditable.

---

## 3. Release & CI Verification Commands

Contributors and site operators who customize theme code can run the full verification matrix locally (requires Node.js `>= 22.13.0` and `pnpm >= 11.19.0`):

```bash
# 1. Type-check, build, and run static + preflight + CDN + license assertions
pnpm check
pnpm build
pnpm test

# 2. Verify VitePress bilingual documentation parity, internal links, and README contracts
pnpm docs:build
pnpm test:docs
pnpm test:readme

# 3. Build and test the combined Docs (/astro-theme-aurora/) + Demo (/astro-theme-aurora/demo/) Pages artifact
pnpm pages:build
pnpm test:pages
pnpm test:browser:pages

# 4. Run end-to-end Playwright browser suites (RC, EN/CN CDN policies, giscus, subpath preflight)
pnpm test:browser
pnpm test:browser:cdn:en
pnpm test:browser:cdn:cn
```
