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

export const VERSIONS_L: readonly VersionSpec[] = [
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
  { version: 11, totalData: 324, ecPerBlock: 20, group1Blocks: 4, group1Data: 81, group2Blocks: 0, group2Data: 0, align: [6, 30, 54] },
  { version: 12, totalData: 370, ecPerBlock: 24, group1Blocks: 2, group1Data: 92, group2Blocks: 2, group2Data: 93, align: [6, 32, 58] },
  { version: 13, totalData: 428, ecPerBlock: 26, group1Blocks: 4, group1Data: 107, group2Blocks: 0, group2Data: 0, align: [6, 34, 62] },
  { version: 14, totalData: 461, ecPerBlock: 30, group1Blocks: 3, group1Data: 115, group2Blocks: 1, group2Data: 116, align: [6, 26, 46, 66] },
  { version: 15, totalData: 523, ecPerBlock: 22, group1Blocks: 5, group1Data: 87, group2Blocks: 1, group2Data: 88, align: [6, 26, 48, 70] },
  { version: 16, totalData: 589, ecPerBlock: 24, group1Blocks: 5, group1Data: 98, group2Blocks: 1, group2Data: 99, align: [6, 26, 50, 74] },
  { version: 17, totalData: 647, ecPerBlock: 28, group1Blocks: 1, group1Data: 107, group2Blocks: 5, group2Data: 108, align: [6, 30, 54, 78] },
  { version: 18, totalData: 721, ecPerBlock: 30, group1Blocks: 5, group1Data: 120, group2Blocks: 1, group2Data: 121, align: [6, 30, 56, 82] },
  { version: 19, totalData: 795, ecPerBlock: 28, group1Blocks: 3, group1Data: 113, group2Blocks: 4, group2Data: 114, align: [6, 30, 58, 86] },
  { version: 20, totalData: 861, ecPerBlock: 28, group1Blocks: 3, group1Data: 107, group2Blocks: 5, group2Data: 108, align: [6, 34, 62, 90] },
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

function byteModeCountBits(version: number): number {
  return version >= 10 ? 16 : 8
}

function fitsBytePayload(byteLength: number, spec: VersionSpec): boolean {
  const requiredBits = 4 + byteModeCountBits(spec.version) + byteLength * 8
  return requiredBits <= spec.totalData * 8
}

function selectVersionSpec(byteLength: number): VersionSpec | undefined {
  return VERSIONS_L.find((entry) => fitsBytePayload(byteLength, entry))
}

export function canEncodeQr(text: string): boolean {
  const utf8 = new TextEncoder().encode(text)
  return Boolean(selectVersionSpec(utf8.length))
}

function encodeCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = []
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1)
  }
  pushBits(0b0100, 4) // Byte mode
  pushBits(bytes.length, byteModeCountBits(spec.version))
  for (const byte of bytes) pushBits(byte, 8)

  const capacityBits = spec.totalData * 8
  if (bits.length > capacityBits) {
    throw new RangeError(`QR byte payload (${bytes.length} bytes) exceeds V${spec.version} capacity`)
  }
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

export function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0
    case 1: return r % 2 === 0
    case 2: return c % 3 === 0
    case 3: return (r + c) % 3 === 0
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    default: return false
  }
}

function writeFormatModules(grid: boolean[][], mask: number): void {
  const size = grid.length
  const fmt = formatBitsForMask(mask)
  for (let i = 0; i <= 5; i += 1) grid[8][i] = ((fmt >>> (14 - i)) & 1) === 1
  grid[8][7] = ((fmt >>> 8) & 1) === 1
  grid[8][8] = ((fmt >>> 7) & 1) === 1
  grid[7][8] = ((fmt >>> 6) & 1) === 1
  for (let i = 0; i <= 5; i += 1) grid[5 - i][8] = ((fmt >>> (5 - i)) & 1) === 1
  for (let i = 0; i < 7; i += 1) grid[size - 1 - i][8] = ((fmt >>> (14 - i)) & 1) === 1
  for (let i = 0; i < 8; i += 1) grid[8][size - 8 + i] = ((fmt >>> (7 - i)) & 1) === 1
}

export function evaluateQrPenalty(grid: boolean[][]): number {
  const size = grid.length
  let penalty = 0

  // N1: 5+ consecutive same-colored modules in rows and columns
  for (let r = 0; r < size; r += 1) {
    let runColor = grid[r][0]
    let runLen = 1
    for (let c = 1; c < size; c += 1) {
      if (grid[r][c] === runColor) {
        runLen += 1
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5)
        runColor = grid[r][c]
        runLen = 1
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5)
  }
  for (let c = 0; c < size; c += 1) {
    let runColor = grid[0][c]
    let runLen = 1
    for (let r = 1; r < size; r += 1) {
      if (grid[r][c] === runColor) {
        runLen += 1
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5)
        runColor = grid[r][c]
        runLen = 1
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5)
  }

  // N2: 2x2 blocks of identical color
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const color = grid[r][c]
      if (grid[r][c + 1] === color && grid[r + 1][c] === color && grid[r + 1][c + 1] === color) {
        penalty += 3
      }
    }
  }

  // N3: 1:1:3:1:1 finder-like patterns preceded or followed by 4 light modules
  const matchesFinderWindow = (at: (offset: number) => boolean): boolean => {
    const p1 = at(0) && !at(1) && at(2) && at(3) && at(4) && !at(5) && at(6) && !at(7) && !at(8) && !at(9) && !at(10)
    const p2 = !at(0) && !at(1) && !at(2) && !at(3) && at(4) && !at(5) && at(6) && at(7) && at(8) && !at(9) && at(10)
    return p1 || p2
  }
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c <= size - 11; c += 1) {
      if (matchesFinderWindow((k) => grid[r][c + k])) penalty += 40
    }
  }
  for (let c = 0; c < size; c += 1) {
    for (let r = 0; r <= size - 11; r += 1) {
      if (matchesFinderWindow((k) => grid[r + k][c])) penalty += 40
    }
  }

  // N4: dark-to-light ratio deviation in 5% steps from 50%
  let darkCount = 0
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c]) darkCount += 1
    }
  }
  const total = size * size
  const steps = Math.floor(Math.abs(darkCount * 20 - total * 10) / total)
  penalty += steps * 10

  return penalty
}

function buildFunctionTemplate(spec: VersionSpec): { baseModules: boolean[][]; isFunction: boolean[][] } {
  const size = spec.version * 4 + 17
  const baseModules: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false))
  const isFunction: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false))

  const setFunction = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return
    baseModules[r][c] = dark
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

  return { baseModules, isFunction }
}

function buildMaskedCandidate(
  baseModules: boolean[][],
  isFunction: boolean[][],
  codewords: Uint8Array,
  mask: number,
): boolean[][] {
  const size = baseModules.length
  const grid = baseModules.map((row) => [...row])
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
        if (maskCondition(mask, r, c)) dark = !dark
        grid[r][c] = dark
      }
    }
  }

  writeFormatModules(grid, mask)
  return grid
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

/**
 * Independent matrix reader used by verification tests to unmask via format
 * bits, verify Reed-Solomon error-correction blocks, and recover exact bytes.
 */
export function decodeQrMatrixBytes(matrix: boolean[][]): { bytes: Uint8Array; mask: number; version: number } {
  const size = matrix.length
  const version = (size - 17) / 4
  const spec = VERSIONS_L.find((item) => item.version === version)
  if (!spec || !Number.isInteger(version)) {
    throw new Error(`Unsupported QR matrix size: ${size}`)
  }

  let fmt = 0
  for (let i = 0; i <= 5; i += 1) fmt = (fmt << 1) | (matrix[8][i] ? 1 : 0)
  fmt = (fmt << 1) | (matrix[8][7] ? 1 : 0)
  fmt = (fmt << 1) | (matrix[8][8] ? 1 : 0)
  fmt = (fmt << 1) | (matrix[7][8] ? 1 : 0)
  for (let i = 0; i <= 5; i += 1) fmt = (fmt << 1) | (matrix[5 - i][8] ? 1 : 0)

  const unmaskedFmt = fmt ^ 0x5412
  const mask = (unmaskedFmt >>> 10) & 0b111
  if (formatBitsForMask(mask) !== fmt) {
    throw new Error(`Invalid QR format bits in matrix: 0x${fmt.toString(16)}`)
  }

  const { isFunction } = buildFunctionTemplate(spec)
  const totalCodewords = spec.totalData + (spec.group1Blocks + spec.group2Blocks) * spec.ecPerBlock
  const rawBits: number[] = []

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert += 1) {
      const upward = ((size - 1 - right) & 2) === 0
      const r = upward ? size - 1 - vert : vert
      for (let j = 0; j < 2; j += 1) {
        const c = right - j
        if (isFunction[r][c]) continue
        let bit = matrix[r][c]
        if (maskCondition(mask, r, c)) bit = !bit
        rawBits.push(bit ? 1 : 0)
      }
    }
  }

  const interleaved = new Uint8Array(totalCodewords)
  for (let i = 0; i < totalCodewords; i += 1) {
    let word = 0
    for (let b = 0; b < 8; b += 1) word = (word << 1) | (rawBits[i * 8 + b] ?? 0)
    interleaved[i] = word
  }

  const totalBlocks = spec.group1Blocks + spec.group2Blocks
  const dataBlocks = Array.from({ length: totalBlocks }, (_, idx) =>
    new Uint8Array(idx < spec.group1Blocks ? spec.group1Data : spec.group2Data),
  )
  const ecBlocks = Array.from({ length: totalBlocks }, () => new Uint8Array(spec.ecPerBlock))

  let ptr = 0
  const maxDataLen = Math.max(spec.group1Data, spec.group2Data)
  for (let col = 0; col < maxDataLen; col += 1) {
    for (let blk = 0; blk < totalBlocks; blk += 1) {
      if (col < dataBlocks[blk].length) dataBlocks[blk][col] = interleaved[ptr++]
    }
  }
  for (let col = 0; col < spec.ecPerBlock; col += 1) {
    for (let blk = 0; blk < totalBlocks; blk += 1) {
      ecBlocks[blk][col] = interleaved[ptr++]
    }
  }

  // Verify Reed-Solomon EC codewords match computed remainder for every block
  for (let blk = 0; blk < totalBlocks; blk += 1) {
    const expectedEc = rsRemainder(dataBlocks[blk], spec.ecPerBlock)
    for (let i = 0; i < spec.ecPerBlock; i += 1) {
      if (expectedEc[i] !== ecBlocks[blk][i]) {
        throw new Error(`Reed-Solomon EC mismatch in V${version} block ${blk} byte ${i}`)
      }
    }
  }

  const dataWords = new Uint8Array(spec.totalData)
  let writeOffset = 0
  for (const block of dataBlocks) {
    dataWords.set(block, writeOffset)
    writeOffset += block.length
  }

  const readBits = (bitOffset: number, bitLen: number): number => {
    let val = 0
    for (let i = 0; i < bitLen; i += 1) {
      const pos = bitOffset + i
      const bit = (dataWords[pos >>> 3] >>> (7 - (pos & 7))) & 1
      val = (val << 1) | bit
    }
    return val
  }

  const mode = readBits(0, 4)
  if (mode !== 0b0100) throw new Error(`Expected Byte mode (4), got ${mode}`)
  const countLen = byteModeCountBits(version)
  const byteCount = readBits(4, countLen)
  const out = new Uint8Array(byteCount)
  let bitPos = 4 + countLen
  for (let i = 0; i < byteCount; i += 1) {
    out[i] = readBits(bitPos, 8)
    bitPos += 8
  }
  return { bytes: out, mask, version }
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
