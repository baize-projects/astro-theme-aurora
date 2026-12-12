# 部署到 GitHub Pages

GitHub Pages 共有三种常见的域名挂载形态。构建前只要将 `site.url` 与 `site.base` 正确配对，全站样式表、Pagefind 搜索分片、文章配图、多语言切换与 RSS 订阅源即可零 404 正常运行。

## 1. 确认你的 GitHub Pages 地址形态

| 部署类型 | 仓库名称示例 | 最终访问地址 | `site.url` / `ASTRO_SITE` | `site.base` / `ASTRO_BASE` |
| --- | --- | --- | --- | --- |
| **个人 / 组织主页站** | `<username>.github.io` | `https://<username>.github.io/` | `https://<username>.github.io` | `/` |
| **普通项目子路径站** | `my-blog` | `https://<username>.github.io/my-blog/` | `https://<username>.github.io` | `/my-blog/` |
| **绑定自定义域名** | 任意仓库名 | `https://blog.example.com/` | `https://blog.example.com` | `/` |

::: warning 项目子路径站的拆分规则
当访问地址形如 `https://alice.github.io/notes/` 时，`site.url` 只能填源站 **`https://alice.github.io`**，`site.base` 必须填 **`/notes/`**（首尾斜杠均不可省略）。切勿把 `/notes` 写进 `site.url` 中，Aurora 的 Zod 校验器会主动拦截带路径的 `site.url`，从根源防止资源路径重复拼接！
:::

## 2. 将 Pages 发布源切换为 GitHub Actions

1. 打开你的 GitHub 博客仓库，进入 **Settings → Pages**。
2. 在 **Build and deployment → Source** 下拉框中选择 **GitHub Actions**（**不要**选 "Deploy from a branch"，否则 GitHub 会尝试用 Jekyll 而非 Astro + Pagefind 构建）。

## 3. 创建生产部署工作流

在仓库中新建 `.github/workflows/deploy-pages.yml`。下方工作流直接利用官方 `actions/configure-pages@v5` 自动推导 `ASTRO_SITE` 与 `ASTRO_BASE`——无论你当前是 `<username>.github.io` 根站点、`/my-blog/` 项目子路径站，还是日后随时绑定了自定义域名，都无需手动改动工作流代码！

```yaml
name: Deploy Aurora Blog to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: 检出仓库代码
        uses: actions/checkout@v4

      - name: 安装 Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: '22.13.0'

      - name: 启用 Corepack 锁定 pnpm 版本
        run: corepack enable

      - name: 安装依赖
        run: pnpm install --frozen-lockfile

      - name: 读取 GitHub Pages 域名与路径元数据
        id: pages
        uses: actions/configure-pages@v5

      - name: 构建静态博客与 Pagefind 搜索索引
        env:
          ASTRO_SITE: ${{ steps.pages.outputs.origin }}
          ASTRO_BASE: ${{ steps.pages.outputs.base_path }}/
        run: pnpm build

      - name: 上传 Pages 静态产物
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: 发布至 GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

::: tip 末尾斜杠自动兼容说明
当站点位于根路径时，`steps.pages.outputs.base_path` 为空字符串，<code v-pre>${{ steps.pages.outputs.base_path }}/</code> 展开为 `/`；当站点位于项目子路径时，`base_path` 为 `/my-blog`，展开后恰好为 `/my-blog/`，严格满足 Aurora 的 `basePath` 校验规则。
:::

## 4. 绑定自定义域名注意事项

1. 按 GitHub 官方文档在域名服务商处添加 `CNAME`（子域名指向 `<username>.github.io`）或 `A` / `AAAA` 记录（裸根域名）。
2. 在仓库 **Settings → Pages → Custom domain** 填入你的域名并勾选 **Enforce HTTPS**。
3. 若使用了上方 `actions/configure-pages@v5` 工作流，直接手动触发一次 **Re-run all jobs** 即可自动按新域名与 `base: /` 重新生成全站链接；若你在本地构建或自定义脚本中固定传参，请同步把 `_config.yml` 更新为 `url: https://blog.example.com` 与 `base: /`。

## Fork 主题上游仓库时的特别提醒

如果你是直接 Fork `astro-theme-aurora` 仓库来搭建个人博客，推送到 `main` 分支前请检查 `.github/workflows/`：主题官方仓库内置的工作流会调用 `pnpm pages:build` 同时构建「VitePress 官方文档 + `/demo/` 主题预览站」。用作个人博客时，请将其替换为上方的 `pnpm build` 标准工作流，这样构建出的就是纯粹属于你自己的个人博客站点。
