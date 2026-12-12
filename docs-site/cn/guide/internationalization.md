# 国际化与多语言（i18n）

Aurora 3.0 原生面向多语言静态发布而设计，开箱内置完整的**英、简中、繁中三语界面词典与静态路由体系**：

- **`en`（English）** — 默认无前缀根路由族（`/`、`/post/<slug>/`、`/archives/`、`/rss.xml`）
- **`zh-CN`（简体中文）** — `/cn/` 路由族（`/cn/`、`/cn/post/<slug>/`、`/cn/archives/`、`/cn/rss.xml`）
- **`zh-TW`（繁體中文）** — `/tw/` 路由族（`/tw/`、`/tw/post/<slug>/`、`/tw/archives/`、`/tw/rss.xml`）

---

## 配置站点启用语言

多语言路由由 `_config.yml` 中的 `i18n` 与 `site` 共同控制：

```yaml
site:
  language: en           # en | zh-CN | zh-TW（组件默认回退语言）
  multi_language: true   # 设为 false 时隐藏语言切换器并仅构建无前缀 'en' 路由

i18n:
  default_locale: en     # 固定为 'en'，保证根路由稳定性
  locales:
    - en
    - zh-CN
    # - zh-TW            # 取消注释即可同时生成 /tw/ 繁体中文全套页面与 /tw/rss.xml
```

### 核心多语言字段职责对照

| 配置字段 | 取值范围 | 作用与行为边界 |
| --- | --- | --- |
| `i18n.default_locale` | 固定字面量 `'en'` | 保持无前缀根路径（`/`、`/post/...`、`/tags/...`）固定对应 `en` 路由树，防止修改语言配置破坏历史永久链接。 |
| `i18n.locales` | 由 `en`、`zh-CN`、`zh-TW` 组成的无重复数组（`1..3` 项，必须包含 `en`） | 决定 `astro build` 在构建期生成哪些语言路由树，默认为 `[en, zh-CN]`。 |
| `site.multi_language` | `boolean`（默认 `true`） | 多语言总开关：设为 `false` 时，`activeLocales()` 仅返回 `['en']`，自动隐藏顶部与移动端语言切换器，并跳过 `/cn/` 与 `/tw/` 路由构建。 |
| `site.language` | `en` \| `zh-CN` \| `zh-TW`（默认 `en`） | 组件未显式传入 `lang` 时的默认回退语言。旧版拼写（如 `cn`、`zh`、`zh-Hans`、`tw`、`zh-Hant`）在 `_config.yml` 或 `PUBLIC_AURORA_LOCALE` 中均会自动规范化为标准值。 |

::: tip 纯中文或中文优先博客的最佳实践
由于 `i18n.default_locale` 固定为 `en`，根路径 `/` 聚合 `lang: en` 的文章，`/cn/` 聚合 `lang: zh-CN` 的文章，`/tw/` 聚合 `lang: zh-TW` 的文章。如果你的读者以中文为主，只需为中文文章标记 `lang: zh-CN` 并将 `/cn/` 作为主入口分享，或通过下方的 `translationKey` 同时发布双语对照文章。
:::

---

## 配对多语言文章与页面（`translationKey`）

在 Aurora 3.0 中，每一种语言版本的文章或独立页面都是一个独立的 Markdown 文件。只需在不同语言文件的 Frontmatter 中填写完全相同的 `translationKey`，即可建立双向或多向翻译关联：

::: code-group
```md [src/content/posts/raft-en.md]
---
title: Understanding Raft Consensus
date: '2026-12-13'
lang: en
slug: understanding-raft
translationKey: raft-consensus-guide
tags: [Distributed Systems, Raft]
categories: [Systems]
---

English article content...
```

```md [src/content/posts/raft-cn.md]
---
title: 深入理解 Raft 共识算法
date: '2026-12-13'
lang: zh-CN
slug: understanding-raft
translationKey: raft-consensus-guide
tags: [分布式系统, Raft]
categories: [系统架构]
---

简体中文正文内容……
```

```md [src/content/posts/raft-tw.md]
---
title: 深入理解 Raft 共識演算法
date: '2026-12-13'
lang: zh-TW
slug: understanding-raft
translationKey: raft-consensus-guide
tags: [分散式系統, Raft]
categories: [系統架構]
---

繁體中文內文……
```
:::

### `translationKey` 自动完成的三大联动

1. **精准跨语言文章跳转**：读者正在阅读 `/post/understanding-raft/` 时点击顶部语言切换器选择「简体中文」，会直接无缝跳转到对应的 `/cn/post/understanding-raft/`（即使两篇文章使用了截然不同的 `slug` 或自定义 `permalink` 也能准确互跳！）。
2. **严谨的 SEO `hreflang` 与 `og:locale:alternate` 注入**：`BaseLayout.astro` **仅在真实存在对应译文时**才输出 `<link rel="alternate" hreflang="...">`（若存在英文版则同时输出 `hreflang="x-default"`）。对于尚未翻译的单语文章，界面语言切换器会安全回退至目标语言首页，绝不向搜索引擎输出指向 404 的虚假 `hreflang` 声明。
3. **编译期翻译键冲突保护**：如果同一语言（例如同为 `lang: zh-CN`）下的两篇公开文章误填了相同的 `translationKey`，`assertNoRouteCollisions()` 会在构建期立即报错中断（`Translation key collision`），避免某篇译文被静默覆盖。

---

## 菜单、页脚、动态与版权尾注的多语言配置

除正文外，`_config.yml` 中的界面扩展项也全面支持多语言适配：

### 1. 自定义导航菜单与多列页脚链接（`localizedLabel`）

`menu.custom` 与 `footer_links` 中的标题均支持直接填字符串，或填写 `{ en, 'zh-CN', 'zh-TW' }` 多语言字典（在 `/tw/` 路由下若省略 `'zh-TW'`，Aurora 会贴心地优先回退至 `'zh-CN'`，其次再回退至 `en`）：

```yaml
menu:
  custom:
    - label:
        en: Projects
        'zh-CN': 开源项目
        'zh-TW': 開源專案
      children:
        - label: { en: Theme Repo, 'zh-CN': 主题仓库, 'zh-TW': 主題倉庫 }
          href: https://github.com/yanpuzhen/astro-theme-aurora
        - label: { en: Lab Notes, 'zh-CN': 实验笔记, 'zh-TW': 實驗筆記 }
          href: /page/notes/   # 站内路径会自动按当前语言补全为 /cn/page/notes/ 或 /tw/page/notes/！
```

### 2. 按语言过滤动态（`moments[].lang`）

在 `moments` 动态列表中，省略 `lang` 字段时该条动态会在所有语言下的 `/moments/` 页面展示；指定 `lang: zh-CN` / `en` / `zh-TW` 后，则仅在对应语言的动态页中展示。

### 3. 多语言复制版权声明（`copy_protection`）

`copy_protection` 下的 `author`、`link` 与 `license` 均内置了 `{ en, cn, tw }` 三语配置项，自动根据读者当前浏览页面的语言附加对应语种的版权声明。

### 4. Dia 看板娘与评论系统的语言联动

- **Dia 看板娘（`dia.locale`）**：可选 `auto`（默认）、`en`、`zh-CN` 或 `zh-TW`。设为 `auto` 时，`classic` 模式自动跟随当前页面语言；`whale`（大肥鱼）模式在 `/tw/` 页面自动切换繁体中文人设与提示词，其余路由保持原汁原味的简体中文人设（如需全站使用英文版 DeepSeek-chan，可显式设置 `dia.locale: en`）。
- **评论组件（`lang` / `language: auto`）**：四大评论适配器（`giscus`、`waline`、`twikoo`、`valine`）默认均为 `auto`，自动匹配当前路由语种，并对基于 UID 的评论标识自动做语种隔离（英文版为 `<legacyUid>`，简中版为 `<legacyUid>:zh-CN`，繁中版为 `<legacyUid>:zh-TW`）。

---

## 按语言隔离的搜索索引与 RSS 订阅源

- **Pagefind 语言级检索隔离**：每个静态页面均在根节点精确输出 `<html lang="en">`、`<html lang="zh-CN">` 或 `<html lang="zh-TW">`，Pagefind 在构建期据此生成彼此独立的分语言索引分片。读者在 `/cn/` 页面按下 `Cmd/Ctrl + K` 或访问 `/cn/search/` 时，只会检索简体中文页面结果，不同语种的译文不会互相干扰。
- **多语言 RSS 与 `llms.txt`**：
  - `/rss.xml` 聚合公开的 `lang: en` 文章（`<language>en-US</language>`）。
  - `/cn/rss.xml` 在启用 `zh-CN` 时自动生成，聚合公开的 `lang: zh-CN` 文章（`<language>zh-CN</language>`）。
  - `/tw/rss.xml` 在启用 `zh-TW` 时自动生成，聚合公开的 `lang: zh-TW` 文章（`<language>zh-TW</language>`）。
  - `/llms.txt` 与 `/llms-full.txt` 会按当前启用的语言分节（`## Articles (en)`、`## Articles (zh-CN)`、`## Articles (zh-TW)`）输出结构化语料索引。
