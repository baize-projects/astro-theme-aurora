# 现代特性与内容页面

Aurora 3.0 在坚持「构建期直出纯静态 HTML、禁用 JS 亦可完整阅读」的基础上，通过一系列高内聚、按需水合的 Vue 3 交互岛屿（Islands）与静态聚合页面，开箱提供现代技术博客所需的伴读、分享、社区与 AI 索引能力。

---

## DeepSeek-chan 与 Dia 伴读看板娘（`dia`）

位于页面左下角的伴读组件（`DiaIsland`，通过 Astro `transition:persist="aurora-dia"` 在页面平滑切换时保持状态不中断）在 `dia.mascot` 下支持两种形态：

### 1. `whale` 模式（默认）：DeepSeek-chan「大肥鱼」Live2D 伴读

- **Live2D 动态舞台**：在桌面端视口（宽度 `> 767px`）等待首屏空闲或首次鼠标移动后按需异步加载 PixiJS 与 Cubism 4 运行时，驱动「大肥鱼」模型实现视线/头部跟随、9 种表情一键切换（默认、钢盆干饭、爱心眼、脸红、＞＜委屈、加载中、黑框眼镜、屑屑眼、圈圈眼及点击狗尾草互动动作），并支持**半身 / 全身**镜头构图切换。
- **自定义 Live2D 模型与静态立绘覆盖**：
  - 设置 `dia.live2d_url` 可加载任意自定义 Cubism 4 `.model3.json` 模型描述文件。
  - 设置 `dia.avatar`（如 `/images/my-mascot.gif`）则完全跳过 WebGL Live2D 渲染，直接展示自定义静态立绘或动态 GIF。
- **感知当前文章上下文的流式 AI 伴读抽屉（`DiaChatDrawer`）**：
  - 点击左下角伴读胶囊即可展开对话抽屉，顶部与底部根据当前页面类型（文章详情页 vs 列表首页）智能提供快捷提问气泡（如「提炼本文核心要点」「通俗解释文中的公式与代码」等）。
  - 自动提取当前文章 `.post-html` 中最多 `3,400` 字符的纯净正文上下文（自动剔除代码复制按钮、折叠按钮与重复的隐藏 MathML 节点），通过 SSE 流式协议（`text/event-stream` 或普通 JSON）对接任意 OpenAI 兼容的 Chat Completions 接口（`dia.ai.endpoint` + `dia.ai.model`），并原生支持深度思考过程（`delta.reasoning` / `delta.reasoning_content`）的可折叠 `<details>` 展示！
  - 按页面路径独立维护最近 6 轮上下文记忆，每次完成回答或点击「投喂米饭」按钮还会累加白米饭投喂计数（`🍚 ×N`，持久化保存在 `localStorage` 的 `aurora-whale-rice` 中）。

### 2. `classic` 模式：经典 Aurora 极光悬浮精灵

将 `dia.mascot` 设为 `classic` 即可切换回初代 Aurora 经典的紫色发光悬浮球形象，保留纯 CSS 双眼视线追踪（`#Aurora-Dia--eyes`）与页面元素悬停/点击联动气泡提示（搜索按钮、明暗主题切换、语言切换、作者名片与文章链接），不加载 Live2D 脚本或 AI 对话面板。

### 移动端、无障碍与 CN 同源模式行为

- **移动端自适应（`<= 767px`）**：自动隐藏左下角挂件，绝不遮挡手机端正文阅读空间。
- **减弱动态效果（`prefers-reduced-motion: reduce`）**：当操作系统开启减少动画偏好时，自动停止悬浮呼吸动画、视线追踪与 WebGL Live2D 初始化。
- **CN 严格同源模式（`site_meta.cdn: cn`）**：自动跳过外部 Live2D SDK 加载（回退展示本地同源 `/assets/deepseek-chan.png` 或 `dia.avatar` 立绘），并将 `aiOnline` 置为离线状态，绝不向外部 AI 网关发起任何网络请求；此时投喂米饭、一键切换 Zen 专注模式、返回顶部等本地伴读小工具依然正常可用。

完整配置项说明与自建 AI 网关接入示例见 [Dia 与 DeepSeek-chan 配置参考](/cn/configs/dia)。

---

## 沉浸阅读与分享体验

### Zen 专注宽屏阅读模式（`article.zen_mode`）

开启 `article.zen_mode: true`（默认开启）后，在所有文章详情页中：
- 读者可通过**顶部导航栏专注图标**、键盘快捷键 **`Alt + Z`** 或**大肥鱼伴读抽屉顶栏按钮**一键进入/退出 Zen 模式。
- Zen 模式会自动收起右侧边栏并适度拓宽正文排版容器，状态持久化保存在 `localStorage`（`aurora-zen`）中，跨页阅读无需重复开启。

### 文章底部多功能分享栏与赞赏弹窗（`article.share` & `sponsor`）

文章末尾的 `ArticleShareBarIsland` 集成了零追踪的开发者友好型分享与打赏工具栏（各子开关均可在 `_config.yml` 中独立启停）：

1. **复制永久链接**：一键复制当前文章的规范绝对 URL。
2. **复制纯净 Markdown（`article.share.copy_markdown`）**：一键导出 `# 文章标题 + 原文链接 + 净化后的 Markdown 源码`，并在构建期将所有站内相对资源与链接自动补全为带 `site.url` 和 `site.base` 的完整绝对 URL，方便读者直接粘贴至 Obsidian、Notion 或本地知识库。
3. **AI 总结助手（`article.share.ai_summary`）**：展开浮层后，既支持一键**复制结构化 AI 总结提示词 + 全文 Markdown**，也支持直接点击跳转 **ChatGPT**、**Claude** 或 **Perplexity** 对当前文章进行总结。
4. **纯本地矢量二维码生成（`article.share.qrcode`）**：由 Aurora 内置的零依赖 Reed-Solomon 二维码算法（`src/lib/qrcode/`）在浏览器本地直接生成高清 `<svg>` 二维码，不请求任何第三方二维码 API，离线环境与 `site_meta.cdn: cn` 模式下均 100% 可用！
5. **系统原生分享与社交平台转发**：在支持 Web Share API（`navigator.share`）的设备上自动显示系统分享按钮，并附带 **X（Twitter）** 与 **新浪微博** 快捷分享入口。
6. **多渠道赞赏打赏面板（`sponsor`）**：当 `_config.yml` 开启 `sponsor.enabled: true` 并配置 `sponsor.methods` 时，分享栏右侧会自动浮现主题色 **赞赏（`♥`）** 按钮，支持多标签页切换展示微信/支付宝收款码图片或外部赞助主页链接。

### 系列连载、时效提醒、相关文章与复制版权声明

- **系列连载导航（Frontmatter `series` & `seriesOrder`）**：将同系列多篇教程自动串联为正文顶部的章节导航卡片。
- **文章时效性提醒（`article.outdated_notice`）**：由客户端 `OutdatedNoticeIsland` 根据文章 `updated`（无 `updated` 时取 `date`）与当前阅读日期的间隔天数动态计算；超过 `article.outdated_notice.days`（默认 `365` 天）时温和提示文中技术细节可能已随版本演进变化（单篇文章可通过 Frontmatter `outdatedNotice: false` 独立关闭）。
- **相关文章智能推荐（`article.related_posts`）**：在构建期针对同语言公开文章进行确定性相关度打分——同属一个 `series`（`+4` 分）、每命中一个相同 `tag`（`+3` 分）、每命中一个相同 `category`（`+2` 分），分值相同时优先展示较新文章，最多推荐 `1..6` 篇（默认 `3` 篇）。
- **正文复制版权尾注（`copy_protection`）**：开启 `copy_protection.enabled: true` 后，读者在正文区复制满 `24` 个字符以上文本时自动附加本地化的作者、原文链接与许可协议声明；**但在 `<pre>` / `<code>` 代码块内选区复制时完全不追加任何尾注**，确保读者复制的代码可直接编译运行！

---

## 特色内容页面与检索发现

### 动态 / 说说微博客（`/moments/`）

无需额外部署动态后端，直接在 `_config.yml` 的 `moments` 列表中记录日常想法、心情 Emoji、标签与最多 9 张配图（自动接入图片灯箱），并将 `menu.moments` 设为 `true`：

```yaml
menu:
  moments: true

moments:
  - date: '2026-12-13'
    mood: '✨'
    content: 今天上线了构建期 SVG 极光分享卡片与中英繁三语 Pagefind 本地搜索！
    tags: [aurora, 发布记录]
    images: [/images/moments/og-preview.png]
    lang: zh-CN # 可选：省略 lang 则在所有语言路由下均展示；指定后仅在对应语言 /cn/moments/ 下展示
```

### 友情链接卡片墙与随机跃迁（`/links/`）

在 `_config.yml` 填写 `links` 并开启 `menu.links: true`，即可生成 `/links/` 友链社交页：
- 顶部展示六边形极光头像墙（`links-wall`），配有**随机访问（Random Visit）**按钮（随机跳转至一位友链博主的站点）与**申请友链**平滑锚点按钮；下方按 `category` 分组渲染带个性化主题色（`--link-color`）的友链卡片。
- 新建 `src/content/pages/links.md`（及对应语言的 `lang: zh-CN` 页面）即可在友链卡片下方展示本站友链交换说明与评论申请区。

### 多作者专栏（`/authors/<slug>/`）与 52 周贡献热力图

- **多作者档案（`authors`）**：支持在 `_config.yml` 的 `authors.<id>` 中集中定义多位作者的姓名、头像、简介、主页链接与专属社交图标（也可在单篇文章 Frontmatter 的 `author` 中覆盖）。Aurora 会为每位作者自动构建 `/authors/<slug>/`（及 `/cn/authors/<slug>/`、`/tw/authors/<slug>/`）专栏聚合页，汇总展示该作者的总字数、文章数、分类与标签统计及其名下全部文章。
- **52 周写作贡献热力图（`ContributionHeatmap.astro`）**：在 `/archives/` 归档页顶部，基于 `site.timezone` 纯静态生成零 JS 的 GitHub 风格 52 周发文活跃热力图，直观呈现过去一年的活跃天数与单日发文密度等级（`l0`–`l4`）。

### 自动 SVG OpenGraph 分享卡片与 `llms.txt` 语料库

- **构建期 `1200×630` SVG 分享卡片（`seo.auto_og_image: true`）**：对于未显式指定 `cover` 头图的公开文章，Aurora 会在编译期按语言自动生成 `/og/<slug>.svg`（以及 `/og/cn/<slug>.svg`、`/og/tw/<slug>.svg`）矢量 OpenGraph 卡片，融合站点三色极光渐变、主分类徽章、支持中日韩宽字符与 Emoji 精确折行的标题、前 4 个 `#标签`、作者名与发布日期。
- **AI 检索与引用标准端点（`seo.llms_txt: true`）**：构建期自动输出符合 `llms.txt` 社区规范的 `/llms.txt`（站点导航与各语言文章摘要索引）与 `/llms-full.txt`（所有公开且 `rss !== false` 文章的完整净化 Markdown 语料合集）。

### 隐私友好的统计分析与不蒜子计数（`analytics` & `busuanzi`）

- **第三方统计接入（`analytics.umami`、`analytics.plausible`、`analytics.cloudflare`）**：通过 `transition:persist="aurora-analytics"` 持久化岛屿单次注入 Umami、Plausible 或 Cloudflare Web Analytics 脚本，避免页面切换时重复加载 SDK。
- **不蒜子访客计数（`busuanzi.enabled`）**：开启后在页脚展示全站 PV / UV，并在文章页头部展示单篇阅读量。
- **隐私信号尊重与 CN 边界**：当访客浏览器开启 `Do Not Track`（`DNT=1`）或 `Global Privacy Control`（`GPC`）隐私信号时，统计与不蒜子脚本自动停止加载；在 `site_meta.cdn: cn` 模式下同样彻底禁用，确保零第三方外连。
