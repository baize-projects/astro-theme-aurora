# 基础配置与完整 Schema 清单

仓库根目录下的 `_config.yml` 是 Aurora 3.0 的唯一常规配置文件，所有字段均在构建期通过 `AuroraConfigSchema`（定义于 `src/lib/config-schema/`）执行严格静态类型与边界校验。

- **全部字段均为可选**：省略任意配置节或子字段时，自动套用下方表格列出的 Schema 默认值。
- **严格未知键拦截（`.strict()`）**：所有标准配置节均拒绝未定义的未知键；一旦出现拼写错误，构建会立即报错并指明字段路径（例如 `site.unknown_key`），绝不静默吞掉配置。
- **配置生效优先级**：**构建期环境变量覆盖 > `_config.yml` > Schema 默认值**。

---

## 全部 21 个顶级配置节总览索引

| 顶级键名 | 职责概要 | 详细参考章节 |
| --- | --- | --- |
| `site` | 站点标题、副标题、作者、简介、头像/Logo、默认语言、多语言总开关、IANA 时区、建站日期、正式源站域名与 Base 子路径 | [本页下方（`site`）](#站点身份与地址配置-site) |
| `site_meta` | 静态资源交付策略（默认公共 CDN `cdn: en` vs 严格同源零外连 `cdn: cn`） | [站点元数据与 SEO](/cn/configs/site-meta) |
| `i18n` | 固定英文默认根路由（`default_locale: en`）与启用语种列表（`en`、`zh-CN`、`zh-TW`） | [本页下方（`i18n`）](#国际化配置-i18n) 与[路由](/cn/configs/routing) |
| `theme` | 首页精选卡片模式、默认亮/暗外观、平滑视图过渡（View Transitions）、头像轮廓与三色极光渐变 | [主题与外观](/cn/configs/theme) |
| `menu` | 7 个内置一级页面开关（`home`、`tags`、`categories`、`archives`、`about`、`links`、`moments`）与 `custom` 自定义下拉菜单 | [导航菜单与页脚链接](/cn/configs/menu) |
| `socials` | 最多 32 条外部社交主页链接（内置 18 款矢量图标） | [社交链接](/cn/configs/social) |
| `authors` | 可选多作者专栏档案字典（自动生成 `/authors/<slug>/` 作者聚合页） | [内容页面与多作者](/cn/configs/page) |
| `article` | 相关文章推荐、文章时效提醒、底部多功能分享栏（Markdown 导出 / AI 总结 / 矢量二维码）、超长代码自动折叠阈值与 Zen 专注模式 | [文章与阅读体验](/cn/configs/post) |
| `sponsor` | 文章底部多渠道打赏赞赏弹窗（收款码图片与赞助外链按钮） | [文章与阅读体验](/cn/configs/post#文章打赏与赞赏面板-sponsor) |
| `analytics` | 尊重 DNT/GPC 隐私信号的 Umami、Plausible 与 Cloudflare Web Analytics 统计接入 | [评论、统计与资源注入](/cn/configs/integrations) |
| `moments` | 最多 500 条短动态 / 说说记录（渲染于 `/moments/` 页面） | [内容页面与多作者](/cn/configs/page#动态与说说微博客-moments) |
| `comments` | 评论服务商选择（`none`、`giscus`、`waline`、`twikoo`、`valine`）、侧栏最新评论与各服务商客户端参数 | [评论、统计与资源注入](/cn/configs/integrations#评论系统配置-comments) |
| `dia` | 左下角伴读看板娘：DeepSeek-chan 大肥鱼（`whale` Live2D + 流式 AI 伴读抽屉）或经典极光球（`classic`） | [Dia 与 DeepSeek-chan](/cn/configs/dia) |
| `footer` | 页脚主题版本号、头像开关、手动静态统计展示文本以及 ICP / 公安联网备案号 | [本页下方（`footer`）](#页脚与备案配置-footer) |
| `footer_links` | 最多 8 列自定义多列页脚导航链接组 | [导航菜单与页脚链接](/cn/configs/menu#多列页脚自定义链接-footer-links) |
| `copy_protection` | 复制正文满 24 字符时自动追加的三语作者、原文链接与版权协议尾注 | [文章与阅读体验](/cn/configs/post#正文复制版权尾注-copy-protection) |
| `busuanzi` | 可选不蒜子实时全站 PV/UV 与单篇阅读计数（`cn` 模式下自动禁用） | [评论、统计与资源注入](/cn/configs/integrations#不蒜子实时访客计数-busuanzi) |
| `shiki` | 构建期暗色模式代码高亮主题（内置 8 款经典主题） | [Markdown 与 Shiki](/cn/configs/markdown) |
| `injects` | 最多 10 个本地 `/...` 样式表（`head_css`）与 10 个 `defer` 脚本（`scripts`）注入 | [评论、统计与资源注入](/cn/configs/integrations#自定义同源样式与脚本注入-injects) |
| `links` | 最多 200 张分组友情链接卡片（渲染于 `/links/` 页面） | [内容页面与多作者](/cn/configs/page#友情链接卡片数据-links) |
| `seo` | 全站默认关键词、自动 `1200×630` SVG OpenGraph 分享卡片（`auto_og_image`）以及 `/llms.txt` + `/llms-full.txt` 语料输出（`llms_txt`） | [站点元数据与 SEO](/cn/configs/site-meta#seo-与-ai-语料发现配置-seo) |

---

## 站点身份与地址配置（`site`）

```yaml
site:
  title: My Aurora Blog
  subtitle: A personal blog powered by Aurora
  author: Your Name
  description: A static-first multilingual blog.
  avatar: /images/avatar.png
  logo: /favicon.svg
  language: en
  multi_language: true
  timezone: Asia/Shanghai
  started_date: '2025-01-01'
  url: https://example.com
  base: /
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与注意事项 |
| --- | --- | --- | --- |
| `site.title` | `string` | `'My Aurora Blog'` | 去首尾空格后非空，`1..120` 字符。环境变量覆盖：`PUBLIC_AURORA_TITLE`。 |
| `site.subtitle` | `string` | `''` | 去首尾空格后 `0..240` 字符。显示在顶部栏作者名下方（留空时回退显示 `'AURORA 3.0'`）。环境变量覆盖：`PUBLIC_AURORA_SUBTITLE`。 |
| `site.author` | `string` | `'Author'` | 去首尾空格后非空，`1..120` 字符。全站默认作者名、侧栏个人名片与页脚版权署名。环境变量覆盖：`PUBLIC_AURORA_AUTHOR`。 |
| `site.description` | `string` | `''` | 去首尾空格后 `0..500` 字符。用作全站默认 `<meta name="description">`、OpenGraph 摘要、侧栏简介、RSS 描述与 `llms.txt` 导语。环境变量覆盖：`PUBLIC_AURORA_DESCRIPTION`。 |
| `site.avatar` | `assetReference` | `''` | 空字符串、`public/` 下的 `/...` 路径或 `http(s)://` URL。在 `site_meta.cdn: cn` 模式下须为本地 `/...` 路径或与 `site.url` 完全同源。环境变量覆盖：`PUBLIC_AURORA_AVATAR`。 |
| `site.logo` | `assetReference` | `'/favicon.svg'` | 浏览器 `<link rel="icon">`、顶部导航 Logo 及默认回退头像；同样受 `cn` 同源规则约束。环境变量覆盖：`PUBLIC_AURORA_LOGO`。 |
| `site.language` | `'en' \| 'zh-CN' \| 'zh-TW'` | `'en'` | 组件默认回退语言；旧版写法（如 `cn`、`zh`、`tw`）会自动规范化。环境变量覆盖：`PUBLIC_AURORA_LOCALE`。 |
| `site.multi_language` | `boolean` | `true` | 兼容旧版别名 `multiLanguage`。设为 `false` 时隐藏语言切换器并仅生成默认 `'en'` 无前缀路由。 |
| `site.timezone` | `string`（IANA 时区） | `'UTC'` | `1..80` 字符，通过 `Intl.DateTimeFormat` 严格校验（如 `Asia/Shanghai`、`America/New_York`）。决定归档年份划分、52 周贡献热力图日期分桶、文章展示日期与 `llms-full.txt` 日期格式化。 |
| `site.started_date` | `configDate`（`YYYY-MM-DD` 或 `''`） | `''` | 兼容旧版别名 `startedDate`。必须为真实存在的日历日期（如 `'2024-02-30'` 会报错拦截），用于计算页脚运行天数与版权起始年份，YAML 中请加引号。环境变量覆盖：`PUBLIC_AURORA_STARTED_DATE`。 |
| `site.url` | `siteUrl` | `'https://example.com'` | 仅含协议与域名的源站地址（`pathname === '/'`，不含子路径、查询串、`#` 或用户名密码）。环境变量覆盖：`ASTRO_SITE`。 |
| `site.base` | `basePath` | `'/'` | `'/'` 或首尾均带 `/` 的安全子路径（如 `'/blog/'`，禁止 `//`、`?`、`#`、空格、`\`、`.` 或 `..`）。环境变量覆盖：`ASTRO_BASE`。 |

---

## 国际化配置（`i18n`）

```yaml
i18n:
  default_locale: en
  locales: [en, zh-CN] # 可选启用繁体中文：[en, zh-CN, zh-TW]
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与注意事项 |
| --- | --- | --- | --- |
| `i18n.default_locale` | 字面量 `'en'` | `'en'` | 固定为 `'en'`，确保根路径无前缀路由长期稳定。 |
| `i18n.locales` | `Array<'en' \| 'zh-CN' \| 'zh-TW'>` | `['en', 'zh-CN']` | `1..3` 个不重复语种，**必须包含 `'en'`**。加入 `'zh-CN'` 生成 `/cn/...` 与 `/cn/rss.xml`；加入 `'zh-TW'` 生成 `/tw/...` 与 `/tw/rss.xml`。 |

---

## 页脚与备案配置（`footer`）

```yaml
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
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与注意事项 |
| --- | --- | --- | --- |
| `footer.show_version` | `boolean` | `true` | 是否在页脚 `Themed by Aurora` 旁显示当前主题版本号（如 `v3.0.1`）。 |
| `footer.show_avatar` | `boolean` | `true` | 是否在页脚右侧展示与侧栏一致的形状头像（未配置 `site.avatar` 时显示 `✦` 极光徽记）。 |
| `footer.statistics.page_views` | `string` | `''` | 手动填写的静态总访问量展示文本（`0..40` 字符，未启用 `busuanzi` 时按原样展示）。环境变量覆盖：`PUBLIC_AURORA_PAGE_VIEWS`。 |
| `footer.statistics.unique_visitors` | `string` | `''` | 手动填写的静态访客数展示文本（`0..40` 字符）。环境变量覆盖：`PUBLIC_AURORA_UNIQUE_VISITORS`。 |
| `footer.beian.number` | `string` | `''` | ICP 备案号（`0..100` 字符）；旧版 `site.beian.number` 会自动迁移至此。环境变量覆盖：`PUBLIC_AURORA_BEIAN_NUMBER`。 |
| `footer.beian.link` | `httpUrl \| ''` | `''` | ICP 备案跳转链接（如 `https://beian.miit.gov.cn/`）。环境变量覆盖：`PUBLIC_AURORA_BEIAN_LINK`。 |
| `footer.beian.police_number` | `string` | `''` | 公安联网备案号（`0..120` 字符）；旧版 `site.police_beian` / `police_beian` 自动迁移至此。环境变量覆盖：`PUBLIC_AURORA_POLICE_BEIAN_NUMBER`。 |
| `footer.beian.police_link` | `httpUrl \| ''` | `''` | 公安联网备案查询绝对 `http(s)://` 链接。环境变量覆盖：`PUBLIC_AURORA_POLICE_BEIAN_LINK`。 |

---

## 通用基础校验类型（Primitives）速查

在各篇「配置参考」文档的字段表中，通用的底层 Zod 类型定义如下（源自 `src/lib/config-schema/primitives.ts`）：

| 基础类型名称 | 精确合法格式 |
| --- | --- |
| `httpUrl` | 去首尾空格的绝对 `http://` 或 `https://` URL，禁止内嵌 `username` 或 `password`。 |
| `localAssetPath` | 以 `/` 开头且不以 `//` 开头的安全站内路径，不含 `\`、控制字符、`.` 或 `..` 路径段。 |
| `assetReference` | 空字符串 `''`、`localAssetPath`（如 `/images/foo.png`）或 `httpUrl`。启用 `site_meta.cdn: cn` 时，非空值必须为站内 `/...` 路径或与 `site.url` 完全同源。 |
| `safeExternalHref` | `httpUrl`、`mailto:...` 或 `tel:...`。 |
| `safeNavigationHref` | `localAssetPath`（如 `/about/`）、`httpUrl`、`mailto:...` 或 `tel:...`。 |
| `color` | 匹配 `^#[\da-f]{3,4}(?:[\da-f]{2}){0,2}$` 的十六进制颜色（支持 `#RGB`、`#RGBA`、`#RRGGBB`、`#RRGGBBAA`），**在 YAML 中务必加引号**。 |
| `localizedLabel` | 非空字符串（`1..60` 字符），或严格对象 `{ en: string(1..60), 'zh-CN'?: string(0..60), 'zh-TW'?: string(0..60) }`。 |
| `configDate` | 空字符串 `''` 或经 UTC 日历真实性核验的 `YYYY-MM-DD` 日期字符串。 |
