# 路由与永久链接

Aurora 3.0 在构建期基于 `_config.yml`（`site.url`、`site.base`、`site.multi_language`、`i18n.locales`）、构建环境变量（`ASTRO_SITE`、`ASTRO_BASE`、`ASTRO_PATH_SLUG`）以及文章 Frontmatter（`slug`、`permalink`、`permalinkMode`、`legacyPermalinks`、`aliases`）一次性生成全站静态路由。

---

## 全局路由相关配置

```yaml
site:
  multi_language: true       # 设为 false 时仅构建无前缀 'en' 根路由
  url: https://example.com   # 仅填源站域名（可由 ASTRO_SITE 覆盖）
  base: /                    # '/' 或 '/subpath/'（可由 ASTRO_BASE 覆盖）

i18n:
  default_locale: en         # 固定根路由语种
  locales: [en, zh-CN]       # 加入 zh-TW 可开启 /tw/ 繁体路由：[en, zh-CN, zh-TW]
```

| 配置来源 | 取值范围 | 默认值 | 作用说明 |
| --- | --- | --- | --- |
| `site.url` / `ASTRO_SITE` | 仅含协议与主机名的 `http(s)://` URL | `'https://example.com'` | 生成 Canonical URL、OpenGraph、JSON-LD、`/rss.xml`、`/sitemap.xml`、`/robots.txt` 与 `/llms.txt` 绝对地址的基准源站。 |
| `site.base` / `ASTRO_BASE` | `'/'` 或 `'/subpath/'` | `'/'` | 自动注入全站所有页面路由、静态文件、Pagefind 索引请求及 Markdown 内部链接与媒体资源前缀。 |
| `site.multi_language` | `boolean` | `true` | 设为 `false` 时跳过 `/cn/` 与 `/tw/` 构建并隐藏语言切换器。 |
| `i18n.locales` | 包含 `en` 的 `[en, zh-CN, zh-TW]` 子集 | `[en, zh-CN]` | 当 `site.multi_language: true` 时决定构建哪些多语言路由树。 |
| `ASTRO_PATH_SLUG` *（环境变量）* | `'slug'` 或 `'uid'` | `'slug'` | 可选全局默认文章路由模式（对应旧版 Aurora 2 的 `site.pathSlug`）。设为 `uid` 时，未显式声明 `permalink` / `permalinkMode` 的文章默认生成在 `/post/<legacyUid>/` 下。 |

---

## 全站自动生成的静态路由表

对于每一种已启用的语言（`en` 无前缀、`zh-CN` 为 `/cn/`、`zh-TW` 为 `/tw/`），Aurora 会生成以下完整静态目录树（部署在子路径时统一冠以 `site.base`）：

| 逻辑路由模式 | 页面用途 |
| --- | --- |
| `/` | 博客首页（三卡极光精选区 + 分页文章流） |
| `/page/<2..N>/` | 首页文章流分页（启用精选模式每页 `12` 篇，否则每页 `13` 篇） |
| `/post/<slug>/` | 默认文章详情页（或 `/post/<legacyUid>/` 及自定义 `permalink`） |
| `/archives/` 与 `/archives/<2..N>/` | 52 周写作贡献热力图 + 年份时间轴归档页（每页 `12` 篇） |
| `/tags/` 与 `/tags/<tag-slug>/` | 标签云聚合页与单标签文章列表 |
| `/categories/` 与 `/categories/<cat/subcat>/` | 支持多级嵌套路径的分类目录与筛选列表 |
| `/authors/<author-slug>/` | 多作者个人专栏主页（含字数/分类/标签统计与名下文章网格） |
| `/moments/` | 短动态 / 说说微博客时间流 |
| `/links/` | 友情链接六边形头像墙、分组卡片与 `#link-apply` 申请区 |
| `/about/` | 优先渲染自定义 `src/content/pages/about.md`，未创建时展示内置介绍页 |
| `/page/<page-slug>/` | `src/content/pages/` 下的其他自定义独立页面 |
| `/search/` | 独立搜索页（任意页面亦可通过 `Cmd/Ctrl + K` 唤起模态搜索框） |
| `/rss.xml` | 当前语种专属 RSS 2.0 订阅源（`/rss.xml`、`/cn/rss.xml`、`/tw/rss.xml`） |

全局唯一根级静态端点（仅受 `site.base` 前缀影响，不带 `/cn/` 或 `/tw/`）：
- `/sitemap.xml` — 汇总所有启用语种公开页面的 XML 站点地图
- `/robots.txt` — 自动写入绝对 `Sitemap:` 地址的爬虫协议文件
- `/llms.txt` 与 `/llms-full.txt` — 面向 AI 检索与引用的结构化索引及全文纯净 Markdown 语料库
- `/og/<slug>.svg`（含 `/og/cn/<slug>.svg`、`/og/tw/<slug>.svg`） — `1200×630` 极光矢量社交分享卡片
- `/route-manifest.json` — 记录每篇文章规范路径、别名、历史 UID 与评论身份键的构建审计清单
- `/404.html`（及 `/cn/404/`、`/tw/404/`） — 静态 404 错误提示页

---

## 单篇文章永久链接模式与历史兼容重定向

单篇文章可在 Frontmatter 中灵活覆盖路由形态（详见 [Frontmatter 字段参考](/cn/reference/frontmatter)）：

1. **`permalinkMode: slug`（默认）**：规范路由为 `/post/<slug>/`，同时自动生成 `/post/<slug>.html`（以及与 slug 不同时的 `/post/<legacyUid>/`）兼容跳转。
2. **`permalinkMode: uid`（或环境变量 `ASTRO_PATH_SLUG=uid`）**：规范路由为 `/post/<legacyUid>/`，同时自动将 `/post/<slug>/` 与 `/post/<slug>.html` 重定向至该 UID 路径。
3. **显式 `permalink: /custom/path/`（或 `/2024/note.html`）**：规范路由自动归一为干净的目录路由（`/custom/path/` 或 `/2024/note/`），并为原 `.html` / `.htm` 后缀及默认 `/post/<slug>/` 自动生成带 `noindex` 与 `canonical` 的静态跳转页。
4. **历史别名 `legacyPermalinks` / `aliases`**：支持目录路径（`/old-slug/`）、`.html` 文件（`/2022/post.html`）、`.htm` 文件（`/2022/post.htm`）以及 `index.htm` 路径（`/2022/post/index.htm`）。

### 编译期保留路径与路由冲突拦截

`assertNoRouteCollisions()` 会在构建期严格执行零冲突检查，出现以下任一情况时立即中断构建并指明冲突来源：
- 同一语种下两篇文章占用了相同的规范路径、兼容别名或 `translationKey`。
- `permalink` 或别名使用了非 HTML 文件后缀（仅允许以 `/` 结尾的目录路径，或 `.html`、`.htm` 后缀）。
- 自定义路径侵入了主题保留前缀（`/tags/`、`/categories/`、`/archives/`、`/authors/`、`/moments/`、`/og/`、`/search/`、`/about/`、`/links/`、`/page/`、`/preflight/`）或根级系统文件（`/`、`/404/`、`/404.html`、`/index.html`、`/llms.txt`、`/llms-full.txt`、`/rss.xml`、`/sitemap.xml`、`/robots.txt`、`/route-manifest.json`）。
