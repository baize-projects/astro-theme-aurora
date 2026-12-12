interface VersionSpec {
  version: number
  totalData: number
  ecPerBlock: number
  group1Blocks: number
  group1Data: number
  group2Blocks: number
  group2Data: number
  align: readonly number[]
}

const VERSIONS_L: readonly VersionSpec[] = [
  { version: 1, totalData: 19, ecPerBlock: 7, group1Blocks: 1, group1Data: 19, group2Blocks: 0, group2Data: 0, align: [] },
  { version: 2, totalData: 34, ecPerBlock: 10, group1Blocks: 1, group1Data: 34, group2Blocks: 0, group2Data: 0, align: [6, 18] },
  { version: 3, totalData: 55, ecPerBlock: 15, group1Blocks: 1, group1Data: 55, group2Blocks: 0, group2Data: 0, align: [6, 22] },
  { version: 4, totalData: 80, ecPerBlock: 20, group1Blocks: 1, group1Data: 80, group2Blocks: 0, group2Data: 0, align: [6, 26] },
  { version: 5, totalData: 108, ecPerBlock: 26, group1Blocks: 1, group1Data: 108, group2Blocks: 0, group2Data: 0, align: [6, 30] },
  { version: 6, totalData: 136, ecPerBlock: 18, group1Blocks: 2, group1Data: 68, group2Blocks: 0, group2Data: 0, align: [6, 34] },
  { version: 7, totalData: 156, ecPerBlock: 20, group1Blocks: 2, group1Data: 78, group2Blocks: 0, group2Data: 0, align: [6, 22, 38] },
  { version: 8, totalData: 194, ecPerBlock: 24, group1Blocks: 2, group1Data: 97, group2Blocks: 0, group2Data: 0, align: [6, 24, 42] },
  { version: 9, totalData: 232, ecPerBlock: 30, group1Blocks: 2, group1Data: 116, group2Blocks: 0, group2Data: 0, align: [6, 26, 46] },
  { version: 10, totalData: 274, ecPerBlock: 18, group1Blocks: 2, group1Data: 68, group2Blocks: 2, group2Data: 69, align: [6, 28, 50] },
]

const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
;(() => {
  let value = 1
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = value
    GF_LOG[value] = i
    value <<= 1
    if (value & 0x100) value ^= 0x11d
  }
  for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255]
})()

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1])
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1)
    const root = GF_EXP[i]
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], root)
    }
    poly = next
  }
  return poly
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount)
  const rem = new Uint8Array(ecCount)
  for (const byte of data) {
    const factor = byte ^ rem[0]
    rem.copyWithin(0, 1)
    rem[ecCount - 1] = 0
    for (let i = 0; i < ecCount; i += 1) {
      rem[i] ^= gfMul(gen[i + 1], factor)
    }
  }
  return rem
}

function encodeCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = []
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1)
  }
  pushBits(0b0100, 4) // Byte mode
  pushBits(bytes.length, spec.version >= 10 ? 16 : 8)
  for (const byte of bytes) pushBits(byte, 8)

  const capacityBits = spec.totalData * 8
  const terminator = Math.min(4, capacityBits - bits.length)
  pushBits(0, terminator)
  while (bits.length % 8 !== 0) bits.push(0)

  const dataWords = new Uint8Array(spec.totalData)
  for (let i = 0; i < bits.length / 8; i += 1) {
    let word = 0
    for (let b = 0; b < 8; b += 1) word = (word << 1) | bits[i * 8 + b]
    dataWords[i] = word
  }
  let padToggle = true
  for (let i = bits.length / 8; i < spec.totalData; i += 1) {
    dataWords[i] = padToggle ? 0xec : 0x11
    padToggle = !padToggle
  }

  const dataBlocks: Uint8Array[] = []
  const ecBlocks: Uint8Array[] = []
  let offset = 0
  for (let b = 0; b < spec.group1Blocks; b += 1) {
    const slice = dataWords.slice(offset, offset + spec.group1Data)
    offset += spec.group1Data
    dataBlocks.push(slice)
    ecBlocks.push(rsRemainder(slice, spec.ecPerBlock))
  }
  for (let b = 0; b < spec.group2Blocks; b += 1) {
    const slice = dataWords.slice(offset, offset + spec.group2Data)
    offset += spec.group2Data
    dataBlocks.push(slice)
    ecBlocks.push(rsRemainder(slice, spec.ecPerBlock))
  }

  const interleaved: number[] = []
  const maxDataLen = Math.max(spec.group1Data, spec.group2Data)
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const block of dataBlocks) if (i < block.length) interleaved.push(block[i])
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (const block of ecBlocks) interleaved.push(block[i])
  }
  return new Uint8Array(interleaved)
}

function formatBitsForMask(mask: number): number {
  const data = (0b01 << 3) | mask // EC level L = 01
  let rem = data << 10
  for (let bit = 14; bit >= 10; bit -= 1) {
    if ((rem >>> bit) & 1) rem ^= 0x537 << (bit - 10)
  }
  return ((data << 10) | rem) ^ 0x5412
}

function versionBits(version: number): number {
  let rem = version << 12
  for (let bit = 17; bit >= 12; bit -= 1) {
    if ((rem >>> bit) & 1) rem ^= 0x1f25 << (bit - 12)
  }
  return (version << 12) | rem
}

export function generateQrMatrix(text: string): boolean[][] {
  const utf8 = new TextEncoder().encode(text)
  const spec = VERSIONS_L.find((entry) => {
    const headerBytes = entry.version >= 10 ? 3 : 2
    return utf8.length + headerBytes <= entry.totalData
  }) || VERSIONS_L[VERSIONS_L.length - 1]

  const payload = utf8.length > spec.totalData - 3 ? utf8.slice(0, spec.totalData - 3) : utf8
  const codewords = encodeCodewords(payload, spec)
  const size = spec.version * 4 + 17
  const modules: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false))
  const isFunction: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false))

  const setFunction = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return
    modules[r][c] = dark
    isFunction[r][c] = true
  }

  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4
        setFunction(top + dr, left + dc, inOuter && (onBorder || inCore))
      }
    }
  }

  placeFinder(0, 0)
  placeFinder(0, size - 7)
  placeFinder(size - 7, 0)

  for (let i = 8; i < size - 8; i += 1) {
    setFunction(6, i, i % 2 === 0)
    setFunction(i, 6, i % 2 === 0)
  }

  for (const r of spec.align) {
    for (const c of spec.align) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          setFunction(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1)
        }
      }
    }
  }

  // Reserve format information & dark module
  for (let i = 0; i <= 8; i += 1) {
    if (i !== 6) {
      setFunction(8, i, false)
      setFunction(i, 8, false)
    }
    if (i < 8) {
      setFunction(8, size - 1 - i, false)
      if (i < 7) setFunction(size - 1 - i, 8, false)
    }
  }
  setFunction(size - 8, 8, true)

  if (spec.version >= 7) {
    const vBits = versionBits(spec.version)
    for (let i = 0; i < 18; i += 1) {
      const bit = ((vBits >>> i) & 1) === 1
      const a = size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      setFunction(b, a, bit)
      setFunction(a, b, bit)
    }
  }

  // Zigzag data placement + mask 0 ((r + c) % 2 === 0)
  let bitIndex = 0
  const totalBits = codewords.length * 8
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert += 1) {
      const upward = ((size - 1 - right) & 2) === 0
      const r = upward ? size - 1 - vert : vert
      for (let j = 0; j < 2; j += 1) {
        const c = right - j
        if (isFunction[r][c]) continue
        let dark = false
        if (bitIndex < totalBits) {
          dark = ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) === 1
          bitIndex += 1
        }
        if ((r + c) % 2 === 0) dark = !dark
        modules[r][c] = dark
      }
    }
  }

  // Write format bits for mask 0
  const fmt = formatBitsForMask(0)
  for (let i = 0; i <= 5; i += 1) setFunction(8, i, ((fmt >>> (14 - i)) & 1) === 1)
  setFunction(8, 7, ((fmt >>> 8) & 1) === 1)
  setFunction(8, 8, ((fmt >>> 7) & 1) === 1)
  setFunction(7, 8, ((fmt >>> 6) & 1) === 1)
  for (let i = 0; i <= 5; i += 1) setFunction(5 - i, 8, ((fmt >>> (5 - i)) & 1) === 1)
  for (let i = 0; i < 7; i += 1) setFunction(size - 1 - i, 8, ((fmt >>> (14 - i)) & 1) === 1)
  for (let i = 0; i < 8; i += 1) setFunction(8, size - 8 + i, ((fmt >>> (7 - i)) & 1) === 1)

  return modules
}

export function renderQrSvg(text: string, margin = 2): string {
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
