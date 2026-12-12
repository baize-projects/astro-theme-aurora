# 撰写文章与页面

Aurora 3.0 基于 `src/content.config.ts` 定义的 Astro 内容集合（Content Collections）统一管理所有 Markdown 内容，分为两个核心集合：

- **博客文章（`src/content/posts/**/*.md`）**：自动进入首页卡片流、时间轴归档、52 周贡献热力图、标签与分类聚合页、作者专栏页、相关文章推荐、系列连载导航、多语言 RSS 订阅源、`/sitemap.xml`、`/llms.txt`、`/llms-full.txt` 以及 Pagefind 全文搜索索引。
- **独立页面（`src/content/pages/**/*.md`）**：用于承载 `/about/`（关于页）、`/links/`（友链页下方的申请说明区）以及 `/page/projects/`、`/page/uses/` 等任意自定义独立页面。

## 文章目录组织与 URL 规则

你可以按年份、语言或专题在 `src/content/posts/` 下自由划分子目录：

```text
src/content/posts/
├── 2026/
│   ├── distributed-consensus.md       # 默认 slug: distributed-consensus
│   └── distributed-consensus-cn.md    # 可在 Frontmatter 指定 slug: distributed-consensus
├── notes/
│   └── zig-allocators.md              # 默认 slug: zig-allocators
└── hello-aurora.md                    # 默认 slug: hello-aurora
```

### 文章路由解析规则

未显式指定 `permalink` 时，文章的规范路由（Canonical URL）由 `lang` 与解析后的 `slug` 共同决定：

| 文章语言（`lang`） | 默认路由模式（`permalinkMode: slug`） | UID 路由模式（`permalinkMode: uid`） | 显式自定义路径（`permalink: /notes/raft/`） |
| --- | --- | --- | --- |
| `en`（默认） | `/post/<slug>/` | `/post/<legacyUid>/` | `/notes/raft/` |
| `zh-CN` | `/cn/post/<slug>/` | `/cn/post/<legacyUid>/` | `/cn/notes/raft/` |
| `zh-TW` | `/tw/post/<slug>/` | `/tw/post/<legacyUid>/` | `/tw/notes/raft/` |

当 `_config.yml` 中的 `site.base` 设为子目录（如 `/blog/`）时，Aurora 会在编译期为所有页面链接、静态资源和 Markdown 内部路径自动补齐 `/blog` 前缀。因此在正文与 Frontmatter 中，请始终书写不带 `base` 的逻辑根相对路径（如 `/images/diagram.png` 或 `/about/`）。

## 编写一篇完整文章

文章 Frontmatter 仅要求必填 `title` 与 `date` 两个字段；其余分类、头图、系列连载、目录、多语言关联等字段均可按需添加：

```md
---
title: 零运行时开销的静态全文检索架构
date: '2026-12-13'
updated: '2026-12-14'
slug: zero-runtime-static-search
lang: zh-CN
translationKey: static-search-architecture
description: 解析 Aurora 3 如何在构建期结合 Astro 静态预渲染与多语言隔离的 Pagefind 索引。
cover: /images/search-architecture.webp
tags:
  - Astro
  - Pagefind
  - 性能优化
categories:
  - 工程实践/前端架构
series: Aurora 3 架构深度解析
seriesOrder: 2
author: alex
feature: true
pinned: false
toc: true
comments: true
outdatedNotice: true
---

从这里开始书写文章正文……
```

### 多级分类与标签

- **标签（`tags`）**：既支持单个字符串（`tags: Astro`），也支持数组列表（`tags: [Astro, 性能优化]`）。每个标签会自动生成对应的静态聚合页（如 `/tags/<slug>/`、`/cn/tags/<slug>/`、`/tw/tags/<slug>/`）。
- **分类（`categories`）**：支持普通单层分类（`工程实践`）以及用斜杠分隔的多级层次分类（`工程实践/前端架构`）。多级分类不仅会生成语义化的嵌套路由（如 `/cn/categories/工程实践/前端架构/`），还会在首页分类切换栏与 `/categories/` 页面自动呈现层次关系。

### 首页精选（Featured）与置顶（Pinned）

- **`feature: true`**：当 `_config.yml` 开启 `theme.feature: true` 时，将该文章纳入首页顶部的三卡极光精选展示区。
- **`pinned: true`**（或兼容旧版别名 `sticky: true`）：在文章列表卡片上显示醒目的**置顶（Pinned）**徽章，并在首页文章列表中优先排在最上方。

### 系列连载文章（`series` 与 `seriesOrder`）

在同一语言下，凡是拥有相同 `series` 名称（忽略大小写匹配）的公开文章，都会在正文上方自动渲染 `<SeriesNav />` 连载目录卡片，展示该系列的完整章节清单并高亮当前阅读位置：

```yaml
series: 从零实现现代编译器
seriesOrder: 1 # 可选章节序号（别名 series_order）；序号相同时按发布日期 `date` 升序排列
```

此外，同属一个 `series` 的文章在文章底部的**相关文章推荐（Related Posts）**算法中享有最高权重加成（`+4` 分）。

## 草稿、可见性与订阅源精确控制

你可以通过 Frontmatter 中的布尔开关精细控制单篇内容的发布范围：

| Frontmatter 字段 | 默认值 | 作用说明 |
| --- | --- | --- |
| `draft` | `false` | 设为 `true` 时视为草稿，从所有公开路由、搜索索引、RSS 与 Sitemap 中彻底排除。 |
| `published` | `true` | 设为 `false` 时效果与 `draft: true` 相同，不参与任何公开页面构建。 |
| `hidden` | `false` | 设为 `true` 时从公开列表、归档、分类标签、RSS 与 Sitemap 中隐藏。 |
| `rss` | `true` | 设为 `false` 时保留文章网页正常可访问，但将其从 `/rss.xml`（以及 `/llms.txt`、`/llms-full.txt`）中排除。 |
| `sitemap` | `true` | 设为 `false` 时仅从 `/sitemap.xml` 移除该 URL（注意：不会向 HTML 注入 `noindex` 标签，请勿用于隐藏机密信息）。 |
| `demo` | `false` | 专供 Aurora 官方在线预览（Demo）构建使用的展示数据标记；常规用户构建会自动排除 `demo: true` 的文章。 |

## 创建独立页面（Pages）

`src/content/pages/` 下的所有 Markdown 文件共享与文章完全一致的 Frontmatter Schema，并通过 `PageDetailView.astro` 完整支持 KaTeX 公式、Shiki 代码块、Mermaid 图表、富媒体嵌入、图片灯箱、页内目录（`toc`）、侧栏子导航（`navbar`）以及评论区。

### 内置特殊页面：`about` 与 `links`

有两个页面标识符与 Aurora 内置一级路由深度联动：

1. **关于页面（`/about/`、`/cn/about/`、`/tw/about/`）**：
   - 在 `src/content/pages/about.md` 编写英文关于页；如需中文独立关于页，可新建 `src/content/pages/about-cn.md` 并设置 `lang: zh-CN` 与 `slug: about`（繁体同理设置 `lang: zh-TW`）。
   - 如果尚未创建自定义 `about` 文件，Aurora 会自动渲染内置的 `<AboutShowcase />` 介绍页，避免 `/about/` 出现 404。
2. **友情链接申请说明区（`/links/`、`/cn/links/`、`/tw/links/`）**：
   - 新建 `src/content/pages/links.md`（多语言版本同样搭配 `lang: zh-CN` / `lang: zh-TW` 与 `slug: links`），其正文会自动渲染在友链卡片墙下方的 `#link-apply` 申请区，方便展示互换友链要求与本站信息卡片代码块，并联动页面底部的评论区供访客留言申请！

### 自定义独立页面与侧栏子导航（`navbar`）

放入 `src/content/pages/<name>.md` 的其他文件会自动发布至 `/page/<slug>/`（或对应语言的 `/cn/page/<slug>/`、`/tw/page/<slug>/`）。你可以在 Frontmatter 中配置 `navbar` 子导航列表与 `toc: true`，构建多页面专题组（例如「开源项目」与「装备清单」）：

```md
---
title: 开源项目集
date: '2026-12-13'
lang: zh-CN
slug: projects
description: 我维护的开源库、命令行工具与研究笔记。
toc: true
comments: false
navbar:
  - label: 全部项目
    href: /page/projects/
  - label: 常用软硬件清单
    href: /page/uses/
  - label: GitHub 主页
    href: https://github.com/example
---

## 核心维护仓库

在此处正常书写 Markdown 内容……
```

随后只需在 `_config.yml` 的 `menu.custom` 或 `footer_links` 中填入 `/page/projects/`，Aurora 就会根据访客当前所在的语言路由自动将其解析为 `/page/projects/`、`/cn/page/projects/` 或 `/tw/page/projects/`。

## 静态图片与封面资源

请将文章配图、下载附件等本地静态资源放入 `public/` 目录（例如 `public/images/posts/raft-state.svg`），并在 Markdown 中使用以 `/` 开头的逻辑根路径引用：

```md
![Raft 状态机转换示意图](/images/posts/raft-state.svg)
```

- 当站点部署在子路径（如 `site.base: /blog/`）时，`remarkAurora` 与 `rehypeBasePath` 会自动将 Markdown 图片、超链接以及原生 HTML `<figure>` / `<picture>` 中的 `src`、`href`、`poster`、`srcset` 统一重写为 `/blog/images/posts/raft-state.svg`。
- 当文章未设置 `cover` 且 `_config.yml` 开启 `seo.auto_og_image: true`（默认开启）时，Aurora 会在构建期自动为该文章生成一张极光配色的 `1200×630` 矢量社交分享卡片（`/og/<slug>.svg`），而正文顶部横幅则优雅回退至默认头图 `/assets/default-cover.jpg`。

接下来请阅读 [Markdown 扩展语法](/cn/guide/markdown-syntax) 了解全套排版与代码增强能力，或查阅 [Frontmatter 字段参考](/cn/reference/frontmatter) 检索所有字段细节。
