# 配置指南

在 Aurora 3.0 中，所有常规站点定制都集中在仓库根目录下的单一配置文件 `_config.yml` 中。无论是修改站点标题、极光渐变色、顶部下拉菜单、阅读增强工具、统计分析、看板娘还是评论系统，都无需改动 `src/lib/` 下的任何源码文件。

## 配置加载流程与优先级

每次执行 `pnpm dev` 或 `pnpm build` 时，`loadAuroraConfig()` 都会按固定顺序执行以下四步处理：

1. **YAML 解析**：读取 `_config.yml`（或环境变量 `ASTRO_CONFIG_FILE` 指定的路径），开启重复键检查（`uniqueKeys: true`）与别名展开限制。当文件不存在时自动使用内置默认值；当 YAML 语法存在缩进或引号错误时，构建会立即报错并给出精确的 `(行号, 列号)`，同时绝不在错误日志中回显原始配置文本片段，防止旧版配置文件中的敏感凭据意外泄露到 CI 日志。
2. **Aurora 2.x 历史字段兼容转换**：自动识别已审计的 Aurora 2 旧版写法（如 `aurora_bot` → `dia`、`site.beian` → `footer.beian`、`menu.Home` → `menu.home`，以及顶层 `waline`/`twikoo`/`valine` 配置块），规范化为 Aurora 3 标准结构并在终端打印迁移提示。
3. **环境变量覆盖**：读取非空的构建期环境变量（如 `ASTRO_SITE`、`ASTRO_BASE`、`PUBLIC_AURORA_*`、`PUBLIC_COMMENT_PROVIDER` 等）覆盖对应的 YAML 字段。
4. **Zod 严格 Schema 校验与冻结**：通过 `AuroraConfigSchema` 校验所有字段类型、取值范围与跨字段约束（如 `giscus` 必填参数与 `site_meta.cdn: cn` 同源校验）。所有标准配置节均启用 `.strict()` 模式——拼写错误或未知字段会直接中断构建并指明完整字段路径（如 `theme.gradient: unknown key: color_4`），绝不静默失效。

最终生效优先级固定为：

```text
环境变量覆盖（Environment Overrides）  >  _config.yml  >  Aurora 内置默认值
```

::: tip 为什么修改了 `_config.yml` 却没有生效？
如果你修改了 `site.url` 或 `site.base` 但构建产物仍使用旧路径，请检查本地 `.env` 或部署平台环境变量是否设置了 `ASTRO_SITE` / `ASTRO_BASE`。由于环境变量优先级高于 YAML，删除或同步更新该环境变量后重新构建即可。完整映射表见[环境变量](/cn/reference/environment)。
:::

## YAML 书写注意事项

编写 `_config.yml` 时请留意以下常见细节：

- **十六进制颜色必须加引号**：在 YAML 语法中，未加引号的 `#` 会被识别为行尾注释。请始终使用引号包裹颜色值，例如 `color_1: '#24c6dc'`。
- **日期字符串建议加引号**：像 `started_date: '2025-01-01'` 与 `moments[].date: '2026-12-13'` 这样的日期请加单引号或双引号，确保按 `YYYY-MM-DD` 字符串精确解析。
- **布尔值使用原生 `true` / `false`**：无需给布尔值加引号。
- **`site.url` 只填源站（Origin）**：`site.url` 只能包含协议与域名（如 `https://example.com`），不能带有子路径、查询参数或 `#` 锚点；子目录路径必须配置在 `site.base`（如 `base: /blog/`，首尾均带 `/`）。
- **严禁写入私密凭据**：`_config.yml` 与 `PUBLIC_*` 变量属于静态站点公开构建输入，任何传入客户端的值对访客均可见。数据库密码、管理员密钥、OAuth Client Secret 与服务端 API 私钥只能存放在后端服务器环境变量中。

## 完整起始配置模板（含全部 21 个顶级配置节）

下面是一份涵盖 Aurora 3.0 全部顶级配置块的安全起始模板：

```yaml
site:
  title: My Aurora Blog
  subtitle: A personal blog powered by Aurora
  author: Your Name
  description: A static-first multilingual blog.
  avatar: ''                 # public/ 下的 /... 路径或绝对 http(s):// URL
  logo: /favicon.svg
  language: en               # en | zh-CN | zh-TW
  multi_language: true       # 设为 false 隐藏语言切换器并仅构建默认 'en' 路由
  timezone: UTC              # 合法 IANA 时区标识符，国内站点推荐设为 Asia/Shanghai
  started_date: ''           # 可选 'YYYY-MM-DD'，用于计算页脚站点运行天数
  url: https://example.com   # 仅填源站域名（不含路径、查询串或锚点）
  base: /                    # 根域名部署填 '/'；子路径部署填 '/blog/'

site_meta:
  cdn: en                    # en（允许公共 CDN）| cn（严格同源零外连模式）

i18n:
  default_locale: en
  locales: [en, zh-CN]       # 加入 zh-TW 可同时生成 /tw/ 繁体中文路由：[en, zh-CN, zh-TW]

theme:
  feature: true              # 首页顶部启用三卡精选推荐区
  dark_mode: true            # 默认初始外观（true 为暗色，false 为亮色）
  view_transitions: true     # 启用 Astro ClientRouter 平滑过渡并保持 Dia 实例不销毁
  profile_shape: diamond     # circle | diamond | rounded
  gradient:
    color_1: '#24c6dc'
    color_2: '#5433ff'
    color_3: '#ff0099'

menu:
  home: true
  tags: true
  categories: true
  archives: true
  about: true
  links: false               # 填写下方 `links` 后再开启
  moments: false             # 填写下方 `moments` 后再开启
  custom: []                 # 自定义导航链接或二级下拉菜单

socials: []                  # 最多 32 项：[{ label: GitHub, href: 'https://github.com/you', icon: github }]

authors: {}                  # 可选多作者档案字典（以作者 slug/id 为键）

article:
  related_posts:
    enabled: true
    count: 3                 # 1..6 篇相关文章推荐（按同系列、同标签、同分类打分）
  outdated_notice:
    enabled: true
    days: 365                # 距离 `updated`（或 `date`）超过多少天显示时效提醒（30..3650）
  share:
    enabled: true
    copy_markdown: true
    ai_summary: true
    qrcode: true
  code:
    collapse_lines: 28       # 超过 28 行的代码块自动折叠（设为 0 禁用自动折叠）
  zen_mode: true             # 文章页启用 Zen 专注宽屏阅读切换按钮与 Alt+Z 快捷键

sponsor:
  enabled: false
  message: ''
  methods: []                # 最多 8 种打赏方式：[{ name: 微信赞赏, qr: /wechat-qr.png, color: '#07c160' }]

analytics:
  umami:
    enabled: false
    script_url: ''
    website_id: ''
  plausible:
    enabled: false
    script_url: ''
    domain: ''
  cloudflare:
    enabled: false
    token: ''

moments: []                  # 短动态 / 说说列表，渲染在 /moments/ 页面

comments:
  provider: none             # none | giscus | waline | twikoo | valine
  recent_comments:
    enabled: true
    count: 5

dia:
  enabled: true
  mascot: whale              # whale（DeepSeek-chan 大肥鱼 Live2D 与伴读抽屉）| classic（经典极光精灵）
  avatar: ''                 # 可选自定义静态图片/GIF 覆盖默认立绘
  live2d_url: ''             # 可选自定义 Cubism 4 .model3.json 模型地址
  locale: auto               # auto | en | zh-CN | zh-TW
  tips: []
  ai:
    enabled: true
    endpoint: https://ai-gateway.kilo.ai/api/v1/chat/completions
    model: nvidia/nemotron-3-ultra-550b-a55b:free

footer:
  show_version: true
  show_avatar: true
  statistics:
    page_views: ''
    unique_visitors: ''
  beian:
    number: ''
    link: ''
    police_number: ''
    police_link: ''

footer_links: []             # 可选多列自定义页脚导航区

copy_protection:
  enabled: false             # 复制正文超过 24 字符时自动附加作者、原文链接与版权声明（代码块不受影响）

busuanzi:
  enabled: false             # 可选不蒜子实时访客统计（在 cn 模式下自动禁用）

shiki:
  theme: github-dark         # github-dark | github-light | dracula | nord | one-dark-pro | monokai | vitesse-dark | catppuccin-mocha

injects:
  head_css: []               # 最多 10 个位于 public/ 下的同源 /... 样式表路径
  scripts: []                # 最多 10 个位于 public/ 下的同源 /... defer 脚本路径

links: []                    # 最多 200 条友链卡片数据，渲染在 /links/ 页面

seo:
  keywords: []
  auto_og_image: true        # 文章未配置 cover 时自动生成 1200x630 /og/<slug>.svg 极光分享卡片
  llms_txt: true             # 自动生成 /llms.txt 与 /llms-full.txt 供 AI 搜索引擎索引引用
```

每个配置节的详细类型、取值范围与边界行为请参阅[基础配置与完整清单](/cn/configs/general)及左侧「配置参考」各子章节。

## 静态资源交付模式：`en` 与 `cn`

`site_meta.cdn` 决定了站点在构建期与运行时的外部资源加载策略：

- **`site_meta.cdn: en`（默认）**：允许客户端按需加载公共 CDN 资源，包括评论客户端脚本、Live2D WebGL 运行时（`cubismcore`、`pixi.js`、`pixi-live2d-display` 与大肥鱼模型）、Mermaid v11 客户端扩展图表、按需点击激活的富媒体卡片（`:::youtube`、`:::bilibili`、`:::codepen`）、第三方统计脚本、不蒜子计数以及 Dia 远程流式 AI 接口。
- **`site_meta.cdn: cn`（严格同源零外连模式）**：在编译期与运行时双重强制**零第三方外域请求**：
  - 将 Waline 客户端与样式、Twikoo 客户端、Prism 语法文件（`/_astro/prismjs/1.28.0/`）、Unicode OwO 表情集及 Cap WASM 验证码完整随站点打包至 `dist/`，由本站同源托管。
  - 强制校验配置中的全部资源（`site.avatar`、`site.logo`、`dia.avatar`、`dia.live2d_url`、`authors.*.avatar`、`sponsor.methods[].qr`、`links[].avatar`、`moments[].images[]`）以及 Markdown 自动加载媒体（`src`、`srcset`、`poster`）必须为本站 `/...` 本地路径或与 `site.url` 完全同源的 URL。
  - 评论系统仅允许使用指向同源地址（或 `/...` 反向代理路径）的自托管 `waline` 或 `twikoo`；依赖外部域名的 `giscus`、`valine`、Twikoo CloudBase 环境 ID、统计分析脚本、不蒜子、外部富媒体 iframe、外部 Live2D SDK 加载与 Dia 远程 AI 请求均会被禁止或自动切换为本地离线状态。
  - 关于 Waline 表情资源：CN 模式下会关闭 Waline 默认表情包与文章反应（Reaction）图片请求，因为其默认资源托管于外部公共静态 CDN。`@waline/emojis@1.1.0` 声明 `GPL-3.0-or-later`，Aurora 不在 CN 模式分发该资源集；这一工程选择不构成许可证兼容性结论。

`site_meta.cdn` 与 `site.language`、`i18n.locales` 完全解耦：`language: zh-CN` 搭配 `cdn: en`，或 `language: en` 搭配 `cdn: cn` 均合法。站点自身的加速 CDN（绑定在 `site.url` 域名上）不受影响。切换 `site_meta.cdn` 后必须重新执行 `pnpm build` 并完整部署 `dist/`。完整同源合规检查表见[域名、Base 路径与 CN 模式](/cn/deploy/domains-and-base)与[站点元数据与 SEO](/cn/configs/site-meta)。

## 常见配置速查

| 目标场景 | 配置做法 |
| --- | --- |
| **开启繁体中文（`/tw/`）** | 将 `i18n.locales` 设为 `[en, zh-CN, zh-TW]`，并在繁体文章 Frontmatter 设置 `lang: zh-TW`。详见[国际化与多语言](/cn/guide/internationalization)。 |
| **纯单语英文站点** | 设置 `site.multi_language: false`（或 `i18n.locales: [en]`），即可隐藏语言切换按钮并仅生成无前缀路由。 |
| **添加顶部下拉菜单** | 在 `menu.custom` 中配置带 `children` 的菜单项，支持三语标签字典。详见[导航菜单与页脚链接](/cn/configs/menu)。 |
| **启用「动态 / 说说」页面** | 在 `moments` 中添加动态记录，并将 `menu.moments` 设为 `true`。详见[内容页面与多作者](/cn/configs/page)。 |
| **启用「友情链接」页面** | 在 `links` 中添加友链卡片，可选创建 `src/content/pages/links.md` 说明申请规则，并将 `menu.links` 设为 `true`。 |
| **配置大肥鱼 AI 伴读或切换经典精灵** | 调整 `dia.mascot`、`dia.ai.endpoint` 与 `dia.ai.model`。详见 [Dia 与 DeepSeek-chan](/cn/configs/dia)。 |
| **GitHub Pages 项目子路径部署** | 设置 `site.url: https://username.github.io` 与 `site.base: /repo-name/`（或在 CI 传入 `ASTRO_SITE` / `ASTRO_BASE`）。 |
| **配置 ICP 备案与公安联网备案** | 填写 `footer.beian.number`、`link`、`police_number` 与 `police_link`。 |
