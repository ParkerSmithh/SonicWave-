import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.SOUNDSCAPES_PLAYWRIGHT || 'playwright')
const url = process.env.SOUNDSCAPES_URL || 'http://127.0.0.1:4185/'
const duration = Math.max(1, Number(process.env.SOUNDSCAPES_MINUTES) || 20) * 60000
const browser = await chromium.launch({ channel: 'msedge' })

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.addInitScript(() => {
    window.audioContexts = 0
    const Original = window.AudioContext
    window.AudioContext = class extends Original {
      constructor(...args) { super(...args); window.audioContexts++ }
    }
  })
  await page.goto(url)
  await page.locator('#intro-demo').click()
  const cdp = await page.context().newCDPSession(page)
  await page.evaluate(() => {
    const canvas = document.querySelector('#art canvas')
    const ctx = canvas.getContext('2d')
    const original = ctx.fillRect
    window.renderedFrames = 0
    ctx.fillRect = function (...args) {
      if (!args[0] && !args[1] && args[2] === canvas.clientWidth && this.fillStyle === '#050508') window.renderedFrames++
      return original.apply(this, args)
    }
  })
  let count = 0
  let phase = -1
  let last = 0
  let lastFrame = 0
  const started = Date.now()
  while (Date.now() - started < duration) {
    const elapsed = Date.now() - started
    const nextPhase = Math.floor(elapsed / 60000) % 5
    if (nextPhase !== phase) {
      await page.mouse.move(580 + nextPhase * 7, 360)
      if (phase === 3) {
        await page.keyboard.press('Escape')
        await page.locator('#exit-exhibit').waitFor({ state: 'hidden' })
      }
      if (nextPhase === 1 || nextPhase === 4) {
        if (!await page.locator('#installation').evaluate(node => node.classList.contains('studio-open'))) await page.locator('#studio-toggle').click()
      } else if (nextPhase !== 3 && await page.locator('#installation').evaluate(node => node.classList.contains('studio-open'))) {
        await page.locator('#studio-toggle').click()
      }
      if (nextPhase === 3) {
        await page.locator('#exhibit').click()
        await page.locator('#exit-exhibit').waitFor()
      }
      phase = nextPhase
    }
    if (phase !== 3) {
      await page.mouse.move(550 + (count % 10) * 5, 360)
      await page.evaluate(i => document.querySelectorAll('#mode-picker button')[i % 10].click(), count++)
    }
    if (!last || elapsed - last >= 60000) {
      await cdp.send('HeapProfiler.collectGarbage')
      const heap = await cdp.send('Runtime.getHeapUsage')
      const dom = await cdp.send('Memory.getDOMCounters')
      const state = await page.evaluate(() => ({
        frames: window.renderedFrames, contexts: window.audioContexts,
        canvases: document.querySelectorAll('#art canvas').length,
        audio: document.querySelector('#status').textContent
      }))
      assert.equal(state.canvases, 1)
      assert.equal(state.contexts, 1)
      assert.equal(state.audio, 'SIGNAL ACTIVE')
      assert.deepEqual(errors, [])
      console.log(JSON.stringify({ elapsedSeconds: Math.round(elapsed / 1000), switches: count,
        heapMiB: +(heap.usedSize / 1048576).toFixed(2), listeners: dom.jsEventListeners, domNodes: dom.nodes,
        fps: last ? Math.round((state.frames - lastFrame) * 1000 / (elapsed - last)) : null }))
      last = elapsed || 1
      lastFrame = state.frames
    }
    await page.waitForTimeout(Math.min(1800, Math.max(1, duration - (Date.now() - started))))
  }
  assert.deepEqual(errors, [])
  console.log('Completed ' + Math.round((Date.now() - started) / 1000) + ' seconds and ' + count + ' manual scene switches.')
} finally {
  await browser.close()
}
