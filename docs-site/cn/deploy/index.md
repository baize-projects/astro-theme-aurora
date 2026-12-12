# 部署概览

Aurora 3.0 构建产物是纯静态文件目录（`dist/`），运行时不依赖任何 Node.js 服务端进程、SSR 适配器或边缘数据库。你可以将其直接托管在 Vercel、Cloudflare Pages、GitHub Pages、对象存储（OSS / COS / S3）或自有 Nginx / Caddy 服务器上。

## 标准构建契约

无论部署到哪个平台，生产构建流程完全一致：

```bash
pnpm install --frozen-lockfile
pnpm build
```

| 构建参数 | 推荐值 |
| --- | --- |
| **Node.js 版本** | `>= 22.13.0`（推荐使用 Node `22.x` LTS） |
| **包管理器** | `pnpm@11.19.0`（CI 环境建议启用 `corepack enable`） |
| **依赖安装命令** | `pnpm install --frozen-lockfile` |
| **构建命令** | `pnpm build` |
| **静态输出目录** | `dist` |

### `pnpm build` 生成的 `dist/` 完整内容

- **全站静态 HTML 页面**：包含所有公开文章、独立页面、分类与标签聚合页、作者专栏、分页路由、`/moments/`、`/links/`、`/about/`、`/search/` 以及 `404.html`。
- **历史 `.html` 与 `.htm` 兼容重定向端点**：自动为 `.html` 后缀文章路由、`legacyPermalinks` 历史别名以及 `index.htm` 路径生成带 `noindex` 与 `canonical` 的静态跳转页，确保老链接与搜索引擎收录平滑过渡。
- **订阅源、SEO 与 AI 检索端点**：`/rss.xml`、多语言 `/cn/rss.xml`（及 `/tw/rss.xml`）、`/sitemap.xml`、`/robots.txt`、`/llms.txt`、`/llms-full.txt`、`/og/<slug>.svg` 极光矢量分享卡片与 `/route-manifest.json`。
- **随站打包的本地运行时资源**：
  - `dist/pagefind/` — 按语言隔离的 WASM 全文搜索分片索引。
  - `dist/_astro/katex/` — 同源托管的 KaTeX 样式表与数学字体。
  - `dist/_astro/prismjs/1.28.0/` 与 `dist/_astro/twikoo/` — 启用 `site_meta.cdn: cn` 时随站打包的本地评论脚本、Prism 语法高亮、OwO 表情与 Cap WASM 验证码资源。
  - `dist/THIRD_PARTY_NOTICES.txt` 与 `dist/_licenses/` — 经自动完整性核验的第三方开源许可证声明。

## 各平台部署指南

根据你的托管平台选择对应配置方案：

| 托管平台 | 典型访问地址形态 | 推荐 `site.url` | 推荐 `site.base` | 详细指南 |
| --- | --- | --- | --- | --- |
| **Vercel** | `https://blog.example.com/` | `https://blog.example.com` | `/` | [部署到 Vercel](/cn/deploy/vercel) |
| **Cloudflare Pages** | `https://blog.example.com/` | `https://blog.example.com` | `/` | [部署到 Cloudflare Pages](/cn/deploy/cloudflare-pages) |
| **GitHub Pages（用户/组织站）** | `https://<user>.github.io/` | `https://<user>.github.io` | `/` | [部署到 GitHub Pages](/cn/deploy/github-pages) |
| **GitHub Pages（项目子路径站）** | `https://<user>.github.io/<repo>/` | `https://<user>.github.io` | `/<repo>/` | [部署到 GitHub Pages](/cn/deploy/github-pages) |
| **Nginx / 国内自建同源服务器** | `https://example.cn/` 或 `/blog/` | `https://example.cn` | `/` 或 `/blog/` | [域名、Base 路径与 CN 模式](/cn/deploy/domains-and-base) |

## 上线前核查清单

在正式切换生产域名 DNS 前，请逐项确认：

1. **核对 `site.url` 与 `site.base`**：确认 `site.url` 已替换为真实生产域名（不要保留默认的 `https://example.com`），且 `site.base` 与实际挂载路径完全一致（根域名填 `/`，子路径填 `/subpath/`）。两者不匹配会导致静态资源 404 或 RSS / Canonical URL 错误。
2. **切勿开启 `ASTRO_DEMO_BUILD=true`**：生产环境严禁设置 `ASTRO_DEMO_BUILD=true`，该变量仅供官方主题预览站注入虚拟演示数据使用。
3. **按需启用 `site_meta.cdn: cn`**：若部署环境对第三方公共 CDN 访问受限，或有严格的零外域合规要求，请设置 `site_meta.cdn: cn` 并核对[CN 严格同源模式合规清单](/cn/deploy/domains-and-base#严格同源零外连模式-site-meta-cdn-cn)。
4. **抽查静态发现端点**：上线后直接在浏览器访问 `/rss.xml`、`/sitemap.xml`、`/robots.txt`、`/llms.txt` 与 `/search/`，确认所有生成的绝对链接均指向正式域名且搜索可返回结果。
5. **验证多语言评论映射**：若已启用评论系统，分别打开一篇默认语言文章与 `/cn/post/...` 中文文章，确认评论加载、发表及路径映射准确无误。
