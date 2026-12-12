# SEO、RSS、Sitemap、SVG OG 卡片与 LLMs.txt

Aurora 3.0 在执行 `pnpm build` 期间全自动预渲染搜索引擎优化元数据、社交分享预览卡片、多语言 RSS 订阅源以及面向 AI 搜索引擎的 `llms.txt` 语料端点。构建前请务必确认 `site.url`（或 `ASTRO_SITE`）与 `site.base`（或 `ASTRO_BASE`）已设为真实生产环境地址。

---

## 自动生成的静态发现端点总览

当 `site.base` 为 `/` 时，构建产物在根目录下输出以下静态端点（若部署在子路径如 `site.base: /blog/`，所有端点统一位于 `/blog/...` 下，且静态文件绝不会被错误追加末尾斜杠）：

| 静态端点路径 | 控制开关 | 输出内容与规范说明 |
| --- | --- | --- |
| `/rss.xml` | 自动生成（单篇受 `rss: true` 控制） | 公开英文文章（`lang: en`）的 RSS 2.0 订阅源（`<language>en-US</language>`）。 |
| `/cn/rss.xml` | 启用 `zh-CN` 语种时自动生成 | 公开简体中文文章（`lang: zh-CN`）的 RSS 2.0 订阅源（`<language>zh-CN</language>`）。 |
| `/tw/rss.xml` | 启用 `zh-TW` 语种时自动生成 | 公开繁体中文文章（`lang: zh-TW`）的 RSS 2.0 订阅源（`<language>zh-TW</language>`）。 |
| `/sitemap.xml` | 自动生成（单篇受 `sitemap: true` 控制） | 汇总所有已启用语种下的内置路由、分页、分类标签、公开文章及独立页面的标准 XML 站点地图。 |
| `/robots.txt` | 自动生成 | 默认输出 `User-agent: *`、`Allow: /` 以及指向完整绝对地址的 `Sitemap:` 声明。 |
| `/og/<slug>.svg` *（含 `/og/cn/<slug>.svg`、`/og/tw/<slug>.svg`）* | `seo.auto_og_image`（默认 `true`） | 为每篇公开文章构建期直出的 `1200×630` 极光渐变矢量 OpenGraph 分享卡片。 |
| `/llms.txt` | `seo.llms_txt`（默认 `true`） | 轻量级 AI 检索索引目录，包含核心导航入口、`/llms-full.txt` 引用及按语言分组的文章链接与 160 字摘要。 |
| `/llms-full.txt` | `seo.llms_txt`（默认 `true`） | 全站公开且 `rss !== false` 文章的完整净化 Markdown 语料合集（所有站内相对链接与图片均已转换为完整绝对 URL）。 |
| `/route-manifest.json` | 自动生成 | 全站公开文章的路由审计清单，完整列出 `canonicalPath`、`aliases`、`legacyUid`、`commentId`、`commentPath`、`locale` 与 `translationKey`。 |

---

## HTML `<head>` 元数据、`hreflang` 与结构化数据

`BaseLayout.astro` 为每一个静态 HTML 页面自动输出规范完备的头部元数据：

1. **规范链接与订阅源自动发现**：
   - 基于 `site.url` + `site.base` + 规范化路径合成精确的 `<link rel="canonical">`。
   - 自动按当前启用的语种输出指向 `/rss.xml`、`/cn/rss.xml`、`/tw/rss.xml` 的 `<link rel="alternate" type="application/rss+xml">`。
2. **零死链的 `hreflang` 多语言互指**：
   - **仅当真实存在两个及以上语种版本时**（如通过 `translationKey` 配对的译文、公共列表页或在多语种下均有发文的作者页），才输出 `<link rel="alternate" hreflang="en|zh-CN|zh-TW">`（存在英文版时同步输出 `hreflang="x-default"`）。未翻译的单语文章绝不输出指向不存在译文的无效 `hreflang`。
3. **OpenGraph 与 Twitter 分享卡片**：
   - 自动注入 `og:title`、`og:type`（文章页为 `article`，其余为 `website`）、`og:url`、`og:locale`（`en_US`、`zh_CN`、`zh_TW`）、`og:locale:alternate`、`og:site_name`、`og:description`、`og:image` 与 `twitter:card`（存在分享图时自动升级为大图卡片 `summary_large_image`）。
   - 文章页额外输出 `article:published_time`、`article:modified_time`（配置了 `updated` 时）以及全部标签的 `article:tag`。
4. **JSON-LD 结构化数据（`application/ld+json`）**：
   - 经过严格字符转义，文章详情页输出 Schema.org `Article`（含标题、发布/修改时间、作者、分享图、关键词与规范 URL），其余页面输出 `WebSite`。

---

## 自动 `1200×630` SVG OpenGraph 分享卡片（`seo.auto_og_image`）

当 `seo.auto_og_image: true`（默认开启）时，`src/pages/og/[...slug].svg.ts` 会在构建期为每篇公开文章按语种生成专属 `1200×630` 矢量预览卡片：

- **极光品牌视觉**：深色极光卡片基底搭配直接读取自 `_config.yml` `theme.gradient`（`color_1`、`color_2`、`color_3`）的双层径向光晕与圆角流光描边。
- **中日韩与 Emoji 视觉宽度精确折行（`wrapOgTitleLines`）**：基于原生 `Intl.Segmenter` 字素切分与全角汉字/Emoji 视觉宽度加权算法，最多智能折为 3 行并优雅截断省略，超长无空格标识符也不会溢出 `1200px` 画布。
- **卡片信息要素**：主分类徽章、多行大字号文章标题、最多 4 个 `#标签`、作者名、站点标题以及基于 `site.timezone` 格式化的发布日期。
- **优先级策略**：若文章 Frontmatter 显式配置了合法的 `cover`，优先使用 `cover`；未配置 `cover`（或在 `site_meta.cdn: cn` 模式下跨源 `cover` 被拦截）时，自动启用该文章专属的 `/og/<slug>.svg`。

---

## `llms.txt` 与 `llms-full.txt`（`seo.llms_txt`）

遵循 [`llms.txt` 社区标准](https://llmstxt.org/)，Aurora 让大模型搜索引擎与 AI 编程助手能够零噪音地直接读取与引用你的技术文章：

- **收录范围**：仅收录公开且 **`rss: true`** 的文章。将某篇文章设为 `rss: false` 会同时将其从 RSS、`/llms.txt` 和 `/llms-full.txt` 中排除。
- **相对路径绝对化清洗（`sanitizeMarkdownForShare`）**：在 `/llms-full.txt`（以及文章底部分享栏的「复制 Markdown」与「AI 总结」导出文本）中，正文里的站内相对链接与图片路径（如 `/images/foo.png`）均已自动拼接 `site.url` 与 `site.base` 转为完整绝对 URL。
- **一键关闭语料输出**：在 `_config.yml` 中设置 `seo.llms_txt: false` 后，两个端点将仅保留一行 `# <site.title>` 标题，不再输出任何文章列表或正文。

---

## 内容可见性与索引矩阵对照

| 文章 / 页面 Frontmatter 设置 | 是否生成静态网页？ | 是否进入 Pagefind 搜索？ | 是否进入 `/rss.xml` 与 `/llms*.txt`？ | 是否写入 `/sitemap.xml`？ |
| --- | --- | --- | --- | --- |
| 默认公开（`published: true`） | 是 | 是 | 是 *（仅限文章）* | 是 |
| `rss: false` | 是 | 是 | **否** | 是 |
| `sitemap: false` | 是 *（注：不添加 `noindex`）* | 是 | 是 *（仅限文章）* | **否** |
| `draft: true` / `published: false` / `hidden: true` | **否** | **否** | **否** | **否** |
