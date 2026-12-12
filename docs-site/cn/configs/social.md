# 社交链接（`socials`）

`_config.yml` 顶层的 `socials` 列表（以及多作者配置中的 `authors.<id>.socials`）用于配置右侧边栏个人名片卡片（`Sidebar.astro`）中的社交主页图标栏。

## 完整 YAML 示例

```yaml
socials:
  - label: GitHub
    href: https://github.com/yourname
    icon: github
  - label: X
    href: https://x.com/yourname
    icon: twitter
  - label: Bilibili
    href: https://space.bilibili.com/123456
    icon: bilibili
  - label: 知乎
    href: https://www.zhihu.com/people/yourname
    icon: zhihu
  - label: RSS 订阅
    href: https://blog.example.com/cn/rss.xml
    icon: rss
  - label: 邮箱联系
    href: mailto:hello@example.com
    icon: mail
```

## 字段完整参考（`socials`）

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `socials` | `SocialLink[]` | `[]` | 最多支持配置 `32` 条社交链接。 |
| `socials[].label` | `string` | *必填* | 去首尾空格后非空名称（`1..40` 字符），用于无障碍 `aria-label` 与鼠标悬停 `title` 提示。 |
| `socials[].href` | `safeExternalHref` | *必填* | 仅允许 `https://`、`http://`（禁止内嵌用户名密码）、`mailto:` 或 `tel:` 协议；`javascript:` 等危险协议会在构建期直接拦截。 |
| `socials[].icon` | `SocialIconName` | `'link'` | 下方列出的 **18 款内置矢量图标标识**之一。 |

---

## 全部 18 款内置矢量图标清单（`SocialIconName`）

所有社交图标均由 `src/components/Icon.astro` 在编译期直出纯内联 `<svg>`，不依赖任何第三方图标字体或外部 CDN（100% 兼容 `site_meta.cdn: cn` 严格同源模式）：

| `icon` 取值 | 对应平台 / 含义 | `icon` 取值 | 对应平台 / 含义 |
| --- | --- | --- | --- |
| `github` | GitHub | `telegram` | Telegram |
| `twitter` | X / Twitter | `discord` | Discord |
| `weibo` | 新浪微博 | `youtube` | YouTube |
| `zhihu` | 知乎 | `instagram` | Instagram |
| `juejin` | 稀土掘金 | `linkedin` | LinkedIn（领英） |
| `bilibili` | 哔哩哔哩（B 站） | `mastodon` | Mastodon / 联邦宇宙 |
| `csdn` | CSDN | `rss` | RSS / Atom 订阅源 |
| `qq` | 腾讯 QQ | `mail` | 电子邮箱（`mailto:`） |
| `wechat` | 微信 | `link` | 通用个人网站 / 外链图标 *（默认）* |

---

## 多作者优先级与 Aurora 2.x 旧版兼容说明

### 页面渲染时的图标优先级

右侧栏个人名片在渲染社交图标时遵循以下优先级：
1. **当前文章作者专属社交链接**：在文章详情页或 `/authors/<slug>/` 作者专栏页，若该作者配置了非空的 `socials`（来自 `_config.yml` 的 `authors.<id>.socials` 或文章 Frontmatter 的 `author.socials`），优先展示该作者的社交图标。
2. **全站默认 `socials`**：未配置作者专属社交链接时，回退展示 `_config.yml` 顶层的 `socials`。

### Aurora 2.x 字典格式自动兼容转换

如果你直接保留了 Aurora 2.x 旧版的键值对字典写法（含 `customs` 子对象），`normalizeSocialsMap()` 会自动将其规范化为 Aurora 3 标准数组，并通过 `detectSocialIcon()` 根据键名与域名智能匹配上述 18 款内置图标（同时在终端输出一条迁移提示）：

```yaml
# 旧版 Aurora 2.x 字典写法（可自动转换，建议升级为上方标准数组写法）：
socials:
  GitHub: https://github.com/yourname
  Bilibili: https://space.bilibili.com/123456
```

出于安全考虑，Aurora 2.x 中注入的自定义原始 HTML / FontAwesome 标签不会被执行，请直接选用上方内置的 18 款矢量图标标识。
