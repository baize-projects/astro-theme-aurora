# 开始使用

Aurora 3.0 是一款基于 Astro 5 构建的静态优先（Static-First）表达型博客主题。它在延续极光渐变视觉辨识度的同时，将内容集合（Content Collections）、分类与归档路由、KaTeX 数学公式、Shiki 双主题代码高亮、SVG OpenGraph 分享卡片以及 Pagefind 本地全文检索全部收敛至构建期完成；Vue 3 交互岛屿（Islands）仅在需要浏览器交互的位置按需水合。

## 环境要求

克隆仓库前，请确认本地开发环境与 CI 构建节点满足 `package.json` 声明的运行版本要求：

| 依赖项 | 版本要求 | 说明 |
| --- | --- | --- |
| **Node.js** | `>= 22.13.0` | 运行 Astro 5 静态编译管线、原生 `Intl.Segmenter` 分词与构建校验脚本 |
| **pnpm** | `>= 11.19.0` | 保持 `pnpm-lock.yaml` 依赖树精确锁定（推荐 `pnpm@11.19.0`） |
| **Git** | `>= 2.30` | 仓库克隆、分支管理以及文档最后更新时间读取 |

::: tip 包管理器建议
请始终使用 `pnpm install --frozen-lockfile` 安装依赖，确保 Astro、Shiki、KaTeX、Pagefind 以及本地评论运行时资源与经过验证的发行版本完全一致。
:::

## 五分钟快速上手

克隆仓库、安装依赖并启动本地开发服务器：

```bash
git clone https://github.com/yanpuzhen/astro-theme-aurora.git my-aurora-blog
cd my-aurora-blog
pnpm install --frozen-lockfile
pnpm dev
```

在浏览器打开 `http://localhost:4321`。执行 `pnpm dev` 期间，Astro 会实时监听 `_config.yml`、`src/content/posts/` 与 `src/content/pages/` 的变更，并自动挂载 KaTeX 字体、Pagefind 索引资源以及（启用 `site_meta.cdn: cn` 时的）同源本地评论脚本开发中间件。

## 目录结构速览

```text
astro-theme-aurora/
├── _config.yml                 # 站点主配置文件（构建期经由 Zod 严格校验）
├── .env.example                # 可选的部署平台 / CI 环境变量覆盖模板
├── astro.config.ts             # Astro、Remark/Rehype/KaTeX/Shiki 编译管线与 base 注入配置
├── public/                     # 原样发布的静态资源目录（头像、Logo、收款码、自定义 CSS/JS）
│   ├── assets/                 # 默认文章头图与 DeepSeek-chan 静态回退立绘
│   └── favicon.svg             # 默认站点 Logo 与浏览器图标
├── src/
│   ├── content.config.ts       # Astro 内容集合 Schema 与旧版字段规范化入口
│   ├── content/
│   │   ├── posts/              # 博客文章目录（.md，支持任意多级子目录）
│   │   └── pages/              # 独立页面目录（如 about.md、links.md、projects.md）
│   ├── components/             # 零客户端 JS 的 Astro 静态组件（文章卡片、热力图、页脚等）
│   ├── islands/                # 按需水合的 Vue 3 交互岛屿（搜索、Dia 看板娘、分享栏、灯箱）
│   ├── layouts/                # BaseLayout.astro（SEO 元数据、JSON-LD、平滑过渡与主题初始化）
│   └── lib/                    # Zod 配置模型、Markdown 扩展插件、多语言路由与工具库
└── docs-site/                  # VitePress 中英双语官方文档源码
```

## 首次配置三步走

### 1. 修改 `_config.yml` 站点基础信息

打开仓库根目录下的 `_config.yml`，更新博客标题、作者信息与正式部署域名：

```yaml
site:
  title: 我的极光博客
  subtitle: 系统架构、数学推导与日常随笔
  author: Alex Rivera
  description: 基于 Aurora 3 构建的静态多语言技术博客。
  avatar: /images/avatar.png # 对应本地文件 public/images/avatar.png
  logo: /favicon.svg
  language: zh-CN            # en | zh-CN | zh-TW（组件回退语言）
  multi_language: true       # 设为 false 可隐藏语言切换器并仅生成单语路由
  timezone: Asia/Shanghai    # 标准 IANA 时区，用于日期展示、归档年份与贡献热力图
  started_date: '2025-01-01' # 可选 YYYY-MM-DD，用于计算页脚站点运行天数
  url: https://blog.example.com
  base: /
```

### 2. 创建第一篇文章

在 `src/content/posts/hello-aurora.md` 新建一篇中文或英文文章（中文文章显式声明 `lang: zh-CN`，生成在 `/cn/post/...` 下；默认英文文章生成在 `/post/...` 下）：

````md
---
title: 你好，Aurora 3.0
date: '2026-12-13'
lang: zh-CN
slug: hello-aurora
description: 第一篇在编译期直出 KaTeX 公式与 Shiki 双主题高亮的博客文章。
tags: [Astro, Aurora]
categories: [工程实践]
toc: true
feature: true
---

欢迎来到 **Aurora 3.0**！像欧拉恒等式 $e^{i\pi} + 1 = 0$ 这样的数学公式与代码高亮均在构建期直接生成静态 HTML：

```ts title="src/greeting.ts" line-numbers {2}
export function greet(reader: string): string {
  return `欢迎登船，${reader}！` // [!code ++]
}
```
````

保存后访问 `http://localhost:4321/cn/post/hello-aurora/`，即可看到文章正文、侧栏联动目录、字数与阅读时长统计，以及自动生成的 SVG OpenGraph 分享卡片元数据。

### 3. 执行生产构建与本地预览

正式发布前，在本地完整跑通一次生产构建：

```bash
pnpm build
pnpm preview
```

`pnpm build` 会按顺序串联五个关键步骤：
1. **`astro check`**：对 TypeScript 类型、Astro 组件以及所有 Markdown Frontmatter 执行静态类型校验。
2. **`astro build`**：预渲染全站静态 HTML、多语言 RSS 订阅源（`/rss.xml`、`/cn/rss.xml`、`/tw/rss.xml`）、`/sitemap.xml`、`/robots.txt`、`/llms.txt`、`/llms-full.txt`、`/og/<slug>.svg` 分享卡片与 `/route-manifest.json`。
3. **`copy-prism-assets.mjs`**：将 KaTeX 样式表与字体复制至 `dist/_astro/katex/`（并在 `site_meta.cdn: cn` 模式下复制本地 Prism 语法高亮组件）。
4. **`pagefind --site dist`**：按文章语言分别构建本地静态全文检索分片索引（输出至 `dist/pagefind/`），无需任何第三方搜索服务凭据。
5. **`copy-comment-assets.mjs` 与 `verify-distribution-inventory.mjs`**：在 CN 模式下打包同源评论客户端资源，并在 `dist/THIRD_PARTY_NOTICES.txt` 与 `dist/_licenses/` 生成经过完整性核验的第三方开源许可证清单。

::: warning 开发环境下的搜索索引提示
Pagefind 搜索索引基于 `dist/` 中的构建产物生成。新增或修改文章后，请运行一次 `pnpm build`，以便搜索弹窗（`Cmd/Ctrl + K` 或 `/search/` 页面）检索到最新内容。
:::

## 常用脚本命令

| 命令 | 用途说明 |
| --- | --- |
| `pnpm dev` | 启动 Astro 本地热更新开发服务器 |
| `pnpm check` | 运行 `astro check` 检查类型与内容集合 Schema |
| `pnpm build` | 执行完整生产构建、Pagefind 索引生成与第三方许可证校验 |
| `pnpm preview` | 在本地启动静态服务器预览 `dist/` 构建产物 |
| `pnpm test` | 执行生产构建并运行静态产物断言、RC 回归测试与预检套件 |
| `pnpm docs:dev` | 启动 `docs-site/` 本地 VitePress 文档预览服务 |
| `pnpm docs:build` | 构建中英双语官方文档静态产物 |

## 接下来阅读

- 阅读[配置指南](/cn/guide/configuration)，了解配置优先级、推荐起始配置以及 `en` / `cn` 静态资源交付策略。
- 查看[撰写文章与页面](/cn/guide/writing-content)与 [Markdown 扩展语法](/cn/guide/markdown-syntax)，掌握多标签代码组、Diff/聚焦批注、提示容器、KaTeX 公式、Mermaid 图表与富媒体嵌入。
- 浏览[现代特性与内容页面](/cn/guide/features)，配置 DeepSeek-chan（`dia`）看板娘、Zen 专注阅读模式、文章分享栏、说说动态（`moments`）、友链墙（`links`）与多作者主页。
- 准备上线时，参考[部署概览](/cn/deploy/)发布至 Vercel、Cloudflare Pages 或 GitHub Pages。
