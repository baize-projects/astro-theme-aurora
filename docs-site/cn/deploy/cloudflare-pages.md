# 部署到 Cloudflare Pages

Cloudflare Pages 可直接托管 Aurora 编译生成的 `dist/` 纯静态目录，无需编写任何 Workers 函数即可享受全球边缘缓存、自动 HTTPS 证书以及零冷启动访问体验。

## 方式一：连接 Git 仓库自动构建

1. 登录 **Cloudflare 控制台 → Workers & Pages → 创建 → Pages → 连接到 Git**，授权并选择你的博客仓库。
2. 填写 **构建设置（Build settings）**：
   - **生产分支（Production branch）**：`main`（或你的正式发布分支）
   - **框架预设（Framework preset）**：`Astro`
   - **构建命令（Build command）**：`pnpm build`
   - **构建输出目录（Build output directory）**：`dist`
3. 展开 **环境变量（Environment variables）**，配置 Node 版本与站点正式源站地址：

| 变量名 | 示例值 | 用途说明 |
| --- | --- | --- |
| `NODE_VERSION` | `22.13.0` | 指定 Cloudflare 构建容器使用 Node `>= 22.13.0` |
| `ASTRO_SITE` | `https://blog.example.com` | 正式生产域名（未绑定自定义域名时可先填 `https://<项目名>.pages.dev`） |
| `ASTRO_BASE` | `/` | 根路径部署 |

::: tip Cloudflare 构建镜像的 pnpm 版本匹配
仓库 `package.json` 已声明 `"packageManager": "pnpm@11.19.0"`，Cloudflare Pages v2 构建镜像会通过 Corepack 自动启用对应版本。若旧项目构建镜像提示 pnpm 版本过低，可添加环境变量 `ENABLE_EXPERIMENTAL_COREPACK=1`，或将构建命令写为 `corepack enable && pnpm build`。
:::

## 方式二：通过 GitHub Actions 构建并直传（Wrangler Direct Upload）

如果你希望在发布前先在 GitHub Actions 中执行完整的 `pnpm test` 校验，或完全锁定 CI 构建环境，可在 GitHub Actions 中构建 `dist/` 后通过 `wrangler pages deploy` 直接推送产物：

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22.13.0'
      - run: corepack enable
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
        env:
          ASTRO_SITE: https://blog.example.com
          ASTRO_BASE: /
      - name: 上传 dist 至 Cloudflare Pages
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy dist --project-name=my-aurora-blog --branch=main
```

## 自定义域名、统计脚本与边缘加速注意事项

- **自定义域名生效后触发重构建**：在 Cloudflare Pages 的 **Custom domains** 绑定自定义域名并更新 `site.url`（或 `ASTRO_SITE`）后，请触发一次重新构建，确保 `/sitemap.xml`、`/rss.xml`、`/llms.txt` 与 HTML 中的 `<link rel="canonical">` 指向你的正式域名而非 `*.pages.dev`。
- **避免重复注入 Cloudflare Web Analytics**：Cloudflare 控制台自带一键注入 Web Analytics 的开关，而 Aurora 的 `_config.yml` 也内置了 `analytics.cloudflare`。两者**二选一**即可，请勿同时开启以免重复加载 `beacon.min.js`。使用 Aurora 内置的 `analytics.cloudflare` 还能额外自动尊重访客浏览器的 `Do Not Track` / `GPC` 隐私信号，并在 `site_meta.cdn: cn` 模式下自动关闭。
- **关闭 Rocket Loader**：如果自定义域名启用了 Cloudflare CDN 代理（橙色云朵），请保持旧版 **Rocket Loader** 处于关闭状态——Astro 的按需水合岛屿已采用原生现代 ES Module 异步分包加载，无需任何第三方脚本改写器介入。
