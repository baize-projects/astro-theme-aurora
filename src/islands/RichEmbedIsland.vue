<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

interface Props {
  loadLabel: string
  cdnMode?: 'en' | 'cn'
}

const props = withDefaults(defineProps<Props>(), {
  cdnMode: 'en',
})
const cleanups: (() => void)[] = []

function activateEmbed(card: HTMLElement) {
  if (props.cdnMode === 'cn') return
  if (card.classList.contains('is-loaded')) return
  const src = card.dataset.embedSrc
  const title = card.dataset.embedTitle || 'Embedded media'
  if (!src || !/^https:\/\//i.test(src)) return
  const iframe = document.createElement('iframe')
  iframe.className = 'aurora-embed__frame'
  iframe.src = src
  iframe.title = title
  iframe.loading = 'lazy'
  iframe.allowFullscreen = true
  iframe.referrerPolicy = 'strict-origin-when-cross-origin'
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups')
  const stage = card.querySelector('.aurora-embed__stage')
  if (stage) {
    stage.innerHTML = ''
    stage.appendChild(iframe)
    card.classList.add('is-loaded')
  }
}

onMounted(() => {
  if (props.cdnMode === 'cn') return
  const cards = [...document.querySelectorAll<HTMLElement>('.aurora-embed[data-embed-src]')]
  for (const card of cards) {
    const stage = card.querySelector<HTMLElement>('.aurora-embed__stage')
    if (!stage || stage.querySelector('.aurora-embed__play')) continue
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'aurora-embed__play'
    button.setAttribute('aria-label', props.loadLabel)
    button.innerHTML = `<span class="aurora-embed__play-icon" aria-hidden="true">▶</span><span>${props.loadLabel}</span>`
    const handler = () => activateEmbed(card)
    button.addEventListener('click', handler)
    cleanups.push(() => button.removeEventListener('click', handler))
    stage.prepend(button)
  }
})

onBeforeUnmount(() => cleanups.forEach((cleanup) => cleanup()))
</script>

<template>
  <span class="rich-embed-island" aria-hidden="true"></span>
</template>
