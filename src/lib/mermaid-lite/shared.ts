export const MAX_DIAGRAM_LENGTH = 24000
export const MAX_LINE_LENGTH = 2000

export function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function hashId(input: string): string {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36)
}

const CJK_CHAR = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/

export function measureSvgText(text: string, fontSize = 13): number {
  let width = 0
  for (const ch of text) {
    if (CJK_CHAR.test(ch)) width += fontSize * 1.06
    else if (ch >= 'A' && ch <= 'Z') width += fontSize * 0.68
    else if (ch === ' ') width += fontSize * 0.34
    else width += fontSize * 0.58
  }
  return Math.ceil(width)
}

export function unquoteLabel(raw: string): string {
  const trimmed = raw.trim()
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}
