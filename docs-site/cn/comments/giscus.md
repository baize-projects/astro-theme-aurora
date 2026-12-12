# giscus（GitHub Discussions）

[giscus](https://giscus.app/) 基于公开 GitHub 仓库的 **GitHub Discussions（讨论区）** 存储博客评论。访客登录与评论渲染均在官方 giscus GitHub App 授权流中完成，无需自行维护数据库，也无需像旧版 Gitalk 那样在前端暴露任何 OAuth `Client Secret`。

## 前置准备步骤

1. 准备一个**公开（Public）**的 GitHub 仓库用于存放博客评论。
2. 在该仓库的 **Settings → General → Features** 中勾选开启 **Discussions**。
3. 访问 **[giscus GitHub App](https://github.com/apps/giscus)** 安装应用，并授权访问上述公开仓库。
4. 打开 **[https://giscus.app/zh-CN](https://giscus.app/zh-CN)** 配置器，填入 `用户名/仓库名`，选择一个允许创建讨论的分类（如 `General` 或 `Announcements`），复制页面底部生成的 `data-repo-id` 与 `data-category-id`。

## `_config.yml` 配置示例

```yaml
comments:
  provider: giscus
  giscus:
    repo: username/blog-comments      # 必填：GitHub 用户名/仓库名
    repo_id: R_kgDOExample123         # 必填：从 giscus.app 获取的仓库节点 ID
    category: General
    category_id: DIC_kwDOExample456   # 必填（除非 mapping 设为 number）
    mapping: pathname                 # pathname | url | title | og:title | specific | number
    term: ''                          # 当 mapping 为 specific 或 number 时必填
    strict: false
    reactions_enabled: true
    emit_metadata: false
    input_position: bottom            # top | bottom
    theme: auto                       # auto | light | dark | dark_dimmed
    lang: auto                        # auto | en | zh-CN | zh-TW
    loading: eager                    # eager | lazy
```

### 字段完整参考（`comments.giscus`）

| 字段名 | 类型 | 默认值 | 校验规则与行为说明 |
| --- | --- | --- | --- |
| `repo` | `string` | `''` | 当 `provider: giscus` 时**必填**，须符合标准 GitHub `owner/repository` 格式。 |
| `repo_id` | `string` | `''` | **必填**，从 `giscus.app` 获取的非空仓库 ID。 |
| `category` | `string` | `''` | Discussion 分类名称（建议与 `category_id` 一并填写）。 |
| `category_id` | `string` | `''` | 除 `mapping: number` 外**必填**（giscus 自动创建新讨论帖时依赖该分类 ID）。 |
| `mapping` | `'pathname' \| 'url' \| 'title' \| 'og:title' \| 'specific' \| 'number'` | `'pathname'` | 页面与 GitHub Discussion 帖子之间的映射匹配策略。 |
| `term` | `string`（`<= 500` 字符） | `''` | `mapping: specific` 时**必填**（支持 `{legacyUid}` 模板占位符！）；`mapping: number` 时须为正整数字符串（如 `'42'`）。 |
| `strict` | `boolean` | `false` | 开启 giscus 严格标题哈希匹配，防止相似路径发生模糊搜索串帖。 |
| `reactions_enabled` | `boolean` | `true` | 是否启用评论区顶部的 GitHub Emoji 表态反应栏。 |
| `emit_metadata` | `boolean` | `false` | 是否允许 giscus iframe 向宿主窗口发送讨论元数据消息。 |
| `input_position` | `'top' \| 'bottom'` | `'bottom'` | 评论输入框置于评论列表上方（`top`）或下方（`bottom`）。 |
| `theme` | `'auto' \| 'light' \| 'dark' \| 'dark_dimmed'` | `'auto'` | 设为 `auto` 时实时跟随 Aurora 亮/暗主题切换，无需刷新页面！ |
| `lang` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | 设为 `auto` 时自动跟随当前页面语言（`en`、`zh-CN` 或 `zh-TW`）。 |
| `loading` | `'eager' \| 'lazy'` | `'eager'` | 建议保持 `eager`：Aurora 的 `CommentIsland` 本身已通过 `client:visible` 延迟到滚动至评论区附近才水合。 |

---

## 如何谨慎选择 `mapping` 映射策略

| 映射方式 | Discussion 匹配键 | 稳定性与迁移影响 |
| --- | --- | --- |
| `pathname` *（默认）* | 浏览器 `location.pathname`（如 `/post/raft/` 或 `/blog/cn/post/raft/`） | 开箱即用，英文版与 `/cn/` 中文版天然拥有各自独立的讨论帖；但日后修改 `site.base` 或文章 `slug` 会改变匹配路径。 |
| `url` | 完整页面 URL（含协议与域名） | 更换域名或在 `*.vercel.app` 预览分支访问时会映射到不同讨论帖，通常不如 `pathname` 稳妥。 |
| `title` / `og:title` | 页面 `<title>` 或 `og:title` | 修改文章标题或站点名称可能导致与旧讨论帖脱钩。 |
| `specific` + `term: "{legacyUid}"` | 按页动态展开的稳定 UID（英文页为 `<legacyUid>`，中文页为 `<legacyUid>:zh-CN`） | **不受域名、`site.base` 或 `slug` 改动影响**。注意：若将 `term` 写成固定普通字符串（不含 `{legacyUid}`），全站所有文章会共用同一个讨论帖！ |
| `number` + `term: "42"` | 指定编号第 `#42` 号 Discussion | 全站页面统一绑定到同一个指定编号的 Discussion。 |

## 使用边界说明

- **`site_meta.cdn: cn` 模式下不可用**：由于 giscus 必须通过外域 `https://giscus.app` iframe 连接 GitHub 服务，开启 `site_meta.cdn: cn` 时 Zod 会在构建期主动拦截 `comments.provider: giscus`。有严格同源合规需求的站点请改用自托管 [Waline](/cn/comments/waline) 或 [Twikoo](/cn/comments/twikoo)。
- **无侧栏最新评论**：giscus 未提供免鉴权的全库最新评论聚合接口，启用 giscus 时右侧栏最新评论区会保持整洁的空状态展示。
- **CSP 安全头放行**：若你在 Nginx / Cloudflare 配置了严格的 `Content-Security-Policy` 响应头，请在 `frame-src` 等指令中按 giscus 官方文档放行 `https://giscus.app`。
