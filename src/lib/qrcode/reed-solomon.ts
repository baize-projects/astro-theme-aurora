import { byteModeCountBits, type VersionSpec } from './tables.ts'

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

export function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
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

export function encodeCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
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
