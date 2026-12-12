<div align="center">
  <a href="https://yanpuzhen.github.io/astro-theme-aurora/cn/" target="_blank" rel="noopener noreferrer">
    <img width="120" alt="Aurora 3.0 logo" src="./public/favicon.svg">
  </a>
  <br/>
  <h1>🏳️‍🌈 <b>Aurora 3.0</b> 🏳️‍🌈</h1>
  <strong>基于 Astro 5 与 Vue 3 交互岛屿构建的静态优先极光博客主题</strong>
</div>

<br/>

<p align="center">
  <a href="https://github.com/yanpuzhen/astro-theme-aurora"><img alt="GitHub stars" src="https://img.shields.io/github/stars/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/network/members"><img alt="GitHub forks" src="https://img.shields.io/github/forks/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/issues"><img alt="GitHub issues" src="https://img.shields.io/github/issues/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/releases"><img alt="GitHub release" src="https://img.shields.io/github/v/release/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/yanpuzhen/astro-theme-aurora/main"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/github/license/yanpuzhen/astro-theme-aurora"></a>
  <a href="https://github.com/yanpuzhen/astro-theme-aurora/actions/workflows/rc.yml"><img alt="CI" src="https://github.com/yanpuzhen/astro-theme-aurora/actions/workflows/rc.yml/badge.svg"></a>
</p>

<div align="center">

**[English](./README.md)** | **简体中文**

**[在线预览](https://yanpuzhen.github.io/astro-theme-aurora/demo/)** |
**[中文文档](https://yanpuzhen.github.io/astro-theme-aurora/cn/)** |
**[English Docs](https://yanpuzhen.github.io/astro-theme-aurora/)** |
**[更新日志](./CHANGELOG.md)**

</div>

---

Aurora 3.0 是一款面向深度技术写作与个人表达的静态优先（Static-First）Astro 5 博客主题。它在延续极光渐变视觉辨识度的同时，将内容集合（Content Collections）、多级分类与归档、KaTeX 数学公式、Shiki 双主题代码高亮、矢量 OpenGraph 分享卡片以及 Pagefind 本地全文检索全部收敛至构建期完成；Vue 3 交互岛屿（Islands）仅在需要浏览器交互的位置按需水合。

![首页预览](./previews/home-page.png)

![文章列表区](./previews/article-section.png)

![文章详情页](./previews/article-detail.png)

![移动端自适应](./previews/mobile.png)

## ✨ 核心特性

- **Astro 5 纯静态预渲染**：文章、独立页面、多级分类、标签云、时间轴归档、52 周写作贡献热力图与多作者专栏全部在构建期直出 HTML，即使浏览器禁用 JavaScript 亦可完整阅读。
- **全景技术写作 Markdown 编译管线**：
  - **Shiki 亮暗双主题代码块**：内置 8 款暗色代码主题（搭配 `github-light`），支持 `title="..."` 文件名顶栏、`line-numbers` 行号、`{1,4-6}` 高亮行、`[!code ++/--/focus/warning/error]` 行级批注、超长代码自动折叠（`collapse_lines`）以及 `:::code-group` 多标签切换面板。
  - **构建期 KaTeX 与双层 Mermaid 图表**：LaTeX 行内/块级公式编译期直出（按需加载本地同源样式）；常用 `flowchart` 与 `sequenceDiagram` 构建期零依赖直出主题自适应 `<svg>`（其他复杂图种在 `en` 模式下按需升级加载 Mermaid v11）。
  - **自定义容器、五色警告框与富媒体**：支持 `:::tip` / `warning` / `danger` / `details`、GitHub 五色警告框（`> [!NOTE]` … `> [!CAUTION]`）、点击按需加载的隐私友好型 `:::youtube` / `:::bilibili` / `:::codepen` 嵌入卡片、脚注悬停浮窗预览、`.media-gallery` 双栏画廊与 SVG/图片缩放灯箱。
- **DeepSeek-chan 伴读（`dia`）与沉浸阅读分享**：
  - **Live2D 看板娘与流式 AI 伴读抽屉**：支持 `mascot: whale`（DeepSeek-chan「大肥鱼」Cubism 4 Live2D 舞台、9 款表情切换、白米饭投喂计数、提取当前文章正文的 OpenAI 兼容 SSE 流式问答与深度思考折叠框）及 `mascot: classic`（经典 Aurora 极光悬浮球）。
  - **Zen 专注模式与开发者分享栏**：支持一键宽屏专注阅读（`Alt + Z`）、**复制纯净 Markdown**、**AI 总结**提示词复制与直达跳转（ChatGPT / Claude / Perplexity）、零依赖纯本地矢量二维码、`series` 系列连载导航、文章时效提醒、相关文章推荐、复制版权尾注与多渠道赞赏弹窗（`sponsor`）。
- **三语国际化与本地 WASM 全文搜索**：原生支持英文（`/`）、简体中文（`/cn/`）与繁体中文（`/tw/`）路由，支持 `translationKey` 译文精准互跳、`hreflang` 标签生成，以及按语种隔离的 **Pagefind** 本地搜索（`Cmd/Ctrl + K` 与 `/search/`）。
- **SEO、多语言 RSS、自动 SVG OG 卡片与 `llms.txt`**：构建期自动输出各语种 `/rss.xml`、`/sitemap.xml`、`/robots.txt`、`1200×630` `/og/<slug>.svg` 极光分享卡片，以及符合 AI 检索引用规范的 `/llms.txt` 与 `/llms-full.txt`。
- **评论生态、子路径部署与 `site_meta.cdn: cn` 零外连合规**：
  - 一等集成 **giscus**、**Waline** 与 **Twikoo**（同时兼容旧版 **Valine**，Waline/Twikoo 支持侧栏最新评论与阅读量统计）。
  - 完整支持 `site.base` 子目录挂载、历史 `.html` / `.htm` / `index.htm` 永久链接静态重定向，以及 **`site_meta.cdn: cn` 严格同源零外连模式**（将 Waline、Twikoo、Prism、Unicode OwO 与 Cap WASM 验证码全量随 `dist/` 本地化托管）。

## 🚀 快速上手

环境要求：**Node.js `>= 22.13.0`** 与 **pnpm `>= 11.19.0`**：

```sh
git clone https://github.com/yanpuzhen/astro-theme-aurora.git my-aurora-blog
cd my-aurora-blog
pnpm install --frozen-lockfile
${EDITOR:-vi} _config.yml
pnpm dev
```

执行生产构建（可通过 `_config.yml` 或构建期环境变量指定部署域名与子路径）：

```sh
ASTRO_SITE=https://yanpuzhen.github.io \
ASTRO_BASE=/astro-theme-aurora/ \
pnpm build
```

> **安全边界提示**：`_config.yml` 与 `PUBLIC_*` 变量属于静态站点公开构建输入，切勿在其中存放数据库密码、服务端管理密钥或 OAuth `Client Secret`。旧版 Gitalk 浏览器运行时已移除，GitHub 评论请迁移至 giscus。

## 📚 官方文档导航

完整配置说明、全部字段类型表与迁移手册请参阅官方文档站：

- **入门与配置**：[开始使用](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/getting-started) · [配置指南](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/configuration) · [完整 `_config.yml` 配置参考](https://yanpuzhen.github.io/astro-theme-aurora/cn/configs/general)
- **写作与现代特性**：[撰写文章与页面](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/writing-content) · [Markdown 扩展语法](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/markdown-syntax) · [现代特性与内容页面](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/features) · [Dia 与 DeepSeek-chan](https://yanpuzhen.github.io/astro-theme-aurora/cn/configs/dia) · [国际化与多语言](https://yanpuzhen.github.io/astro-theme-aurora/cn/guide/internationalization)
- **部署与同源合规**：[部署概览](https://yanpuzhen.github.io/astro-theme-aurora/cn/deploy/) · [域名、Base 子路径与 CN 模式](https://yanpuzhen.github.io/astro-theme-aurora/cn/deploy/domains-and-base)
- **评论、参考与升级**：[评论系统选型](https://yanpuzhen.github.io/astro-theme-aurora/cn/comments/) · [Frontmatter 字段参考](https://yanpuzhen.github.io/astro-theme-aurora/cn/reference/frontmatter) · [环境变量](https://yanpuzhen.github.io/astro-theme-aurora/cn/reference/environment) · [SEO、Feed、OG 与 LLMs.txt](https://yanpuzhen.github.io/astro-theme-aurora/cn/reference/seo-feeds) · [故障排查](https://yanpuzhen.github.io/astro-theme-aurora/cn/reference/troubleshooting) · [从 Aurora 2.x 迁移](https://yanpuzhen.github.io/astro-theme-aurora/cn/upgrade/from-aurora-2)

## 🏛 架构边界说明

Aurora 3.0 不再运行旧版 Vue SPA 外壳、Vue Router、`/api/articles/*.json` 运行时接口或 Hexo 插件钩子。Markdown 中混入的可执行标签（`<script>`、`<iframe>`、`<form>`、`<style>`）会在构建期由 `rehypeSecurity` 自动安全剥离。官方 `/demo/` 预览站的个人信息、评论、友链、动态与统计计数均由 `ASTRO_DEMO_BUILD=true` 严格隔离，常规用户构建仅展示真实配置数据。

## 🛠 主题开发与全套验收命令

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm docs:dev

# 提交前完整质量与浏览器验收套件
pnpm check
pnpm build
pnpm test
pnpm docs:build && pnpm test:docs && pnpm test:readme
pnpm pages:build && pnpm test:pages && pnpm test:browser:pages
pnpm run test:browser
```

日常开发集成在 `dev` 分支，`main` 为稳定发布分支。提交反馈前请先检索 [现有 Issues](https://github.com/yanpuzhen/astro-theme-aurora/issues)，或新建 [Issue](https://github.com/yanpuzhen/astro-theme-aurora/issues/new) 报告问题。

## 🙏 致谢与开源许可

Aurora 3.0 保留对 TriDiamond / Benny Guo 创立的原版 [Aurora 项目](https://github.com/auroral-ui/hexo-theme-aurora) 与 [原版文档](https://github.com/auroral-ui/hexo-theme-aurora-docs) 的署名致谢（沿用视觉设计部分保留相应 MIT 许可声明），同时感谢 [DeepSeek-chan](https://github.com/YJackie-Li/DeepSeek-chan) 提供默认的「大肥鱼」Live2D 模型作品。本仓库当前代码基于 [GPL-2.0-only](./LICENSE) 许可证发布。
