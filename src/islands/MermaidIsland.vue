<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

interface Props {
  cdnMode?: 'en' | 'cn'
}

const props = withDefaults(defineProps<Props>(), {
  cdnMode: 'en',
})

interface MermaidApi {
  initialize: (config: Record<string, unknown>) => void
  render: (id: string, text: string) => Promise<{ svg: string }>
}

let themeObserver: MutationObserver | undefined
let mermaidLoader: Promise<MermaidApi | undefined> | undefined
let renderCounter = 0

function ensureMermaid(): Promise<MermaidApi | undefined> {
  if (props.cdnMode === 'cn') return Promise.resolve(undefined)
  const win = window as Window & { mermaid?: MermaidApi }
  if (win.mermaid) return Promise.resolve(win.mermaid)
  if (mermaidLoader) return mermaidLoader

  mermaidLoader = new Promise<MermaidApi | undefined>((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js'
    script.async = true
    script.referrerPolicy = 'no-referrer'
    script.dataset.auroraMermaid = 'true'
    const finish = (ok: boolean) => {
      script.onload = null
      script.onerror = null
      if (!ok) {
        script.remove()
        mermaidLoader = undefined
        resolve(undefined)
        return
      }
      resolve((window as Window & { mermaid?: MermaidApi }).mermaid)
    }
    script.onload = () => finish(true)
    script.onerror = () => finish(false)
    document.head.append(script)
  })
  return mermaidLoader
}

async function renderAll() {
  const blocks = [...document.querySelectorAll<HTMLElement>('.aurora-mermaid[data-mermaid]:not([data-mermaid-static="true"])')]
  if (blocks.length === 0) return
  try {
    const api = await ensureMermaid()
    if (!api) return
    const isDark = document.documentElement.dataset.theme !== 'light'
    api.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: isDark ? 'dark' : 'default',
    })
    for (const block of blocks) {
      const code = (block.dataset.mermaid || block.querySelector('.aurora-mermaid__source')?.textContent || '').trim()
      if (!code) continue
      const renderId = `aurora-mermaid-svg-${Date.now()}-${++renderCounter}`
      const { svg } = await api.render(renderId, code)
      let stage = block.querySelector<HTMLElement>('.aurora-mermaid__diagram')
      if (!stage) {
        stage = document.createElement('div')
        stage.className = 'aurora-mermaid__diagram'
        block.prepend(stage)
      }
      stage.innerHTML = svg
      block.classList.add('is-rendered')
    }
    window.dispatchEvent(new CustomEvent('aurora:mermaid-rendered'))
  } catch {
    // Keep the clean static <code class="aurora-mermaid__source"> fallback intact when offline.
  }
}

onMounted(() => {
  void renderAll()
  themeObserver = new MutationObserver(() => { void renderAll() })
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
})

onBeforeUnmount(() => {
  themeObserver?.disconnect()
})
</script>

<template>
  <span class="mermaid-island" aria-hidden="true"></span>
</template>
