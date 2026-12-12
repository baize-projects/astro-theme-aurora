# 内容页面与多作者（`links`、`moments` & `authors`）

本页详细说明 `_config.yml` 中驱动社区互动与多人协作发布的三个顶级配置节——**友情链接（`links`）**、**动态说说（`moments`）**与**多作者专栏（`authors`）**——以及独立页面（`src/content/pages/`）和归档页 52 周贡献热力图的联动机制。

---

## 友情链接卡片数据（`links`）

用于驱动 `/links/`（及 `/cn/links/`、`/tw/links/`）页面的六边形极光头像墙、分组卡片网格以及**随机访问（Random Visit）**跃迁按钮。填好数据后，将 `menu.links` 设为 `true` 即可在顶部导航栏露出入口。

```yaml
menu:
  links: true

links:
  - name: Astro
    url: https://astro.build
    avatar: /images/friends/astro.svg
    description: 面向内容驱动型网站的现代静态优先 Web 框架。
    category: 技术生态
    color: '#ff5d01'
  - name: Mira Chen
    url: https://mira.example.com
    avatar: /images/friends/mira.png
    description: 分布式存储与 Rust 编译器开发笔记。
    category: 挚友博客
    color: '#24c6dc'
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `links` | `FriendLink[]` | `[]` | 最多 `200` 条友链记录。 |
| `links[].name` | `string` | *必填* | 站点或博主名称（去首尾空格后 `1..100` 字符）。 |
| `links[].url` | `httpUrl` | *必填* | 目标站点绝对 `http://` 或 `https://` 地址（禁止内嵌用户名密码）。 |
| `links[].avatar` | `assetReference` | `''` | 友链头像（留空时自动回退至 `site.logo`）；在 `site_meta.cdn: cn` 模式下必须为本地 `/...` 路径或与 `site.url` 完全同源！ |
| `links[].description` | `string` | `''` | 友链卡片副标题/一句话简介（`0..500` 字符）。 |
| `links[].category` | `string` | `'Friends'` | 分组标题（`1..80` 字符），页面按首次出现顺序自动分组并附带数量统计（如 `挚友博客 (6)`）。 |
| `links[].color` | `color`（十六进制） | `'#5433ff'` | 六边形头像边框与卡片悬停光效专属强调色（`--link-color`），YAML 中请加引号。 |

### 添加 `#link-apply` 友链申请说明与评论区

只需新建 `src/content/pages/links.md`（中文路由可同步新建 `src/content/pages/links-cn.md` 并设置 `lang: zh-CN` 与 `slug: links`），其正文（支持完整的代码块、公式、折叠块与评论区）就会自动呈现在友链卡片下方的 `#link-apply` 区域，并在顶部横幅自动点亮**申请友链**平滑跳转按钮！

---

## 动态与说说微博客（`moments`）

用于驱动 `/moments/`（及 `/cn/moments/`、`/tw/moments/`）短动态时间流页面。配置数据后，将 `menu.moments` 设为 `true` 即可在导航栏显示「动态」入口。

```yaml
menu:
  moments: true

moments:
  - date: '2026-12-13'
    mood: '🚀'
    content: 完成了 80 篇老博客文章向 Aurora 3.0 的平滑迁移，历史 .html 链接全部零丢失跳转！
    tags: [aurora, astro]
    images:
      - /images/moments/lighthouse-100.png
      - /images/moments/heatmap.png
    lang: zh-CN
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `moments` | `MomentEntry[]` | `[]` | 最多 `500` 条动态，构建期自动按 `date` 从新到旧倒序排列。 |
| `moments[].content` | `string` | *必填* | 动态纯文本正文（去首尾空格后 `1..1200` 字符）。 |
| `moments[].date` | `configDate`（`YYYY-MM-DD`） | *必填* | 真实日历日期（YAML 中请加引号）。 |
| `moments[].mood` | `string` | `''` | 可选心情 Emoji 或状态短标签（`0..40` 字符），渲染在动态卡片右上角。 |
| `moments[].tags` | `string[]` | `[]` | 每条动态最多 `8` 个标签（每个 `1..40` 字符），渲染为底部 `#标签` 胶囊。 |
| `moments[].images` | `assetReference[]` | `[]` | 每条动态最多 `9` 张配图（受 `cn` 同源校验约束），自动接入 `LightboxIsland` 支持点击大图缩放与左右翻页预览！ |
| `moments[].lang` | `'en' \| 'zh-CN' \| 'zh-TW'` *（可选）* | *省略（全语种共享）* | 省略时在所有语种的 `/moments/` 页面均展示；指定后仅在对应语种路由（如 `/cn/moments/`）下展示。 |

---

## 多作者档案与个人专栏（`authors`）

对于多人合写博客或特邀投稿场景，可在 `_config.yml` 的 `authors` 下以作者 ID（`1..60` 字符）为键统一维护作者档案：

```yaml
authors:
  alex:
    name: Alex Rivera
    slug: alex-rivera
    avatar: /images/authors/alex.png
    description: 系统软件工程师，专注分布式一致性与 Zig 语言实践。
    link: '' # 留空则点击作者名跳转站内专栏 /authors/alex-rivera/；填 https:// 则新窗口打开外链
    socials:
      - { label: GitHub, href: 'https://github.com/alex', icon: github }
      - { label: Mastodon, href: 'https://fosstodon.org/@alex', icon: mastodon }
  guest-lin:
    name: 林舟
    avatar: /images/authors/lin.png
    description: 图形学与 WebGPU 渲染管线研究者。
    socials:
      - { label: 个人主页, href: 'https://lin.example.com', icon: link }
```

随后在文章 Frontmatter 中直接填写对应的键名即可完成关联：

```yaml
---
title: WebGPU 计算着色器工程实战
date: '2026-12-13'
lang: zh-CN
author: guest-lin
---
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `authors.<id>` | `AuthorProfile` | `{}` | 以作者 ID（`1..60` 字符）为键的字典；文章按 ID、`slug` 或忽略大小写的 `name` 自动匹配。 |
| `authors.<id>.name` | `string` | *必填* | 作者展示名称（`1..120` 字符）；兼容旧版别名 `nick`。 |
| `authors.<id>.slug` | `string` | `''` | 作者专栏 URL 标识（`0..80` 字符），生成 `/authors/<slug>/`（及 `/cn/authors/<slug>/`）；留空时根据 `<id>` 或 `name` 自动生成。 |
| `authors.<id>.avatar` | `assetReference` | `''` | 作者头像（留空时依次回退 `site.avatar` → `site.logo` → `/favicon.svg`）；受 `cn` 同源校验约束。 |
| `authors.<id>.description` | `string` | `''` | 作者个人简介（`0..500` 字符），在阅读该作者文章或浏览其专栏页时动态替换右侧栏个人名片文案。 |
| `authors.<id>.link` | `safeNavigationHref \| ''` | `''` | 兼容旧版别名 `url`。留空时点击文章头部或侧栏的作者名进入站内 `/authors/<slug>/` 专栏；填写外部 `http(s)://` 链接时则新标签页跳转外部主页。 |
| `authors.<id>.socials` | `SocialItem[]` | `[]` | 最多 `32` 项作者专属社交链接（结构与顶层 `socials` 完全一致，兼容旧版 `{ github: url }` 字典写法）。 |

---

## 独立页面（`src/content/pages/`）与 52 周贡献热力图补充说明

- **关于页（`/about/`）**：通过 `src/content/pages/about.md`（及带 `lang: zh-CN` / `lang: zh-TW` 且 `slug: about` 的多语言文件）定制；未创建文件时自动渲染内置 `<AboutShowcase />`。
- **自定义专题页（`/page/<slug>/`）**：`src/content/pages/` 下的其余 `.md` 文件自动生成至 `/page/<slug>/`，支持通过 Frontmatter `toc: true` 与 `navbar: [{ label, href }]` 挂载右侧吸附式专题子导航栏。
- **52 周写作贡献热力图**：在 `/archives/`（及 `/cn/archives/`、`/tw/archives/`）顶部按 `site.timezone` 自动统计过去 52 周发文密度并直出纯静态热力图，无需任何额外配置。
