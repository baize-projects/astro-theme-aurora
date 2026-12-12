---
layout: home

hero:
  name: Aurora 3.0
  text: 使用文档
  tagline: 基于 Astro 5 构建的静态优先极光博客主题——编译期直出 KaTeX 与 Shiki、DeepSeek-chan Live2D 伴读、多语言 Pagefind 全文检索与 CN 零外连同源合规。
  image:
    src: /favicon.svg
    alt: Aurora 3.0
  actions:
    - theme: brand
      text: 开始使用
      link: /cn/guide/getting-started
    - theme: alt
      text: 在线预览
      link: https://yanpuzhen.github.io/astro-theme-aurora/demo/
    - theme: alt
      text: 配置参考
      link: /cn/configs/general

features:
  - icon: ⚡
    title: Astro 5 纯静态编译管线
    details: 文章、多级分类、52 周贡献热力图、多语言 RSS、Sitemap、1200×630 SVG 分享卡片与 llms.txt 全部在构建期直出，禁用 JS 亦可完整阅读。
  - icon: ✍️
    title: 全景技术写作 Markdown
    details: 内置 Shiki 亮暗双主题、[!code ++/--/focus] 行级批注、:::code-group 多标签组、超长代码智能折叠、KaTeX 公式、静态 Mermaid SVG、五色警告框、脚注浮窗与图片灯箱。
  - icon: 🐟
    title: DeepSeek-chan 伴读与沉浸分享
    details: 支持大肥鱼 Live2D 看板娘（或经典极光球）与感知正文的流式 AI 问答、Zen 专注模式（Alt+Z）、一键复制 Markdown、AI 总结提示词及纯本地矢量二维码。
  - icon: 🔎
    title: 三语路由与 Pagefind 检索
    details: 原生支持英文（/）、简中（/cn/）与繁中（/tw/）静态路由及 translationKey 精准译文互跳，搭配按语种隔离的本地 WASM 全文搜索。
  - icon: 💬
    title: 评论生态与丰富内容页
    details: 一等集成 giscus、Waline、Twikoo（并兼容旧版 Valine），内置动态说说（Moments）、友链头像墙与随机访问、多作者专栏及多渠道赞赏弹窗。
  - icon: 🛡️
    title: 子路径部署与 CN 零外连合规
    details: '原生支持 site.base 子目录挂载、历史 .html/.htm 永久链接无缝重定向，以及 site_meta.cdn: cn 严格同源本地化资源打包。'
---

## 架构概览与快速导航

Aurora 3.0 延续了 TriDiamond / Benny Guo 创立的极光渐变设计语言，使用强类型 Astro Content Collections、确定性静态路由与按需水合的 Vue 3 交互岛屿彻底取代了旧版 Hexo + Vue SPA 运行时。

| 使用场景 | 核心文档入口 |
| --- | --- |
| **五分钟快速建站** | [开始使用](/cn/guide/getting-started) · [配置指南](/cn/guide/configuration) · [完整 `_config.yml` 字段清单](/cn/configs/general) |
| **写作与扩展语法** | [撰写文章与页面](/cn/guide/writing-content) · [Markdown 扩展语法](/cn/guide/markdown-syntax) · [Frontmatter 字段参考](/cn/reference/frontmatter) |
| **现代交互与多语言** | [现代特性与内容页面](/cn/guide/features) · [Dia 与 DeepSeek-chan](/cn/configs/dia) · [国际化与多语言](/cn/guide/internationalization) |
| **部署上线与同源合规** | [部署概览](/cn/deploy/) · [Vercel](/cn/deploy/vercel) · [Cloudflare Pages](/cn/deploy/cloudflare-pages) · [GitHub Pages](/cn/deploy/github-pages) · [域名、Base 路径与 CN 模式](/cn/deploy/domains-and-base) |
| **评论接入与旧站迁移** | [选择评论系统](/cn/comments/) · [giscus](/cn/comments/giscus) · [Waline](/cn/comments/waline) · [Twikoo](/cn/comments/twikoo) · [从 Aurora 2.x 迁移](/cn/upgrade/from-aurora-2) · [Gitalk 迁移](/cn/comments/gitalk-migration) |

你也可以切换至 [English Documentation](/) 或直接体验 [在线预览 Demo](https://yanpuzhen.github.io/astro-theme-aurora/demo/)。
