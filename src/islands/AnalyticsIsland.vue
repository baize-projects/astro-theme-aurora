<script setup lang="ts">
import { onMounted, ref } from 'vue'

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
const hostRef = ref<HTMLElement>()

function getLoadedRegistry(): Set<string> {
  const win = window as Window & { __auroraAnalyticsLoaded?: Set<string> }
  if (!win.__auroraAnalyticsLoaded) {
    win.__auroraAnalyticsLoaded = new Set<string>()
  }
  return win.__auroraAnalyticsLoaded
}

function injectProviderOnce(key: string, setup: (script: HTMLScriptElement) => void) {
  const registry = getLoadedRegistry()
  if (registry.has(key)) return
  registry.add(key)
  const script = document.createElement('script')
  setup(script)
  script.onerror = () => {
    registry.delete(key)
    script.remove()
  }
  // Append inside the transition:persist host so ClientRouter head swaps never remove or re-execute SDKs.
  ;(hostRef.value || document.body).appendChild(script)
}

onMounted(() => {
  if (props.cdnMode === 'cn') return
  const dnt = navigator.doNotTrack === '1'
    || (window as Window & { doNotTrack?: string }).doNotTrack === '1'
    || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  if (dnt) return

  if (props.busuanzi) {
    injectProviderOnce('busuanzi', (script) => {
      script.src = 'https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js'
      script.async = true
      script.dataset.auroraBusuanzi = 'true'
    })
  }

  if (props.umami?.enabled && props.umami.scriptUrl && props.umami.websiteId) {
    const { scriptUrl, websiteId } = props.umami
    injectProviderOnce(`umami:${websiteId}`, (script) => {
      script.src = scriptUrl
      script.defer = true
      script.dataset.websiteId = websiteId
      script.dataset.auroraUmami = 'true'
    })
  }

  if (props.plausible?.enabled && props.plausible.scriptUrl && props.plausible.domain) {
    const { scriptUrl, domain } = props.plausible
    injectProviderOnce(`plausible:${domain}`, (script) => {
      script.src = scriptUrl
      script.defer = true
      script.dataset.domain = domain
      script.dataset.auroraPlausible = 'true'
    })
  }

  if (props.cloudflare?.enabled && props.cloudflare.token) {
    const { token } = props.cloudflare
    injectProviderOnce(`cloudflare:${token}`, (script) => {
      script.src = 'https://static.cloudflareinsights.com/beacon.min.js'
      script.defer = true
      script.dataset.cfBeacon = JSON.stringify({ token })
      script.dataset.auroraCfAnalytics = 'true'
    })
  }
})
</script>

<template>
  <span ref="hostRef" class="analytics-island" aria-hidden="true"></span>
</template>
