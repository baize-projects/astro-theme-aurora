<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

interface Props {
  authorName: string
  authorLabel: string
  linkLabel: string
  licenseText: string
  canonicalUrl?: string
}

const props = defineProps<Props>()

function cleanSourceUrl(): string {
  if (props.canonicalUrl) return props.canonicalUrl
  const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (canonicalEl?.href) return canonicalEl.href
  return `${window.location.origin}${window.location.pathname}`
}

function onCopy(event: ClipboardEvent) {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed) return
  const selectedText = selection.toString()
  if (!selectedText || selectedText.trim().length < 24) return
  const anchorElement = selection.anchorNode instanceof Element ? selection.anchorNode : selection.anchorNode?.parentElement
  const focusElement = selection.focusNode instanceof Element ? selection.focusNode : selection.focusNode?.parentElement
  if (!anchorElement?.closest('.post-html') && !focusElement?.closest('.post-html')) return
  // Keep code snippet copies pure so developers can paste executable code directly.
  if (anchorElement?.closest('pre, code') && focusElement?.closest('pre, code')) return
  if (!event.clipboardData) return
  const suffix = `\n\n---------------------------------\n${props.authorLabel}: ${props.authorName}\n${props.linkLabel}: ${cleanSourceUrl()}\n${props.licenseText}`
  event.clipboardData.setData('text/plain', `${selectedText}${suffix}`)
  event.preventDefault()
}

onMounted(() => document.addEventListener('copy', onCopy))
onBeforeUnmount(() => document.removeEventListener('copy', onCopy))
</script>

<template>
  <span class="copy-protection-island" aria-hidden="true"></span>
</template>
