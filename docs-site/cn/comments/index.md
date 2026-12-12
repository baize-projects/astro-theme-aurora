# 选择评论系统

由于 Aurora 3.0 构建产物为纯静态 HTML，读者评论数据存储在独立部署的外部讨论区或评论服务中，并由 `CommentIsland` 在访客滚动到文章底部 `#comments` 可视区域（`client:visible`）时按需异步挂载，不阻塞正文首屏加载。

建站初期建议保持默认的 `comments.provider: none`；待评论后端或 GitHub Discussions 配置就绪后，再在 `_config.yml` 中启用其中一种服务商。单篇文章或独立页面随时可通过 Frontmatter 设置 `comments: false`（或旧版别名 `comment: false`）单独关闭评论区。

## 支持的评论系统全景对比

| 评论系统 | 集成级别 | 数据存储位置 | 访客登录要求 | 侧栏「最新评论」支持 | 文章阅读量徽章 | `site_meta.cdn: cn` 同源模式支持 |
| --- | --- | --- | --- | --- | --- | --- |
| **[giscus](/cn/comments/giscus)** | 一等集成（`@giscus/vue`） | GitHub Discussions | 需登录 GitHub 账号 | 不支持 | 不提供 | **不可用**（依赖外部 `giscus.app` 与 GitHub iframe） |
| **[Waline](/cn/comments/waline)** | 一等集成（`@waline/client`） | 自建 Waline 服务端 + 数据库 | 支持匿名或可选/强制登录 | **支持** | **支持**（阅读量 + 评论数统计） | **支持**（`server_url` 须同源或走本站 `/...` 反代） |
| **[Twikoo](/cn/comments/twikoo)** | 一等集成（`twikoo`） | 自建 Node/Docker/Vercel 或腾讯云开发 | 支持匿名及 QQ/Gravatar 头像 | **支持** | **支持**（`#twikoo_visitors`） | **支持**（`env_id` 须同源或走本站 `/...` 反代；内置打包本地 Cap WASM、OwO 与 Prism） |
| **[Valine](/cn/comments/valine)** | 旧版兼容运行时（`valine`） | LeanCloud 存储服务 | 支持匿名评论 | 不支持 | 可选（`valine.visitor: true`） | **不可用**（依赖外部 LeanCloud 第三方服务） |
| **[Gitalk](/cn/comments/gitalk-migration)** | **已移除运行时** | GitHub Issues | *（前端暴露 OAuth Secret 不安全）* | — | — | 请按指南迁移至 [giscus](/cn/comments/gitalk-migration) |

---

## 全局评论与侧栏最新评论配置

```yaml
comments:
  provider: none # none | giscus | waline | twikoo | valine
  recent_comments:
    enabled: true
    count: 5     # 整数 1..20（仅在 provider 为 waline 或 twikoo 时生效）
```

- **环境变量覆盖**：构建期可通过 `PUBLIC_COMMENT_PROVIDER` 覆盖 `comments.provider`。
- **侧栏最新评论（`comments.recent_comments`）**：当启用 `waline` 或 `twikoo` 且 `recent_comments.enabled: true` 时，`RecentCommentsIsland` 会在客户端拉取最近 `count`（`1..20`）条评论，结合构建期生成的路由映射表自动匹配对应文章标题与多语言链接；在 `site_meta.cdn: cn` 模式下还会自动过滤非同源的第三方访客头像请求。`giscus` 与 `valine` 不提供全站最新评论接口，侧栏会优雅展示空状态提示。
- **官方 Demo 数据隔离**：Aurora 官方在线预览站侧栏展示的评论属于确定性本地演示数据（`demoComments`），你的实际站点构建绝不会混入任何虚拟评论。

---

## 评论线程路径身份（Identity）与历史迁移规则

评论数据保存在外部服务商数据库中，修改域名、Base 子路径或文章 Slug 前请核对各服务商的线程匹配键规则：

| 评论系统 | Aurora 默认传入的评论标识键 | 单篇文章 / 页面覆盖方式 |
| --- | --- | --- |
| **Waline** | 规范化后的 `commentPath`（完整保留 `.html`/`.htm` 旧文件后缀，目录路由则保留末尾 `/`） | Frontmatter 设置 `commentPath: /old/2024/post.html`（或写入 `legacyPermalinks`） |
| **Twikoo** | 规范化后的 `commentPath`（完整保留 `.html`/`.htm` 旧文件后缀，目录路由则保留末尾 `/`） | Frontmatter 设置 `commentPath: /old/2024/post.html`（或写入 `legacyPermalinks`） |
| **Valine** | **去除末尾斜杠**的 `commentPath`（精确还原 Aurora 2.x 旧版 `cleanPath()` 行为） | Frontmatter 设置 `commentPath: /old/2024/post`（或写入 `legacyPermalinks`） |
| **giscus** | 默认使用浏览器 `pathname`（含 `site.base` 与 `/cn/`、`/tw/`）；当 `mapping: specific` 时支持按页展开 `{legacyUid}` | Frontmatter 设置 `commentId: custom-uid`（搭配 `mapping: specific` 与 `term: "{legacyUid}"`） |

正式切换流量前，可在执行 `pnpm build` 后打开 `dist/route-manifest.json`，逐篇核对生成的 `commentPath` 与 `commentId`。

## 安全红线

切勿将数据库连接串、LeanCloud `Master Key`、Waline 服务端 `JWT_TOKEN` / 管理员密码 / SMTP 密钥、GitHub Personal Access Token 或 OAuth `Client Secret` 写入 `_config.yml` 或任何 `PUBLIC_*` 环境变量中。Aurora 配置文件只接收公开客户端连接参数（`repo_id`、`server_url`、`env_id`、公开 `app_id`/`app_key`）。
