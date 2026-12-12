# Markdown 与 Shiki 配置（`shiki`）

在 Aurora 3.0 中，CommonMark、GitHub 扩展语法（`remark-gfm`）、KaTeX 数学公式（`remark-math` + `rehype-katex`）、Aurora 自定义容器（`:::tip`、`:::warning`、`:::danger`、`:::details`、`:::code-group`）、富媒体按需卡片（`:::youtube`、`:::bilibili`、`:::codepen`）、GitHub 五色警告框以及构建期静态 Mermaid SVG 渲染器（`mermaid-lite`）均属于**始终开启的编译期原生能力**，不设会导致正文排版失效的伪开关。

`_config.yml` 中共有两处配置用于个性化代码块的高亮配色与折叠阈值：
1. **`shiki.theme`**：指定暗色模式下的编译期 Shiki 代码高亮配色主题。
2. **`article.code.collapse_lines`**：指定超长代码块自动折叠的默认行数阈值（详见[文章与阅读体验](/cn/configs/post)）。

---

## Shiki 代码高亮主题配置（`shiki`）

```yaml
shiki:
  theme: github-dark
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `shiki.theme` | `ShikiTheme`（下方 8 选 1） | `'github-dark'` | 控制 `astro.config.ts` 中暗色主题下的代码配色方案（亮色主题固定配对高可读性的 `'github-light'`）。 |

### 内置支持的全部 8 款 `shiki.theme` 主题

Aurora 基于 Shiki 双主题 CSS 变量（`--shiki-dark`、`--shiki-dark-bg`）在编译期一次性输出亮/暗两套着色令牌，运行时零 JS 计算开销切换：

| `shiki.theme` 取值 | 配色风格特点 |
| --- | --- |
| `github-dark` *（默认）* | 清晰高对比度的 GitHub 官方暗色配色 |
| `one-dark-pro` | 经典柔和的 Atom One Dark 暖调暗色方案 |
| `catppuccin-mocha` | 温润护眼的 Catppuccin Mocha 莫兰迪暗色系 |
| `vitesse-dark` | 清爽青绿基调的 Vitesse 极简暗色主题 |
| `dracula` | 鲜明紫粉青配色的 Dracula 经典主题 |
| `nord` | 冷峻极地蓝灰基调的 Nord 配色 |
| `monokai` | 高饱和度经典的 Monokai 暗色主题 |
| `github-light` | 在暗色页面下依然保持亮色代码编辑器外观 |

::: tip Aurora 2.x 旧主题名自动回退保护
若从 Aurora 2.x 迁移的 `_config.yml` 中填写了不在上述 8 款内置列表中的旧主题名，`normalizeLegacyConfig()` 会输出一条友好的构建提示并自动安全回退至 `github-dark`，不会中断迁移构建。
:::

---

## 编译期 Markdown 管线能力与安全边界速查

完整的 Markdown 写作语法示例请参阅 [Markdown 扩展语法](/cn/guide/markdown-syntax)。下表列出编译管线各阶段对应的源码模块与工程边界：

| 管线阶段 | 对应源码模块 | 核心能力与安全承诺 |
| --- | --- | --- |
| **GFM 与脚注浮窗** | `remark-gfm` + `footnote-popovers.ts` | 数据表格、删除线、自动链接、只读任务复选框（`- [x]`）以及悬停/键盘聚焦无障碍脚注预览浮窗。 |
| **自定义容器与警告框** | `src/lib/remark-aurora/` | `:::tip`、`:::warning`、`:::danger`、`:::details`、`:::code-group`、`:::youtube`、`:::bilibili`、`:::codepen` 与 `> [!NOTE\|TIP\|IMPORTANT\|WARNING\|CAUTION]`，支持多层嵌套与表格/列表尾围栏自动剥离。 |
| **构建期数学公式** | `remark-math` + `rehype-katex` | 编译期将 `$...$` 与 `$$...$$` 转为静态 HTML + MathML；**仅在 `hasMath === true` 的页面**按需引入本地同源 `/_astro/katex/katex.min.css`。 |
| **双层 Mermaid 渲染** | `src/lib/mermaid-lite/` + `MermaidIsland.vue` | `flowchart`/`graph`（`LR`、`RL`、`TD`、`TB`）与 `sequenceDiagram` 在构建期直出零依赖内联 `<svg>`（离线、无 JS 与 `cn` 模式全可用）；其他复杂图种仅在 `site_meta.cdn: en` 下按需异步加载 Mermaid v11。 |
| **Shiki 代码增强转换器** | `src/lib/shiki-aurora.ts` + `rehype-code-meta.ts` | 解析 `title`/`filename`/`file`、`line-numbers`/`lineNumbers`/`ln`、`{1,3-5}` 高亮行、`collapse`/`collapse=N`、`expand`，并在高亮前干净剥离行尾 `[!code ++/--/focus/warning/error]` 指令注释。 |
| **Base 子路径重写** | `remarkAurora` + `rehype-base-path.ts` | 自动为 Markdown 链接/图片及原生 HTML 的 `href`、`src`、`poster`、`srcset`、`imagesrcset` 补齐 `site.base` 前缀。 |
| **HTML 纵深安全清洗** | `src/lib/rehype-security.ts` | 编译期剔除 `<script>`、`<iframe>`、`<form>`、`<style>`、`<object>`、`<embed>`、`<foreignObject>`、所有 `on*` 事件属性、`srcdoc` 以及 `javascript:` / `data:` 危险协议；在 `site_meta.cdn: cn` 下同步剔除跨源自动加载媒体属性。 |
