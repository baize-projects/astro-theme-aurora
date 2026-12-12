---
rss: false
sitemap: false
title: Aurora Markdown 全语法与数学公式全景测试
date: 2026-12-12
updated: 2026-12-12
slug: markdown-syntax-showcase
cover: /demo/aurora-cover.svg
tags: [Markdown, KaTeX, Shiki, Mermaid, "语法测试"]
categories: [engineering/frontend]
series: Aurora 3 视觉与排版实测
seriesOrder: 1
toc: true
comments: false
description: 覆盖 CommonMark、GFM 扩展、KaTeX 行内与块级数学公式、Shiki 双主题代码块、Aurora 自定义容器、GitHub 五色提示框、Mermaid 图表、图库与富媒体嵌入的完整测试文章。
---

本文用于全面检验 **Aurora 3** 的 Markdown 编译管线（`Remark → GFM → Math → Aurora Containers → Rehype Security → KaTeX → Shiki`）在**暗色**与**亮色**双主题下的真实渲染效果[^1]。

---

## 一、标题层级与行内排版

# H1 一级标题示例（带极光短渐变底线）

## H2 二级标题示例（章节主标题）

### H3 三级标题示例（左侧极光胶囊竖条）

#### H4 四级标题示例（自动收录至侧栏目录）

##### H5 五级标题示例（紧凑小节标题）

###### H6 六级标题示例（辅助说明层级）

这是一段融合多种行内语法的正文段落：支持 *斜体强调（Italic）*、**粗体强调（Bold）**、***粗斜体混排（Bold Italic）***、~~删除线（Strikethrough）~~ 以及 `inlineCode()` 行内代码令牌。本行末尾带有两个空格以测试硬换行  
这里是硬换行后的第二行文本，同时支持转义符号如 \*字面量星号\*、`\$100` 金额表达与化学式 H<sub>2</sub>O、幂次 2<sup>16</sup> = 65536。

快捷键组合如 <kbd>⌘</kbd> + <kbd>K</kbd> 或 <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd> 可唤起搜索面板；你可以使用 <mark>高亮标记（Mark）</mark> 突出核心结论，或把鼠标悬停在 <abbr title="Static Site Generation（静态站点生成）">SSG</abbr> 上查看术语全称。

链接测试：访问站内路由 [关于页面](/about/)、页内锚点 [跳至数学公式章节](#三数学公式与科学排版katex)、外部链接 [Astro 官方文档](https://docs.astro.build/) 以及自动识别链接 <https://katex.org>。

---

## 二、列表体系与多级引用

### 无序、有序与任务清单（GFM Task List）

- **静态构建管线**
  - 编译期完成 Markdown AST 转换
    - 零客户端运行时 Markdown 解析开销
  - 自动注入 `base` 路径前缀与安全过滤
- **按需水合交互岛（Islands）**
  - 搜索模态框、目录联动、代码复制与图片灯箱

1. 第一阶段：解析语法树（Remark）
   1. 识别 GFM 表格、删除线、任务列表与脚注
   2. 提取 `$...$` 与 `$$...$$` 数学表达式节点
2. 第二阶段：安全净化与高亮渲染（Rehype + Shiki）
   - 移除不可信脚本与危险协议链接
   - 生成亮/暗双主题语法高亮与 KaTeX 静态排版[^katex]

- [x] 支持 CommonMark 与 GFM 扩展语法
- [x] 支持编译期 KaTeX 行内与多行块级公式渲染
- [x] 支持 macOS 窗口代码块、行号与指定高亮行
- [ ] 待办事项示例：确认双主题下所有容器对比度达标

### 多级嵌套引用块

> 优秀的排版应当让读者专注于内容本身，而非被样式噪音打断阅读节奏。
>
> > 这是二级嵌套引用块：支持混排 **加粗文本**、`const theme = 'aurora'` 行内代码、行内公式 $e^{i\pi} + 1 = 0$ 以及 [外部参考链接](https://astro.build/)。

---

## 三、数学公式与科学排版（KaTeX）

### 行内数学公式

物理学中最著名的质能方程为 $E = mc^2$；在算法分析中，快速排序的平均时间复杂度为 $\mathcal{O}(n \log n)$，而哈希查找的期望开销为 $\mathcal{O}(1)$。常见希腊字母与上下标如 $\alpha_0 < \beta_1 < \gamma_2$、方差 $\sigma_{\text{total}}^2 = \frac{1}{N}\sum_{i=1}^{N}(x_i - \mu)^2$ 以及欧拉恒等式 $e^{i\pi} + 1 = 0$ 均与正文基线自然对齐。

### 块级方程、积分与级数

一元二次方程求根公式与高斯积分（Gaussian Integral）：

$$
x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}, \qquad \int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

连续傅里叶变换（Fourier Transform）与巴塞尔问题级数收敛：

$$
\hat{f}(\xi) = \int_{-\infty}^{\infty} f(x)\, e^{-2\pi i x \xi}\,dx, \qquad \sum_{k=1}^{\infty} \frac{1}{k^2} = \frac{\pi^2}{6}, \qquad \lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^n = e
$$

### 矩阵变换与多行对齐推导

二维平面旋转矩阵（Matrix Multiplication）与二阶行列式（Determinant）：

$$
\begin{bmatrix}
\cos\theta & -\sin\theta \\
\sin\theta & \cos\theta
\end{bmatrix}
\begin{bmatrix}
x \\
y
\end{bmatrix}
=
\begin{bmatrix}
x\cos\theta - y\sin\theta \\
x\sin\theta + y\cos\theta
\end{bmatrix}
$$

$$
\det(A) =
\begin{vmatrix}
a_{11} & a_{12} \\
a_{21} & a_{22}
\end{vmatrix}
= a_{11}a_{22} - a_{12}a_{21}
$$

微分形式麦克斯韦方程组（Multi-line Aligned Equations）：

$$
\begin{aligned}
\nabla \cdot \mathbf{E} &= \frac{\rho}{\varepsilon_0} \\
\nabla \cdot \mathbf{B} &= 0 \\
\nabla \times \mathbf{E} &= -\frac{\partial \mathbf{B}}{\partial t} \\
\nabla \times \mathbf{B} &= \mu_0 \left(\mathbf{J} + \varepsilon_0 \frac{\partial \mathbf{E}}{\partial t}\right)
\end{aligned}
$$

激活函数近似表达式、分段函数（Piecewise Cases）与二项式定理展开：

$$
\operatorname{GELU}(x) \approx 0.5x\left(1 + \tanh\left[\sqrt{\frac{2}{\pi}}\left(x + 0.044715x^3\right)\right]\right)
$$

$$
|x| = \begin{cases}
x, & \text{if } x \ge 0 \\
-x, & \text{if } x < 0
\end{cases},
\qquad
(a + b)^n = \sum_{k=0}^{n} \binom{n}{k} a^{n-k} b^k
$$

---

## 四、代码块与 Shiki 双主题高亮

### 带文件名、行号与多行高亮（TypeScript）

```ts title="src/utils/gaussian.ts" line-numbers {2,5-6}
export interface SampleStats {
  mean: number
  variance: number
}

export function computeStats(values: readonly number[]): SampleStats {
  const mean = values.reduce((acc, cur) => acc + cur, 0) / Math.max(1, values.length)
  const variance = values.reduce((acc, cur) => acc + (cur - mean) ** 2, 0) / Math.max(1, values.length)
  return { mean, variance }
}
```

### Python、Rust 与 Shell 脚本高亮

```python filename="fft_demo.py" {4}
import math

def euler_identity(theta: float = math.pi) -> complex:
    return complex(math.cos(theta), math.sin(theta)) + 1
```

```rust file="src/main.rs" line-numbers {3}
fn main() {
    let primes = [2_u32, 3, 5, 7, 11];
    let sum: u32 = primes.iter().sum();
    println!("Sum of primes = {sum}");
}
```

```bash title="scripts/verify.sh" {1,3}
pnpm astro check
pnpm build
pnpm test
```

```text
这是无标题、无指定语言标识的纯文本代码块（Fallback Chrome 检查）。
所有窗口圆点与复制按钮依然保持整齐对齐。
```

### 多标签代码组切换（`:::code-group`）

:::code-group
```bash title="pnpm"
pnpm install --frozen-lockfile
pnpm dev
```

```bash title="npm"
npm ci
npm run dev
```

```ts title="TypeScript"
export const greetWhale = (riceBowls = 3): string =>
  `大肥鱼已吃饱 ${riceBowls} 碗白米饭，准备开始伴读！`
```

```python title="Python"
def greet_whale(rice_bowls: int = 3) -> str:
    return f"大肥鱼已吃饱 {rice_bowls} 碗白米饭，准备开始伴读！"
```
:::

### 行级 Diff 增删与聚焦虚化批注（`[!code ++/--/focus]`）

将鼠标悬停在下方代码块上即可查看非聚焦行的清晰上下文，指令注释本身不会残留或污染复制内容：

```ts title="src/lib/katex-loader.ts" line-numbers
import { assetPath } from './routing'

export function resolveMathStylesheet(hasMath: boolean): string | null {
  return assetPath('/_astro/katex/katex.min.css') // [!code --]
  if (!hasMath) return null // [!code ++] [!code focus]
  return assetPath('/_astro/katex/katex.min.css') // [!code ++] [!code focus]
}
```

### 超长代码块智能折叠（默认超过 28 行自动收起）

下方是一段 34 行的二分查找与分位数统计实现，默认在 28 行处平滑折叠，点击底部胶囊按钮即可展开或收起：

```ts title="src/utils/quantiles.ts" line-numbers
export interface QuantileSummary {
  min: number
  median: number
  p95: number
  max: number
}

export function lowerBound(sorted: readonly number[], target: number): number {
  let left = 0
  let right = sorted.length
  while (left < right) {
    const mid = left + ((right - left) >> 1)
    if (sorted[mid] < target) {
      left = mid + 1
    } else {
      right = mid
    }
  }
  return left
}

export function summarizeQuantiles(samples: readonly number[]): QuantileSummary {
  if (samples.length === 0) {
    return { min: 0, median: 0, p95: 0, max: 0 }
  }
  const sorted = [...samples].sort((a, b) => a - b)
  const pick = (ratio: number): number => {
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * ratio)))
    return sorted[idx]
  }
  return {
    min: sorted[0],
    median: pick(0.5),
    p95: pick(0.95),
    max: sorted[sorted.length - 1],
  }
}
```

---

## 五、GFM 数据表格与对齐控制

| 模块名称 | 对齐演示（居中） | 复杂度 / 指标（右对齐） |
| :--- | :---: | ---: |
| 静态 HTML 直出 | `Astro SSG` | $\mathcal{O}(1)$ 首屏响应 |
| 本地全文检索 | `Pagefind` | `< 15 KB` 按需分片 |
| 数学公式引擎 | `KaTeX` | **0 ms** 客户端计算 |
| 双主题代码高亮 | `Shiki` | `100%` CSS 变量切换 |

---

## 六、Aurora 自定义容器与 GitHub 五色提示框

### Aurora 经典三色容器与折叠面板

:::tip 最佳实践建议
`:::tip` 容器支持自定义标题与行内语法，例如使用 `pnpm dev` 即时预览样式调整，或插入公式 $\eta = \frac{P_{\text{out}}}{P_{\text{in}}}$。
:::

:::warning 迁移兼容提示
`:::warning` 容器用于提醒潜在配置变更，半透明底色在暗色与亮色模式下均保持柔和对比。
:::

:::danger 高风险操作警示
`:::danger` 容器用于标注破坏性操作或安全边界提示，确保一眼可辨。
:::

:::details 点击展开 Aurora 折叠容器详情（:::details）
折叠容器基于原生 `<details>` 与 `<summary>` 构建，无需额外运行时脚本即可流畅展开和收起：

- 支持内部列表与 **加粗强调**
- 支持行内代码 `remark-aurora.ts` 与公式 $\sum_{i=1}^n i = \frac{n(n+1)}{2}$
:::

<details>
<summary>原生 HTML <code>&lt;details&gt;</code> 折叠块兼容测试</summary>

直接使用标准 HTML `<details>` 与 `<summary>` 编写的内容同样拥有统一的圆角边框与主题色彩。
</details>

### GitHub 风格五色警告框（GFM Alerts）

> [!NOTE]
> **Note（说明）**：用于补充背景上下文与实现原理说明。

> [!TIP] 自定义技巧标题（Tip）
> 支持在 `[!TIP]` 后直接附加自定义标题文本。

> [!IMPORTANT]
> **Important（重要）**：构建发布前请确保所有静态路由与多语言索引校验通过。

> [!WARNING]
> **Warning（警告）**：修改 Markdown 渲染配置后需清理内容缓存以重新生成 AST。

> [!CAUTION]
> **Caution（危险）**：切勿在生产环境关闭 `rehype-security` 的危险协议清洗策略。

---

## 七、Mermaid 流程图与时序图

```mermaid
flowchart LR
  MD["Markdown + LaTeX"] --> REMARK["Remark / GFM / Math"]
  REMARK --> REHYPE["Rehype Security + KaTeX"]
  REHYPE --> SHIKI["Shiki Dual Theme"]
  SHIKI --> HTML["Static HTML + Pagefind"]
```

```mermaid
sequenceDiagram
  participant Reader as 读者浏览器
  participant Astro as 静态 HTML 页面
  participant Island as 按需交互岛
  Reader->>Astro: 请求文章路由（零 JS 即可阅读正文与公式）
  Astro-->>Reader: 返回预渲染 HTML + KaTeX + Shiki CSS 变量
  Reader->>Island: 点击复制代码 / 放大图片 / 切换亮暗主题
  Island-->>Reader: 即时响应交互状态
```

---

## 八、图片、图注、双栏画廊与富媒体嵌入

### 标准 Markdown 图片与 `<figure>` 图注

![Aurora 极光矢量横幅](/demo/aurora-cover.svg "点击图片可在灯箱（Lightbox）中放大查看")

<figure>
  <img src="/demo/gallery.svg" alt="带图注的语义化 Figure 示例图片" />
  <figcaption>图 1：使用语义化 <code>&lt;figure&gt;</code> 与 <code>&lt;figcaption&gt;</code> 呈现居中图注说明，点击图片可触发灯箱预览。</figcaption>
</figure>

### 双栏并排图库（`.media-gallery`）

<div class="media-gallery">
  <figure>
    <img src="/demo/aurora-cover.svg" alt="双栏图库左图：极光渐变封面" />
    <figcaption>左栏：极光渐变视觉稿</figcaption>
  </figure>
  <figure>
    <img src="/assets/default-cover.jpg" alt="双栏图库右图：默认文章封面" />
    <figcaption>右栏：默认文章头图</figcaption>
  </figure>
</div>

### 隐私友好的富媒体嵌入卡片（YouTube / Bilibili / CodePen）

:::youtube dQw4w9WgXcQ YouTube 隐私按需加载嵌入卡片 :::

:::bilibili BV1GJ411x7h7 Bilibili 播放器按需加载卡片 :::

:::codepen chriscoyier/pen/gOEqYzB CodePen 交互示例嵌入卡片 :::

---

[^1]: 本文所有语法均由构建期或按需客户端岛屿完成渲染，无第三方追踪脚本自动发起连接。
[^katex]: `rehype-katex` 在编译阶段将 LaTeX 数学表达式直接编译为无障碍 HTML + MathML 双输出，即使禁用浏览器 JavaScript 也可完整呈现。
