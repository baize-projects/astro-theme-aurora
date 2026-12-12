# Twikoo

[Twikoo](https://twikoo.js.org/) (`twikoo@2.0.8`) is a first-class comment integration in Aurora 3.0 featuring lightweight inline admin management, built-in Cap proof-of-work CAPTCHA support, article view counting (`#twikoo_visitors`), sidebar **Recent Comments**, and complete self-hosted same-origin bundling for `site_meta.cdn: cn`.

## 1. Deploy the Twikoo Backend

Aurora connects to a Twikoo backend deployed via one of two upstream topologies:

1. **Self-Hosted HTTP(S) Server (Recommended — works in both `en` and `cn` modes)**:
   - Deploy `tkserver` via Docker (`imaegoo/twikoo`), Node.js VPS, Vercel, Netlify, or Cloudflare Workers/Pages following Twikoo's official [Quick Start](https://twikoo.js.org/quick-start.html).
   - Once running, open your blog's comment box, click the gear icon (`⚙️`) inside Twikoo, and set your **administrator password** immediately on first launch.
2. **Tencent CloudBase Environment ID (`site_meta.cdn: en` only)**:
   - Provision a CloudBase environment per Twikoo's CloudBase guide and supply the environment ID in `env_id` (plus optional `region` such as `ap-shanghai` or `ap-guangzhou`).

## 2. Connect Aurora in `_config.yml`

```yaml
comments:
  provider: twikoo
  recent_comments:
    enabled: true
    count: 5
  twikoo:
    env_id: https://twikoo.example.com # Or `/api/twikoo` (same-origin proxy), or CloudBase env ID in `en` mode
    region: ''                         # Optional CloudBase region (e.g. ap-shanghai); leave '' for HTTP(S) URLs
    language: auto                     # auto | en | zh-CN | zh-TW
```

Build-time environment overrides `PUBLIC_TWIKOO_ENV_ID` and `PUBLIC_TWIKOO_REGION` are also supported.

### Complete Field Reference (`comments.twikoo`)

| Key | Type | Default | Constraints & Behavior |
| --- | --- | --- | --- |
| `env_id` | `string` (`<= 500` chars) | `''` | Twikoo backend HTTP(S) URL, site-relative `/...` reverse-proxy path, or (in `site_meta.cdn: en` mode only) Tencent CloudBase environment ID. Env override: `PUBLIC_TWIKOO_ENV_ID`. |
| `region` | `string` (`<= 80` chars) | `''` | Optional CloudBase region identifier (`ap-shanghai`, `ap-guangzhou`); ignored for HTTP(S) endpoints. Env override: `PUBLIC_TWIKOO_REGION`. |
| `language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | `auto` automatically matches the active route's locale (`en`, `zh-CN`, or `zh-TW`). |

---

## 3. Built-in Theme Integrations

When `comments.provider: twikoo` and `env_id` are configured:
- **Article View Counter**: Renders `#twikoo_visitors` in the article hero banner so Twikoo populates the live post view count automatically.
- **Sidebar Recent Comments**: `RecentCommentsIsland` invokes `twikoo.getRecentComments()` when visible, mapping comment URLs back to localized article titles and links.

---

## 4. `site_meta.cdn: cn` Zero-External-Origin Bundling

Twikoo 2.x normally loads optional syntax-highlighting grammars, OwO sticker manifests, and Cap proof-of-work CAPTCHA widgets from public CDNs on demand. When you enable `site_meta.cdn: cn`, Aurora's build pipeline (`scripts/copy-prism-assets.mjs` + `scripts/copy-comment-assets.mjs`) automatically self-hosts **every** runtime dependency inside your `dist/` artifact:

| Twikoo Runtime Dependency | Self-Hosted `dist/` Location in `site_meta.cdn: cn` |
| --- | --- |
| **Twikoo Client Bundle** (`twikoo.min.js` / `twikoo.all.min.js`) | `/_astro/twikoo/` (with base-aware asset URLs pre-patched) |
| **PrismJS Grammars & Themes** (`prismCdn`) | `/_astro/prismjs/1.28.0/components/` and `/_astro/prismjs/1.28.0/themes/` |
| **OwO Emoji Set** | Bundled Unicode-only `twikoo-owo.json` (no external image CDN fetches) |
| **Cap WASM Proof-of-Work CAPTCHA** (`@cap.js/widget` + `@cap.js/wasm` + `pako`) | `/_astro/twikoo/` local WASM and widget scripts |

### Same-Origin Endpoint Rule in `cn` Mode

In `site_meta.cdn: cn` mode, `comments.twikoo.env_id` **must** be either:
- A site-relative reverse-proxy path starting with `/` (such as `/api/twikoo`, proxied by Nginx/Caddy to your `tkserver` container), or
- An absolute `http(s)://` URL sharing the **exact same origin** (`protocol://host:port`) as `site.url`.

CloudBase environment IDs and cross-origin `https://twikoo.other-domain.com` URLs fail Zod validation at build time in `cn` mode so zero third-party network connections can occur.
