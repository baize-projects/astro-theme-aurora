<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import type { AuroraMessages } from '../lib/i18n'

const props = defineProps<{ messages: Pick<AuroraMessages, 'copy' | 'copied' | 'unavailable'> }>()
const cleanups: (() => void)[] = []

function legacyCopyText(text: string): boolean {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.append(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    textarea.remove()
    return ok
  } catch {
    return false
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall back to execCommand when clipboard permissions or secure context are restricted.
  }
  return legacyCopyText(text)
}

onMounted(() => {
  for (const pre of document.querySelectorAll<HTMLPreElement>('.post-html pre:not(.aurora-mermaid__source)')) {
    if (pre.querySelector('.code-copy-button')) continue
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'code-copy-button'
    button.title = props.messages.copy
    button.setAttribute('aria-label', props.messages.copy)
    button.textContent = props.messages.copy
    const handler = async () => {
      const text = pre.querySelector('code')?.textContent || ''
      const copied = await writeClipboard(text)
      button.textContent = copied ? props.messages.copied : props.messages.unavailable
      window.setTimeout(() => { button.textContent = props.messages.copy }, 1400)
    }
    button.addEventListener('click', handler)
    pre.append(button)
    cleanups.push(() => button.removeEventListener('click', handler))
  }
})

onUnmounted(() => cleanups.forEach((cleanup) => cleanup()))
</script>

<template><span class="code-copy-island" aria-hidden="true"></span></template>
