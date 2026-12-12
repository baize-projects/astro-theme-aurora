<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import type { AuroraMessages } from '../lib/i18n'
import {
  setupCodeBlocks,
  setupCodeGroups,
  setupFootnotePopovers,
  setupHeadingAnchors,
} from '../lib/prose-enhancers/index'

type RequiredCopyMessages = Pick<AuroraMessages, 'copy' | 'copied' | 'unavailable'>
type OptionalProseMessages = Partial<Pick<AuroraMessages, 'expandCode' | 'collapseCode' | 'copyHeadingLink' | 'headingLinkCopied'>>

const props = withDefaults(defineProps<{
  messages: RequiredCopyMessages & OptionalProseMessages
  collapseLines?: number
}>(), {
  collapseLines: 28,
})

const cleanups: (() => void)[] = []

onMounted(() => {
  cleanups.push(
    setupCodeGroups(),
    setupCodeBlocks({
      copy: props.messages.copy,
      copied: props.messages.copied,
      unavailable: props.messages.unavailable,
      expandCode: props.messages.expandCode,
      collapseCode: props.messages.collapseCode,
      collapseLines: props.collapseLines,
    }),
    setupHeadingAnchors({
      copyHeadingLink: props.messages.copyHeadingLink,
      headingLinkCopied: props.messages.headingLinkCopied,
    }),
    setupFootnotePopovers(),
  )
})

onUnmounted(() => cleanups.forEach((cleanup) => cleanup()))
</script>

<template><span class="code-copy-island" aria-hidden="true"></span></template>
