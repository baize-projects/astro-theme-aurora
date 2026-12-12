# Deploy to GitHub Pages

GitHub Pages supports three URL topologies. Choosing the right `site.url` and `site.base` pair before building guarantees that stylesheets, Pagefind search chunks, images, RSS feeds, and internal links work without 404s.

## 1. Choose Your GitHub Pages URL Topology

| Deployment Type | Repository Name | Live URL | `site.url` / `ASTRO_SITE` | `site.base` / `ASTRO_BASE` |
| --- | --- | --- | --- | --- |
| **User / Organization Site** | `<username>.github.io` | `https://<username>.github.io/` | `https://<username>.github.io` | `/` |
| **Project Subpath Site** | `my-blog` | `https://<username>.github.io/my-blog/` | `https://<username>.github.io` | `/my-blog/` |
| **Custom Domain (`CNAME`)** | Any repository name | `https://blog.example.com/` | `https://blog.example.com` | `/` |

::: warning Subpath Rule for Project Pages
For a Project Pages URL like `https://alice.github.io/notes/`, `site.url` must be **`https://alice.github.io`** (origin only) and `site.base` must be **`/notes/`** (leading and trailing slash required). Putting `/notes` inside `site.url` fails Aurora's strict origin validator by design so canonical and asset paths never double-prefix!
:::

## 2. Enable GitHub Actions as the Pages Source

1. Open your GitHub repository and navigate to **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions** (do **not** select "Deploy from a branch", which tries to run Jekyll instead of Astro + Pagefind).

## 3. Add a Production GitHub Actions Workflow

Create `.github/workflows/deploy-pages.yml` in your repository. The workflow below automatically computes `ASTRO_SITE` and `ASTRO_BASE` directly from `actions/configure-pages@v5` so it works seamlessly for User sites, Project subpath sites, **and** Custom Domains without manual edits when you add a custom domain later!

```yaml
name: Deploy Aurora Blog to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: '22.13.0'

      - name: Enable Corepack for pinned pnpm
        run: corepack enable

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Configure GitHub Pages metadata
        id: pages
        uses: actions/configure-pages@v5

      - name: Build static site + Pagefind index
        env:
          ASTRO_SITE: ${{ steps.pages.outputs.origin }}
          ASTRO_BASE: ${{ steps.pages.outputs.base_path }}/
        run: pnpm build

      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

::: tip Double-Slash Safety on Root Sites
When `steps.pages.outputs.base_path` is empty (root domain or `<username>.github.io`), <code v-pre>${{ steps.pages.outputs.base_path }}/</code> evaluates to `/`. When `base_path` is `/my-blog`, it evaluates to `/my-blog/`, matching Aurora's exact `basePath` schema requirement!
:::

## 4. Using a Custom Domain on GitHub Pages

1. Configure your DNS records (`A` / `AAAA` for apex domains or `CNAME` to `<username>.github.io` for subdomains) following GitHub's official Pages DNS documentation.
2. Enter your custom domain under **Settings → Pages → Custom domain** and enable **Enforce HTTPS**.
3. If you hard-coded `site.url` and `site.base` in `_config.yml` instead of using `actions/configure-pages` outputs, update `_config.yml` to `url: https://blog.example.com` and `base: /`, then push or re-run the workflow. (When using `actions/configure-pages` above, GitHub automatically updates `origin` to your custom domain and `base_path` to `""`!)
4. Note: Because you deploy via GitHub Actions (`actions/deploy-pages`), GitHub manages the custom domain binding in repository settings—a `public/CNAME` file is optional, though placing `public/CNAME` in git does no harm.

## Note on Forking This Theme Repository

If you forked `astro-theme-aurora` directly, review `.github/workflows/` before pushing to `main`: the upstream theme repository builds a combined **VitePress Documentation + `/demo/` Showcase** artifact (`pnpm pages:build`) for theme development. Replace or disable that upstream showcase workflow with the standard `pnpm build` workflow above so your own blog deploys directly at your repository's Pages root!
