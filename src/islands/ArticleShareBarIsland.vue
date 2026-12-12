<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { canEncodeQr, renderQrSvg } from '../lib/qrcode'

export interface SponsorMethodItem {
  name: string
  qr: string
  url: string
  color: string
}

interface ShareLabels {
  shareArticle: string
  copy: string
  copyLink: string
  linkCopied: string
  copyMarkdown: string
  markdownCopied: string
  aiSummary: string
  aiPromptCopied: string
  qrCode: string
  scanToRead: string
  systemShare: string
  sponsor: string
  sponsorMessage: string
}

interface Props {
  title: string
  canonicalUrl: string
  encodedMarkdown?: string
  shareEnabled?: boolean
  enableCopyMarkdown?: boolean
  enableAiSummary?: boolean
  enableQrCode?: boolean
  sponsorEnabled?: boolean
  sponsorMethods?: SponsorMethodItem[]
  labels: ShareLabels
}

const props = withDefaults(defineProps<Props>(), {
  encodedMarkdown: '',
  shareEnabled: true,
  enableCopyMarkdown: true,
  enableAiSummary: true,
  enableQrCode: true,
  sponsorEnabled: false,
  sponsorMethods: () => [],
})

const linkCopied = ref(false)
const mdCopied = ref(false)
const aiCopied = ref(false)
const activePanel = ref<'none' | 'qr' | 'ai' | 'sponsor'>('none')
const activeSponsorIdx = ref(0)
const canNativeShare = ref(false)
const rootRef = ref<HTMLElement>()

const resolvedUrl = computed(() => props.canonicalUrl)
const qrAvailable = computed(() => props.shareEnabled && props.enableQrCode && canEncodeQr(resolvedUrl.value))
const qrSvgHtml = computed(() => (activePanel.value === 'qr' && qrAvailable.value ? renderQrSvg(resolvedUrl.value) : ''))

function decodeUtf8Base64(encoded: string): string {
  if (!encoded) return ''
  try {
    const binary = window.atob(encoded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    return new TextDecoder().decode(bytes)
  } catch {
    return ''
  }
}

const shareLinks = computed(() => {
  const url = encodeURIComponent(resolvedUrl.value)
  const text = encodeURIComponent(props.title)
  return {
    x: `https://x.com/intent/tweet?text=${text}&url=${url}`,
    weibo: `https://service.weibo.com/share/share.php?title=${text}&url=${url}`,
  }
})

const aiServices = computed(() => {
  const prompt = encodeURIComponent(`Please summarize the key points of this article "${props.title}": ${resolvedUrl.value}`)
  return [
    { name: 'ChatGPT', href: `https://chatgpt.com/?q=${prompt}` },
    { name: 'Claude', href: `https://claude.ai/new?q=${prompt}` },
    { name: 'Perplexity', href: `https://www.perplexity.ai/search?q=${prompt}` },
  ]
})

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.append(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch { /* fallback */ }
  return legacyCopy(text)
}

async function copyPermalink() {
  if (await copyText(resolvedUrl.value)) {
    linkCopied.value = true
    window.setTimeout(() => { linkCopied.value = false }, 1600)
  }
}

async function copyMarkdownSource() {
  const body = decodeUtf8Base64(props.encodedMarkdown).trim()
  const payload = `# ${props.title}\n\nSource: ${resolvedUrl.value}\n\n${body}\n`
  if (await copyText(payload)) {
    mdCopied.value = true
    window.setTimeout(() => { mdCopied.value = false }, 1600)
  }
}

async function copyAiPrompt() {
  const body = decodeUtf8Base64(props.encodedMarkdown).trim()
  const payload = `Please summarize the core takeaways, architecture/technical details, and actionable conclusions of the following article:\n\n# ${props.title}\nURL: ${resolvedUrl.value}\n\n${body}\n`
  if (await copyText(payload)) {
    aiCopied.value = true
    window.setTimeout(() => { aiCopied.value = false }, 1800)
  }
}

async function triggerNativeShare() {
  try {
    await navigator.share({ title: props.title, url: resolvedUrl.value })
  } catch { /* user cancelled */ }
}

function togglePanel(panel: 'qr' | 'ai' | 'sponsor') {
  activePanel.value = activePanel.value === panel ? 'none' : panel
}

function onOutsideClick(event: MouseEvent) {
  if (activePanel.value === 'none') return
  const target = event.target
  if (target instanceof Node && !rootRef.value?.contains(target)) {
    activePanel.value = 'none'
  }
}

onMounted(() => {
  canNativeShare.value = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  document.addEventListener('click', onOutsideClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onOutsideClick)
})
</script>

<template>
  <section ref="rootRef" class="article-share-bar" :aria-label="props.labels.shareArticle">
    <div class="article-share-bar__actions">
      <template v-if="props.shareEnabled">
        <button type="button" class="share-tool-btn" @click="copyPermalink">
          <span aria-hidden="true">🔗</span>
          <span>{{ linkCopied ? props.labels.linkCopied : props.labels.copyLink }}</span>
        </button>

        <button v-if="props.enableCopyMarkdown" type="button" class="share-tool-btn" @click="copyMarkdownSource">
          <span aria-hidden="true">M↓</span>
          <span>{{ mdCopied ? props.labels.markdownCopied : props.labels.copyMarkdown }}</span>
        </button>

        <button
          v-if="props.enableAiSummary"
          type="button"
          :class="['share-tool-btn', { active: activePanel === 'ai' }]"
          :aria-expanded="activePanel === 'ai'"
          @click="togglePanel('ai')"
        >
          <span aria-hidden="true">✦</span>
          <span>{{ props.labels.aiSummary }}</span>
        </button>

        <button
          v-if="qrAvailable"
          type="button"
          :class="['share-tool-btn', { active: activePanel === 'qr' }]"
          :aria-expanded="activePanel === 'qr'"
          @click="togglePanel('qr')"
        >
          <span aria-hidden="true">⊞</span>
          <span>{{ props.labels.qrCode }}</span>
        </button>

        <button v-if="canNativeShare" type="button" class="share-tool-btn" @click="triggerNativeShare">
          <span aria-hidden="true">↗</span>
          <span>{{ props.labels.systemShare }}</span>
        </button>

        <a class="share-tool-btn share-tool-btn--icon" :href="shareLinks.x" target="_blank" rel="noopener noreferrer" aria-label="Share on X" title="Share on X">𝕏</a>
        <a class="share-tool-btn share-tool-btn--icon" :href="shareLinks.weibo" target="_blank" rel="noopener noreferrer" aria-label="Share on Weibo" title="Share on Weibo">微</a>
      </template>

      <button
        v-if="props.sponsorEnabled && props.sponsorMethods.length > 0"
        type="button"
        :class="['share-tool-btn', 'share-tool-btn--sponsor', { active: activePanel === 'sponsor' }]"
        :aria-expanded="activePanel === 'sponsor'"
        @click="togglePanel('sponsor')"
      >
        <span aria-hidden="true">♥</span>
        <span>{{ props.labels.sponsor }}</span>
      </button>
    </div>

    <div v-if="props.shareEnabled && activePanel === 'ai'" class="share-popover share-popover--ai">
      <button type="button" class="share-ai-copy" @click="copyAiPrompt">
        {{ aiCopied ? props.labels.aiPromptCopied : `${props.labels.copy} ${props.labels.aiSummary} + Markdown` }}
      </button>
      <div class="share-ai-links">
        <a v-for="service in aiServices" :key="service.name" :href="service.href" target="_blank" rel="noopener noreferrer">
          {{ service.name }} ↗
        </a>
      </div>
    </div>

    <div v-if="props.shareEnabled && qrAvailable && activePanel === 'qr'" class="share-popover share-popover--qr">
      <div class="share-qr-box" v-html="qrSvgHtml"></div>
      <small>{{ props.labels.scanToRead }}</small>
    </div>

    <div v-if="activePanel === 'sponsor' && props.sponsorMethods.length > 0" class="share-popover share-popover--sponsor">
      <p class="share-sponsor__message">{{ props.labels.sponsorMessage }}</p>
      <div class="share-sponsor__tabs">
        <button
          v-for="(method, idx) in props.sponsorMethods"
          :key="method.name"
          type="button"
          :class="['share-sponsor__tab', { active: idx === activeSponsorIdx }]"
          :style="{ '--sponsor-color': method.color }"
          @click="activeSponsorIdx = idx"
        >{{ method.name }}</button>
      </div>
      <div v-if="props.sponsorMethods[activeSponsorIdx]" class="share-sponsor__panel">
        <img
          v-if="props.sponsorMethods[activeSponsorIdx].qr"
          :src="props.sponsorMethods[activeSponsorIdx].qr"
          :alt="props.sponsorMethods[activeSponsorIdx].name"
        />
        <a
          v-if="props.sponsorMethods[activeSponsorIdx].url"
          class="button-link"
          :href="props.sponsorMethods[activeSponsorIdx].url"
          target="_blank"
          rel="noopener noreferrer"
        >{{ props.sponsorMethods[activeSponsorIdx].name }} ↗</a>
      </div>
    </div>
  </section>
</template>
