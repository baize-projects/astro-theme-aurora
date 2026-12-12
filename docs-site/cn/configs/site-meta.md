# 站点元数据、资源交付与 SEO（`site_meta` & `seo`）

本页详细说明 `_config.yml` 中负责网络交付边界与搜索引擎 / AI 索引的两个顶级配置节：
- **`site_meta`**：控制构建期与运行时的静态资源交付策略（`en` 公共 CDN 模式 vs `cn` 严格同源零外连模式）。
- **`seo`**：控制全站默认关键词、自动 `1200×630` SVG OpenGraph 分享卡片以及 `/llms.txt` 与 `/llms-full.txt` AI 语料端点。

---

## 静态资源交付策略（`site_meta`）

```yaml
site_meta:
  cdn: en # en | cn
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与注意事项 |
| --- | --- | --- | --- |
| `site_meta.cdn` | `'en' \| 'cn'` | `'en'` | 构建期资源与外链策略开关。**不设环境变量覆盖，也没有运行时自动降级回退**；修改该值后必须重新执行 `pnpm build` 并完整部署 `dist/`。 |

### `site_meta.cdn` 两种模式核心差异

1. **`en`（默认 — 标准公共 CDN 模式）**：
   - 允许头像、Logo、文章头图、友链图标、打赏二维码、动态配图及正文媒体引用外部 `http(s)://` URL。
   - 支持全部四种评论系统（`giscus`、`waline`、`twikoo`、`valine`）、外部 Live2D WebGL 引擎与远程 `dia.ai` 流式伴读对话、Mermaid v11 扩展图种 CDN 加载、点击激活的富媒体嵌入播放器（`:::youtube`、`:::bilibili`、`:::codepen`）、第三方统计脚本（`analytics`）以及不蒜子计数（`busuanzi`）。
2. **`cn`（严格同源零外连模式）**：
   - 在构建期通过 `AuroraConfigSchema.superRefine` 强制核验 `site.avatar`、`site.logo`、`dia.avatar`、`dia.live2d_url`、`authors.*.avatar`、`sponsor.methods[].qr`、`links[].avatar` 与 `moments[].images[]` 必须为空、站内 `/...` 路径，或与 `site.url` 完全同源的 URL。
   - 将本地化的 Waline 客户端/样式、Twikoo 客户端、Prism 代码高亮语法（`/_astro/prismjs/1.28.0/`）、纯 Unicode OwO 表情集以及 Cap WASM 验证码随 `dist/` 一并输出。
   - 限制 `comments.provider` 只能为 `none`、`waline` 或 `twikoo`，且服务端地址须为同源 URL 或本站 `/...` 反向代理路径（`giscus`、`valine` 与 Twikoo 腾讯云环境 ID 在构建期直接报错；`comments.waline.reaction: true` 自动输出警告并重置为 `false`）。
   - 通过 `rehypeSecurity` 在编译期剔除 Markdown 原生 HTML 中的跨源自动加载媒体属性，跨源文章 `cover` 自动安全回退至本地 `/assets/default-cover.jpg`。
   - 自动停止加载外部 Live2D 脚本、远程 `dia.ai` 请求、Mermaid v11 外部脚本、富媒体嵌入 `<iframe>`、第三方统计与不蒜子脚本。
   - 完整验收矩阵与 Nginx 同源反向代理配置见[域名、Base 路径与 CN 模式](/cn/deploy/domains-and-base#3-严格同源零外连模式-site-meta-cdn-cn)。

::: tip Aurora 2.x 旧版 `site_meta` 元数据自动迁移说明
在 Aurora 2.x 中，`site_meta` 曾混放过 `description`、`favicon`、`author` 与逗号分隔的 `keywords` 字符串。Aurora 3 的 `normalizeLegacyConfig()` 检测到这些旧字段时，会自动将其映射至 `site.description`、`site.logo`、`site.author` 与 `seo.keywords`（若目标位置尚未配置）并在终端打印迁移提示。新配置请直接写在 `site` 与 `seo` 下。
:::

---

## SEO 与 AI 语料发现配置（`seo`）

```yaml
seo:
  keywords:
    - Astro
    - 分布式系统
    - TypeScript
  auto_og_image: true
  llms_txt: true
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与注意事项 |
| --- | --- | --- | --- |
| `seo.keywords` | `string[]` | `[]` | 最多 `40` 个非空关键词字符串，每项 `1..80` 字符。当文章或独立页面未在 Frontmatter 指定 `keywords` 时，用作全站回退 `<meta name="keywords">`。 |
| `seo.auto_og_image` | `boolean` | `true` | 为每篇公开文章在构建期自动生成 `1200×630` 极光渐变矢量分享卡片（`/og/<slug>.svg`、`/og/cn/<slug>.svg`、`/og/tw/<slug>.svg`），并在文章未配置 `cover` 时自动作为 `og:image` 与 `twitter:image` 输出。 |
| `seo.llms_txt` | `boolean` | `true` | 构建期自动输出 `/llms.txt`（全站导航与分语言文章摘要目录）及 `/llms-full.txt`（所有公开且 `rss !== false` 文章的完整净化 Markdown 语料库）。设为 `false` 时仅输出一行 `# <site.title>` 标题占位，不暴露文章列表。 |

### OpenGraph 社交分享图片解析优先级

对于每篇博客文章，`sitePostSeoImage()` 按以下三级优先级生成 `<meta property="og:image">` 与 `<meta name="twitter:image">`：

1. **文章 Frontmatter 显式声明的 `cover`**：优先级最高（在 `site_meta.cdn: cn` 模式下需通过同源校验），同时激活页面顶部的极光毛玻璃背景氛围图。
2. **自动生成的矢量极光卡片（`/og/<slug>.svg`）**：当未填写 `cover`（或 `cn` 模式下跨源 `cover` 被过滤）且 `seo.auto_og_image: true` 时自动启用。`BaseLayout.astro` 会智能识别 `/og/*.svg` 路径，避免将带文字的 OG 卡片模糊渲染到页面背景层中。
3. **内置默认封面（`/assets/default-cover.jpg`）**：当未配置 `cover` 且手动关闭 `seo.auto_og_image: false` 时作为兜底图片。

关于所有静态发现端点、`hreflang` 多语言标签与 JSON-LD 结构化数据的完整说明见 [SEO、Feed、OG 与 LLMs.txt](/cn/reference/seo-feeds)。
