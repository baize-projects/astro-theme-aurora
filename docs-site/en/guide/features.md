# Interactive & Content Features

While Aurora 3.0 renders every post and page as fast, zero-JS-readable static HTML, it ships a rich suite of focused Vue 3 islands and static content surfaces designed for modern technical blogging.

---

## DeepSeek-chan & Dia Companion (`dia`)

Aurora's bottom-left interactive companion (`DiaIsland`, persisted smoothly across page navigations via Astro `transition:persist="aurora-dia"`) supports two distinct mascot personalities under `dia.mascot`:

### 1. `whale` Mode (Default): DeepSeek-chan ("DaFeiYu")

- **Interactive Live2D Stage**: Lazily boots PixiJS + Cubism 4 after initial page idle or first pointer movement on desktop screens (`> 767px`), rendering the DeepSeek-chan Live2D model with cursor eye/head tracking, 9 switchable expressions (`default`, `basin`, `heart`, `blush`, `pout`, `loading`, `glasses`, `smug`, `dizzy` + tailgrass tap motions), and a **Bust / Full-body** camera framing toggle.
- **Custom Model or Static Sprite Override**:
  - Set `dia.live2d_url` to load your own Cubism 4 `.model3.json` descriptor instead of the default CDN model.
  - Set `dia.avatar` (e.g. `/images/my-mascot.gif`) to bypass WebGL Live2D completely and display a custom static portrait or animated GIF.
- **Context-Aware Streaming AI Reading Assistant (`DiaChatDrawer`)**:
  - Clicking the companion pill opens an interactive chat drawer equipped with context-aware quick-prompt chips (e.g. summarizing key takeaways, explaining formulas/code on article pages, or navigating site sections on index pages).
  - Extracts up to `3,400` cleaned characters from the current article's `.post-html` (stripping UI chrome, copy buttons, and duplicate MathML) and streams responses over SSE (`text/event-stream` or standard JSON) from any OpenAI-compatible Chat Completions endpoint (`dia.ai.endpoint` + `dia.ai.model`), including collapsible `<details>` reasoning/thought blocks (`delta.reasoning` / `delta.reasoning_content`)!
  - Tracks per-route conversation history (up to 6 turns) and rewards the mascot with warm bowls of white rice (`🍚 ×N`, persisted in `localStorage` under `aurora-whale-rice`).

### 2. `classic` Mode: Original Aurora Floating Orb

Setting `dia.mascot: classic` switches to the nostalgic Aurora glowing purple orb with cursor-tracking CSS eyes (`#Aurora-Dia--eyes`) and contextual hover tips when readers interact with search, theme toggle, language switcher, author card, or article links—without loading Live2D or the chat drawer.

### Accessibility, Mobile & CN Mode Boundaries

- **Mobile Screens (`<= 767px`)**: Dia hides automatically so small viewports never suffer from floating widget overlap.
- **Reduced Motion (`prefers-reduced-motion: reduce`)**: Disables floating CSS animations, cursor eye tracking, and WebGL Live2D booting automatically.
- **Strict Same-Origin Mode (`site_meta.cdn: cn`)**: Skips external Live2D SDK scripts (gracefully rendering the local `/assets/deepseek-chan.png` or `dia.avatar` portrait) and sets `aiOnline = false` so zero external AI requests are sent, replying locally with an offline notice while keeping rice-feeding, Zen toggle, and scroll-to-top utilities working!

See [Dia & DeepSeek-chan Configuration](/configs/dia) for the complete schema and custom endpoint setup.

---

## Reading & Sharing Experience

### Zen Focus Mode (`article.zen_mode`)

When `article.zen_mode: true` (default) is active on article pages:
- Readers can toggle **Zen Mode** from the top header bar, via the **`Alt + Z`** keyboard shortcut, or directly inside the DeepSeek-chan chat drawer.
- Zen Mode hides the right-hand sidebar and widens the prose reading column for distraction-free deep reading, persisting the preference in `localStorage` (`aurora-zen`) across page transitions.

### Article Share Bar & Sponsor Drawer (`article.share` & `sponsor`)

At the bottom of every post, `ArticleShareBarIsland` provides a zero-tracking toolkit (each sub-feature can be toggled individually in `_config.yml`):

1. **Copy Link**: Copies the post's canonical URL to the clipboard.
2. **Copy Markdown (`article.share.copy_markdown`)**: Exports a clean `# Title + Source URL + Sanitized Markdown Body` payload—resolving relative asset/link paths against `site.url` and `site.base` so pasted Markdown works immediately in Obsidian, Notion, or LLM chats.
3. **AI Summary (`article.share.ai_summary`)**: Opens a popover allowing readers to either **Copy an AI Summary Prompt + Full Article Markdown** in one click, or launch **ChatGPT**, **Claude**, or **Perplexity** pre-filled with the canonical article URL.
4. **Offline SVG QR Code (`article.share.qrcode`)**: Generates a crisp vector QR code entirely in the browser using Aurora's built-in zero-dependency Reed-Solomon QR encoder (`src/lib/qrcode/`)—making zero external QR API requests and working 100% offline and in `site_meta.cdn: cn` mode!
5. **System Web Share & Social Intents**: Displays a native OS share button when `navigator.share` is supported, alongside direct **X (Twitter)** and **Weibo** share intent links.
6. **Sponsor Popover (`sponsor`)**: When `sponsor.enabled: true` and `sponsor.methods` is populated, adds a themed **Sponsor (`♥`)** button right inside the share bar with multi-tab QR code previews and external payment/sponsorship links.

### Series Navigation, Outdated Notice, Related Posts & Copy Protection

- **Article Series (`series` & `seriesOrder` frontmatter)**: Groups multi-part tutorials into an ordered chapter box above the article prose.
- **Outdated Content Notice (`article.outdated_notice`)**: Computes the elapsed days since `updated` (or `date` if `updated` is absent) on the client (`OutdatedNoticeIsland`) and displays a gentle notice banner when the article is older than `article.outdated_notice.days` (default `365` days; overridable per post via `outdatedNotice: false`).
- **Related Posts (`article.related_posts`)**: Recommends up to `count` (default `3`, range `1..6`) same-locale articles at the bottom of each post using deterministic build-time relevance scoring: same `series` (`+4`), each shared `tag` (`+3`), and each shared `category` (`+2`), tie-broken by newer publication date.
- **Prose Copy Attribution (`copy_protection`)**: When `copy_protection.enabled: true`, copying `>= 24` characters of article prose automatically appends localized author, canonical URL, and CC license attribution—while **leaving `<pre>` / `<code>` code snippet copies 100% untouched** so readers can always paste runnable code!

---

## Content Pages & Discovery Surfaces

### Moments Microblog (`/moments/`)

Configure short status updates, thoughts, moods, tags, and up to 9 lightbox-enabled photos directly in `_config.yml` under `moments` (up to 500 entries), then set `menu.moments: true`:

```yaml
menu:
  moments: true

moments:
  - date: '2026-12-13'
    mood: '✨'
    content: Shipped build-time SVG OpenGraph cards and Pagefind bilingual indexing!
    tags: [aurora, release]
    images: [/images/moments/og-preview.png]
    lang: en # Optional: omit `lang` to show across all locales, or set en | zh-CN | zh-TW
```

### Friend Links Wall & Random Visit (`/links/`)

Populate `links` in `_config.yml` and set `menu.links: true` to enable the `/links/` showcase:
- Renders a hexagonal avatar wall (`links-wall`), categorized friend-link cards accented with each friend's custom `--link-color`, a **Random Visit** button (`FriendLinksActionsIsland`) that jumps to a random friend's blog, and an **Apply for Link** button that scrolls smoothly to `#link-apply`.
- Add `src/content/pages/links.md` (and localized `/cn/links/` or `/tw/links/` pages) to display your link-exchange guidelines and comment thread below the cards.

### Multi-Author Profiles (`/authors/<slug>/`) & 52-Week Contribution Heatmap

- **Multi-Author Support (`authors`)**: Define rich author profiles in `_config.yml` under `authors.<id>` (or inline in post frontmatter `author`). Aurora automatically generates dedicated author archive pages at `/authors/<slug>/` (and `/cn/authors/<slug>/`, `/tw/authors/<slug>/`) complete with author bio, social icons, total word count, article/category/tag counters, and filtered post grid!
- **52-Week Contribution Heatmap (`ContributionHeatmap.astro`)**: Every `/archives/` page renders a zero-JS, GitHub-style 52-week publishing activity heatmap aligned to `site.timezone`, showing active publishing days and daily post intensity levels (`l0`–`l4`).

### Automatic SVG OpenGraph Cards & `llms.txt` Corpus

- **Build-Time `1200×630` SVG OG Cards (`seo.auto_og_image: true`)**: For every public post without a custom `cover`, Aurora generates a localized `1200×630` vector social preview card at `/og/<slug>.svg` (and `/og/cn/<slug>.svg`, `/og/tw/<slug>.svg`) featuring your three `theme.gradient` colors, category badge, CJK/Emoji-aware multi-line wrapped title, top 4 `#tags`, author name, site title, and formatted date.
- **AI Discovery Endpoints (`seo.llms_txt: true`)**: Automatically emits `/llms.txt` (structured Markdown directory of navigation routes and localized post summaries) and `/llms-full.txt` (complete, base-resolved clean Markdown corpus of all public `rss !== false` posts) following the `llms.txt` standard.

### Privacy-Respecting Analytics & Busuanzi (`analytics` & `busuanzi`)

- **Analytics (`analytics.umami`, `analytics.plausible`, `analytics.cloudflare`)**: Injects Umami, Plausible, or Cloudflare Web Analytics once inside a `transition:persist="aurora-analytics"` island so View Transitions never double-load SDK scripts.
- **Busuanzi Counters (`busuanzi.enabled`)**: Populates live site PV/UV counters in the footer and page view counts in article headers.
- **Privacy & CN Guarantees**: Both `analytics` and `busuanzi` automatically respect browser `Do Not Track` (`navigator.doNotTrack === '1'`) and `Global Privacy Control` (`navigator.globalPrivacyControl === true`), and are completely disabled when `site_meta.cdn: cn` is active.
