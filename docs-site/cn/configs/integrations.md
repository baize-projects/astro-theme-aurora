# 评论、统计分析、不蒜子与资源注入（`comments`、`analytics`、`busuanzi` & `injects`）

本页汇总 `_config.yml` 中所有外部服务集成与自定义同源静态资源注入的精确 Schema 定义：
- **`comments`**：评论服务商切换、侧栏最新评论与四大评论客户端配置。
- **`analytics`**：原生尊重 DNT / GPC 隐私信号的 Umami、Plausible 与 Cloudflare Web Analytics 接入。
- **`busuanzi`**：可选不蒜子实时全站 PV/UV 与单篇阅读计数。
- **`injects`**：从 `public/` 安全注入同源自定义样式表（`head_css`）与延迟执行脚本（`scripts`）。

---

## 评论系统配置（`comments`）

各评论系统的后端部署与历史数据迁移教程请参阅[选择评论系统](/cn/comments/)。以下为完整的 YAML 结构与 Zod 字段约束表：

```yaml
comments:
  provider: none # none | giscus | waline | twikoo | valine
  recent_comments:
    enabled: true
    count: 5
  giscus:
    repo: ''
    repo_id: ''
    category: ''
    category_id: ''
    mapping: pathname
    term: ''
    strict: false
    reactions_enabled: true
    emit_metadata: false
    input_position: bottom
    theme: auto
    lang: auto
    loading: eager
  waline:
    server_url: ''
    language: auto
    reaction: false
    login: disable
    meta: [nick, mail]
    required_meta: [nick]
    comment_sorting: latest
    word_limit: 0
    page_size: 10
  twikoo:
    env_id: ''
    region: ''
    language: auto
  valine:
    app_id: ''
    app_key: ''
    avatar: mp
    placeholder: Leave your thoughts behind~
    visitor: false
    avatar_force: false
    language: auto
    meta: [nick, mail]
    required_fields: [nick]
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与注意事项 |
| --- | --- | --- | --- |
| `comments.provider` | `'none' \| 'giscus' \| 'waline' \| 'twikoo' \| 'valine'` | `'none'` | 环境变量覆盖：`PUBLIC_COMMENT_PROVIDER`。填 `'gitalk'` 会报错提示迁移至 giscus；在 `site_meta.cdn: cn` 模式下填 `'giscus'` 或 `'valine'` 会直接报错拦截。 |
| `comments.recent_comments.enabled` | `boolean` | `true` | 当 `provider` 为 `'waline'` 或 `'twikoo'` 时开启右侧栏最新评论组件。 |
| `comments.recent_comments.count` | `integer` | `5` | 整数 `1..20`。 |
| `comments.giscus.{repo,repo_id,category,category_id}` | `string` | `''` | 启用 giscus 时 `repo`（`用户名/仓库名`）与 `repo_id` 必填；除 `mapping: number` 外 `category_id` 必填。 |
| `comments.giscus.mapping` | `'pathname' \| 'url' \| 'title' \| 'og:title' \| 'specific' \| 'number'` | `'pathname'` | Discussion 帖子标题/编号映射模式。 |
| `comments.giscus.term` | `string`（`<= 500`） | `''` | `specific` 模式必填（支持 `{legacyUid}` 占位符）；`number` 模式必填正整数字符串。 |
| `comments.giscus.{strict,reactions_enabled,emit_metadata}` | `boolean` | `false`、`true`、`false` | 严格哈希匹配、顶部表态反应与 `postMessage` 元数据开关。 |
| `comments.giscus.input_position` | `'top' \| 'bottom'` | `'bottom'` | 评论输入框位置。 |
| `comments.giscus.theme` | `'auto' \| 'light' \| 'dark' \| 'dark_dimmed'` | `'auto'` | `auto` 实时同步跟随 Aurora 明暗主题切换。 |
| `comments.giscus.lang` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | `auto` 自动匹配当前页面语言。 |
| `comments.giscus.loading` | `'eager' \| 'lazy'` | `'eager'` | 建议保持 `eager`（外层 `CommentIsland` 已在滚动进入视口时按需水合）。 |
| `comments.waline.server_url` | `httpUrl \| localAssetPath \| ''` | `''` | 环境变量覆盖：`PUBLIC_WALINE_SERVER_URL`。`cn` 模式下须为本站 `/...` 反代路径或与 `site.url` 完全同源。 |
| `comments.waline.language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | 客户端界面语言。 |
| `comments.waline.reaction` | `boolean` | `false` | `cn` 模式下若设为 `true` 会输出警告并自动重置为 `false`。 |
| `comments.waline.login` | `'enable' \| 'disable' \| 'force'` | `'disable'` | 登录控制策略。 |
| `comments.waline.{meta,required_meta}` | `Array<'nick' \| 'mail' \| 'link'>` | `[nick, mail]`、`[nick]` | 每项最多 `3` 个字段。 |
| `comments.waline.comment_sorting` | `'latest' \| 'oldest' \| 'hottest'` | `'latest'` | 评论排序方式。 |
| `comments.waline.word_limit` | `integer`（`0..10000`） | `0` | 字数上限（`0` 为不限）。 |
| `comments.waline.page_size` | `integer`（`1..100`） | `10` | 每页评论条数。 |
| `comments.twikoo.env_id` | `string`（`<= 500`） | `''` | 环境变量覆盖：`PUBLIC_TWIKOO_ENV_ID`。支持 HTTP(S) URL、`/...` 反代路径或（仅 `en` 模式）腾讯云环境 ID；`cn` 模式下必须同源或为 `/...` 路径。 |
| `comments.twikoo.region` | `string`（`<= 80`） | `''` | 环境变量覆盖：`PUBLIC_TWIKOO_REGION`。可选腾讯云地域。 |
| `comments.twikoo.language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | 客户端界面语言。 |
| `comments.valine.{app_id,app_key}` | `string`（`<= 256`） | `''` | 环境变量覆盖：`PUBLIC_VALINE_APP_ID`、`PUBLIC_VALINE_APP_KEY`。仅填公开客户端凭据，严禁填写 Master Key。 |
| `comments.valine.avatar` | `'mp' \| 'identicon' \| 'monsterid' \| 'wavatar' \| 'retro' \| 'robohash' \| 'blank' \| 'mm'` | `'mp'` | 评论头像回退风格。 |
| `comments.valine.placeholder` | `string`（`<= 500`） | `'Leave your thoughts behind~'` | 输入框提示语。 |
| `comments.valine.{visitor,avatar_force}` | `boolean` | `false`、`false` | 文章阅读数计数与强制头像刷新开关。 |
| `comments.valine.language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | 客户端界面语言。 |
| `comments.valine.{meta,required_fields}` | `Array<'nick' \| 'mail' \| 'link'>` | `[nick, mail]`、`[nick]` | 每项最多 `3` 个字段。 |

---

## 站点统计分析（`analytics`）

`AnalyticsIsland` 通过 `transition:persist="aurora-analytics"` 在跨页视图过渡期间保持单例挂载，确保统计 SDK 在单次会话中仅加载一次：

```yaml
analytics:
  umami:
    enabled: true
    script_url: https://analytics.example.com/script.js
    website_id: 9f8e7d6c-5b4a-3210-fedc-ba9876543210
  plausible:
    enabled: false
    script_url: https://plausible.io/js/script.js
    domain: blog.example.com
  cloudflare:
    enabled: false
    token: 0123456789abcdef0123456789abcdef
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `analytics.umami.enabled` | `boolean` | `false` | 当 `enabled`、`script_url`、`website_id` 均有效时注入带 `data-website-id` 的 `defer` 脚本。 |
| `analytics.umami.script_url` | `httpUrl \| ''` | `''` | 自建或官方 Umami 追踪脚本绝对 `http(s)://` URL。 |
| `analytics.umami.website_id` | `string`（`0..120`） | `''` | Umami 站点 UUID。 |
| `analytics.plausible.enabled` | `boolean` | `false` | 当 `enabled`、`script_url`、`domain` 均有效时注入带 `data-domain` 的 `defer` 脚本。 |
| `analytics.plausible.script_url` | `httpUrl \| ''` | `''` | Plausible `script.js` 绝对 `http(s)://` URL。 |
| `analytics.plausible.domain` | `string`（`0..160`） | `''` | Plausible 后台登记的追踪域名。 |
| `analytics.cloudflare.enabled` | `boolean` | `false` | 当 `enabled` 与 `token` 有效时注入 `https://static.cloudflareinsights.com/beacon.min.js`。 |
| `analytics.cloudflare.token` | `string`（`0..120`） | `''` | Cloudflare Web Analytics 站点 Token。 |

### 隐私信号尊重与 CN 模式边界

- **自动尊重浏览器隐私偏好**：当检测到访客开启 `Do Not Track`（`navigator.doNotTrack === '1'`）或 `Global Privacy Control`（`navigator.globalPrivacyControl === true`）时，`AnalyticsIsland` 直接停止注入任何统计或不蒜子脚本。
- **`site_meta.cdn: cn` 模式下自动关闭**：在 `cn` 模式下不加载任何第三方外部统计脚本（若你在同源域名下自托管了本地统计脚本并放入 `public/`，可改用下方的 `injects.scripts` 引入）。

---

## 不蒜子实时访客计数（`busuanzi`）

```yaml
busuanzi:
  enabled: false
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `busuanzi.enabled` | `boolean` | `false` | 兼容旧版别名 `enable` 与 `plugins.busuanzi`。开启后异步加载 `busuanzi.pure.mini.js`，自动填充页脚全站总访问量（`#busuanzi_value_site_pv`）、总访客数（`#busuanzi_value_site_uv`）以及（未启用评论自带阅读计数时的）文章头部阅读数（`#busuanzi_value_page_pv`）。同样遵循 DNT/GPC 隐私信号，并在 `site_meta.cdn: cn` 模式及官方 Demo 构建中自动禁用。 |

---

## 自定义同源样式与脚本注入（`injects`）

用于安全加载放置在仓库 `public/` 目录下的自定义全局 CSS 覆盖样式或 `defer` 客户端脚本：

```yaml
injects:
  head_css:
    - /styles/custom-typography.css
  scripts:
    - /js/custom-shortcuts.js
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `injects.head_css` | `localAssetPath[]` | `[]` | 最多 `10` 个以 `/` 开头的站内路径（例如 `/styles/custom.css` 对应物理文件 `public/styles/custom.css`）。构建期自动补齐 `site.base` 前缀并注入 `<head>` 末尾；兼容旧版别名 `headCss` 与 `style`。 |
| `injects.scripts` | `localAssetPath[]` | `[]` | 最多 `10` 个以 `/` 开头的站内路径（例如 `/js/app.js` 对应 `public/js/app.js`）。构建期自动补齐 `site.base` 前缀并在 `</body>` 前以 `<script src="..." defer></script>` 注入；兼容旧版别名 `script`。 |

::: warning 仅限同源本地路径的安全设计
`injects` 仅接受 `localAssetPath`（以 `/` 开头，拒绝 `http://`、`https://`、`//` 及 `..` 目录穿越）。将自定义样式与脚本放入 `public/` 不仅能自动兼容任意 `site.base` 子路径部署，还能天然符合 `site_meta.cdn: cn` 严格同源要求！
:::
