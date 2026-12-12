# 部署到 Vercel

Vercel 原生支持 Astro 静态项目，能够自动拉取 Git 仓库构建并将 `dist/` 分发至全球边缘节点，同时提供自动 HTTPS 证书与 PR 预览环境。

## 1. 设置生产域名与 Base 路径

Vercel 站点通常直接挂载在根路径 `/` 下。推荐在根目录 `_config.yml` 中配置你的正式域名：

```yaml
site:
  url: https://blog.example.com
  base: /
```

如果你希望不在仓库中硬编码域名，也可以在 Vercel 控制台（**Settings → Environment Variables**）设置构建环境变量覆盖：

| 变量名 | Production 生产环境值 | 说明 |
| --- | --- | --- |
| `ASTRO_SITE` | `https://blog.example.com` | 构建期覆盖 `site.url`（仅填协议 + 域名，不含路径） |
| `ASTRO_BASE` | `/` | 构建期覆盖 `site.base` |

## 2. 在 Vercel 导入并配置构建参数

1. 登录 Vercel 控制台，点击 **Add New… → Project**，导入你的博客 Git 仓库。
2. 核对 **Build and Output Settings**：
   - **Framework Preset**：`Astro`
   - **Install Command**：`pnpm install --frozen-lockfile`
   - **Build Command**：`pnpm build`（**注意**：请务必保持 `pnpm build` 而非单独的 `astro build`，否则会跳过 KaTeX 样式复制与 Pagefind 全文搜索索引构建！）
   - **Output Directory**：`dist`
3. 进入 **Settings → General → Node.js Version**，选择 **`22.x`**。
4. 保持仓库 `package.json` 中的 `"packageManager": "pnpm@11.19.0"` 字段不变，Vercel 会通过 Corepack 自动匹配该锁定的 pnpm 版本。

## 3. 绑定自定义域名与预览分支注意事项

- 在 **Settings → Domains** 中绑定自定义域名。如果你在首次使用默认的 `*.vercel.app` 域名构建之后才绑定新域名并修改了 `site.url` / `ASTRO_SITE`，请务必在域名生效后点击 **Redeploy** 重新触发一次生产构建，确保 `/sitemap.xml`、`/rss.xml`、`/llms.txt` 与 OpenGraph 图片绝对地址全部更新为正式自定义域名。
- **PR 预览环境与评论映射提示**：Vercel 会为每个分支生成独立的 `*.vercel.app` 预览域名。若启用 `giscus` 评论，推荐使用 `mapping: pathname` 或 `mapping: specific`（配合 `term: "{legacyUid}"`），避免使用对域名敏感的 `mapping: url`。

## 4. 可选静态缓存头优化（`vercel.json`）

Aurora 默认输出标准目录路由（`dist/post/<slug>/index.html`）以及 `.html` / `.htm` 历史兼容跳转文件，Vercel 默认静态路由无需额外重写规则即可完整托管。如需为带哈希的构建资源开启长效缓存，可在仓库根目录可选添加 `vercel.json`：

```json
{
  "headers": [
    {
      "source": "/_astro/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

## 部署后验收

首次生产构建完成后，请依次检查：
- 打开 `/`、`/cn/` 与 `/search/`（按下 `Cmd/Ctrl + K` 输入关键词确认 Pagefind 搜索索引工作正常）。
- 访问 `https://blog.example.com/robots.txt` 与 `https://blog.example.com/sitemap.xml`，确认其中的域名均为正式生产域名。
- 如需通过主站反向代理将博客挂载到子目录（如 `/blog/`），请参考[域名、Base 路径与 CN 模式](/cn/deploy/domains-and-base)。
