<script setup lang="ts">
import { onMounted } from 'vue'

interface UmamiSettings {
  enabled: boolean
  scriptUrl: string
  websiteId: string
}

interface PlausibleSettings {
  enabled: boolean
  scriptUrl: string
  domain: string
}

interface CloudflareSettings {
  enabled: boolean
  token: string
}

interface Props {
  busuanzi: boolean
  umami?: UmamiSettings
  plausible?: PlausibleSettings
  cloudflare?: CloudflareSettings
  cdnMode: 'en' | 'cn'
}

const props = defineProps<Props>()

function injectOnce(selector: string, setup: (script: HTMLScriptElement) => void) {
  if (document.querySelector(selector)) return
  const script = document.createElement('script')
  setup(script)
  document.head.appendChild(script)
}

onMounted(() => {
  if (props.cdnMode === 'cn') return
  const dnt = navigator.doNotTrack === '1' || (window as Window & { doNotTrack?: string }).doNotTrack === '1'

  if (props.busuanzi) {
    injectOnce('script[data-aurora-busuanzi]', (script) => {
      script.src = 'https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js'
      script.async = true
      script.dataset.auroraBusuanzi = 'true'
    })
  }

  if (dnt) return

  if (props.umami?.enabled && props.umami.scriptUrl && props.umami.websiteId) {
    const { scriptUrl, websiteId } = props.umami
    injectOnce('script[data-aurora-umami]', (script) => {
      script.src = scriptUrl
      script.defer = true
      script.dataset.websiteId = websiteId
      script.dataset.auroraUmami = 'true'
    })
  }

  if (props.plausible?.enabled && props.plausible.scriptUrl && props.plausible.domain) {
    const { scriptUrl, domain } = props.plausible
    injectOnce('script[data-aurora-plausible]', (script) => {
      script.src = scriptUrl
      script.defer = true
      script.dataset.domain = domain
      script.dataset.auroraPlausible = 'true'
    })
  }

  if (props.cloudflare?.enabled && props.cloudflare.token) {
    const { token } = props.cloudflare
    injectOnce('script[data-aurora-cf-analytics]', (script) => {
      script.src = 'https://static.cloudflareinsights.com/beacon.min.js'
      script.defer = true
      script.dataset.cfBeacon = JSON.stringify({ token })
      script.dataset.auroraCfAnalytics = 'true'
    })
  }
})
</script>

<template>
  <span class="analytics-island" aria-hidden="true"></span>
</template>
