# Deploy to Vercel

Vercel natively detects Astro projects and deploys Aurora's static `dist/` artifact onto its global edge network with automatic HTTPS and preview deployments for pull requests.

## 1. Configure `_config.yml` (or Environment Overrides)

Set your production domain in `_config.yml` (Vercel deployments almost always serve from the root path `/`):

```yaml
site:
  url: https://blog.example.com
  base: /
```

Alternatively, keep a generic `_config.yml` and configure **Environment Variables** in the Vercel Project Settings dashboard (**Settings → Environment Variables**):

| Variable | Production Value | Notes |
| --- | --- | --- |
| `ASTRO_SITE` | `https://blog.example.com` | Overrides `site.url` at build time (origin only, no trailing path) |
| `ASTRO_BASE` | `/` | Overrides `site.base` |

## 2. Import the Repository in Vercel

1. Sign in to Vercel, click **Add New… → Project**, and import your GitHub, GitLab, or Bitbucket repository.
2. Verify the **Build and Output Settings**:
   - **Framework Preset**: `Astro`
   - **Install Command**: `pnpm install --frozen-lockfile`
   - **Build Command**: `pnpm build` *(Important: use `pnpm build`, not bare `astro build`, so KaTeX CSS/fonts, Pagefind search indexes, and license inventories are generated!)*
   - **Output Directory**: `dist`
3. Under **Settings → General → Node.js Version**, select **`22.x`**.
4. Ensure `package.json` retains `"packageManager": "pnpm@11.19.0"`—Vercel enables Corepack automatically and uses the exact pinned pnpm version.

## 3. Custom Domains & Preview Branches

- Attach your custom domain under **Settings → Domains**. Once DNS propagation finishes, trigger a fresh **Redeploy** if you updated `ASTRO_SITE` or `site.url` after the initial `.vercel.app` build, ensuring `/sitemap.xml`, `/rss.xml`, `/llms.txt`, and OpenGraph image URLs point to your custom domain rather than `*.vercel.app`.
- **Preview Deployments Warning**: If you use `comments.provider: giscus` with `mapping: url`, preview URLs (`*-git-branch-*.vercel.app`) have a different hostname than production. Prefer `mapping: pathname` or `mapping: specific` (`term: "{legacyUid}"`) so preview checks do not fragment Discussions by hostname.

## 4. Custom Headers & Trailing Slashes (`vercel.json`)

Aurora emits directory routes (`dist/post/<slug>/index.html`) plus explicit `.html` and `.htm` compatibility redirect files (`dist/post/<slug>.html`). Vercel's default static routing serves both cleanly without extra configuration. If you want long-lived immutable caching for hashed bundles and Pagefind WASM chunks, you may optionally add a root `vercel.json`:

```json
{
  "headers": [
    {
      "source": "/_astro/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

## Post-Deployment Verification

After the first production build succeeds:
- Visit `/`, `/cn/`, and `/search/` (test `Cmd/Ctrl + K` to confirm `dist/pagefind/` was indexed).
- Check `https://blog.example.com/robots.txt` and `https://blog.example.com/sitemap.xml` to confirm canonical origins match your custom domain.
- See [Domains, Base & CN Mode](/deploy/domains-and-base) if you mount Aurora behind a reverse-proxy subpath on another Vercel project.
