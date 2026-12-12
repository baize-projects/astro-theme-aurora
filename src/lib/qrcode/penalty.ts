import { buildFunctionTemplate, formatBitsForMask, maskCondition } from './matrix.ts'
import { rsRemainder } from './reed-solomon.ts'
import { byteModeCountBits, VERSIONS_L } from './tables.ts'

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
