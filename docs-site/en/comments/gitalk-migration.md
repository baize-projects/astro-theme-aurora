# Migrating from Gitalk to giscus

Aurora 3.0 **permanently removes the Gitalk browser runtime**.

## Why Gitalk Was Removed

Upstream Gitalk 1.8 performs GitHub OAuth token exchanges in the browser using an OAuth Application **`clientSecret`** embedded directly in client-side configuration. Shipping an OAuth `clientSecret` inside a static website exposes it to every visitor. Rather than bundling an unsafe secret or requiring users to maintain a custom OAuth proxy server, Aurora 3.0 adopts **[giscus](/comments/giscus)** (powered by the official GitHub App + GitHub Discussions) as its first-class GitHub-backed comment system.

### How Aurora 3 Handles Legacy Gitalk Configs Safely

- **Root `gitalk:` block in `_config.yml`**: Detected by `normalizeLegacyConfig()`, deleted **before** reading or serializing any field values (so accidental `clientSecret` strings never enter logs or output), and reported via a console migration warning.
- **`PUBLIC_GITALK_*` or `GITALK_*` environment variables**: Ignored with a warning without reading or serializing their values.
- **`comments.provider: gitalk`**: Fails the build immediately with localized instructions pointing to giscus and the migration workflow below.

---

## Step-by-Step Migration: GitHub Issues → GitHub Discussions

Because Gitalk stored threads as **GitHub Issues** while giscus reads **GitHub Discussions**, simply changing `provider: giscus` does **not** automatically link old threads unless your converted Discussion titles match your chosen giscus `mapping`. Follow this audited 6-step procedure:

### Step 1: Audit Your Historical Issue Keys Before Changing Titles or Slugs

In Aurora 2.x (`hexo-plugin-aurora`), Gitalk labeled or titled Issues using one of two keys (reproduced in `src/lib/migration/gitalk.ts` via `legacyGitalkIdentity()`):

1. **MD5 Title UID (`uid` mode)**:
   - Computed as `MD5("post_uid___" + exactPostTitle)` for posts, or `MD5("page_uid___" + exactPageTitle)` for pages—using the exact raw UTF-8 bytes of `title` without trimming or Unicode normalization!
   - If you ever edit a post's `title` in Aurora 3, lock its original Aurora 2 hash in frontmatter first:
     ```yaml
     legacyUid: 6f8d2c9e1a4b... # Preserves the original MD5 UID even after editing `title`
     ```
2. **Historical Pathname (`pathname` mode)**:
   - E.g. `/post/my-old-slug/` or `/2023/05/my-post.html`. Preserve old paths in `legacyPermalinks: [/2023/05/my-post.html]`.

Run `pnpm build` and inspect `dist/route-manifest.json` to view every post's computed `legacyUid`, `commentId`, `commentPath`, and `aliases`.

### Step 2: Enable GitHub Discussions & Install giscus

1. On the public GitHub repository containing your Gitalk Issues (or a dedicated public comments repository), enable **Discussions** in **Settings → General → Features**.
2. Install the **[giscus App](https://github.com/apps/giscus)** on that repository.
3. Visit **[https://giscus.app](https://giscus.app)** to retrieve your `repo_id` and target `category_id`.

### Step 3: Convert Gitalk Issues to Discussions

Use GitHub's built-in **Convert issue to discussion** action (on individual Issues or via GitHub's GraphQL `convertIssueToDiscussion` mutation for bulk repositories) to move comment threads into your target Discussion category. Keep a backup export of your original Issues metadata before running bulk scripts.

### Step 4: Align Discussion Titles with Your giscus `mapping`

Choose one consistent mapping strategy in `_config.yml` and ensure your converted Discussion titles match what giscus searches for:

::: code-group
```yaml [Option A: Pathname Mapping (Default)]
comments:
  provider: giscus
  giscus:
    repo: username/blog-comments
    repo_id: R_kgDOExample123
    category: General
    category_id: DIC_kwDOExample456
    mapping: pathname
    strict: false
```

```yaml [Option B: Stable Per-Page UID Mapping]
comments:
  provider: giscus
  giscus:
    repo: username/blog-comments
    repo_id: R_kgDOExample123
    category: General
    category_id: DIC_kwDOExample456
    mapping: specific
    term: '{legacyUid}'
    strict: false
```
:::

- **With `mapping: pathname`**: Converted Discussion titles must match the deployed URL pathname (e.g. `/post/my-slug/`, or `/my-blog/post/my-slug/` when `site.base: /my-blog/`).
- **With `mapping: specific` and `term: '{legacyUid}'`**: Aurora expands `{legacyUid}` dynamically on each page (`<legacyUid>` on English routes, `<legacyUid>:zh-CN` on `/cn/`, `<legacyUid>:zh-TW` on `/tw/`, or explicit `commentId` frontmatter when set). Converted Discussion titles must contain that exact UID string.
  ::: warning Never Omit `{legacyUid}` When Using Global `mapping: specific`
  If you set `mapping: specific` with a static literal like `term: 'blog-comments'`, every single post on your site will point to that **one** shared Discussion! Always write `term: '{legacyUid}'`.
  :::

### Step 5: Revoke Your Old Gitalk OAuth Client Secret

Once you have removed the old Aurora 2 deployment, open **GitHub Settings → Developer settings → OAuth Apps** and **revoke / delete** the old Gitalk OAuth Application so its historically browser-exposed `clientSecret` can never be abused.

### Step 6: Verify Representative Threads on a Staging Preview

Before cutting production DNS over, open 3–5 migrated posts (including any `/cn/` translated posts and custom-permalink posts), confirm existing comments appear under `#comments`, and post one test reply via giscus.
