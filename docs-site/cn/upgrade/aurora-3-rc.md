# Aurora 3 架构设计、许可证审计与验收体系

本页概述 Aurora 3.0（`3.0.0` → `3.0.1`）的静态优先工程架构、第三方运行时资源许可证自动审计流水线以及发版前全链路验证命令。各版本的逐条变更记录请参阅仓库根目录下的 `CHANGELOG.md`。

---

## 1. 静态优先 Astro + 聚焦型 Vue 3 岛屿架构

Aurora 3.0 围绕三条核心工程不变量构建：

1. **零客户端 JS 正文完整可读**：所有文章、独立页面、分类标签聚合、年份时间轴、52 周写作贡献热力图、KaTeX 数学公式、Shiki 双主题代码高亮以及常见 Mermaid 流程图/时序图均在 `astro build` 编译期直接生成完整 HTML 与内联 SVG。即使访客浏览器完全禁用 JavaScript，正文、公式、代码与移动端折叠导航（`<details class="no-js-mobile-nav">`）依然 100% 可读可用。
2. **按交互优先级分级水合（`src/islands/*.vue`）**：Vue 3 仅用于真正需要浏览器状态管理的聚焦组件：
   - `client:load`（首屏即时响应）：`ThemeIsland`（明暗切换）、`SearchIsland`（`Cmd/Ctrl + K` 搜索唤起）、`MobileMenuIsland`、`CodeCopyIsland`（代码复制、多标签切换、折叠展开与脚注浮窗）以及存在媒体时的 `LightboxIsland`。
   - `client:idle`（主线程空闲加载）：`DiaIsland`（跨页常驻看板娘）、`AnalyticsIsland`（跨页常驻统计）、`ZenModeIsland`（`Alt + Z` 专注模式）、`ScrollProgressIsland`、`TocIsland`、`ArticleShareBarIsland`、`OutdatedNoticeIsland`、`FriendLinksActionsIsland`、`CopyProtectionIsland`、`MermaidIsland` 与 `RichEmbedIsland`。
   - `client:visible`（滚动进入视口才水合）：`CommentIsland` 与 `RecentCommentsIsland`（未滚动到评论区时零评论脚本开销）。
3. **官方 Demo 演示数据硬隔离**：官方在线预览站使用的虚拟身份（`Aurora Demo`）、虚拟最新评论（`Mira Chen` 等）、演示动态、演示友链与页脚数字严格隔离在 `ASTRO_DEMO_BUILD === 'true'` 与 `demo: true` 条件门控之后，普通用户构建绝不会混入任何演示样本数据。

---

## 2. 第三方运行时资源许可证与再分发自动审计

每次执行 `pnpm build` 时，构建管线都会依次运行 `scripts/copy-comment-assets.mjs` 与 `scripts/verify-distribution-inventory.mjs --require-complete`：

- 自动在构建产物中输出 **`dist/THIRD_PARTY_NOTICES.txt`** 并在 **`dist/_licenses/`** 下原样归档所有随站部署运行时资源的上游许可证文本——完整覆盖 KaTeX（`0.18.7`）、Pagefind（`1.5.2` 及其内置的 `mark.js`、Svelte 运行时辅助代码）、PrismJS、Waline（`@waline/client@3.15.2`）、Twikoo（`2.0.8`、DOMPurify、Cap WASM 与 `hashwx` LGPL-3.0 配套源码及声明）以及 Valine（`1.5.3` + `leancloud-storage@3.15.0`）。
- 自动比对源码映射指纹与许可证文件完整性，确保包括 `site_meta.cdn: cn` 本地化打包在内的所有静态产物具备清晰透明、可溯源的开源合规清单。

---

## 3. 全链路构建与自动化验收门禁

对主题进行二次开发或提交 Pull Request 前，可在本地（Node.js `>= 22.13.0`、`pnpm >= 11.19.0`）运行完整的自动化回归套件：

```bash
# 1. 静态类型检查、生产构建及产物/预检/CDN同源/许可证完整性断言
pnpm check
pnpm build
pnpm test

# 2. 双语 VitePress 文档构建、页面对等性、内部死链与 README 契约核验
pnpm docs:build
pnpm test:docs
pnpm test:readme

# 3. 组合构建并校验 GitHub Pages 产物（文档站 /astro-theme-aurora/ + 预览站 /astro-theme-aurora/demo/）
pnpm pages:build
pnpm test:pages
pnpm test:browser:pages

# 4. 运行 Playwright 真实浏览器端到端套件（RC 回归、EN/CN 资源同源拦截、giscus 与子路径预检）
pnpm test:browser
pnpm test:browser:cdn:en
pnpm test:browser:cdn:cn
```
