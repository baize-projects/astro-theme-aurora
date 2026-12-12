import { detectSocialIcon } from '../config-schema.ts'
import { firstDefined, isRecord, own, setIfMissing } from './helpers.ts'
import type { RecordValue } from './types.ts'

export function normalizeSocialsMap(rawSocials: unknown): unknown {
  if (!isRecord(rawSocials)) return rawSocials
  const values = isRecord(rawSocials.customs) ? { ...rawSocials, ...rawSocials.customs } : { ...rawSocials }
  delete (values as RecordValue).customs
  return Object.entries(values).flatMap(([label, value]) => {
    const href = typeof value === 'string' ? value : isRecord(value) ? firstDefined(value.href, value.link, value.url) : undefined
    if (typeof href !== 'string' || !href.trim()) return []
    const explicitIcon = isRecord(value) && typeof value.icon === 'string' ? value.icon : undefined
    const icon = explicitIcon ? detectSocialIcon(explicitIcon, href) : detectSocialIcon(label, href)
    return [{ label, href, icon }]
  })
}

export function normalizeLocalizedText(rawLabel: unknown, fallback: string): unknown {
  if (typeof rawLabel === 'string' && rawLabel.trim()) return rawLabel.trim()
  if (isRecord(rawLabel)) {
    const en = firstDefined(rawLabel.en, rawLabel.name, fallback)
    const cn = firstDefined(rawLabel['zh-CN'], rawLabel.cn, rawLabel.zh)
    const tw = firstDefined(rawLabel['zh-TW'], rawLabel.tw)
    if (typeof en === 'string' && en.trim()) {
      const result: RecordValue = { en: en.trim() }
      if (typeof cn === 'string' && cn.trim()) result['zh-CN'] = cn.trim()
      if (typeof tw === 'string' && tw.trim()) result['zh-TW'] = tw.trim()
      return result
    }
  }
  return fallback
}

export function normalizeLegacyMenu(menuInput: RecordValue): RecordValue {
  const menu = { ...menuInput }
  const builtinMap: Record<string, string> = {
    Home: 'home', Tags: 'tags', Categories: 'categories', Archives: 'archives', About: 'about', Friends: 'links', Moments: 'moments',
  }
  for (const [legacy, canonical] of Object.entries(builtinMap)) {
    if (own(menu, legacy) && typeof menu[legacy] === 'boolean') {
      setIfMissing(menu, canonical, menu[legacy])
      delete menu[legacy]
    }
  }
  const canonicalKeys = new Set(['home', 'tags', 'categories', 'archives', 'about', 'links', 'moments', 'custom'])
  const customItems: unknown[] = Array.isArray(menu.custom) ? [...menu.custom] : []
  for (const [key, value] of Object.entries(menu)) {
    if (canonicalKeys.has(key)) continue
    if (typeof value === 'string' && value.trim()) {
      customItems.push({ label: key, href: value.trim() })
      delete menu[key]
    } else if (isRecord(value)) {
      const href = firstDefined(value.href, value.path, value.url, value.link)
      const label = normalizeLocalizedText(firstDefined(value.i18n, value.label, value.name), key)
      const rawChildren = Array.isArray(value.children) ? value.children : Array.isArray(value.submenu) ? value.submenu : []
      const children = rawChildren.flatMap((child) => {
        if (!isRecord(child)) return []
        const childHref = firstDefined(child.href, child.path, child.url, child.link)
        if (typeof childHref !== 'string' || !childHref.trim()) return []
        const childFallback = typeof child.name === 'string' ? child.name : typeof child.label === 'string' ? child.label : childHref
        return [{
          label: normalizeLocalizedText(firstDefined(child.i18n, child.label, child.name), childFallback),
          href: childHref.trim(),
          ...(typeof child.external === 'boolean' ? { external: child.external } : {}),
        }]
      })
      if ((typeof href === 'string' && href.trim()) || children.length > 0) {
        customItems.push({
          label,
          ...(typeof href === 'string' && href.trim() ? { href: href.trim() } : {}),
          ...(typeof value.external === 'boolean' ? { external: value.external } : {}),
          ...(children.length > 0 ? { children } : {}),
        })
        delete menu[key]
      }
    }
  }
  if (customItems.length > 0 || own(menuInput, 'custom')) menu.custom = customItems
  return menu
}

export function normalizeAuthors(rawAuthors: unknown): unknown {
  if (!isRecord(rawAuthors)) return rawAuthors
  const normalized: RecordValue = {}
  for (const [key, entry] of Object.entries(rawAuthors)) {
    if (!isRecord(entry)) {
      normalized[key] = entry
      continue
    }
    const name = firstDefined(entry.name, entry.nick, key)
    const link = firstDefined(entry.link, entry.url, '')
    normalized[key] = {
      name: typeof name === 'string' ? name : key,
      ...(typeof entry.slug === 'string' ? { slug: entry.slug } : {}),
      ...(typeof entry.avatar === 'string' ? { avatar: entry.avatar } : {}),
      ...(typeof entry.description === 'string' ? { description: entry.description } : {}),
      ...(typeof link === 'string' ? { link } : {}),
      ...(entry.socials !== undefined ? { socials: Array.isArray(entry.socials) ? entry.socials : normalizeSocialsMap(entry.socials) } : {}),
    }
  }
  return normalized
}

export function normalizeFooterLinks(rawFooterLinks: unknown): unknown {
  const list = isRecord(rawFooterLinks) && Array.isArray(rawFooterLinks.data)
    ? rawFooterLinks.data
    : Array.isArray(rawFooterLinks)
      ? rawFooterLinks
      : undefined
  if (!list) return rawFooterLinks
  return list.flatMap((group) => {
    if (!isRecord(group)) return [group]
    const title = firstDefined(group.title, group.name)
    const rawLinks = Array.isArray(group.links) ? group.links : []
    const links = rawLinks.map((item) => {
      if (!isRecord(item)) return item
      const label = firstDefined(item.label, item.name, item.title)
      const href = firstDefined(item.href, item.url, item.link)
      return {
        ...(label !== undefined ? { label } : {}),
        ...(href !== undefined ? { href } : {}),
        ...(typeof item.external === 'boolean' ? { external: item.external } : {}),
      }
    })
    return [{ ...(title !== undefined ? { title } : {}), links }]
  })
}

export function normalizeCopyProtection(rawCopy: unknown): unknown {
  if (!isRecord(rawCopy)) return rawCopy
  const next = { ...rawCopy }
  if (own(next, 'enable')) {
    setIfMissing(next, 'enabled', next.enable)
    delete next.enable
  }
  return next
}
