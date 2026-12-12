# Deploy to Cloudflare Pages

Cloudflare Pages hosts Aurora's static `dist/` directory directly on Cloudflare's edge network with zero Functions/Workers overhead, free SSL, and optional one-toggle integration with Cloudflare Web Analytics.

## Option A: Git-Connected Cloudflare Pages Build

1. Open the **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git** and select your blog repository.
2. Configure **Build settings**:
   - **Production branch**: `main` (or your release branch)
   - **Framework preset**: `Astro`
   - **Build command**: `pnpm build`
   - **Build output directory**: `dist`
3. Expand **Environment variables (advanced)** and add the runtime toolchain and site origin variables:

| Variable | Value | Purpose |
| --- | --- | --- |
| `NODE_VERSION` | `22.13.0` | Ensures Cloudflare's build image uses Node `>= 22.13.0` |
| `ASTRO_SITE` | `https://blog.example.com` | Production canonical origin (replace with your custom domain or `https://<project>.pages.dev`) |
| `ASTRO_BASE` | `/` | Root path deployment |

::: tip Corepack & pnpm Version on Cloudflare Build Images
Aurora's `package.json` specifies `"packageManager": "pnpm@11.19.0"`. Cloudflare Pages' v2 build system honors `packageManager` automatically via Corepack. If an older build image overrides pnpm, set `ENABLE_EXPERIMENTAL_COREPACK=1` or prefix the build command with `corepack enable && pnpm build`.
:::

## Option B: Build via GitHub Actions & Direct Upload (Wrangler)

If you prefer complete control over Node `22` and `pnpm@11.19.0` in GitHub Actions (or want to run `pnpm test` as a release gate before publishing to Cloudflare Pages), build inside CI and upload `dist/` with `wrangler pages deploy`:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22.13.0'
      - run: corepack enable
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
        env:
          ASTRO_SITE: https://blog.example.com
          ASTRO_BASE: /
      - name: Publish dist to Cloudflare Pages
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy dist --project-name=my-aurora-blog --branch=main
```

## Custom Domains, Analytics & Caching Notes

- **Custom Domain Cutover**: After adding a custom domain under **Custom domains** in Cloudflare Pages, ensure `site.url` (or `ASTRO_SITE`) matches that custom domain and trigger a rebuild so `/sitemap.xml`, `/rss.xml`, `/llms.txt`, and `<link rel="canonical">` do not point to `*.pages.dev`.
- **Avoid Duplicate Cloudflare Web Analytics Beacons**: Cloudflare Pages includes an optional automatic Web Analytics injection toggle in the dashboard. If you enable automatic injection at the Cloudflare dashboard level, keep `analytics.cloudflare.enabled: false` in `_config.yml` (or vice versa) so `beacon.min.js` is not injected twice. Note that Aurora's built-in `analytics.cloudflare` integration additionally respects visitor `Do Not Track` / `Global Privacy Control` signals and disables itself automatically in `site_meta.cdn: cn` mode.
- **Auto Minify / Rocket Loader**: Keep Cloudflare's legacy **Rocket Loader** disabled for your Pages domain—Astro's ES module islands (`type="module"`) are already code-split and deferred, and Rocket Loader rewriting can delay interactive islands unnecessarily.
