import type { VersionSpec } from './tables.ts'

export function formatBitsForMask(mask: number): number {
  const data = (0b01 << 3) | mask // EC level L = 01
  let rem = data << 10
  for (let bit = 14; bit >= 10; bit -= 1) {
    if ((rem >>> bit) & 1) rem ^= 0x537 << (bit - 10)
  }
  return ((data << 10) | rem) ^ 0x5412
}

export function versionBits(version: number): number {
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

export function writeFormatModules(grid: boolean[][], mask: number): void {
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

export function buildFunctionTemplate(spec: VersionSpec): { baseModules: boolean[][]; isFunction: boolean[][] } {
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

export function buildMaskedCandidate(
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
