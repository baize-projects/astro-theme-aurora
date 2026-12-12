# Dia & DeepSeek-chan Companion (`dia`)

The `dia` section configures Aurora 3.0's bottom-left interactive companion (`DiaIsland.vue`), persisted seamlessly across page navigations via Astro View Transitions (`transition:persist="aurora-dia"`).

## Full YAML Example

```yaml
dia:
  enabled: true
  mascot: whale              # whale (DeepSeek-chan Live2D & chat) | classic (Aurora purple orb)
  avatar: ''                 # Optional custom image/GIF sprite override
  live2d_url: ''             # Optional custom Cubism 4 .model3.json URL
  locale: auto               # auto | en | zh-CN | zh-TW
  tips:
    - Welcome to my engineering notes! Grab a bowl of warm white rice~
    - Press Cmd/Ctrl + K anytime to search across articles.
  ai:
    enabled: true
    endpoint: https://ai-gateway.kilo.ai/api/v1/chat/completions
    model: nvidia/nemotron-3-ultra-550b-a55b:free
```

::: tip Schema Default vs Starter `_config.yml`
If `dia` is completely omitted from `_config.yml`, `dia.enabled` defaults to `false` in `diaSchema`. The repository's starter `_config.yml` explicitly sets `dia.enabled: true` so new sites enjoy DeepSeek-chan out of the box. You can also override `dia.enabled` at build time with `PUBLIC_AURORA_DIA=true` or `PUBLIC_AURORA_DIA=false`.
:::

---

## Complete Field Reference (`dia`)

| Field | Type | Schema Default | Validation Limits & Behavior |
| --- | --- | --- | --- |
| `dia.enabled` | `boolean` | `false` | Mounts `DiaIsland` on desktop viewports (`> 767px`). Env override: `PUBLIC_AURORA_DIA` (`true`/`false`/`1`/`0`/`yes`/`no`/`on`/`off`). Legacy `aurora_bot.enable` normalizes here automatically. |
| `dia.mascot` | `'whale' \| 'classic'` | `'whale'` | Selects the mascot architecture: **`whale`** renders DeepSeek-chan ("DaFeiYu") with Live2D WebGL stage, rice-feeding counter, and interactive AI chat drawer; **`classic`** renders the original Aurora glowing purple orb with cursor-tracking CSS eyes (`#Aurora-Dia--eyes`) and hover tips only. |
| `dia.avatar` | `assetReference` | `''` | Optional custom static portrait or animated GIF (`/images/mascot.gif` or `http(s)://` URL). When non-empty in `whale` mode, replaces `/assets/deepseek-chan.png` **and skips Live2D WebGL canvas booting** so your custom sprite is always shown. Subject to `site_meta.cdn: cn` same-origin validation! |
| `dia.live2d_url` | `safeExternalHref \| localAssetPath \| ''` | `''` | Optional custom Cubism 4 `.model3.json` URL (e.g. `/live2d/custom/character.model3.json` or `https://...`). When empty, defaults to the official DeepSeek-chan CDN model (`大肥鱼.model3.json`). Subject to `site_meta.cdn: cn` same-origin validation! |
| `dia.locale` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | Controls UI labels, hover tips, quick chips, and AI system prompt language. In `auto` mode: `classic` matches the active page locale (`en`/`zh-CN`/`zh-TW`), while `whale` uses `zh-TW` on `/tw/` routes and `zh-CN` elsewhere (set `dia.locale: en` to force English DeepSeek-chan persona site-wide). |
| `dia.tips` | `string[]` | `[]` | Up to `20` custom greeting/idle tip strings, each `1..240` characters. When non-empty, `tips[0]` is also used as the initial chat greeting in `DiaChatDrawer`! |
| `dia.ai.enabled` | `boolean` | `true` | Enables live streaming requests from `DiaChatDrawer` to `dia.ai.endpoint` (active in `whale` mode when `site_meta.cdn` is `en`). When `false`, the drawer shows an offline status indicator and replies locally without network calls. |
| `dia.ai.endpoint` | `httpUrl` | `'https://ai-gateway.kilo.ai/api/v1/chat/completions'` | Absolute `http(s)://` OpenAI-compatible Chat Completions endpoint supporting CORS from your blog's origin. |
| `dia.ai.model` | `string` | `'nvidia/nemotron-3-ultra-550b-a55b:free'` | Trimmed non-empty model identifier (`1..160` chars) sent in the JSON request body. |

---

## Mascot Modes Compared: `whale` vs `classic`

| Capability | `mascot: whale` (DeepSeek-chan) | `mascot: classic` (Aurora Orb) |
| --- | --- | --- |
| **Visual Character** | Live2D Cubism 4 Whale-Girl ("DaFeiYu") with static `/assets/deepseek-chan.png` instant preview | Floating gradient orb with CSS cursor-tracking eyes |
| **Expressions & Framing** | 9 switchable Live2D expressions + Bust / Full-body camera framing toggle | Hover bounce & eye tracking |
| **Interactive Chat Drawer** | Yes (`DiaChatDrawer` with quick prompt chips, rice bowl counter `🍚 ×N`, Zen toggle, scroll-to-top) | No (speech-bubble tips only) |
| **Page-Context AI Q&A** | Extracts up to `3,400` chars of current `.post-html` + up to `6` route-scoped history turns | No |
| **Minimize / Restore Pill** | Yes (`−` minimize button collapses stage into a compact `🐟` restore pill) | No |

---

## Customizing the AI Chat Endpoint (`dia.ai`)

`streamDiaCompletion()` (`src/lib/dia/ai-client.ts`) speaks the standard **OpenAI Chat Completions** protocol without requiring an API key in the browser:

- **Request Format**: `POST` to `dia.ai.endpoint` with `Content-Type: application/json` and body:
  ```json
  {
    "model": "<dia.ai.model>",
    "stream": true,
    "max_tokens": 1024,
    "messages": [
      { "role": "system", "content": "<Persona + up to 3400 chars of current page context>" },
      { "role": "user", "content": "..." }
    ]
  }
  ```
- **Response Formats Supported**:
  - **Streaming SSE (`Content-Type: text/event-stream`)**: Parses `data: {...}` lines for `choices[0].delta.content` as well as reasoning tokens (`choices[0].delta.reasoning` or `choices[0].delta.reasoning_content`), rendering reasoning inside a collapsible `<details>` thought bubble!
  - **Non-Streaming JSON (`application/json`)**: Automatically falls back to reading `choices[0].message.content` and `reasoning` / `reasoning_content`.

::: warning Never Expose Paid Private API Keys in Browser URLs
Because Aurora is a static site, browser requests go directly to `dia.ai.endpoint`. If you connect your own paid LLM provider (such as DeepSeek API, OpenAI, OpenRouter, or vLLM), place a lightweight **Cloudflare Worker / Vercel Edge proxy** in front of the provider that injects your secret `Authorization: Bearer ...` header server-side, checks `Origin` CORS headers, and enforces rate limits—then point `dia.ai.endpoint` to your proxy URL!
:::

---

## Runtime & Compliance Boundaries

1. **`site_meta.cdn: cn` Zero-External-Origin Behavior**:
   - External Live2D runtime scripts (`cubism.live2d.com` and `cdn.jsdelivr.net` for PixiJS / `pixi-live2d-display`) are **never loaded** in `cn` mode; Dia displays the local `/assets/deepseek-chan.png` portrait (or your local/same-origin `dia.avatar`).
   - `aiOnline` automatically evaluates to `false` in `cn` mode so zero requests are sent to `dia.ai.endpoint`. Readers can still open the drawer to feed rice, toggle Zen reading mode, jump to top, or view local greeting tips.
2. **Custom Self-Hosted Live2D Models (`dia.live2d_url`)**:
   - Supports Cubism 4 (`.model3.json` / `.moc3`) models in `site_meta.cdn: en` mode (including Aurora's built-in multi-mask WebGL stencil patch `ensureCubismMultiMaskPatched` and graceful `webglcontextlost` recovery).
   - Note that the built-in 9-button expression bar (`basin`, `heart`, `blush`, `pout`, `loading`, `glasses`, `smug`, `dizzy`, `tailgrass`) targets DeepSeek-chan's expression IDs; on custom models without matching expression names, unmatched expression calls safely no-op without throwing errors.
3. **Viewport & Reduced-Motion Respect**:
   - Automatically hidden via CSS and skipped by `boot()` on screens `<= 767px` wide.
   - Honors `prefers-reduced-motion: reduce` by disabling floating animations, mousemove eye tracking, and WebGL Live2D initialization.
