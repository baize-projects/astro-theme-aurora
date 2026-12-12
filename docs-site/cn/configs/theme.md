# 主题与外观（`theme`）

`theme` 配置节用于定制 Aurora 3.0 的首页精选布局、初始明暗主题、跨页平滑视图过渡（View Transitions）、作者头像裁剪形状以及标志性的三色极光渐变色板。

## 完整 YAML 示例

```yaml
theme:
  feature: true
  dark_mode: true
  view_transitions: true
  profile_shape: diamond # circle | diamond | rounded
  gradient:
    color_1: '#24c6dc'
    color_2: '#5433ff'
    color_3: '#ff0099'
```

## 字段完整参考（`theme`）

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `theme.feature` | `boolean` | `true` | 是否在首页顶部启用三卡极光精选展示区（优先挑选标记 `feature: true` 的文章）。开启且命中精选布局时，首页后续分页每页展示 **12** 篇文章；关闭时每页展示 **13** 篇文章。 |
| `theme.dark_mode` | `boolean` | `true` | 站点初始默认主题（`true` 为暗色 `dark`，`false` 为亮色 `light`），构建期直接写入 `<html data-theme="..." data-default-theme="...">`。 |
| `theme.view_transitions` | `boolean` | `true` | 启用 Astro `<ClientRouter />` 平滑页面切换过渡，并通过 `transition:persist` 让左下角 `DiaIsland`（Live2D 画布与 AI 对话历史）及 `AnalyticsIsland` 在跨页跳转时常驻不销毁。设为 `false` 则恢复传统浏览器整页刷新跳转。 |
| `theme.profile_shape` | `'circle' \| 'diamond' \| 'rounded'` | `'diamond'` | 控制侧栏作者头像、动态页头像与页脚头像的几何轮廓：`diamond`（经典菱形）、`circle`（圆形）或 `rounded`（圆角方形）。 |
| `theme.gradient.color_1` | `color`（十六进制） | `'#24c6dc'` | 极光渐变起始色（注入 CSS 变量 `--gradient-color-1`）。必须匹配 `^#[\da-f]{3,4}(?:[\da-f]{2}){0,2}$`，**YAML 中请务必加引号**。 |
| `theme.gradient.color_2` | `color`（十六进制） | `'#5433ff'` | 极光渐变中间过渡色（`--gradient-color-2`）。 |
| `theme.gradient.color_3` | `color`（十六进制） | `'#ff0099'` | 极光渐变末尾色（`--gradient-color-3`）。 |

---

## 明暗主题解析优先级与防闪烁机制

Aurora 在 `BaseLayout.astro` 的 `<head>` 顶部置入了零外部依赖的内联同步初始化脚本（并在 View Transitions 的 `astro:after-swap` 事件中自动同步），彻底杜绝首屏白闪。主题解析遵循三级优先级：

1. **URL 查询参数覆盖（`?theme=light` 或 `?theme=dark`）**：方便在演示、截图或特定外链中强制以指定主题预览页面。
2. **访客本地记忆（`localStorage.getItem('aurora-theme')`）**：读者点击顶部栏主题切换按钮（`ThemeIsland`）后自动持久化保存。
3. **站点默认配置（`theme.dark_mode`）**：首次访问或禁用本地存储/JavaScript 时自动生效；即使浏览器完全关闭 JavaScript，静态输出的 `data-theme` 也能保证样式与对比度完整可用。

---

## 三色极光渐变（`theme.gradient`）的联动范围

修改 `color_1`、`color_2`、`color_3` 后，运行时界面与构建期生成的矢量资源会自动全局同步换肤：

- **运行时 CSS 视觉系统**：通过 `<html>` 根节点上的 `--gradient-color-1/2/3` 变量统一驱动背景极光呼吸光球（`.aurora-orb--1/2/3`）、精选卡片流光边框、正文一级标题渐变短下划线、导航激活态指示条、阅读进度条与分类徽章。
- **构建期 SVG OpenGraph 分享卡片（`/og/<slug>.svg`）**：`renderOgCardSvg()` 在编译期直接读取这组三色配置绘制 `1200×630` 社交分享卡片的背景光晕、外框渐变描边、主分类文字与作者徽记！

### 精选渐变配色预设参考

::: code-group
```yaml [经典极光（默认）]
theme:
  gradient:
    color_1: '#24c6dc'
    color_2: '#5433ff'
    color_3: '#ff0099'
```

```yaml [北欧森林极光]
theme:
  gradient:
    color_1: '#10b981'
    color_2: '#0ea5e9'
    color_3: '#6366f1'
```

```yaml [落日暮光]
theme:
  gradient:
    color_1: '#f59e0b'
    color_2: '#ef4444'
    color_3: '#ec4899'
```
:::
