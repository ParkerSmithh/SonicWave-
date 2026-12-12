import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'

// The Featured Songs recordings are commercial releases. They are served from featured-audio/
// by the development server only. A production build copies them into dist/ solely when
// FEATURED_AUDIO=include is set, which should be done only with confirmed distribution rights.
function featuredAudio() {
  let outDir = 'dist'
  return {
    name: 'featured-audio',
    apply: 'build',
    configResolved(config) { outDir = config.build.outDir },
    closeBundle() {
      if (process.env.FEATURED_AUDIO !== 'include') return
      const source = path.resolve('featured-audio')
      const target = path.resolve(outDir, 'featured-audio')
      fs.mkdirSync(target, { recursive: true })
      for (const name of fs.readdirSync(source)) {
        if (/\.(mp3|m4a|aac|wav)$/i.test(name)) fs.copyFileSync(path.join(source, name), path.join(target, name))
      }
    }
  }
}

// Whether this build serves the recordings from featured-audio/. When it doesn't, the app skips
// looking for them (avoiding 404s) and offers Attach song files instead.
export default defineConfig(({ command }) => ({
  base: './',
  plugins: [featuredAudio()],
  define: { __FEATURED_SERVED__: JSON.stringify(command === 'serve' || process.env.FEATURED_AUDIO === 'include') }
}))
