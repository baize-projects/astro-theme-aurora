export function legacyCopyText(text: string): boolean {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.append(textarea)
    textarea.select()
    const ok = (document as unknown as { execCommand: (commandId: string) => boolean }).execCommand('copy')
    textarea.remove()
    return ok
  } catch {
    return false
  }
}

export async function writeClipboard(text: string): Promise<boolean> {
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
