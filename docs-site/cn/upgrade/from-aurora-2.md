# 从 Aurora 2.x 迁移至 Aurora 3.0

Aurora 3.0 将初代基于 Hexo + Vue 全家桶 SPA 的 Aurora 主题（`hexo-theme-aurora` + `hexo-plugin-aurora`）彻底重构为 **Astro 5 内容集合 + 按需水合 Vue 3 交互岛屿（Islands）**架构。全站文章、分类归档、订阅源、全文搜索与历史兼容跳转均在构建期直出纯静态 HTML，在彻底告别客户端 `/api/articles/*.json` 瀑布流请求的同时，完整保留了极光视觉基因、旧版 Frontmatter 写法、标题 MD5 `legacyUid`、`.html`/`.htm` 永久链接重定向以及历史评论路径身份。

---

## 1. 核心架构代际演进对比

| 核心子系统 | Aurora 2.x（Hexo + Vue SPA） | Aurora 3.0（Astro 5 + Vue Islands） |
| --- | --- | --- |
| **页面渲染模型** | 客户端 Vue Router 单页应用，依赖运行时拉取 `/api/*.json` | 构建期预渲染纯静态 HTML（`output: 'static'`），禁用 JS 亦可完整阅读 |
| **内容管理管线** | Hexo 生成器 + `hexo-plugin-aurora` 运行时过滤器 | 强类型 Astro 内容集合（`src/content/posts/` 与 `src/content/pages/`） |
| **站内全文搜索** | 首屏下载整包 JSON 索引在前端内存遍历 | 按语种隔离的 **Pagefind** WASM 按需分片索引（`dist/pagefind/`） |
| **公式与代码高亮** | Hexo 第三方公式与高亮插件组合 | 构建期 **KaTeX**（按需引入本地样式）+ **Shiki** 双主题 CSS 变量与行级批注指令 |
| **伴读看板娘** | `aurora_bot` 单一悬浮精灵 | `dia` 双模式：**DeepSeek-chan 大肥鱼（`whale` Live2D + 流式 AI 伴读）**与**经典极光球（`classic`）** |
| **GitHub 评论系统** | Gitalk（前端暴露 OAuth `clientSecret`） | **[giscus](/cn/comments/giscus)**（官方 GitHub App + Discussions；参见 [Gitalk 迁移](/cn/comments/gitalk-migration)） |
| **CN 同源合规交付** | 局部替换部分公共 CDN 域名 | 严格零外域连接 `site_meta.cdn: cn`，全量随站打包本地 Waline、Twikoo、Prism、OwO 与 Cap WASM |

---

## 2. 迁移前备份与盘点清单

动手搬迁文件或切换域名解析前，请先做好以下两步备份：

1. **归档旧站 URL 与评论映射键**：完整备份旧版 Hexo 生成的 `public/` 目录、`_config.aurora.yml` 与评论数据库快照。确认老文章的实际线上路径（如 `/post/slug/`、`/2023/08/slug.html` 或 `/post/<uid>/`）。
2. **锁定准备改标题文章的 `legacyUid`**：Aurora 2 使用 `MD5("post_uid___" + 原始标题)`（页面为 `page_uid___`）生成文章 UID，Aurora 3 的 `legacyUid()` 与之逐字节一致。如果你打算在迁移后润色修改某篇老文章的 `title`，请先将该文原有的 MD5 值写入 Frontmatter `legacyUid: <md5>` 锁定不变！

---

## 3. `_config.yml` 配置项映射与自动兼容转换表

Aurora 3 的 `normalizeLegacyConfig()`（`src/lib/config-loader/legacy-normalizer.ts`）会在构建期自动识别并转换常见的 Aurora 2 旧配置结构（并在终端打印迁移提示）；长期维护建议按对照表整理为标准 Aurora 3 写法：

| Aurora 2.x 旧配置项 | Aurora 3.0 标准目标位置 | 自动兼容与迁移行为 |
| --- | --- | --- |
| `site.{title, subtitle, author, description, avatar, logo, language}` | `site.*` | 原样保留；旧语种简写（`cn`、`zh`、`tw`）自动归一为 `zh-CN` / `zh-TW`。 |
| `site.startedDate` / `site.multiLanguage` | `site.started_date` / `site.multi_language` | 驼峰写法自动转换为标准下划线写法。 |
| `site.nick`、`site.link`、`site.pathSlug` | *（从 `site` 移除）* | 自动剔除并输出提示；若原站开启了 `pathSlug: uid`，构建时传入环境变量 `ASTRO_PATH_SLUG=uid` 即可保持一致。 |
| `site.beian`、`site.police_beian`、顶层 `police_beian` | `footer.beian.{number, link, police_number, police_link}` | 自动迁移至 `footer.beian` 并输出提示。 |
| `site_meta.{description, favicon, author, keywords}` | `site.{description, logo, author}` 与 `seo.keywords` | 自动映射至 `site` 与 `seo`；`site_meta.cdn`（`en` \| `cn`）保留在 `site_meta` 下。 |
| `menu.{Home, Tags, Categories, Archives, About, Friends, Moments}` | `menu.{home, tags, categories, archives, about, links, moments}` | 首字母大写布尔开关自动转为小写；其余自定义菜单项自动归入 `menu.custom`（支持二级 `children`）。 |
| `socials` 键值对字典（含 `socials.customs`） | `socials` 数组 `[{ label, href, icon }]` | 自动转换为数组并智能匹配 18 款内置矢量图标（旧版自定义原始 HTML 图标不予执行）。 |
| `authors` 作者字典（含 `nick`、`url`、字典 `socials`） | `authors.<id>.{name, slug, avatar, description, link, socials}` | 自动规范化并直接生成 `/authors/<slug>/` 多作者专栏页！ |
| `aurora_bot`（`enable`、`locale`、`tips`） | `dia.{enabled, mascot, locale, tips, ai}` | 自动映射至 `dia` 并输出提示（废弃的 `bot_type` 自动丢弃）。 |
| 顶层 `waline`、`twikoo`、`valine` 配置块 | `comments.provider` + `comments.<provider>.*` | 自动收敛至 `comments` 下并完成驼峰转下划线（不支持的前端 `valine.admin` 与 `waline.imageUploader` 自动忽略并提示）。 |
| 顶层 `gitalk` 配置块 | **已移除运行时** | 在读取任何密钥字段前直接安全丢弃并提示；请按 [Gitalk 迁移指南](/cn/comments/gitalk-migration) 切换至 `comments.giscus`。 |
| `plugins.copy_protection` / `copy_protection.enable` | `copy_protection.enabled`（含三语版权文案） | 自动提升并规范化至顶层 `copy_protection`。 |
| `plugins.busuanzi` / `busuanzi.enable` | `busuanzi.enabled` | 自动提升并规范化至顶层 `busuanzi`。 |
| `footer_links.data`（含 `name`、`url`） | `footer_links` 多列数组 `[{ title, links }]` | 自动规范化为多列页脚导航结构。 |
| `injects.{headCss, style, script}` | `injects.{head_css, scripts}` | 自动规范化为 `public/` 下的同源 `/...` 路径数组。 |
| 未内置的旧版 `shiki.theme` 名称 | `shiki.theme`（8 款内置主题） | 若旧主题名不在内置列表中，输出提示并安全回退至 `github-dark`。 |

---

## 4. 文章、页面与静态资源四步迁移流程

### 第一步：迁移 Markdown 内容与静态资源

1. 将 Hexo `source/_posts/**/*.md` 下的全部文章复制至 **`src/content/posts/`**。
2. 将独立页面（如 `source/about/index.md`、`source/links/index.md`）复制为 **`src/content/pages/about.md`** 与 **`src/content/pages/links.md`**。
3. 将静态图片与附件（如原 `source/images/`）复制至 **`public/images/`**，确保站内 `/images/...` 路径可直接访问。

### 第二步：核对 Frontmatter 与历史 `.html` 永久链接

Aurora 的 `normalizeLegacyData()` 原生兼容绝大多数 Hexo / Aurora 2 Frontmatter 写法，无需手工逐篇改写：
- 单字符串或数组形态的 `tags`、`categories`、`keywords`、`cover`
- 字符串或对象形态的 `author`
- `sticky`（自动映射 `pinned`）、`abstracts`（自动映射 `excerpt`）、`comment`（自动映射 `comments`）、`uid`（自动映射 `legacyUid`）

如果旧站采用过按日期命名的 `.html` 永久链接（如 `/:year/:month/:day/:title.html`），只需在对应老文章的 Frontmatter 中补充 `legacyPermalinks`：

```yaml
legacyPermalinks:
  - /2023/08/15/raft-notes.html
```

构建时 Aurora 会自动完成两件事：
1. 在 `dist/2023/08/15/raft-notes.html` 生成带 `noindex` 与 `canonical` 的静态跳转页，无缝跳转到新规范路径 `/post/raft-notes/`。
2. 自动将 `/2023/08/15/raft-notes.html` 作为默认语言文章的 `commentPath` 传给 Waline / Twikoo（Valine 自动按旧规去除末尾斜杠），让老评论楼层原封不动显示在新页面下方！

### 第三步：替换旧文章中内联的 `<script>` 与裸 `<iframe>`

出于静态安全防注入原则，Aurora 3 的 `remarkAurora` 与 `rehypeSecurity` 会在编译期自动剥离 Markdown 正文中的 `<script>`、`<iframe>`、`<form>` 与 `<style>` 标签：
- 旧文章中的 Bilibili、YouTube 或 CodePen 嵌入代码，请直接替换为一行 `:::bilibili BV... :::`、`:::youtube ... :::` 或 `:::codepen ... :::`（参见 [Markdown 扩展语法](/cn/guide/markdown-syntax)）。
- 需要全局生效的自定义样式或脚本，请放入 `public/` 并在 `_config.yml` 中通过 `injects.head_css` 与 `injects.scripts` 引入。

### 第四步：审计 `route-manifest.json` 并执行本地验收

在本地运行完整检查与生产构建，并打开 `dist/route-manifest.json` 核查迁移后的路由与评论键清单：

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm build
pnpm preview
```

抽样检查代表性的老文章、`.html` 跳转链接、公式与代码渲染、`/cn/` 多语言路由、Pagefind 搜索（`Cmd/Ctrl + K`）以及评论区加载无误后，即可平滑切换线上域名。
