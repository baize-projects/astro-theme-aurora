# 导航菜单与页脚链接（`menu` & `footer_links`）

Aurora 3.0 在 `_config.yml` 中提供了声明式的**顶部导航栏 / 移动端抽屉菜单（`menu`）**与**多列页脚链接矩阵（`footer_links`）**配置，所有站内链接均会自动感知 `site.base` 子路径与当前访问语种。

---

## 顶部与移动端主导航菜单（`menu`）

```yaml
menu:
  home: true
  tags: true
  categories: true
  archives: true
  about: true
  links: true
  moments: true
  custom:
    - label:
        en: Projects
        'zh-CN': 开源项目
        'zh-TW': 開源專案
      children:
        - label: { en: Theme Repo, 'zh-CN': 主题仓库 }
          href: https://github.com/yanpuzhen/astro-theme-aurora
        - label: { en: Lab Notes, 'zh-CN': 实验笔记 }
          href: /page/notes/
    - label: RSS
      href: /rss.xml
```

### 7 个内置一级路由开关

内置菜单项按以下固定顺序排列在导航栏前部，自动使用主题内置的英/简/繁三语词条：

| 字段路径 | 类型 | Schema 默认值 | 对应逻辑路由 | 说明 |
| --- | --- | --- | --- | --- |
| `menu.home` | `boolean` | `true` | `/` | 博客首页（`/`、`/cn/`、`/tw/`） |
| `menu.tags` | `boolean` | `true` | `/tags/` | 标签云与文章计数聚合页 |
| `menu.categories` | `boolean` | `true` | `/categories/` | 多级分类导航与文章卡片页 |
| `menu.archives` | `boolean` | `true` | `/archives/` | 52 周写作贡献热力图与年份时间轴归档 |
| `menu.about` | `boolean` | `true` | `/about/` | 关于页（优先渲染 `src/content/pages/about.md`，未创建时展示内置介绍页） |
| `menu.links` | `boolean` | `false` | `/links/` | 友情链接头像墙与分组卡片页；建议配置好 `links` 数据后再设为 `true` |
| `menu.moments` | `boolean` | `false` | `/moments/` | 短动态 / 说说时间流页面；建议配置好 `moments` 数据后再设为 `true` |

::: tip 菜单隐藏与底层路由的关系
将某个内置开关设为 `false`（如 `menu.links: false`）仅从顶部导航栏、移动端抽屉与默认单行页脚快捷链接中隐藏该入口，底层静态页面依然会正常构建，直接通过 URL 访问不会出现 404。
:::

### 自定义导航链接与二级下拉菜单（`menu.custom`）

在内置菜单之后，可通过 `menu.custom` 追加最多 **20** 个自定义菜单项或二级下拉菜单：

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `menu.custom` | `CustomMenuItem[]` | `[]` | 最多 `20` 项。每一项**必须至少设置非空 `href` 或非空 `children` 之一**（也可两者同时设置）。 |
| `menu.custom[].label` | `localizedLabel` | *必填* | 普通字符串（`1..60` 字符）或三语对象 `{ en: string(1..60), 'zh-CN'?: string(0..60), 'zh-TW'?: string(0..60) }`。 |
| `menu.custom[].href` | `safeNavigationHref \| ''` | `''` | 站内 `/...` 路径、`http(s)://`、`mailto:`、`tel:`，或留空 `''`（纯下拉菜单触发按钮）。 |
| `menu.custom[].external` | `boolean` *（可选）* | *自动识别* | 省略时自动判断：带协议头的外部链接自动附加 `target="_blank" rel="noopener noreferrer"`，站内 `/...` 路径同窗口跳转。 |
| `menu.custom[].children` | `CustomMenuChild[]` | `[]` | 最多 `16` 个子菜单项。桌面端渲染为悬停/聚焦下拉菜单；移动端同时适配 `MobileMenuIsland` 交互抽屉与零 JS `<details>` 折叠导航兜底！ |
| `menu.custom[].children[].label` | `localizedLabel` | *必填* | 子菜单名称（`1..60` 字符字符串或三语字典）。 |
| `menu.custom[].children[].href` | `safeNavigationHref` | *必填* | 非空站内 `/...` 路径或安全外部链接。 |
| `menu.custom[].children[].external` | `boolean` *（可选）* | *自动识别* | 可选显式指定是否新标签页打开。 |

### 站内路径智能本地化解析（`resolveInternalHref`）

在 `menu.custom` 或 `footer_links` 中填写以 `/` 开头的站内路径时，Aurora 会自动按目标类型做精准转换：
- **HTML 页面路由**（如 `href: /page/projects/`）：自动补齐 `site.base` 以及当前页面语言前缀（在简中页自动变为 `/cn/page/projects/`，在繁中页自动变为 `/tw/page/projects/`），同时完整保留 `?query` 与 `#hash`！
- **RSS 订阅源快捷路径（`href: /rss.xml`）**：在英文页自动指向 `/rss.xml`，在简中页自动指向 `/cn/rss.xml`，在繁中页自动指向 `/tw/rss.xml`（均自动含 `site.base`）！
- **静态资源文件**（如 `href: /resume.pdf` 或 `/llms.txt`）：仅自动补齐 `site.base`，**不会**错误插入 `/cn/` 语言段或末尾斜杠！

---

## 多列页脚自定义链接（`footer_links`）

当 `footer_links` 为空数组（`[]`，默认）时，页脚中部展示精简的归档/标签/友链单行快捷入口；一旦配置了 `footer_links`（最多 **8** 列），页脚顶部会自动渲染结构化的多列导航矩阵：

```yaml
footer_links:
  - title:
      en: Explore
      'zh-CN': 站内探索
      'zh-TW': 站內探索
    links:
      - label: { en: Archives, 'zh-CN': 文章归档, 'zh-TW': 文章歸檔 }
        href: /archives/
      - label: { en: Moments, 'zh-CN': 日常动态, 'zh-TW': 日常動態 }
        href: /moments/
      - label: { en: RSS Feed, 'zh-CN': RSS 订阅, 'zh-TW': RSS 訂閱 }
        href: /rss.xml
  - title:
      en: Ecosystem
      'zh-CN': 开源生态
    links:
      - label: Astro
        href: https://astro.build
      - label: Aurora 3 GitHub
        href: https://github.com/yanpuzhen/astro-theme-aurora
      - label: /llms.txt
        href: /llms.txt
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `footer_links` | `FooterLinkColumn[]` | `[]` | 最多 `8` 列；旧版 Aurora 2 的 `{ data: [...] }` 包装结构会自动兼容转换。 |
| `footer_links[].title` | `localizedLabel` | *必填* | 分组列标题（`1..60` 字符字符串或 `{ en, 'zh-CN'?, 'zh-TW'? }`）。 |
| `footer_links[].links` | `FooterLinkItem[]` | *必填* | 每列包含 `1..20` 条链接。 |
| `footer_links[].links[].label` | `localizedLabel` | *必填* | 链接显示文本（`1..60` 字符字符串或三语对象）。 |
| `footer_links[].links[].href` | `safeNavigationHref` | *必填* | 与 `menu.custom` 共享相同的 `resolveInternalHref()` 智能路径解析规则。 |
| `footer_links[].links[].external` | `boolean` *（可选）* | *自动识别* | 可选覆盖是否在新窗口打开。 |
