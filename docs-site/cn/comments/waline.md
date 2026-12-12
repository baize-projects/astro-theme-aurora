# Waline

[Waline](https://waline.js.org/) 是 Aurora 3.0 的一等公民评论集成，完整支持访客匿名评论、可选或强制账号登录、Markdown 评论语法、文章页顶部**阅读量与评论数实时统计**、右侧栏**最新评论（Recent Comments）**聚合，并同时支持 `en` 与 `cn` 严格同源交付模式。

## 1. 部署 Waline 服务端

Aurora 前端内置了锁定的 **Waline 客户端**（`@waline/client@3.15.2`），你需要独立部署 **Waline 服务端与数据库**：

1. 按照 Waline 官方[快速上手指南](https://waline.js.org/guide/get-started/)部署服务端（常见方案包括 Vercel + Neon PostgreSQL、Docker 自托管或 Node.js 云主机），并按文档初始化数据库表结构。Waline 同时支持 MySQL、MariaDB、SQLite、TiDB、MongoDB 等多种存储（参见[多数据库支持](https://waline.js.org/guide/database.html)）。
2. 服务端上线并确认可访问后，**第一时间打开 `<你的服务端地址>/ui/register` 注册首个账号**——Waline 规定第一位注册用户自动成为管理员。
3. 数据库连接串、`JWT_TOKEN`、邮件通知密码与管理端密钥**只存放在 Waline 服务端环境变量中**，绝不写入 Aurora 的 `_config.yml`。

## 2. 在 `_config.yml` 中连接 Waline

```yaml
comments:
  provider: waline
  recent_comments:
    enabled: true
    count: 5
  waline:
    server_url: https://comments.example.com # 同源反代场景可直接填 `/api/waline`
    language: auto                           # auto | en | zh-CN | zh-TW
    reaction: false
    login: disable                           # enable | disable | force
    meta: [nick, mail]
    required_meta: [nick]
    comment_sorting: latest                  # latest | oldest | hottest
    word_limit: 0                            # 0（不限字数）.. 10000
    page_size: 10                            # 1 .. 100
```

构建期也可通过环境变量 `PUBLIC_WALINE_SERVER_URL` 覆盖 `comments.waline.server_url`。

### 字段完整参考（`comments.waline`）

| 字段名 | 类型 | 默认值 | 校验规则与行为说明 |
| --- | --- | --- | --- |
| `server_url` | `http(s)://` URL、本地 `/...` 路径或 `''` | `''` | 公开 Waline 服务端地址（环境变量覆盖：`PUBLIC_WALINE_SERVER_URL`）。在 `site_meta.cdn: cn` 模式下，**必须**为本站 `/...` 反向代理路径或与 `site.url` 完全同源的 URL。 |
| `language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | `auto` 自动跟随当前页面语言（`en`、`zh-CN` 或 `zh-TW`）。 |
| `reaction` | `boolean` | `false` | 在 `site_meta.cdn: en` 模式下启用文章表态反应栏；在 `site_meta.cdn: cn` 模式下若设为 `true` 会输出构建警告并自动归一为 `false`。 |
| `login` | `'enable' \| 'disable' \| 'force'` | `'disable'` | 控制评论框登录策略：可选登录（`enable`）、纯匿名（`disable`）或强制登录（`force`）。 |
| `meta` | `'nick' \| 'mail' \| 'link'` 数组（最多 3 项） | `[nick, mail]` | 评论表单展示的访客资料输入项。 |
| `required_meta` | `'nick' \| 'mail' \| 'link'` 数组（最多 3 项） | `[nick]` | 提交评论前必填的访客资料项。 |
| `comment_sorting` | `'latest' \| 'oldest' \| 'hottest'` | `'latest'` | 评论列表默认排序方式（最新 / 最早 / 最热）。 |
| `word_limit` | `integer`（`0..10000`） | `0` | 单条评论字数上限（`0` 表示不限制）。 |
| `page_size` | `integer`（`1..100`） | `10` | 单页加载的一级评论条数。 |

---

## 3. 自动联动的主题增强能力

当配置 `comments.provider: waline` 且 `server_url` 有效时，Aurora 会自动激活三项界面联动：

1. **文章头部实时阅读量**：在文章页顶部信息栏渲染 `.waline-pageview-count` 阅读量徽章，并通过 Waline 客户端自动上报与展示阅读次数。
2. **文章头部评论数跳转徽章**：在文章顶部「评论」锚点旁渲染 `.waline-comment-count` 实时展示当前文章评论总数。
3. **右侧栏最新评论（Recent Comments）**：侧栏进入视口时异步请求 `<server_url>/api/comment?type=recent&count=<N>`，并自动将评论路径映射回对应语言的文章标题与链接。

---

## 4. `site_meta.cdn: cn` 同源合规与许可证说明

启用 `site_meta.cdn: cn` 时，Waline 集成遵循以下严格同源边界：
- **同源服务端校验**：`comments.waline.server_url` 必须与 `site.url` 保持完全相同的源站（协议 + 域名 + 端口），或配置为本站反向代理子路径（如 `/api/waline`，运行时自动基于 `site.url` 解析）。填跨源外部域名会在构建期被 Zod 直接拦截。
- **客户端脚本与样式完全本地化**：Waline 前端模块与样式表由 Aurora 在构建期直接随 `dist/` 同源输出，不向任何公共 CDN 发起请求。
- **表情包与表态图片说明**：使用 `site_meta.cdn: cn` 时，Aurora 禁用 Waline 内置表情包和反应图片，因为默认资源来自公共静态 CDN。若设置 `reaction: true`，构建会给出警告并将其规范化为 `false`。EN 模式保持 Waline 上游行为。默认 `@waline/emojis@1.1.0` 包声明 `GPL-3.0-or-later`；Aurora 不在 CN 模式分发该资源集，这一工程选择不构成许可证兼容性结论。
