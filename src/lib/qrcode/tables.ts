export interface VersionSpec {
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

export function byteModeCountBits(version: number): number {
  return version >= 10 ? 16 : 8
}

export function fitsBytePayload(byteLength: number, spec: VersionSpec): boolean {
  const requiredBits = 4 + byteModeCountBits(spec.version) + byteLength * 8
  return requiredBits <= spec.totalData * 8
}

export function selectVersionSpec(byteLength: number): VersionSpec | undefined {
  return VERSIONS_L.find((entry) => fitsBytePayload(byteLength, entry))
}
