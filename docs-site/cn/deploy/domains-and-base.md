# 域名、Base 子路径、历史永久链接与 CN 同源模式

本页集中说明生产环境部署中最关键的三项架构与合规边界：
1. **`site.url` 源站域名与 `site.base` 子路径拆分规则**
2. **`.html` / `.htm` / `index.htm` 历史永久链接重定向与评论身份迁移**
3. **`site_meta.cdn: cn` 零外连同源合规完整约束清单**

---

## 1. 源站（`site.url`）与子路径（`site.base`）规则

Aurora 在配置模型中将 **HTTP(S) 源站（Origin）** 与 **路径前缀（Base Path）** 严格解耦，确保 Canonical URL、RSS、Sitemap、`llms.txt`、Pagefind 搜索分片以及 Markdown 内部资源在任何子路径下都不会重复拼接或丢失前缀：

| 配置字段（及环境变量覆盖） | Zod 校验规则 | 合法取值示例 | 非法取值示例（构建直接报错） |
| --- | --- | --- | --- |
| `site.url`（`ASTRO_SITE`） | 仅含协议与主机名的 `http(s)://` 源站（`pathname === '/'`，禁止包含子路径、查询串、`#` 或 `user:pass@`） | `https://example.com`<br>`https://alice.github.io`<br>`http://localhost:4321` | `https://example.com/blog/` *（包含路径）*<br>`example.com` *（缺少协议头）* |
| `site.base`（`ASTRO_BASE`） | 根路径 `'/'`，或**以 `/` 开头且以 `/` 结尾**的安全子路径（禁止 `//`、`?`、`#`、空格、`\`、`.` 或 `..`） | `/`<br>`/blog/`<br>`/team/engineering/` | `blog` *（缺少首尾斜杠）*<br>`/blog` *（缺少末尾 `/`）*<br>`/blog//notes/` *（双斜杠）* |

### 子路径部署书写规范（以 `site.base: /blog/` 为例）

当站点挂载在子目录（如 `https://example.com/blog/`）下时：

- **正文与 `_config.yml` 中一律书写无 `base` 的逻辑根路径**：例如写 `/images/avatar.png` 或 `href: /about/`，**不要**手动硬编码 `/blog/images/avatar.png`。
- **构建期全自动前缀注入**：
  - `remarkAurora` 与 `rehypeBasePath` 会自动为 Markdown 图片、超链接以及原生 HTML 中的 `href`、`src`、`poster`、`srcset`、`imagesrcset` 注入 `/blog` 前缀。
  - 静态文件 URL 自动保留原始扩展名且**不追加多余斜杠**（如 `/blog/rss.xml`、`/blog/cn/rss.xml`、`/blog/sitemap.xml`、`/blog/robots.txt`、`/blog/llms.txt`、`/blog/og/my-post.svg`）；而 HTML 目录路由始终以 `/` 结尾（如 `/blog/post/my-post/`、`/blog/cn/archives/`）。
  - `SearchIsland` 自动向 Pagefind 传入 `BASE_URL`，确保 `/blog/pagefind/pagefind.js` 与搜索结果跳转链接均落在 `/blog/` 下。
- **本地验证子路径构建**：
  ```bash
  ASTRO_SITE=https://example.com ASTRO_BASE=/blog/ pnpm build
  node scripts/serve-static-base.mjs
  ```

---

## 2. `.html` / `.htm` / `index.htm` 历史永久链接与评论身份迁移

从 Hexo / Aurora 2.x（或 Hugo、Jekyll）迁移而来的老博客，往往拥有大量已被搜索引擎收录或被读者收藏的 `.html` / `.htm` 链接，同时历史评论数据库中的 `url`/`path` 字段也绑定在这些旧路径上。Aurora 3.0 在纯静态架构下同时解决了**旧链接无缝跳转**与**历史评论零丢失关联**两大难题。

### 规范目录路由与静态重定向端点生成规则

Aurora 3.0 将每篇文章的正文统一生成在现代静态目录路由（`dist/<规范路由>/index.html`，对外 URL 为 `/<规范路由>/`），同时自动为旧后缀路径生成带 `<meta http-equiv="refresh">`、`<link rel="canonical">` 与 `<meta name="robots" content="noindex">` 的静态重定向文件：

| 文章 Frontmatter 配置 | 最终规范路由（Canonical） | 自动生成的静态兼容重定向端点 |
| --- | --- | --- |
| 默认 `slug: hello` | `/post/hello/` | `/post/hello.html`（以及与 slug 不同时的 `/post/<legacyUid>/`） |
| `permalink: /2024/08/raft.html` | `/2024/08/raft/` | `/2024/08/raft.html` |
| `permalink: /2024/08/raft.htm` | `/2024/08/raft/` | `/2024/08/raft.htm` 与 `/2024/08/raft.html` |
| `legacyPermalinks: [/old/index.html]` | 当前文章规范路由 | `/old/`（即 `dist/old/index.html`） |
| `legacyPermalinks: [/old/index.htm]` | 当前文章规范路由 | `/old/index.htm` *（显式生成 `.htm` 静态文件端点，因为绝大多数静态托管平台只自动索引 `index.html` 而不会把 `/old/` 映射到 `index.htm`！）* |

::: warning 编译期路由冲突与保留路径保护
`assertNoRouteCollisions()` 会在生成静态文件前扫描所有公开文章的规范路径与全部别名：
- 若两篇文章的规范路径或历史别名发生重叠，构建立即报错中断，绝不静默覆盖。
- `permalink` 与 `legacyPermalinks` 仅允许目录路由（`/` 结尾）或 `.html` / `.htm` 后缀；其他未知文件后缀会直接拦截报错。
- 自定义文章路径不得占用主题内置保留路由前缀（`/tags/`、`/categories/`、`/archives/`、`/authors/`、`/moments/`、`/og/`、`/search/`、`/about/`、`/links/`、`/page/`、`/preflight/`）及站点根发现文件（`/rss.xml`、`/sitemap.xml`、`/robots.txt`、`/llms.txt`、`/llms-full.txt`、`/route-manifest.json`、`/404.html`）。
:::

### 历史评论路径身份继承机制（`commentPath` & `commentId`）

当文章 URL 从旧版的 `/2024/raft.html` 迁移至 Aurora 3.0 的 `/post/raft/` 时，只需在文章 Frontmatter 中填写 `legacyPermalinks: [/2024/raft.html]`（或直接指定 `commentPath` / `commentId`），即可原样衔接历史评论：

1. **自动继承历史评论路径**：对于默认语言（`en`）文章，`routeManifestEntryForLocale()` 按以下优先级确定传给评论组件的 `commentPath`：
   - Frontmatter 显式声明的 `commentPath`（最高优先级）
   - `legacyPermalinks` 中首个以 `/` 开头的历史路径（或带 `.html`/`.htm` 后缀的 `permalink`）
   - 当前文章的 `canonicalPath`
2. **按评论服务商精确还原尾部斜杠规则（`commentIdentity`）**：
   - **Waline 与 Twikoo**：完整保留显式的 `.html` / `.htm` 文件后缀（如 `/2024/raft.html` 不加尾部斜杠），目录路径则统一规范化为带尾部 `/`（如 `/post/raft/`）。
   - **Valine**：自动去除非根路径的末尾斜杠（如 `/post/raft`），与 Aurora 2.x 旧版 `cleanPath()` 行为逐字节对齐。
   - **giscus**：默认采用浏览器 `pathname`（包含 `site.base` 与 `/cn/`、`/tw/` 语言前缀）；迁移场景下也可选择 `mapping: specific` 配合 `term: "{legacyUid}"` 绑定稳定的标题 MD5 哈希（`post_uid___<原始标题>`）。
3. **通过 `/route-manifest.json` 上线前核验**：执行 `pnpm build` 后，打开 `dist/route-manifest.json` 即可一目了然地核对每篇文章的 `canonicalPath`、`aliases`、`legacyUid`、`commentId` 与 `commentPath`！

---

## 3. 严格同源零外连模式（`site_meta.cdn: cn`）

在 `_config.yml` 中开启 `site_meta.cdn: cn` 后，Aurora 将激活**零第三方外域请求策略（Zero-External-Origin Policy）**，专为中国大陆备案服务器（避免海外公共 CDN 抽风拖慢首屏）、企业内网、离线隔离环境以及高强度 CSP 合规场景打造。

```yaml
site:
  url: https://blog.example.cn
  base: /

site_meta:
  cdn: cn
```

### `site_meta.cdn: cn` 全量约束与行为对照清单

| 模块 / 资源类型 | `site_meta.cdn: en`（默认模式） | `site_meta.cdn: cn`（严格同源零外连模式） |
| --- | --- | --- |
| **配置文件中的资源 URL**（`site.avatar`、`site.logo`、`dia.avatar`、`dia.live2d_url`、`authors.*.avatar`、`sponsor.methods[].qr`、`links[].avatar`、`moments[].images[]`） | 允许本地 `/...` 路径或任意外部 `http(s)://` URL | **构建期强校验**：必须为空、本地 `/...` 路径，或与 `site.url` **完全同源**（协议+域名+端口完全一致）的 URL，否则构建直接报错！ |
| **文章 `cover` 头图与正文自动加载媒体**（`![]()`、`<img src>`、`srcset`、`poster`、SVG `<image href>`） | 允许本地 `/...` 路径或任意外部图片 URL | 跨源 `cover` 自动安全回退至本地 `/assets/default-cover.jpg`；Markdown 原生 HTML 中的跨源自动加载媒体属性在构建期由 **`rehypeSecurity` 直接剔除**。 |
| **KaTeX 数学样式与 Pagefind 搜索** | 随站托管在 `dist/_astro/katex/` 与 `dist/pagefind/` | 完全相同——100% 随站本地同源托管，零外部 CDN 请求。 |
| **Mermaid 图表渲染** | 构建期静态 SVG（流程图/时序图）+ 其他图种按需加载 Mermaid v11 CDN | 构建期静态 SVG 流程图与时序图 100% 正常渲染并支持灯箱放大；**禁止加载外部 Mermaid v11 CDN 脚本**（非常规图种保留清晰源码展示）。 |
| **富媒体嵌入卡片**（`:::youtube`、`:::bilibili`、`:::codepen`） | 点击按钮后动态挂载沙箱 `<iframe>` | **彻底禁用 `RichEmbedIsland` 外部 iframe 注入**，仅展示静态标题卡片与外部跳转链接（`↗`）。 |
| **可用评论系统**（`comments.provider`） | `none`、`giscus`、`waline`、`twikoo`、`valine` | 仅允许 `none`、**`waline`** 或 **`twikoo`**；配置 `giscus` 或 `valine` 会**在构建期直接报错拦截**。 |
| **Waline 与 Twikoo 服务端地址**（`waline.server_url`、`twikoo.env_id`） | 任意 `http(s)://` 地址（Twikoo 还支持腾讯云 CloudBase 环境 ID） | **构建期强校验**：必须为本站 `/...` 相对反向代理路径（如 `/api/waline`、`/api/twikoo`）或与 `site.url` 完全同源的 URL；CloudBase 环境 ID 与跨源评论域名均会被拒绝！ |
| **评论客户端静态依赖** | 使用公共 CDN 或包内预置脚本 | **100% 随站打包至 `dist/`**：本地化输出 Waline JS/CSS、Twikoo 客户端（`/_astro/twikoo/`）、Prism 代码高亮（`/_astro/prismjs/1.28.0/`）、Unicode OwO 表情集与 Cap WASM 验证码。Waline 默认外链表情包与 `reaction: true` 自动禁用并给出提示。 |
| **侧栏最新评论访客头像** | 直接渲染评论接口返回的头像 URL | 自动过滤非同源的第三方外部头像地址，防止访客头像产生外域图片请求。 |
| **Dia / DeepSeek-chan 看板娘** | 从公共 CDN 按需加载 Live2D WebGL 引擎，并连接 `dia.ai.endpoint` 流式对话 | **跳过外部 Live2D 脚本加载**（优雅展示本地 `/assets/deepseek-chan.png` 或同源 `dia.avatar` 立绘），同时强制 `aiOnline = false`（零外部 AI 请求，本地喂饭互动、切换 Zen 模式、回到顶部功能照常使用）。 |
| **第三方统计与不蒜子**（`analytics.*`、`busuanzi.enabled`） | 按需加载 Umami / Plausible / Cloudflare / 不蒜子脚本 | `AnalyticsIsland` 挂载时直接退出，**不发起任何第三方统计或不蒜子请求**。 |

### 同源评论反向代理配置示例（Nginx + 自托管 Twikoo / Waline）

在 `site_meta.cdn: cn` 模式下接入自托管 Twikoo 或 Waline 时，只需在 Nginx / Caddy 中将评论后端反向代理到同域名子路径（如 `/api/twikoo`）即可一步满足同源校验：

::: code-group
```yaml [_config.yml]
site:
  url: https://blog.example.cn
  base: /

site_meta:
  cdn: cn

comments:
  provider: twikoo
  twikoo:
    env_id: /api/twikoo
```

```nginx [nginx.conf]
server {
    listen 443 ssl http2;
    server_name blog.example.cn;

    root /var/www/aurora/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /404.html;
    }

    location /api/twikoo {
        proxy_pass http://127.0.0.1:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
:::
