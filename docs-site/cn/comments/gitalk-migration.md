# 从 Gitalk 迁移至 giscus

Aurora 3.0 **已彻底移除 Gitalk 浏览器运行时**。

## 为什么移除 Gitalk？

上游 Gitalk 1.8 需要在前端页面中直接明文携带 GitHub OAuth 应用的 **`clientSecret`** 来完成浏览器端登录换票。在纯静态博客中分发 `clientSecret` 意味着任何打开网页的访客都能直接读取你的 OAuth 密钥。为了从架构根源消除凭据暴露风险，Aurora 3.0 不再兼容 Gitalk 运行时，全面转向基于官方 GitHub App 授权与 GitHub Discussions 的 **[giscus](/cn/comments/giscus)**。

### Aurora 3 对旧版 Gitalk 残留配置的安全脱敏机制

- **`_config.yml` 中的顶层 `gitalk:` 配置块**：`normalizeLegacyConfig()` 一旦检测到该键，会**在读取或序列化任何子字段之前直接将其整块丢弃**，仅在终端输出一条迁移警告，确保旧配置里残留的 `clientSecret` 绝不会进入构建日志或静态产物。
- **`PUBLIC_GITALK_*` 或 `GITALK_*` 环境变量**：同样在读取值之前直接忽略并输出警告。
- **`comments.provider: gitalk`**：构建会立即报错中断，并输出中英本地化提示引导迁移至 giscus。

---

## 六步迁移实战：GitHub Issues → GitHub Discussions

Gitalk 将评论保存在 **GitHub Issues** 中，而 giscus 读取的是 **GitHub Discussions**。仅仅修改 `_config.yml` 并不会自动搬运旧评论，转换后的 Discussion 标题还必须与你选定的 giscus `mapping` 匹配。请按以下六步稳妥执行迁移：

### 第一步：在修改标题或 Slug 前盘点历史身份键

在 Aurora 2.x（`hexo-plugin-aurora`）中，每篇文章通常通过以下两种键之一关联 Gitalk Issue（对应源码 `src/lib/migration/gitalk.ts` 中的 `legacyGitalkIdentity()`）：

1. **标题 MD5 哈希（`uid` 模式）**：
   - 计算公式为：`MD5("post_uid___" + 原始文章标题)`（独立页面为 `MD5("page_uid___" + 原始页面标题)`），不对标题做空格裁剪或 Unicode 归一化。
   - **重要提示**：如果你打算在 Aurora 3 中修改某篇老文章的 `title`，请务必先将该文章旧标题对应的 MD5 值固化到 Frontmatter 中：
     ```yaml
     legacyUid: 6f8d2c9e1a4b... # 锁定历史 UID，此后随意润色 title 也不会改变身份键
     ```
2. **历史 URL 路径（`pathname` 模式）**：
   - 如 `/post/my-old-slug/` 或 `/2023/05/my-post.html`。请在 Frontmatter 的 `legacyPermalinks` 中保留旧路径。

运行一次 `pnpm build` 后打开 `dist/route-manifest.json`，即可直接导出全站所有文章的 `legacyUid`、`commentId`、`commentPath` 与 `aliases` 清单。

### 第二步：开启 GitHub Discussions 并安装 giscus App

1. 打开存放旧 Gitalk Issues 的**公开（Public）** GitHub 仓库，在 **Settings → General → Features** 中勾选开启 **Discussions**。
2. 为该仓库安装官方 **[giscus GitHub App](https://github.com/apps/giscus)**。
3. 访问 **[https://giscus.app/zh-CN](https://giscus.app/zh-CN)** 获取 `repo_id` 与目标讨论分类的 `category_id`。

### 第三步：将历史 Issues 转换为 Discussions

在 GitHub Issue 页面右侧栏点击官方的 **Convert issue to discussion**（议题较少时可手动逐条转换；历史议题较多时可通过 GitHub GraphQL API 的 `convertIssueToDiscussion` 接口编写一次性批量转换脚本），将其转入目标分类。批量操作前建议先备份仓库 Issues 元数据。

### 第四步：对齐 Discussion 标题与 giscus `mapping` 配置

在 `_config.yml` 中从以下两种推荐映射方案中择一配置，并确认转换后的 Discussion 标题与匹配键一致：

::: code-group
```yaml [方案 A：Pathname 路径映射（默认）]
comments:
  provider: giscus
  giscus:
    repo: username/blog-comments
    repo_id: R_kgDOExample123
    category: General
    category_id: DIC_kwDOExample456
    mapping: pathname
    strict: false
```

```yaml [方案 B：按页展开稳定 UID 映射]
comments:
  provider: giscus
  giscus:
    repo: username/blog-comments
    repo_id: R_kgDOExample123
    category: General
    category_id: DIC_kwDOExample456
    mapping: specific
    term: '{legacyUid}'
    strict: false
```
:::

- **使用 `mapping: pathname` 时**：转换后的 Discussion 标题须与实际部署后的浏览器路径一致（例如根站点为 `/post/my-slug/`，项目子路径站 `site.base: /my-blog/` 则包含前缀 `/my-blog/post/my-slug/`）。
- **使用 `mapping: specific` 配合 `term: '{legacyUid}'` 时**：Aurora 会在每篇文章上将 `{legacyUid}` 动态展开为该页专属的 `commentId`（英文页为 `<legacyUid>`，简中页为 `<legacyUid>:zh-CN`，繁中页为 `<legacyUid>:zh-TW`），不受日后更换域名、`site.base` 或文章 `slug` 的影响；只需确保转换后的 Discussion 标题与该 UID 一致即可。
  ::: warning 切勿在 `mapping: specific` 下遗漏 `{legacyUid}` 占位符
  如果把 `term` 写成固定普通字符串（例如 `term: 'my-blog'`），全站所有文章将全部指向**同一个** Discussion！请务必写成 `term: '{legacyUid}'`。
  :::

### 第五步：吊销并删除旧 Gitalk OAuth App 密钥

旧版站点下线后，请立即前往 **GitHub Settings → Developer settings → OAuth Apps**，删除或重置当年为 Gitalk 创建的 OAuth Application，彻底作废曾在前端公开暴露过的历史 `clientSecret`。

### 第六步：在预览环境抽样验收

正式切换生产域名流量前，抽查 3–5 篇包含历史评论的代表性老文章（含英文、`/cn/` 中文及带自定义 `permalink` 的文章），确认历史讨论楼层正确显示并尝试使用 giscus 发表一条测试回复。
