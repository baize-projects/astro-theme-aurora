# 环境变量完整参考

Aurora 3.0 支持通过**构建期环境变量**（可在部署平台后台、CI 工作流或本地根目录 `.env` 文件中参考 `.env.example` 配置）按部署环境覆盖 `_config.yml` 中的对应设置。

- **生效优先级**：非空环境变量 > `_config.yml` > Aurora 内置 Schema 默认值。
- **空值自动跳过**：未定义或值为空字符串（如 `PUBLIC_AURORA_TITLE=`）的变量不会覆盖 `_config.yml` 中已有的配置。
- **覆盖后统一走 Zod 严格校验**：环境变量注入发生在 `AuroraConfigSchema` 校验之前，因此格式非法的环境变量（如末尾漏写 `/` 的 `ASTRO_BASE`，或在 `site_meta.cdn: cn` 模式下传入跨源 URL）同样会在构建期立即报错拦截。

::: danger 静态站点公开可见性安全提醒
Aurora 3.0 构建的是纯静态站点，写入 `_config.yml`、`ASTRO_*` 或 `PUBLIC_*` 的所有配置值都会参与构建或直接输出到公开网页中。**严禁**将数据库密码、LeanCloud `Master Key`、OAuth `Client Secret`、GitHub 个人访问令牌（PAT）或付费大模型私钥放入上述变量中！
:::

---

## 1. 部署地址与构建流水线控制变量

| 环境变量名 | 覆盖目标字段 / 作用对象 | 合法取值格式 | 用途说明 |
| --- | --- | --- | --- |
| `ASTRO_SITE` | `site.url` | 仅含协议与主机名的 `http(s)://` 源站（如 `https://blog.example.com`） | 指定生产环境规范源站域名，用于生成 Canonical URL、OpenGraph、RSS、`sitemap.xml`、`robots.txt` 与 `llms.txt`。禁止附带子路径、查询串或 `#`。 |
| `ASTRO_BASE` | `site.base` | `'/'` 或首尾均带 `/` 的子路径（如 `'/my-blog/'`） | 指定全站路由、静态资源与 Pagefind 搜索请求的子目录挂载前缀。 |
| `ASTRO_CONFIG_FILE` | 配置文件读取路径 | 相对或绝对文件路径（默认 `_config.yml`） | 指定加载另一份 YAML 配置文件（常用于多环境预发构建或自动化测试）。 |
| `ASTRO_PATH_SLUG` | 文章默认路由模式 | `'slug'`（默认）或 `'uid'` | 当文章未显式指定 `permalink` 与 `permalinkMode` 时，设为 `uid` 可将默认规范路由切换为 `/post/<legacyUid>/`。 |
| `ASTRO_DEMO_BUILD` | 官方主题展示模式 | `'true'` 或 `'false'`（默认 `'false'`） | **仅限主题官方 Demo 预览构建使用。** 设为 `'true'` 时会排除普通用户文章（仅构建 `demo: true` 的展示文章），将作者名片、最新评论、友链与页脚统计替换为虚拟演示数据并关闭真实评论服务。个人博客生产环境切勿开启！ |

---

## 2. 站点信息、页脚备案与 Dia 覆盖变量（`PUBLIC_AURORA_*`）

| 环境变量名 | 覆盖 `_config.yml` 字段 | 合法取值格式 |
| --- | --- | --- |
| `PUBLIC_AURORA_TITLE` | `site.title` | 非空字符串（`1..120` 字符） |
| `PUBLIC_AURORA_SUBTITLE` | `site.subtitle` | 字符串（`0..240` 字符） |
| `PUBLIC_AURORA_AUTHOR` | `site.author` | 非空字符串（`1..120` 字符） |
| `PUBLIC_AURORA_DESCRIPTION` | `site.description` | 字符串（`0..500` 字符） |
| `PUBLIC_AURORA_LOCALE` | `site.language` | `en`、`zh-CN`、`zh-TW`（旧版 `cn`、`zh`、`tw` 自动规范化） |
| `PUBLIC_AURORA_AVATAR` | `site.avatar` | 本地 `/...` 路径或 `http(s)://` URL（`cn` 模式下须同源） |
| `PUBLIC_AURORA_LOGO` | `site.logo` | 本地 `/...` 路径或 `http(s)://` URL（`cn` 模式下须同源） |
| `PUBLIC_AURORA_STARTED_DATE` | `site.started_date` | 真实日历日期 `YYYY-MM-DD` |
| `PUBLIC_AURORA_DIA` | `dia.enabled` | 显式布尔字符串：`true`、`false`、`1`、`0`、`yes`、`no`、`on`、`off`（不区分大小写；其他非空字符串会直接报错） |
| `PUBLIC_AURORA_PAGE_VIEWS` | `footer.statistics.page_views` | 静态展示文本（`0..40` 字符） |
| `PUBLIC_AURORA_UNIQUE_VISITORS` | `footer.statistics.unique_visitors` | 静态展示文本（`0..40` 字符） |
| `PUBLIC_AURORA_BEIAN_NUMBER` | `footer.beian.number` | ICP 备案号文本（`0..100` 字符） |
| `PUBLIC_AURORA_BEIAN_LINK` | `footer.beian.link` | 绝对 `http(s)://` URL |
| `PUBLIC_AURORA_POLICE_BEIAN_NUMBER` | `footer.beian.police_number` | 公安联网备案号文本（`0..120` 字符） |
| `PUBLIC_AURORA_POLICE_BEIAN_LINK` | `footer.beian.police_link` | 绝对 `http(s)://` URL |

---

## 3. 评论系统公开客户端覆盖变量

| 环境变量名 | 覆盖 `_config.yml` 字段 | 合法取值格式 |
| --- | --- | --- |
| `PUBLIC_COMMENT_PROVIDER` | `comments.provider` | `none`、`giscus`、`waline`、`twikoo` 或 `valine` |
| `PUBLIC_WALINE_SERVER_URL` | `comments.waline.server_url` | `http(s)://` 地址或本站 `/...` 反代路径（`cn` 模式下必须同源） |
| `PUBLIC_TWIKOO_ENV_ID` | `comments.twikoo.env_id` | HTTP(S) 地址、`/...` 反代路径，或（仅 `en` 模式）腾讯云 CloudBase 环境 ID |
| `PUBLIC_TWIKOO_REGION` | `comments.twikoo.region` | 可选腾讯云地域（`0..80` 字符） |
| `PUBLIC_VALINE_APP_ID` | `comments.valine.app_id` | LeanCloud 公开 `App ID`（`<= 256` 字符） |
| `PUBLIC_VALINE_APP_KEY` | `comments.valine.app_key` | LeanCloud 公开客户端 `App Key`（`<= 256` 字符，**严禁填 Master Key**） |

*（注：`giscus` 的公开仓库与分类 ID 直接在 `_config.yml` 的 `comments.giscus` 下配置；已废弃的 `GITALK_*` 与 `PUBLIC_GITALK_*` 变量会被直接忽略并输出迁移提示，不会读取或序列化其内容。）*

---

## 4. 自动化测试与 CI 内部变量

以下变量仅供仓库自带的 Playwright 浏览器回归测试套件（`pnpm test:browser`、`pnpm test:browser:pages` 等）使用，个人博客常规部署无需设置：

| 环境变量名 | 消费位置 | 用途说明 |
| --- | --- | --- |
| `PLAYWRIGHT_ORIGIN` | `playwright.config.ts` | 本地测试静态服务源站地址（默认 `http://127.0.0.1:4321`） |
| `PLAYWRIGHT_BASE_PATH` | `tests/browser/*.spec.ts` | 子路径冒烟测试挂载前缀（如 `/config-smoke`、`/giscus-smoke`） |
| `PLAYWRIGHT_PAGES` | `tests/browser/pages.spec.ts` | 启用针对「VitePress 文档站 + `/demo/` 预览站」组合产物的端到端测试 |
| `PLAYWRIGHT_DEV` | `tests/browser/cdn*.spec.ts` | 针对 `astro dev` 开发中间件执行浏览器校验 |
| `ASTRO_PREFLIGHT_TESTS` | `src/pages/preflight/[suite].astro` | 在预检测试构建中输出内部组件隔离测试页面 |
