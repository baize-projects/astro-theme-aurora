# 故障排查手册

遇到构建或线上显示异常时，请先在本地干净环境完整跑通一次静态类型检查与生产构建，缩小排查范围：

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm build
pnpm preview
```

绝大多数实际问题都集中在这四个层面：**YAML / Zod 配置校验拦截**、**`site.url` 与 `site.base` 子路径错配**、**`site_meta.cdn: cn` 严格同源策略限制**，或**外部评论 / AI 接口跨域（CORS）不通**。

---

## 1. 配置文件与构建期报错排查

| 报错信息 / 现象 | 根本原因 | 解决方式 |
| --- | --- | --- |
| `Unable to parse _config.yml (line X, column Y): invalid YAML syntax.` | 十六进制颜色 `#` 未加引号被当成注释、出现重复键名或混用了 Tab 缩进。*（为防止旧配置中的密钥泄露到 CI 日志，Aurora 不会在报错中回显配置原文片段。）* | 给所有 `#RRGGBB` 颜色（`color_1: '#24c6dc'`）与日期（`started_date: '2025-01-01'`）加上引号，统一使用 2 空格缩进并删除重复键。 |
| `Aurora configuration error: <path>: unknown key: ...` | 在启用 `.strict()` 的标准配置节中存在拼写错误或已废弃字段。 | 对照报错指出的字段路径查阅[基础配置与完整 Schema 清单](/cn/configs/general)。 |
| `site.url: must be an origin without a path, query, or fragment` | 在 `site.url`（或 `ASTRO_SITE`）中多写了子目录（如 `https://user.github.io/blog/`）。 | `site.url` 仅保留 `https://user.github.io`，将 `/blog/` 移入 `site.base: /blog/`。 |
| `site.base: must be a safe absolute base path ending in /` | `site.base`（或 `ASTRO_BASE`）漏写了开头或结尾的 `/`（如写成了 `/blog` 或 `blog/`）。 | 子路径必须首尾均带斜杠：`/blog/`。 |
| `site.timezone must be a valid IANA timezone identifier` | 使用了 `CST`、`+08:00` 等非标准 IANA 时区缩写。 | 改用标准 IANA 标识符，例如 `Asia/Shanghai`、`Asia/Taipei`、`America/New_York` 或 `UTC`。 |
| 修改 `_config.yml` 后重新构建却不生效 | 本地 `.env` 或托管平台环境变量中设置了非空的 `ASTRO_*` 或 `PUBLIC_AURORA_*` 覆盖了 YAML。 | 检查 `.env` 与部署平台后台的环境变量，删除或同步修改对应覆盖项后重构建。 |
| `Route collision: /... is claimed by A and B` | 同语种下两篇文章的 `slug`、`permalink` 或 `legacyPermalinks` 路径重叠，或自定义 `permalink` 占用了主题保留前缀（`/tags/`、`/moments/`、`/og/` 等）。 | 修改冲突的 `slug` / `permalink` / `aliases`；可在正常构建后查看 `dist/route-manifest.json` 核对全站路径。 |
| `Translation key collision: "..." in zh-CN is claimed by A and B` | 同一语种（`lang` 相同）的两篇文章填了相同的 `translationKey`。 | 确保每组译文对使用唯一的 `translationKey`，并检查译文文件是否漏改了 `lang: zh-CN`。 |

---

## 2. 页面缺失、样式 404 与搜索无结果

| 异常现象 | 排查步骤与修复方案 |
| --- | --- |
| **网页能打开但样式丢失，CSS / JS / 图片全部 404** | 实际部署挂载路径与 `site.base` / `ASTRO_BASE` 不一致。GitHub 项目子路径站（`https://user.github.io/repo/`）必须设置 `base: /repo/`；绑定独立根域名（`https://blog.example.com/`）必须设置 `base: /`。修正后重新构建部署。 |
| **新建的 Markdown 文章在首页与归档里看不到** | 1）检查 Frontmatter 是否设置了 `draft: true`、`hidden: true`、`published: false` 或 `demo: true`；<br>2）核对 `lang` 字段：标记 `lang: zh-CN` 的文章发布在 `/cn/` 路由下而非英文首页 `/`！（若设置了 `site.multi_language: false`，则仅构建 `lang: en` 文章。） |
| **部署后显示 "Aurora Demo" 头像、Mira Chen 评论与 7 条演示友链** | 构建环境变量误开了 `ASTRO_DEMO_BUILD=true`，或误执行了 `pnpm demo:build` / `pnpm pages:build`。请移除 `ASTRO_DEMO_BUILD`，始终使用 `pnpm build` 生成的 `dist/` 部署个人博客。 |
| **按下 `Cmd/Ctrl + K` 或在 `/search/` 搜索提示索引不可用或搜不到新文章** | 构建命令误填成了裸 `astro build` 而非 `pnpm build`，导致跳过 `pagefind --site dist` 索引生成步骤。请确保部署平台 Build Command 为 `pnpm build`。 |
| **点击顶部语言切换器跳回了 `/cn/` 首页而非对应译文页** | 两篇译文文件必须填写完全一致的 `translationKey`、设置不同的 `lang`（`en` 与 `zh-CN` / `zh-TW`），且 `i18n.locales` 包含该目标语言、`site.multi_language` 为 `true`。 |

---

## 3. `site_meta.cdn: cn` 严格同源模式常见报错

| 报错 / 现象 | 原因说明与解决方式 |
| --- | --- |
| `must be same-origin with site.url (or a local /... asset path) when site_meta.cdn is cn` | `site.avatar`、`site.logo`、`dia.avatar`、`dia.live2d_url`、`authors.*.avatar`、`sponsor.methods[].qr`、`links[].avatar` 或 `moments[].images[]` 中填了外链图片 URL。请将图片下载放入 `public/images/` 并改填 `/images/...`。 |
| `giscus / valine is unavailable when site_meta.cdn is cn` | giscus 与 Valine 强依赖外域第三方服务。请将 `comments.provider` 改为自托管同源 `waline`、`twikoo` 或 `none`；若允许访问公共外网，可将 `site_meta.cdn` 改回 `en`。 |
| `cn` 模式下 `comments.twikoo.env_id` 或 `comments.waline.server_url` 校验不通过 | `cn` 模式要求评论接口必须与 `site.url` 完全同源，或通过 Nginx / Caddy 挂载到本站 `/api/twikoo`、`/api/waline` 等相对子路径（配置模板见[同源评论反向代理示例](/cn/deploy/domains-and-base#同源评论反向代理配置示例-nginx-自托管-twikoo-waline)）。 |
| Markdown 中的外链图片不显示，或 Live2D / AI 对话 / 视频嵌入 iframe 未激活 | 这是 `site_meta.cdn: cn` 零外连安全策略的预期行为：`rehypeSecurity` 自动剔除跨源自动加载媒体属性、`RichEmbedIsland` 禁用外部 iframe、`DiaIsland` 自动切换为本地静态立绘与离线工具箱。请将正文配图存放在 `public/` 本地目录下。 |

---

## 4. Dia（DeepSeek-chan 大肥鱼）与评论异常排查

| 异常现象 | 排查步骤与修复方案 |
| --- | --- |
| **左下角看不到大肥鱼 / Dia 看板娘** | 1）确认 `_config.yml` 中 `dia.enabled: true`（且环境变量 `PUBLIC_AURORA_DIA` 未设为 `false`）；<br>2）确认当前窗口宽度 `> 767px`（手机窄屏自动隐藏以保护阅读视野）；<br>3）检查左下角是否处于最小化状态（点击 `🐟` 胶囊即可恢复）。 |
| **大肥鱼只显示静态立绘图片，没有启用 Live2D 动态模型** | 以下四种场景会自动跳过 WebGL Live2D 加载：配置了非空 `dia.avatar` 自定义图片、启用了 `site_meta.cdn: cn`、操作系统开启了「减弱动态效果（`prefers-reduced-motion: reduce`）」，或访客当前网络无法访问 `cubism.live2d.com` / `cdn.jsdelivr.net`（此时静态立绘会自动无感兜底）。 |
| **大肥鱼 AI 伴读抽屉提示离线或请求失败** | 若标题旁状态点为灰色离线态，请检查 `dia.ai.enabled: true` 且 `site_meta.cdn: en`；若提问后报错，请打开浏览器开发者工具 Network 面板检查 `dia.ai.endpoint` 是否配置了允许本站域名的 CORS 响应头，或网关是否返回了 `401` / `429` 限流状态码。 |
| **迁移或部署后 giscus 没有匹配到老评论而是新建了空白讨论** | 使用默认的 `mapping: pathname` 时，修改 `site.base` 或文章 `slug` 会改变路径键。请核对 GitHub Discussion 标题与 `dist/route-manifest.json`，或改用不受路径影响的 `mapping: specific` + `term: '{legacyUid}'`。 |
| **右侧栏「最新评论」一直显示空状态** | 仅 **Waline** 与 **Twikoo** 支持拉取全站最新评论（`giscus` 与 `valine` 固定展示空状态）。使用 Waline / Twikoo 时，请确认 `comments.recent_comments.enabled: true`、评论服务端已放行博客域名的 CORS 跨域请求，且库中存在已审核通过的公开评论。 |
