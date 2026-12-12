# Valine（旧版兼容运行时）

Aurora 3.0 保留了锁定版本的 **Valine 1.5.3**（`valine@1.5.3` + `leancloud-storage@3.15.0`）客户端适配器，主要服务于已在 LeanCloud 积累大量历史评论的 Aurora 2.x 老站点，方便在不立即迁移评论数据库的前提下平滑升级至 Astro 架构。

::: tip 新建站点的选型建议
对于全新搭建的博客，优先推荐使用 **[giscus](/cn/comments/giscus)**（零服务端维护的 GitHub Discussions）、**[Waline](/cn/comments/waline)**（自带服务端鉴权防刷且数据库可自由迁移的 Valine 现代继任者）或 **[Twikoo](/cn/comments/twikoo)**。提示：Waline 服务端同样支持直接挂载你现有的 LeanCloud 评论表！
:::

## 1. LeanCloud 应用配置与安全准则

1. 在 LeanCloud 控制台创建或打开现有应用，获取公开的 **`App ID`** 与 **`App Key`**（Client Key）。
2. **严禁将 LeanCloud `Master Key` 填入 `_config.yml` 或任何 `PUBLIC_*` 变量！** 所有传入前端配置的值对浏览器访客完全公开。
3. 请务必在 LeanCloud 控制台配置 **Web 安全域名**（限制仅你的正式博客域名如 `https://blog.example.com` 可调用接口），并定期核查 `_Comment` 与 `Counter` 数据表的 ACL 读写权限。

## 2. 在 `_config.yml` 中配置 Valine

```yaml
comments:
  provider: valine
  valine:
    app_id: your-public-leancloud-app-id
    app_key: your-public-leancloud-app-key
    avatar: mp                                # mp | identicon | monsterid | wavatar | retro | robohash | blank | mm
    placeholder: Leave your thoughts behind~
    visitor: false                            # 设为 true 开启文章头部 LeanCloud 阅读量统计
    avatar_force: false
    language: auto                            # auto | en | zh-CN | zh-TW
    meta: [nick, mail]
    required_fields: [nick]
```

构建期也支持使用环境变量 `PUBLIC_VALINE_APP_ID` 与 `PUBLIC_VALINE_APP_KEY` 覆盖。

### 字段完整参考（`comments.valine`）

| 字段名 | 类型 | 默认值 | 校验规则与行为说明 |
| --- | --- | --- | --- |
| `app_id` | `string`（`<= 256` 字符） | `''` | LeanCloud 公开应用 `App ID`（环境变量覆盖：`PUBLIC_VALINE_APP_ID`）。 |
| `app_key` | `string`（`<= 256` 字符） | `''` | LeanCloud 公开客户端 `App Key`——**绝不可填写 Master Key**（环境变量覆盖：`PUBLIC_VALINE_APP_KEY`）。 |
| `avatar` | `'mp' \| 'identicon' \| 'monsterid' \| 'wavatar' \| 'retro' \| 'robohash' \| 'blank' \| 'mm'` | `'mp'` | 评论者 Gravatar 默认回退头像风格。 |
| `placeholder` | `string`（`<= 500` 字符） | `'Leave your thoughts behind~'` | 评论输入框占位提示语。 |
| `visitor` | `boolean` | `false` | 开启后在文章顶部渲染 `.leancloud_visitors` 阅读量徽章并向 LeanCloud `Counter` 表记录访问次数。 |
| `avatar_force` | `boolean` | `false` | 渲染评论时是否强制刷新拉取头像。 |
| `language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | `auto` 自动跟随当前页面语言（`en`、`zh-CN` 或 `zh-TW`）。 |
| `meta` | `'nick' \| 'mail' \| 'link'` 数组（最多 3 项） | `[nick, mail]` | 评论框展示的访客信息输入栏。 |
| `required_fields` | `'nick' \| 'mail' \| 'link'` 数组（最多 3 项） | `[nick]` | 提交评论前必填的访客字段。 |

---

## 3. 历史路径兼容与架构边界

- **与 Aurora 2.x 逐字符一致的无尾斜杠路径键**：Aurora 2.x 旧版在初始化 Valine 前会调用 `cleanPath()` 去除非根路径末尾的 `/`（例如传入 `/post/hello` 而非 `/post/hello/`）。Aurora 3 的 `commentIdentity('valine', ...)` 与文章顶部的 `.leancloud_visitors` 节点均完整复刻了这一去尾斜杠规则，确保老站 LeanCloud 中的 `_Comment` 评论与 `Counter` 阅读数无需改表即可无缝匹配！
- **`site_meta.cdn: cn` 模式下不可用**：由于 Valine 必须直接向第三方外部 LeanCloud 云服务发起跨域请求，当启用 `site_meta.cdn: cn` 严格同源模式时，Zod 会在构建期直接拒绝 `comments.provider: valine`。需要同源零外连部署的站点请迁移至自托管 [Waline](/cn/comments/waline) 或 [Twikoo](/cn/comments/twikoo)。
- **无侧栏最新评论与旧版 `admin` 字段说明**：Aurora 3 不通过前端直接裸查 LeanCloud 全表最新评论（右侧栏最新评论区展示空状态）；旧版 Aurora 2 的 `valine.admin` 配置项会被自动忽略并在终端给出提示。
