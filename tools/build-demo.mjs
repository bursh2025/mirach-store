import {execFileSync} from 'node:child_process'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

const cli = fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs', import.meta.url))
execFileSync(process.execPath, [cli, 'build'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    PUBLIC_DEMO: '1',
    PUBLIC_SITE_URL: process.env.DEMO_URL || 'https://bursh2025.github.io/mirach-store/'
  }
})
await import('./finish-static.mjs')
await writeFile('dist/.nojekyll', '')
