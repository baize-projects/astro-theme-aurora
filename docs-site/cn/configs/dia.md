# Dia 与 DeepSeek-chan 看板娘（`dia`）

`dia` 配置节用于定制页面左下角的伴读挂件（`DiaIsland.vue`）。当开启 `theme.view_transitions: true` 时，该组件通过 Astro `transition:persist="aurora-dia"` 在跨页跳转期间常驻内存，Live2D 渲染画布与当前对话抽屉状态均不会中断闪烁。

## 完整 YAML 示例

```yaml
dia:
  enabled: true
  mascot: whale              # whale（DeepSeek-chan 大肥鱼 Live2D 与伴读抽屉）| classic（经典极光悬浮球）
  avatar: ''                 # 可选自定义静态立绘或动态 GIF 覆盖路径
  live2d_url: ''             # 可选自定义 Cubism 4 .model3.json 模型描述文件地址
  locale: auto               # auto | en | zh-CN | zh-TW
  tips:
    - 欢迎来到我的技术笔记！今天也要吃饱白米饭哦～
    - 按下 Cmd/Ctrl + K 可以随时全文检索站内文章。
  ai:
    enabled: true
    endpoint: https://ai-gateway.kilo.ai/api/v1/chat/completions
    model: nvidia/nemotron-3-ultra-550b-a55b:free
```

::: tip Schema 缺省值与仓库起始模板说明
若在 `_config.yml` 中完全省略 `dia` 块，底层 `diaSchema` 的 `dia.enabled` 默认值为 `false`；仓库自带的 `_config.yml` 模板已显式设为 `dia.enabled: true` 以便开箱体验大肥鱼伴读。构建期也可通过环境变量 `PUBLIC_AURORA_DIA=true` 或 `PUBLIC_AURORA_DIA=false` 动态覆盖。
:::

---

## 字段完整参考（`dia`）

| 字段路径 | 类型 | Schema 默认值 | 取值范围、校验约束与行为说明 |
| --- | --- | --- | --- |
| `dia.enabled` | `boolean` | `false` | 是否在桌面端视口（`> 767px`）挂载看板娘组件。环境变量覆盖：`PUBLIC_AURORA_DIA`（支持 `true`/`false`/`1`/`0`/`yes`/`no`/`on`/`off`）；旧版 `aurora_bot.enable` 自动兼容迁移至此。 |
| `dia.mascot` | `'whale' \| 'classic'` | `'whale'` | 看板娘形态选择：**`whale`** 为 DeepSeek-chan「大肥鱼」（Live2D 动态舞台 + 投喂米饭计数器 + 流式 AI 伴读对话抽屉）；**`classic`** 为初代 Aurora 经典紫色发光悬浮球（纯 CSS 双眼视线追踪 + 页面元素悬停气泡提示）。 |
| `dia.avatar` | `assetReference` | `''` | 可选自定义静态图片或 GIF 路径（如 `/images/mascot.gif`）。在 `whale` 模式下一旦设置非空 `avatar`，将直接展示该自定义立绘并**自动跳过 Live2D WebGL 画布加载**。在 `site_meta.cdn: cn` 模式下必须为本地 `/...` 路径或与 `site.url` 完全同源！ |
| `dia.live2d_url` | `safeExternalHref \| localAssetPath \| ''` | `''` | 可选自定义 Cubism 4 `.model3.json` 模型地址（如 `/live2d/custom/model.model3.json`）。留空时默认加载大肥鱼官方模型（`大肥鱼.model3.json`）。受 `cn` 同源校验约束。 |
| `dia.locale` | `'auto' \| 'en' \| 'zh-CN' \| 'zh-TW'` | `'auto'` | 控制提示文案、快捷提问气泡与 AI 系统人设语言。设为 `auto` 时：`classic` 跟随当前页面语种；`whale` 在 `/tw/` 路由下自动使用繁体中文人设，其余路由默认保持原汁原味的简体中文「大肥鱼」人设（若希望全站使用英文版 DeepSeek-chan，可显式设为 `dia.locale: en`）。 |
| `dia.tips` | `string[]` | `[]` | 最多 `20` 条自定义闲置气泡语录（每条 `1..240` 字符）；非空时第 1 条 `tips[0]` 还会作为打开伴读对话抽屉时的首句问候语。 |
| `dia.ai.enabled` | `boolean` | `true` | 是否允许伴读对话抽屉向 `dia.ai.endpoint` 发起实时 AI 请求（仅在 `mascot: whale` 且 `site_meta.cdn: en` 下生效）。设为 `false` 时面板指示灯切换为离线态并仅返回本地离线提示。 |
| `dia.ai.endpoint` | `httpUrl` | `'https://ai-gateway.kilo.ai/api/v1/chat/completions'` | 兼容 OpenAI Chat Completions 协议且允许博客源站跨域（CORS）调用的 `http(s)://` 接口地址。 |
| `dia.ai.model` | `string` | `'nvidia/nemotron-3-ultra-550b-a55b:free'` | 请求体中携带的模型标识符（去首尾空格后 `1..160` 字符）。 |

---

## `whale` 与 `classic` 双形态能力对比

| 能力维度 | `mascot: whale`（DeepSeek-chan 大肥鱼） | `mascot: classic`（经典 Aurora 极光球） |
| --- | --- | --- |
| **视觉呈现** | Cubism 4 Live2D 动态立绘（加载完成前秒出本地 `/assets/deepseek-chan.png` 静态预览，无空白等待） | 极光渐变悬浮球 + 纯 CSS 双眼鼠标追踪 |
| **表情与构图控制** | 内置 9 款 Live2D 表情切换栏 + **半身 / 全身**镜头构图切换 | 悬停弹跳动画与视线跟随 |
| **伴读交互抽屉** | 支持（含场景化快捷提问芯片、`🍚 ×N` 投喂白米饭计数、一键切换 Zen 模式、返回顶部） | 不包含（仅气泡提示框） |
| **感知正文 AI 问答** | 自动提取当前页面 `.post-html` 最多 `3,400` 字符纯净正文 + 单路由独立维护最近 `6` 轮对话上下文 | 不包含 |
| **最小化收起胶囊** | 支持（点击 `−` 可折叠为右下/左下轻巧的 `🐟` 唤醒胶囊） | 不包含 |

---

## 对接自定义 AI 对话网关（`dia.ai` 接口协议）

`streamDiaCompletion()`（位于 `src/lib/dia/ai-client.ts`）采用标准无前端密钥的 **OpenAI Chat Completions** 请求格式：

- **请求报文格式**：向 `dia.ai.endpoint` 发送 `POST`（`Content-Type: application/json`）：
  ```json
  {
    "model": "<dia.ai.model>",
    "stream": true,
    "max_tokens": 1024,
    "messages": [
      { "role": "system", "content": "<大肥鱼人设指令 + 当前文章标题与最多 3400 字纯净正文摘录>" },
      { "role": "user", "content": "..." }
    ]
  }
  ```
- **双模式响应兼容**：
  - **流式 SSE（`Content-Type: text/event-stream`）**：实时流式解析 `choices[0].delta.content` 并支持 Markdown 排版渲染；同时原生识别推理模型的思考流字段（`delta.reasoning` 或 `delta.reasoning_content`），将其折叠渲染在 `🫧 思考中 / 💭 查看思考过程` 的 `<details>` 面板内！
  - **普通 JSON（`application/json`）**：若网关返回非流式完整 JSON，自动兼容读取 `choices[0].message.content` 与 `reasoning` / `reasoning_content`。

::: warning 接入私有付费大模型 API 时的安全架构建议
由于静态博客前端请求直接从访客浏览器发出，**切勿将带有私有计费额度的 API Key 硬编码到前端代码或公开 URL 中**。若你希望接入自己的 DeepSeek 官方 API、OpenRouter 或自建 vLLM 模型服务，推荐部署一个几十行代码的 **Cloudflare Worker / Vercel Edge 轻量网关代理**：在网关服务端注入 `Authorization: Bearer <SECRET_KEY>`、校验 `Origin` 白名单并配置单 IP 速率限制，然后将 `dia.ai.endpoint` 指向你的网关地址即可！
:::

---

## 运行时边界与 `site_meta.cdn: cn` 行为说明

1. **`site_meta.cdn: cn` 严格同源零外连保障**：
   - 在 `cn` 模式下，组件**不会加载**任何外部 Live2D WebGL 脚本（`cubism.live2d.com` 及 `jsdelivr` 上的 PixiJS / `pixi-live2d-display`），而是直接展示随站本地托管的 `/assets/deepseek-chan.png`（或你配置的同源 `dia.avatar`）。
   - 同时自动将 `aiOnline` 设为 `false`，**不向 `dia.ai.endpoint` 发起任何外域网络请求**；读者打开伴读面板后仍可使用投喂白米饭、切换 Zen 专注阅读模式、回到顶部等纯本地功能。
2. **挂载自定义 Live2D 模型（`dia.live2d_url`）**：
   - 在 `site_meta.cdn: en` 模式下支持任意 Cubism 4（`.model3.json` / `.moc3`）模型，内置多遮罩模板缓冲补丁（`ensureCubismMultiMaskPatched`）与 WebGL 上下文丢失安全释放恢复逻辑。
   - 抽屉内的 9 枚快捷表情按钮对应大肥鱼模型预设的表情 ID；若自定义模型未定义同名表情，点击后会自动静默忽略，不会抛出运行时异常。
3. **移动端与系统无障碍适配**：
   - 屏幕宽度 `<= 767px` 时自动隐藏且不初始化 WebGL 引擎，零移动端性能损耗。
   - 当系统开启 `prefers-reduced-motion: reduce`（减弱动态效果）时，自动停用呼吸浮动动画、鼠标移动监听与 Live2D 画布启动。
