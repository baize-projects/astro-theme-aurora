# Markdown 扩展语法

Aurora 3.0 在 `astro.config.ts` 中内置了一条完整的编译期 Markdown 处理管线，无需在浏览器端加载任何 Markdown 解析器：

```text
Markdown 源文件
  → remark-gfm（数据表格、任务清单、删除线、脚注、自动链接）
  → remark-math（提取 $...$ 与 $$...$$ 数学表达式节点）
  → remarkAurora（:::自定义容器、:::code-group、富媒体卡片、GitHub 警告框、构建期静态 Mermaid SVG、base 路径重写）
  → rehype-raw + rehypeSecurity（保留安全语义化 HTML，拦截 XSS 脚本并在 CN 模式下执行同源资源清洗）
  → rehype-katex（编译期生成无障碍 HTML + MathML 数学排版）
  → rehypeBasePath + rehypeCodeMeta + Shiki（亮/暗双主题语法高亮与行级指令提取）
```

以下全部语法在博客文章（`src/content/posts/`）与独立页面（`src/content/pages/`）中均默认可用，没有任何虚设开关。

---

## 标题、行内排版与 GFM 基础能力

- **多级标题（`# H1` 至 `###### H6`）**：内置极光视觉点缀（`H1` 底部短渐变横线、`H3` 左侧极光胶囊竖条），悬停时显示章节锚点复制按钮；当 Frontmatter 开启 `toc: true` 时，自动收录 `H1`–`H4` 生成正文内联目录与右侧栏滚动高亮目录。
- **安全的语义化行内 HTML**：支持快捷键 `<kbd>⌘</kbd> + <kbd>K</kbd>`、高亮标记 `<mark>重点结论</mark>`、术语缩写悬停提示 `<abbr title="静态站点生成">SSG</abbr>` 以及化学式/幂次上下标（`H<sub>2</sub>O`、`2<sup>16</sup>`）。
- **GFM 数据表格、多级嵌套引用与任务清单**：完整支持列对齐表格（`:---`、`:---:`、`---:`）、多级嵌套引用块（可混排代码与公式）以及只读任务复选框：

````md
- [x] 编译期完成 Markdown 与 KaTeX 公式静态渲染
- [x] 生成按语言隔离的 Pagefind 本地搜索分片
- [ ] 撰写下一篇系统架构长文

| 编译阶段 | 驱动引擎 | 客户端 JS 开销 |
| :--- | :---: | ---: |
| 数学公式排版 | `rehype-katex` | `0 KB` |
| 双主题代码高亮 | `Shiki` | `0 KB` |
````

---

## 代码块与 Shiki 双主题高亮增强

Aurora 采用 Shiki CSS 变量双主题渲染（亮色模式固定搭配 `github-light`，暗色模式使用 `_config.yml` 配置的 `shiki.theme`，默认 `github-dark`），内置 macOS 窗口圆点顶栏、语言徽章与一键复制按钮。

### 代码围栏元信息（标题、行号、高亮行与折叠控制）

在代码块起始围栏语言标识后，可自由组合以下元信息标记：

| 标记写法 | 等价别名 | 渲染效果 |
| --- | --- | --- |
| `title="src/app.ts"` | `filename="..."`、`file="..."` | 在代码窗口顶栏居中/左侧显示文件名或标题（不含空格时可省略引号）。 |
| `line-numbers` | `lineNumbers`、`ln` | 开启左侧行号列（`data-line-numbers`）。 |
| `{2,5-7}` | — | 高亮指定的单行或连续行区间（从第 1 行起算）。 |
| `collapse` / `collapse=16` | — | 强制按全局阈值或指定的第 `16` 行高度折叠该代码块。 |
| `expand` | — | 强制完全展开该代码块，不受 `article.code.collapse_lines` 自动折叠阈值限制。 |

````md
```ts title="src/utils/stats.ts" line-numbers {2,6-7}
export interface SampleStats {
  mean: number
  variance: number
}

export function computeMean(values: readonly number[]): number {
  return values.reduce((acc, cur) => acc + cur, 0) / Math.max(1, values.length)
}
```
````

### 行级 Diff 增删、聚焦虚化与告警批注（`[!code ...]`）

在任意代码行末尾的注释中（支持 `// ...`、`# ...`、`-- ...`、`/* ... */` 与 `<!-- ... -->`）写入 `[!code ...]` 指令，`shikiAuroraTransformer` 会在语法高亮前自动剥离指令注释文本，**既不会残留在页面上，也不会污染读者复制的代码内容**：

| 行尾指令 | 注入样式类 | 视觉效果 |
| --- | --- | --- |
| `[!code ++]` | `diff-add` | 绿色新增行高亮（Diff 新增） |
| `[!code --]` | `diff-remove` | 红色删除行高亮（Diff 移除） |
| `[!code focus]` | `focused-line` | 聚焦当前行并虚化其余非聚焦行；鼠标悬停至代码块时自动恢复清晰上下文 |
| `[!code warning]` | `warning-line` | 琥珀色警告行高亮 |
| `[!code error]` | `error-line` | 玫瑰红错误行高亮 |

同一行支持叠加多个指令（例如同时标记新增与聚焦）：

````md
```ts title="src/lib/katex-loader.ts" line-numbers
export function resolveMathStylesheet(hasMath: boolean): string | null {
  return '/_astro/katex/katex.min.css' // [!code --]
  if (!hasMath) return null // [!code ++] [!code focus]
  return '/_astro/katex/katex.min.css' // [!code ++] [!code focus]
}
```
````

### 超长代码块智能折叠

默认情况下，超过 **28 行**（由 `_config.yml` 中的 `article.code.collapse_lines: 28` 控制）的代码块会自动平滑收起，并在底部呈现渐变遮罩与**展开 / 收起代码**胶囊按钮：

- 将 `_config.yml` 中的 `article.code.collapse_lines` 设为 `0` 可全局关闭超长代码自动折叠。
- 在单个代码围栏上添加 `expand`（如 ` ```ts expand `）可令该长代码块默认完整展开；添加 `collapse=12` 则可令特定短代码块在第 12 行处提前折叠。

### 多标签代码组切换（`:::code-group`）

使用 `:::code-group` ... `:::` 包裹多个代码块，即可生成符合无障碍规范（`role="tablist"`）的多标签切换面板。标签页名称优先读取各代码块的 `title` / `filename` / `file`，未指定时自动回退为大写语言名（如 `BASH`、`TS`、`PYTHON`）：

````md
:::code-group
```bash title="pnpm"
pnpm install --frozen-lockfile
pnpm dev
```

```bash title="npm"
npm ci
npm run dev
```

```python title="Python"
def greet(name: str) -> str:
    return f"你好，{name}！"
```
:::
````

---

## 自定义容器与 GitHub 五色提示框

### Aurora 经典三色容器与折叠面板（`:::tip` / `warning` / `danger` / `details`）

Aurora 支持经典三冒号块级容器，标题支持行内 Markdown 语法，且容器之间支持任意层级嵌套：

````md
:::tip 最佳实践建议
使用 `pnpm build` 校验静态构建产物，支持在容器内直接混排公式 $\eta = \frac{P_{\text{out}}}{P_{\text{in}}}$。
:::

:::warning 迁移兼容提示
子路径部署前请确认 `site.base` 以 `/` 开头且以 `/` 结尾。
:::

:::danger 安全边界警示
切勿在 `_config.yml` 或 `PUBLIC_*` 环境变量中填写任何服务端私密密钥。
:::

:::details 点击展开实现细节（:::details）
`:::details` 基于原生 HTML `<details>` 与 `<summary>` 渲染，即使访客禁用浏览器 JavaScript 也可流畅展开与收起：
- 支持嵌套列表、代码片段与数学公式。
:::
````

直接使用标准 HTML `<details><summary>...</summary>...</details>` 编写的折叠块同样享有统一的圆角边框与主题配色。

### GitHub 风格五色警告框（GFM Alerts）

标准 GitHub 引用块警告语法会被自动转换为五色语义提示框，支持在首行 `[!KIND]` 后附加自定义标题：

````md
> [!NOTE]
> **说明（Note）**：用于补充背景上下文与实现原理说明。

> [!TIP] 自定义技巧标题
> 支持在 `[!TIP]` 后直接书写自定义标题文本。

> [!IMPORTANT]
> **重要（Important）**：正式上线前必须核对的关键前置条件。

> [!WARNING]
> **警告（Warning）**：提示潜在破坏性变更或易错配置项。

> [!CAUTION]
> **危险（Caution）**：提示可能导致数据丢失或凭据暴露的高风险操作。
````

---

## 数学公式与科学排版（KaTeX）

通过 `remark-math` 与 `rehype-katex`，行内公式（`$...$`）与块级公式（`$$...$$`）在构建期直接编译为无障碍 HTML + 隐藏 MathML，无需任何客户端 JS 即可秒开渲染：

````md
行内欧拉恒等式 $e^{i\pi} + 1 = 0$ 与快速排序期望时间复杂度 $\mathcal{O}(n \log n)$。

$$
\begin{aligned}
\nabla \cdot \mathbf{E} &= \frac{\rho}{\varepsilon_0} \\
\nabla \times \mathbf{B} &= \mu_0 \left(\mathbf{J} + \varepsilon_0 \frac{\partial \mathbf{E}}{\partial t}\right)
\end{aligned}
$$
````

- **样式表按需同源加载**：`remarkAurora` 会在编译期自动检测页面是否包含数学公式节点（`hasMath`），**仅在包含公式的页面**按需引入随站点构建的本地 `/_astro/katex/katex.min.css` 与字体文件，绝不向普通文章注入冗余样式，也绝不连接第三方公共 CDN。
- **字面量美元符号转义**：正文中书写金额时请转义为 `\$100` 或包裹在行内反引号 `` `$100` `` 中，避免同一段落内出现两个未转义的 `$` 触发公式解析。

---

## Mermaid 流程图与时序图

在标准 ` ```mermaid ` 代码围栏中直接编写架构图与交互时序图：

````md
```mermaid
flowchart LR
  MD["Markdown + LaTeX"] --> AST["Remark / Rehype"]
  AST --> HTML["静态 HTML + 内联 SVG"]
  HTML --> SEARCH["Pagefind 本地索引"]
```

```mermaid
sequenceDiagram
  participant Browser as 读者浏览器
  participant Host as 静态托管服务
  Browser->>Host: 请求文章路由（零 JS 即可阅读全文与图表）
  Host-->>Browser: 返回预渲染 HTML + 主题自适应 SVG
```
````

Aurora 为 Mermaid 设计了**编译期直出 + 客户端按需增强**的双层架构：

1. **零依赖编译期静态 SVG 直出（`mermaid-lite`）**：博客最常用的 `flowchart` / `graph`（`LR`、`RL`、`TD`、`TB` 方向）与 `sequenceDiagram` 时序图会在 `astro build` 阶段直接生成基于 Aurora CSS 主题变量的内联矢量 `<svg>`。生成的图表自动跟随亮/暗主题切换、支持点击进入灯箱放大查看，并且在禁用 JavaScript、离线环境以及 `site_meta.cdn: cn` 严格同源模式下均能 100% 完整呈现！
2. **客户端 Mermaid v11 扩展渲染（`MermaidIsland`）**：对于构建期轻量渲染器未覆盖的其他复杂图种（如甘特图、类图、状态图、ER 图），在 `site_meta.cdn: en` 模式下会按需异步加载 Mermaid v11 完成渲染并监听主题切换；而在 `site_meta.cdn: cn` 模式（或离线环境）下则不发起任何外链请求，优雅保留整洁的图表源码块展示。

---

## 隐私友好的富媒体按需嵌入卡片

无需手写 `<iframe>`，也无需在页面加载时向第三方视频平台泄露访客 Cookie，即可嵌入 YouTube、Bilibili 与 CodePen 内容（单行自闭合 `:::provider 参数 标题 :::` 或多行块写法均支持）：

````md
:::youtube dQw4w9WgXcQ 自定义 YouTube 视频卡片标题 :::

:::bilibili BV1GJ411x7h7 Bilibili 系统架构讲解视频 :::

:::codepen chriscoyier/pen/gOEqYzB CodePen 交互式布局演示 :::
````

- **支持的目标标识格式**：
  - `:::youtube`：11 位视频 ID（如 `dQw4w9WgXcQ`）或完整的 `youtube.com/watch?v=...` / `youtu.be/...` / `youtube.com/shorts/...` 链接（自动使用隐私增强域名 `youtube-nocookie.com`）。
  - `:::bilibili`：12 位 `BV` 号（如 `BV1GJ411x7h7`）或完整的 `bilibili.com/video/BV...` 链接（默认关闭自动播放 `autoplay=0`）。
  - `:::codepen`：`<用户名>/pen/<标识>`（或 `<用户名>/embed/<标识>`）以及完整的 `codepen.io/...` 链接。
- **点击激活与 CN 模式边界**：构建期默认输出带平台徽章、标题和外部直达链接（`↗`）的静态卡片；在 `site_meta.cdn: en` 模式下，仅当读者主动点击播放按钮后，`RichEmbedIsland` 才会动态挂载带 `sandbox` 权限隔离的 `<iframe>`。在 `site_meta.cdn: cn` 模式下，为严格保证零外域连接，播放器 iframe 激活会被自动禁用，仅保留安全的外部直达跳转链接。

---

## 脚注悬浮预览、双栏画廊与图片灯箱

### 脚注浮窗预览（Footnote Popovers）

使用标准 GFM 脚注语法标注参考文献或补充说明：

````md
Aurora 在编译阶段一次性完成公式排版与语法高亮[^build]。

[^build]: 浏览器端无需运行任何 Markdown 解析器，彻底消除运行时布局偏移（CLS）。
````

当鼠标悬停或键盘聚焦至正文上标（如 `[1]`）时，`setupFootnotePopovers` 会在视口内智能弹出无障碍悬浮卡片直接预览脚注内容；点击上标则平滑跳转至文末脚注区，按下 `Escape` 或滚动页面自动收起浮窗。

### 图片、`<figure>` 图注、`.media-gallery` 双栏画廊与灯箱

正文中所有图片（以及编译生成的 Mermaid 矢量图表）均会自动绑定 `LightboxIsland` 交互灯箱：

````md
![Aurora 极光矢量横幅](/demo/aurora-cover.svg "点击图片可在灯箱中无损放大预览")

<figure>
  <img src="/demo/gallery.svg" alt="系统架构总览图" />
  <figcaption>图 1：使用语义化 <code>&lt;figure&gt;</code> 与 <code>&lt;figcaption&gt;</code> 呈现居中图注。</figcaption>
</figure>

<div class="media-gallery">
  <figure>
    <img src="/demo/aurora-cover.svg" alt="左栏配图" />
    <figcaption>左栏：暗色极光视觉稿</figcaption>
  </figure>
  <figure>
    <img src="/assets/default-cover.jpg" alt="右栏配图" />
    <figcaption>右栏：默认文章横幅头图</figcaption>
  </figure>
</div>
````

- **灯箱交互操作**：点击任意正文图片或 Mermaid 图表即可唤起原生 `<dialog>` 模态灯箱，支持 `1×` 至 `2.5×` 多级缩放（工具栏 `+` / `-` 按钮或直接点击画面切换缩放）、多图画廊计数（`1 / N`）、左右翻页（按钮或键盘 `←` / `→` 方向键）以及 `Escape` / 点击背景关闭。

---

## Markdown 安全净化边界

Aurora 在构建期通过 `remarkAurora` 与 `rehypeSecurity` 对所有 Markdown 内容实施纵深防御清洗：

- 自动移除 Markdown 中混入的 `<script>`、`<iframe>`、`<object>`、`<embed>`、`<form>`、`<style>`、`<link>`、`<meta>`、`<base>` 以及 SVG `<foreignObject>` 等可执行或越权标签。如需嵌入视频或交互代码请使用 `:::youtube` / `:::bilibili` / `:::codepen`；如需加载本站自定义样式或脚本，请在 `_config.yml` 中通过 `injects.head_css` 与 `injects.scripts` 引入 `public/` 下的同源资源。
- 自动剥离所有 `on*` 内联事件属性、`javascript:` / `data:` 危险协议链接、`srcdoc` 以及非 Shiki 语法高亮产生的内联 `style` 属性。
- 所有带 `target="_blank"` 的外链自动补齐 `rel="noopener noreferrer"`。
- 当启用 `site_meta.cdn: cn` 时，Markdown 原生 HTML 中任何跨源自动加载媒体属性（`src`、`srcset`、`imagesrcset`、`poster`、SVG `<image href>`）都会在编译期被拦截剔除，从源头杜绝文章内容触发未授权的第三方网络请求。
