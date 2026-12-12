# Twikoo

[Twikoo](https://twikoo.js.org/)（锁定版本 `twikoo@2.0.8`）是 Aurora 3.0 的一等公民评论集成，自带轻量级前端内联管理面板、Cap 工作量证明（PoW）验证码防护、文章头部**实时阅读量（`#twikoo_visitors`）**、右侧栏**最新评论（Recent Comments）**，并在 `site_meta.cdn: cn` 模式下提供全套零外连本地资源打包。

## 1. 部署 Twikoo 服务端

Aurora 支持对接 Twikoo 官方文档中的两种后端部署形态：

1. **私有自托管 HTTP(S) 服务端（强烈推荐，同时兼容 `en` 与 `cn` 模式）**：
   - 参考 Twikoo 官方[快速上手文档](https://twikoo.js.org/quick-start.html)，使用 Docker（`imaegoo/twikoo`）、Node.js 云主机、Vercel 或 Cloudflare 部署 `tkserver`。
   - 部署成功后，首次在博客页面打开评论框，点击评论区右上角的小齿轮图标（`⚙️`）**立即设置管理员密码**。
2. **腾讯云开发 CloudBase 环境 ID（仅限 `site_meta.cdn: en` 模式）**：
   - 按 Twikoo 云开发流程创建环境后，将环境 ID 填入 `env_id`（按需填写 `region`，如 `ap-shanghai` 或 `ap-guangzhou`）。

## 2. 在 `_config.yml` 中连接 Twikoo

```yaml
comments:
  provider: twikoo
  recent_comments:
    enabled: true
    count: 5
  twikoo:
    env_id: https://twikoo.example.com # 同源反代填 `/api/twikoo`；EN 模式下也可填腾讯云环境 ID
    region: ''                         # 可选腾讯云地域（如 ap-shanghai）；HTTP(S) 地址留空即可
    language: auto                     # auto | en | zh-CN | zh-TW
```

构建期也支持通过 `PUBLIC_TWIKOO_ENV_ID` 与 `PUBLIC_TWIKOO_REGION` 环境变量覆盖。

### 字段完整参考（`comments.twikoo`）

| 字段名 | 类型 | 默认值 | 校验规则与行为说明 |
| --- | --- | --- | --- |
| `env_id` | `string`（`<= 500` 字符） | `''` | Twikoo 服务端 HTTP(S) URL、本站 `/...` 反向代理路径，或（仅限 `site_meta.cdn: en` 模式下）腾讯云 CloudBase 环境 ID。环境变量覆盖：`PUBLIC_TWIKOO_ENV_ID`。 |
| `region` | `string`（`<= 80` 字符） | `''` | 可选腾讯云 CloudBase 地域标识（如 `ap-shanghai`）；使用 HTTP(S) 地址时保持为空字符串。环境变量覆盖：`PUBLIC_TWIKOO_REGION`。 |
| `language` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | `auto` 自动跟随当前页面语言（`en`、`zh-CN` 或 `zh-TW`）。 |

---

## 3. 自动联动的主题增强能力

当配置 `comments.provider: twikoo` 且 `env_id` 有效时：
- **文章头部阅读量统计**：文章顶部信息栏自动挂载 `#twikoo_visitors` 节点，由 Twikoo 客户端实时回填当前文章阅读数。
- **右侧栏最新评论（Recent Comments）**：侧栏进入视口时自动调用 `twikoo.getRecentComments()` 获取全站最新评论，并精准还原对应语言的文章标题与链接。

---

## 4. `site_meta.cdn: cn` 全链路本地同源打包

上游 Twikoo 2.x 默认会在运行时按需从公共 CDN 拉取代码高亮语言包、表情清单与 Cap 验证码组件。开启 `site_meta.cdn: cn` 后，Aurora 构建流水线（`scripts/copy-prism-assets.mjs` 与 `scripts/copy-comment-assets.mjs`）会将以下全部子资源随 `dist/` 本地化打包并自动完成 `site.base` 路径改写：

| Twikoo 运行时依赖项 | `site_meta.cdn: cn` 模式下的本地同源输出路径 |
| --- | --- |
| **Twikoo 客户端核心包** | `/_astro/twikoo/`（已预置改写所有内部资源引用路径） |
| **PrismJS 代码高亮语法与主题**（`prismCdn`） | `/_astro/prismjs/1.28.0/components/` 与 `/_astro/prismjs/1.28.0/themes/` |
| **OwO 表情面板数据** | 内置纯 Unicode 颜文字表情集 `twikoo-owo.json`（不请求任何外部图片 CDN） |
| **Cap WASM 工作量证明验证码**（`@cap.js/widget` + `@cap.js/wasm` + `pako`） | `/_astro/twikoo/` 本地同源 WASM 与前端组件 |

### `cn` 模式下的同源接口要求

在 `site_meta.cdn: cn` 模式下，`comments.twikoo.env_id` **必须**满足以下任一形式：
- 以 `/` 开头的本站相对反向代理路径（如 `/api/twikoo`，通过 Nginx / Caddy 转发至本机或内网 `tkserver` 端口）；
- 与 `site.url` 完全同源（协议 + 域名 + 端口完全一致）的 `http(s)://` URL。

在 `cn` 模式下填写腾讯云 CloudBase 环境 ID 或跨域名外部地址会在构建期被 Zod 直接拦截报错，确保整站运行时零第三方外域连接。
