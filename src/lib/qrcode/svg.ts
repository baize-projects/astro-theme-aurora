import { buildFunctionTemplate, buildMaskedCandidate } from './matrix.ts'
import { evaluateQrPenalty } from './penalty.ts'
import { encodeCodewords } from './reed-solomon.ts'
import { selectVersionSpec } from './tables.ts'

export function canEncodeQr(text: string): boolean {
  const utf8 = new TextEncoder().encode(text)
  return Boolean(selectVersionSpec(utf8.length))
}

export function generateQrMatrix(text: string, forcedMask?: number): boolean[][] {
  const utf8 = new TextEncoder().encode(text)
  const spec = selectVersionSpec(utf8.length)
  if (!spec) {
    throw new RangeError(`QR payload of ${utf8.length} UTF-8 bytes exceeds maximum supported capacity`)
  }

  const codewords = encodeCodewords(utf8, spec)
  const { baseModules, isFunction } = buildFunctionTemplate(spec)

  if (forcedMask !== undefined && forcedMask >= 0 && forcedMask <= 7) {
    return buildMaskedCandidate(baseModules, isFunction, codewords, forcedMask)
  }

  let bestGrid: boolean[][] | undefined
  let bestScore = Number.POSITIVE_INFINITY
  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = buildMaskedCandidate(baseModules, isFunction, codewords, mask)
    const score = evaluateQrPenalty(candidate)
    if (score < bestScore) {
      bestScore = score
      bestGrid = candidate
    }
  }
  return bestGrid!
}

export function renderQrSvg(text: string, margin = 2): string {
  if (!canEncodeQr(text)) return ''
  const matrix = generateQrMatrix(text)
  const size = matrix.length
  const viewSize = size + margin * 2
  const paths: string[] = []
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (matrix[r][c]) paths.push(`M${c + margin} ${r + margin}h1v1h-1z`)
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewSize} ${viewSize}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${viewSize}" height="${viewSize}" rx="1.5" fill="#ffffff"/><path d="${paths.join('')}" fill="#111118"/></svg>`
}
