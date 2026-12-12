<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { AuroraLocale } from '../lib/i18n'

interface MenuChild { label: string; href: string; external?: boolean }
interface MenuItem { label: string; href: string; external?: boolean; children?: MenuChild[] }
interface Messages {
  language: string
  switchTo: string
  closeMenu: string
  openMenu: string
  close: string
  theme: string
  useLightTheme: string
  useDarkTheme: string
  brandDescription: string
  menu: string
}

interface Props {
  menu: MenuItem[]
  logo: string
  locale: AuroraLocale
  locales?: readonly AuroraLocale[]
  showLanguageSwitcher?: boolean
  localeLinks: Partial<Record<AuroraLocale, string>>
  messages: Messages
  brandName?: string
  brandSubtitle?: string
}

const localeDisplay: Record<AuroraLocale, string> = {
  en: 'English',
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
}

const props = withDefaults(defineProps<Props>(), {
  brandName: 'Aurora',
  brandSubtitle: 'AURORA 3.0',
  locales: () => ['en', 'zh-CN'],
  showLanguageSwitcher: true,
})

const open = ref(false)
const expandedGroups = ref<Record<string, boolean>>({})
const theme = ref<'light' | 'dark'>('dark')
let themeObserver: MutationObserver | undefined
let systemTheme: MediaQueryList | undefined

function syncTheme() {
  const choice = document.documentElement.dataset.theme
  theme.value = choice === 'dark' || choice === 'light'
    ? choice
    : (systemTheme?.matches ?? window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
}

function close() { open.value = false }
function toggleGroup(label: string) {
  expandedGroups.value[label] = !expandedGroups.value[label]
}
function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = theme.value
  try { localStorage.setItem('aurora-theme', theme.value) } catch { /* storage restricted */ }
}
function onKeydown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}
function onDocumentClick(event: MouseEvent) {
  const target = event.target as Node
  if (!(target instanceof Element) || !target.closest('.mobile-menu-island, .mobile-menu-panel')) close()
}

onMounted(() => {
  systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
  syncTheme()
  themeObserver = new MutationObserver(syncTheme)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  systemTheme.addEventListener('change', syncTheme)
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('click', onDocumentClick)
})
onBeforeUnmount(() => {
  themeObserver?.disconnect()
  systemTheme?.removeEventListener('change', syncTheme)
  document.removeEventListener('keydown', onKeydown)
  document.removeEventListener('click', onDocumentClick)
})
</script>

<template>
  <div class="mobile-menu-island">
    <button class="mobile-menu-trigger" type="button" aria-controls="mobile-navigation" :aria-expanded="open" :aria-label="props.messages.openMenu" @click.stop="open = !open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg></button>
    <Teleport v-if="open" to="body">
      <div class="mobile-menu-backdrop" aria-hidden="true" @click="close"></div>
      <aside id="mobile-navigation" class="mobile-menu-panel" :aria-label="props.messages.menu">
      <button class="mobile-menu-close" type="button" :aria-label="props.messages.closeMenu" @click="close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg></button>
      <div class="mobile-menu-brand"><img v-if="props.logo" :src="props.logo" alt="" /><strong>{{ props.brandName }}</strong><small>{{ props.brandSubtitle }}</small><span aria-hidden="true"></span><p>{{ props.messages.brandDescription }}</p></div>
      <button class="mobile-menu-theme" type="button" :aria-label="props.messages.theme" @click="toggleTheme"><span>{{ theme === 'dark' ? props.messages.useLightTheme : props.messages.useDarkTheme }}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path v-if="theme === 'dark'" d="M20.5 15.4A8.5 8.5 0 0 1 8.6 3.5 8.5 8.5 0 1 0 20.5 15.4Z" fill="currentColor" /><template v-else><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" /></template></svg></button>
      <nav v-if="props.showLanguageSwitcher" class="mobile-menu-locale" :aria-label="props.messages.language">
        <a
          v-for="item in props.locales"
          :key="item"
          :href="props.localeLinks[item] || '/'"
          :data-astro-reload="item !== props.locale ? '' : undefined"
          :aria-current="item === props.locale ? 'page' : undefined"
        >{{ localeDisplay[item] }}</a>
      </nav>
      <nav class="mobile-menu-nav">
        <template v-for="item in props.menu" :key="item.label">
          <a
            v-if="!item.children || item.children.length === 0"
            :href="item.href"
            :target="item.external ? '_blank' : undefined"
            :rel="item.external ? 'noopener noreferrer' : undefined"
            @click="close"
          >{{ item.label }}</a>
          <div v-else class="mobile-menu-group">
            <button type="button" class="mobile-menu-group__toggle" :aria-expanded="Boolean(expandedGroups[item.label])" @click="toggleGroup(item.label)">
              <span>{{ item.label }}</span>
              <span class="mobile-menu-group__chevron" :class="{ open: expandedGroups[item.label] }" aria-hidden="true">▾</span>
            </button>
            <div v-show="expandedGroups[item.label]" class="mobile-menu-group__children">
              <a
                v-if="item.href"
                :href="item.href"
                :target="item.external ? '_blank' : undefined"
                :rel="item.external ? 'noopener noreferrer' : undefined"
                @click="close"
              >{{ item.label }}</a>
              <a
                v-for="child in item.children"
                :key="child.href"
                :href="child.href"
                :target="child.external ? '_blank' : undefined"
                :rel="child.external ? 'noopener noreferrer' : undefined"
                @click="close"
              >{{ child.label }}</a>
            </div>
          </div>
        </template>
      </nav>
    </aside>
    </Teleport>
  </div>
</template>
