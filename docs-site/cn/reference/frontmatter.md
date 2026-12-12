# Frontmatter 字段完整参考

博客文章（`src/content/posts/**/*.md`）与独立页面（`src/content/pages/**/*.md`）共用同一套内容集合模型，在构建期由 `sharedSchema`（`src/content.config.ts`）与 `normalizeLegacyData()`（`src/lib/content/normalizer.ts`）统一完成校验与历史字段归一化。

全表仅 **`title`** 与 **`date`** 两个字段为必填；未列入标准集合的自定义额外字段会通过 `.passthrough()` 安全保留在 `entry.data.extras` 中，不会导致构建报错。

---

## 宽松输入与自动类型归一化说明

为了在支持现代 Astro 严格类型推导的同时无缝兼容 Hexo / Aurora 2.x 历史文章，`sharedSchema` 支持以下两类弹性输入转换：

- **`scalarOrList`（单值或字符串数组）**：既可写单个字符串（`tags: Astro`），也可写 YAML 数组（`tags: [Astro, 性能优化]`），内部统一归一为去首尾空格的非空 `string[]`（对于 `cover` 等单值消费字段自动取首项；对于 `legacyPermalinks` 等别名字段则自动合并去重）。
- **`booleanLike`（类布尔值）**：支持原生布尔值（`true`、`false`）、数字（`1` → `true`，`0` → `false`）及常见布尔字符串（`"true"`/`"yes"`/`"on"`/`"1"` → `true`，`"false"`/`"no"`/`"off"`/`"0"` → `false`）。新撰写文章推荐直接使用原生 YAML `true` / `false`。

---

## 全量 Frontmatter 字段速查表

### 1. 核心元数据与分类标签

| 字段名 | 允许的 YAML 类型 | 归一化默认值 | 作用机制与注意事项 |
| --- | --- | --- | --- |
| `title` | `string`（非空） | *必填* | 文章展示标题、网页 `<title>`、OpenGraph 标题，同时参与默认 `legacyUid` 的原始字节 MD5 计算（`post_uid___<原始标题>` 或 `page_uid___<原始标题>`）。 |
| `date` | `Date` 或 ISO 日期字符串 | *必填* | 发布时间（`z.coerce.date()`），YAML 中建议加引号如 `'2026-12-13'`；按 `site.timezone` 划分归档年份与贡献热力图日期。 |
| `updated` | `Date` 或 ISO 日期字符串 | `undefined` | 最后更新时间。输出 `article:modified_time` Meta 标签、在文章头图显示更新日期徽章，并作为 `OutdatedNoticeIsland` 时效计算的基准日期。 |
| `description` | `string` | `undefined` | 页面 `<meta name="description">`、OpenGraph 摘要、正文顶部导读框、RSS 摘要来源及 `llms.txt` 条目简介；省略时依次回退 `excerpt` 或自动提取的正文纯文本前 160 字。 |
| `excerpt` | `string` | `undefined` | 列表卡片显式摘要（省略时兼容读取旧版别名 `abstracts`）。 |
| `abstracts` | `string` | `undefined` | Aurora 2 旧版摘要别名，当未设置 `excerpt` 时自动映射为 `excerpt`。 |
| `preview` | `number` | `undefined` | 自定义该文章在 RSS `<description>` 中的摘要截取字符长度（省略时默认截取 `240` 字符）。 |
| `tags` | `string \| string[]` | `[]` | 文章标签；自动生成 `/tags/<slug>/` 标签聚合页，并在相关文章推荐算法中每命中一个相同标签加 `+3` 分。 |
| `categories` | `string \| string[]` | `[]` | 文章分类；支持用 `/` 分隔多级目录（如 `工程实践/系统架构` → `/categories/工程实践/系统架构/`），相关文章推荐每命中一个同分类加 `+2` 分。 |
| `keywords` | `string \| string[]` | `[]` | 单页 `<meta name="keywords">`，非空时优先于 `_config.yml` 中的全站 `seo.keywords`。 |
| `cover` | `string \| string[]` | `undefined` | 文章头图路径或 URL（传数组时取第一项）。省略时社交分享图自动使用构建期生成的 `/og/<slug>.svg`（当 `seo.auto_og_image: true`），页面视觉横幅回退至 `/assets/default-cover.jpg`。`site_meta.cdn: cn` 模式下跨源头图会自动安全回退至默认头图。 |
| `photos` | `string[]` | `[]` | 兼容保留的旧版 Hexo 相册字段（存入 `data.photos`）。 |

### 2. 作者、系列连载、阅读增强与页面子导航

| 字段名 | 允许的 YAML 类型 | 归一化默认值 | 作用机制与注意事项 |
| --- | --- | --- | --- |
| `author` | `string` 或 `AuthorObject` | 回退使用 `_config.yml` 的 `site.author` | 可填与 `_config.yml` 中 `authors.<id>` 匹配的作者 ID/姓名字符串，或直接内联 `{ name?, slug?, avatar?, link?, description?, socials? }` 对象；自动生成 `/authors/<slug>/` 专栏页。 |
| `feature` | `booleanLike` | `false` | 当 `theme.feature: true` 时，将该文纳入首页顶部三卡极光精选展示候选池。 |
| `pinned` | `booleanLike` | `false` | 在卡片上展示**置顶（Pinned）**徽章并在首页列表中置顶排序（兼容旧版别名 `sticky`）。 |
| `sticky` | `booleanLike` | `false` | Hexo 旧版置顶字段，未设置 `pinned` 时自动映射为 `pinned`。 |
| `series` | `string` | `undefined` | 系列连载名称（同语种内忽略大小写聚合），自动在正文上方生成 `<SeriesNav />` 章节目录卡片，并在相关文章推荐中赋予最高 `+4` 分权重。 |
| `seriesOrder` | `number` | `undefined` | 系列连载章节序号（同时兼容下划线写法 `series_order`）；序号相同时按 `date` 发布时间升序排列。 |
| `outdatedNotice` | `booleanLike` | `undefined`（继承 `article.outdated_notice.enabled`） | 单篇文章覆盖时效提醒横幅开关（同时兼容下划线写法 `outdated_notice`）。常青参考文档可设为 `false` 永久不弹过期提示。 |
| `toc` | `boolean \| string` | `false` | 设为 `true` 且正文存在标题时，同时渲染正文顶部折叠目录与右侧吸附滚动高亮目录（收录 `H1`–`H4`）。 |
| `navbar` | `Array<Record<string, unknown>>` | `[]` | **独立页面专属（`src/content/pages/`）**：在页面右侧栏生成专题子导航卡片。每个元素支持 `{ label \| name \| title, href \| path \| url \| link }`，站内 `/...` 链接自动感知 `site.base` 与当前语种！ |

### 3. 路由、永久链接与历史身份（Identity）

| 字段名 | 允许的 YAML 类型 | 归一化默认值 | 作用机制与注意事项 |
| --- | --- | --- | --- |
| `slug` | `string` | 去除 `.md` 后的相对文件路径 | 控制默认路由 `/post/<slug>/`（文章）或 `/page/<slug>/`（页面）的末段标识。在 `src/content/pages/` 中为多语言关于页/友链页设置 `slug: about` 或 `slug: links` 即可绑定至 `/cn/about/` 或 `/cn/links/`。 |
| `permalink` | `string` | `undefined` | 以 `/` 开头的显式自定义路径（如 `/notes/raft/` 或 `/2024/raft.html`）。自动将 `permalinkMode` 置为 `'explicit'`，规范路由归一为目录路由并自动生成 `.html`/`.htm` 静态跳转端点。 |
| `permalinkMode` | `'slug' \| 'uid' \| 'explicit'` | `'slug'`（配置了 `permalink` 时为 `'explicit'`） | 设为 `'uid'` 时以 `/post/<legacyUid>/` 作为规范地址，并将 `/post/<slug>/` 自动重定向过去。 |
| `legacyUid` | `string` | `MD5("post_uid___" + title)`（页面为 `"page_uid___" + title`） | 显式固化历史 UID（未设置时兼容读取 `uid`）。若老文章依赖 UID 路由或 `giscus` 的 `{legacyUid}` 映射，**修改老文章 `title` 前请先将旧 UID 写入此字段**！ |
| `uid` | `string` | 同 `legacyUid` | `legacyUid` 的简写别名（两者并存时 `legacyUid` 优先）。 |
| `legacyPermalinks` | `string \| string[]` | `[]` | 历史永久链接列表（支持 `/old/post/`、`/2023/post.html`、`/2023/post.htm`、`/2023/post/index.htm`），与 `legacyPermalink`、`aliases` 自动合并生成静态 `noindex` 跳转页，并在默认语种文章上自动延续历史 `commentPath`！ |
| `legacyPermalink`、`aliases` | `string \| string[]` | `[]` | 与 `legacyPermalinks` 等价并自动合并。 |

### 4. 多语言关联、评论控制、发布可见性与迁移透传

| 字段名 | 允许的 YAML 类型 | 归一化默认值 | 作用机制与注意事项 |
| --- | --- | --- | --- |
| `lang` | `string` | `'en'` | 内容语种（`en`、`zh-CN` 或 `zh-TW`；旧版 `cn`、`zh`、`tw` 等写法自动规范化），决定页面归属 `/`、`/cn/` 还是 `/tw/` 路由树。 |
| `translationKey` | `string` | `undefined` | 跨语言译文配对键，驱动顶部语言切换器直接互跳译文并生成精准的 `<link rel="alternate" hreflang="...">`；同一语种内禁止重复。 |
| `comments` | `booleanLike` | `true` | 单篇文章或独立页面的评论区开关（兼容旧版单数写法 `comment`，两者并存时 `comment` 优先）。 |
| `comment` | `booleanLike` | `undefined` | `comments` 的旧版单数兼容别名。 |
| `commentId` | `string` | 英文页为 `<legacyUid>`，其他语种为 `<legacyUid>:<locale>` | 显式覆盖基于 UID 的评论线程键（如 `giscus` 的 `mapping: specific` + `term: '{legacyUid}'`）。 |
| `commentPath` | `string` | 默认语种优先取首个 `legacyPermalinks`，否则取 `canonicalPath` | 显式覆盖传给 Waline、Twikoo 或 Valine 的评论路径键，用于在调整 URL 后精准衔接老评论楼层。 |
| `draft` | `booleanLike` | `false` | 设为 `true` 时作为草稿排除出所有公开页面、搜索索引、RSS 与 Sitemap。 |
| `published` | `booleanLike` | `true` | 设为 `false` 时不发布到任何公开产物。 |
| `hidden` | `booleanLike` | `false` | 设为 `true` 时从所有公开路由、列表、RSS 与 Sitemap 中隐藏。 |
| `rss` | `booleanLike` | `true` | 控制公开文章是否收录进对应语种的 `/rss.xml` 以及 `/llms.txt`、`/llms-full.txt`（独立页面不进入 RSS）。 |
| `sitemap` | `booleanLike` | `true` | 控制公开文章或页面是否写入 `/sitemap.xml`（注意：不会输出 HTML `noindex` 标签）。 |
| `demo` | `booleanLike` | `false` | Aurora 官方在线预览构建（`ASTRO_DEMO_BUILD=true`）专用隔离标记，常规用户构建自动过滤 `demo: true` 的文件。 |
| `rawHtml`、`allowHtml` | `booleanLike` | `true` | 旧版兼容元数据；所有可执行危险标签（`<script>`、`<iframe>` 等）始终由 `rehypeSecurity` 统一安全净化。 |
| `type`、`categoryMode`、`data` | `string`、`string`、`unknown` | `undefined` | 为兼容旧版 Hexo / Aurora 2 Frontmatter 平滑校验保留的透传字段。 |

---

## 完整实用示例

### 全功能技术长文 Frontmatter

```md
---
title: Rust 零拷贝序列化内存对齐实践
date: '2026-12-13'
updated: '2026-12-14'
slug: zero-copy-serialization-rust
lang: zh-CN
translationKey: zero-copy-rust
description: 如何在不触发未定义行为（UB）的前提下设计高性能对齐安全的零拷贝缓冲区。
cover: /images/posts/zero-copy.webp
tags: [Rust, 系统编程, 性能优化]
categories: [工程实践/系统底层]
keywords: [rust, 零拷贝, 序列化, 内存对齐]
author: alex
series: Rust 低延迟系统编程系列
seriesOrder: 1
feature: true
pinned: true
toc: true
outdatedNotice: true
comments: true
legacyUid: 7c4a8d09ca3762af61e59520943dc264
legacyPermalinks:
  - /2024/11/zero-copy-rust.html
rss: true
sitemap: true
---

从这里开始书写文章正文……
```

### 带右侧专题子导航栏的独立页面（`src/content/pages/uses-cn.md`）

```md
---
title: 常用软硬件与开发环境清单
date: '2026-12-13'
slug: uses
lang: zh-CN
translationKey: uses-page
description: 我日常使用的编辑器、终端配色、字体与桌面硬件配置。
toc: true
comments: false
navbar:
  - label: 开源项目集
    href: /page/projects/
  - label: 常用软硬件清单
    href: /page/uses/
---

## 终端与编辑器环境

从这里开始书写页面正文……
```
