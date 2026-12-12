# 文章与阅读体验（`article`、`sponsor` & `copy_protection`）

本页详细说明 `_config.yml` 中控制文章详情页阅读增强、多维分享导出、打赏赞赏与复制版权尾注的三个顶级配置节：
- **`article`**：相关文章推荐、文章时效提醒、底部多功能分享栏、代码块自动折叠阈值与 Zen 专注阅读模式。
- **`sponsor`**：内嵌于文章分享栏的多渠道赞赏打赏面板。
- **`copy_protection`**：复制文章正文时自动附加的多语言版权署名。

---

## 文章阅读与分享能力配置（`article`）

```yaml
article:
  related_posts:
    enabled: true
    count: 3
  outdated_notice:
    enabled: true
    days: 365
  share:
    enabled: true
    copy_markdown: true
    ai_summary: true
    qrcode: true
  code:
    collapse_lines: 28
  zen_mode: true
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `article.related_posts.enabled` | `boolean` | `true` | 是否在文章底部的上一篇/下一篇导航下方展示**相关文章推荐**卡片组。 |
| `article.related_posts.count` | `integer` | `3` | 整数 `1..6`。构建期在同语种公开文章中按确定性权重打分：同属一个 `series`（`+4` 分）、每个相同 `tag`（`+3` 分）、每个相同 `category`（`+2` 分），同分时较新文章优先。 |
| `article.outdated_notice.enabled` | `boolean` | `true` | 文章时效性提醒横幅（`OutdatedNoticeIsland`）全局默认开关；单篇文章可通过 Frontmatter `outdatedNotice`（或 `outdated_notice`）单独覆盖。 |
| `article.outdated_notice.days` | `integer` | `365` | 整数 `30..3650`。以文章 `updated`（未填时取 `date`）至读者访问当日的间隔天数为准，达到阈值即显示温馨时效提示。 |
| `article.share.enabled` | `boolean` | `true` | 文章底部分享功能总开关（控制复制链接、复制 Markdown、AI 总结、二维码、系统分享及 X/微博转发）。若 `share.enabled: false` 但 `sponsor.enabled: true`，工具栏仍会独立渲染赞赏按钮。 |
| `article.share.copy_markdown` | `boolean` | `true` | 是否显示**复制 Markdown（`M↓`）**按钮，一键复制 `# 标题 + 原文链接 + 已补全绝对路径的纯净 Markdown`。 |
| `article.share.ai_summary` | `boolean` | `true` | 是否显示 **AI 总结（`✦`）**浮层，支持一键复制「结构化总结提示词 + 全文 Markdown」或直达 ChatGPT、Claude、Perplexity。 |
| `article.share.qrcode` | `boolean` | `true` | 是否显示**扫码阅读（`⊞`）**浮层。由内置零依赖 Reed-Solomon 矢量二维码引擎本地生成 `<svg>`，零外部接口请求，离线与 `site_meta.cdn: cn` 模式下均 100% 可用。 |
| `article.code.collapse_lines` | `integer` | `28` | 整数 `0..500`。行数严格大于该阈值的代码块默认平滑折叠并显示底部展开按钮；设为 `0` 全局关闭自动折叠（单个代码块仍可用 `collapse=N` 或 `expand` 单独指定）。 |
| `article.zen_mode` | `boolean` | `true` | 是否在文章详情页启用 Zen 专注宽屏阅读模式（顶部栏切换图标、`Alt + Z` 快捷键以及大肥鱼伴读抽屉快捷按钮）。 |

---

## 文章打赏与赞赏面板（`sponsor`）

当开启 `sponsor.enabled: true` 且 `sponsor.methods` 非空时，文章底部分享栏会自动渲染 **赞赏（`♥`）** 按钮与多标签切换弹窗：

```yaml
sponsor:
  enabled: true
  message: 如果这篇文章帮你省下了排查时间，欢迎请作者喝杯咖啡～
  methods:
    - name: 微信赞赏
      qr: /images/sponsor/wechat-qr.png
      color: '#07c160'
    - name: 支付宝
      qr: /images/sponsor/alipay-qr.png
      color: '#1677ff'
    - name: GitHub Sponsors
      url: https://github.com/sponsors/yourname
      color: '#db61a2'
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `sponsor.enabled` | `boolean` | `false` | 是否启用文章页赞赏按钮与浮层（需同时配置至少一项 `methods`）。 |
| `sponsor.message` | `string` | `''` | 赞赏弹窗顶部提示语（`0..240` 字符）；留空时自动使用主题内置的英/简/繁三语默认文案。 |
| `sponsor.methods` | `SponsorMethod[]` | `[]` | 最多 `8` 种打赏渠道。每个渠道**必须至少提供 `qr` 或 `url` 之一**（也可同时提供）。 |
| `sponsor.methods[].name` | `string` | *必填* | 渠道标签名称（`1..60` 字符）。 |
| `sponsor.methods[].qr` | `assetReference` | `''` | 收款二维码图片路径（推荐放在 `public/images/...` 下）；在 `site_meta.cdn: cn` 模式下必须为本地路径或与 `site.url` 同源！ |
| `sponsor.methods[].url` | `safeExternalHref \| ''` | `''` | 可选外部赞助主页链接（支持 `http(s)://`、`mailto:`、`tel:`）。 |
| `sponsor.methods[].color` | `color`（十六进制） | `'#0fb6d6'` | 该渠道标签选中态主题色（`--sponsor-color`），YAML 中请加引号。 |

---

## 正文复制版权尾注（`copy_protection`）

启用后，当访客在 `.post-html` 正文区域选区复制满 **24 个字符及以上** 时，自动在剪贴板末尾追加当前页面语种对应的作者、规范链接与版权声明；**在 `<pre>` / `<code>` 代码块内复制代码则完全不触发追加**，保证代码开箱可运行。

```yaml
copy_protection:
  enabled: true
  author:
    en: Author
    cn: 作者
    tw: 作者
  link:
    en: Link
    cn: 链接
    tw: 連結
  license:
    en: All articles in this blog are licensed under CC BY-NC-SA 4.0 unless stated otherwise.
    cn: 本博客所有文章除特别声明外，均采用 CC BY-NC-SA 4.0 许可协议。转载请注明出处！
    tw: 本部落格所有文章除特別聲明外，均採用 CC BY-NC-SA 4.0 授權條款。轉載請註明出處！
```

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `copy_protection.enabled` | `boolean` | `false` | 兼容旧版别名 `enable` 及 `plugins.copy_protection` 自动迁移。 |
| `copy_protection.author.{en,cn,tw}` | `string` | `'Author'` / `'作者'` / `'作者'` | 三语作者字段前缀标签（各 `0..80` 字符）。 |
| `copy_protection.link.{en,cn,tw}` | `string` | `'Link'` / `'链接'` / `'連結'` | 三语原文链接前缀标签（各 `0..80` 字符）。 |
| `copy_protection.license.{en,cn,tw}` | `string` | CC BY-NC-SA 4.0 许可声明 | 三语版权许可声明正文（各 `0..240` 字符）。 |
