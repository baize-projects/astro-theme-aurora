import { spawnSync } from 'node:child_process'

const isWindows = process.platform === 'win32'
const command = isWindows ? 'pnpm.cmd' : 'pnpm'
const result = spawnSync(command, ['build'], {
  stdio: 'inherit',
  shell: isWindows,
  env: {
    ...process.env,
    ASTRO_SITE: process.env.ASTRO_SITE || 'https://yanpuzhen.github.io',
    ASTRO_BASE: process.env.ASTRO_BASE || '/astro-theme-aurora/demo/',
    ASTRO_DEMO_BUILD: 'true',
    PUBLIC_AURORA_DIA: 'true',
  },
})

if (result.error) {
  console.error(result.error)
  process.exit(1)
}
process.exit(result.status ?? 1)
