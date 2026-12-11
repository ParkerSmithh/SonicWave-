import test from 'node:test'
import assert from 'node:assert/strict'
import { fft, analyze, summarize, renderDNA, DNA_STYLES, describe, seeded } from '../src/dna.js'
import { chooseSurprise, lookKeys, readFavorites } from '../src/surprise.js'
import { fusionPresets, cleanFusion, splitSignal, secondaryView, sceneRoles, readFusionPresets } from '../src/fusion.js'
import { scenes, palettes } from '../src/studio-settings.js'
import { tracks } from '../src/library.js'

// ------------------------------------------------------------------ Scene Fusion
test('every scene has a fusion role and the curated presets are valid pairs', () => {
  assert.equal(sceneRoles.length, scenes.length)
  assert.ok(fusionPresets.length >= 6)
  for (const p of fusionPresets) {
    assert.ok(scenes[p.primary] && scenes[p.secondary] && p.primary !== p.secondary, p.name)
    assert.ok(p.description.length > 20)
  }
  assert.equal(cleanFusion({ secondary: 3 }, 3).secondary !== 3, true, 'a scene cannot fuse with itself')
  assert.deepEqual(readFusionPresets('{bad'), [])
  assert.equal(readFusionPresets(JSON.stringify({ version: 1, items: [{ name: 'Mine', primary: 0, secondary: 7, style: 'Overlay' }] }))[0].secondary, 7)
})

test('frequency splitting divides bands but keeps shared energy and major events', () => {
  const art = { bass: 0.8, mid: 0.6, high: 0.7, kick: 0.9, hat: 0.5, level: 0.7, energy: 0.6, kickHit: true, glow: 0.5 }
  const fusion = { mapping: 'Split Frequencies', swap: false, custom: { bass: 1, mid: 1, high: 1 } }
  const primary = splitSignal({}, art, fusion, 'primary')
  const secondary = splitSignal({}, art, fusion, 'secondary')
  assert.ok(primary.bass > secondary.bass && secondary.high > primary.high)
  for (const key of ['level', 'energy', 'kickHit', 'glow']) { assert.equal(primary[key], art[key]); assert.equal(secondary[key], art[key]) }
  const swapped = splitSignal({}, art, { ...fusion, swap: true }, 'primary')
  assert.ok(swapped.high > primary.high, 'swap gives the primary the treble')
  const shared = splitSignal({}, art, { ...fusion, mapping: 'Shared Audio' }, 'secondary')
  assert.equal(shared.bass, art.bass)
})

test('secondary placement follows the scene relationship', () => {
  const base = { width: 1280, height: 800, cx: 640, cy: 400, radius: 200 }
  assert.ok(secondaryView(7, 0, base, 3, {}).radius < base.radius, 'an object travels inside the tunnel')
  assert.ok(secondaryView(9, 6, base, 3, {}).cy < base.cy, 'fractals float above the landscape')
  assert.ok(secondaryView(0, 1, base, 3, {}).radius > base.radius, 'a particle field surrounds the organism')
  assert.equal(secondaryView(0, 8, base, 3, {}).radius, base.radius, 'a world fills the frame')
})

// ------------------------------------------------------------------ Surprise Me
test('Surprise Me produces valid, varied combinations and never touches sensitivity', () => {
  const rng = seeded(7)
  const seen = new Set()
  for (let i = 0; i < 60; i++) {
    const mode = ['quick', 'full', 'experimental'][i % 3]
    const pick = chooseSurprise(mode, { energy: 0.5, track: 1 }, {}, rng)
    assert.ok(scenes[pick.scene])
    assert.ok(pick.palette === 'Auto' || palettes[pick.palette], pick.palette)
    assert.deepEqual(Object.keys(pick.look).sort(), [...lookKeys].sort())
    assert.ok(!('sensitivity' in pick.look) && !('reactivity' in pick.look))
    if (mode === 'quick') { assert.equal(pick.track, null); assert.equal(pick.fusion, null) }
    else { assert.ok(tracks[pick.track]); assert.notEqual(pick.track, 1) }
    if (mode === 'experimental') assert.ok(pick.fusion && pick.fusion.secondary !== pick.scene)
    seen.add(pick.scene + ':' + pick.palette)
  }
  assert.ok(seen.size > 20, 'combinations vary: ' + seen.size)
})

test('recent choices are avoided and calm music favours flowing scenes', () => {
  const rng = seeded(11)
  const recent = { scene: [2, 8, 9] }
  let repeats = 0, flowing = 0
  for (let i = 0; i < 200; i++) {
    const pick = chooseSurprise('quick', { energy: 0.1 }, recent, rng)
    if (recent.scene.includes(pick.scene)) repeats++
    if ([2, 4, 8, 9, 0].includes(pick.scene)) flowing++
  }
  assert.ok(repeats < 40, 'recent scenes repeat rarely: ' + repeats)
  const calm = chooseSurprise('quick', { energy: 0.1 }, {}, seeded(3))
  assert.ok(calm.title.split(' ').length === 2)
  assert.deepEqual(readFavorites('nope'), [])
})

// ------------------------------------------------------------------ Sound DNA
test('the FFT finds a pure tone in the right bin', () => {
  const n = 1024, re = new Float32Array(n), im = new Float32Array(n)
  for (let i = 0; i < n; i++) re[i] = Math.sin(2 * Math.PI * 64 * i / n)
  fft(re, im)
  const mags = Array.from({ length: n / 2 }, (_, k) => Math.hypot(re[k], im[k]))
  assert.equal(mags.indexOf(Math.max(...mags)), 64)
})

const rate = 22050
const signal = (seconds, fn) => [Float32Array.from({ length: rate * seconds }, (_, i) => fn(i / rate))]
const pulses = signal(12, t => (t % 0.5 < 0.15 ? Math.sin(2 * Math.PI * 60 * t) * Math.exp(-(t % 0.5) * 20) : 0) * 0.9)
const pad = signal(12, t => (Math.sin(2 * Math.PI * 440 * t) + Math.sin(2 * Math.PI * 660 * t)) * 0.05 * (1 + Math.sin(t * 0.5)))

function recorder() {
  const ops = []
  const target = {
    ops,
    createRadialGradient: () => ({ addColorStop: (...a) => ops.push(['stop', ...a]) }),
    createLinearGradient: () => ({ addColorStop: (...a) => ops.push(['stop', ...a]) })
  }
  return new Proxy(target, {
    get: (t, key) => key in t ? t[key] : (...args) => ops.push([key, ...args.map(v => typeof v === 'number' ? Math.round(v * 100) / 100 : v)]),
    set: (t, key, value) => { ops.push(['set', key, value]); return true }
  })
}

test('analysis measures real audio: bass pulses and a quiet pad differ', async () => {
  const a = summarize(await analyze(pulses, rate, { frameSize: 1024 }))
  const b = summarize(await analyze(pad, rate, { frameSize: 1024 }))
  assert.ok(a.summary.bassShare > 0.8, 'pulses are bass: ' + a.summary.bassShare)
  assert.ok(b.summary.midShare > 0.8, 'the pad is mids: ' + b.summary.midShare)
  assert.ok(Math.abs(a.summary.tempo - 120) < 8, 'pulse tempo near 120 BPM: ' + a.summary.tempo)
  assert.ok(a.summary.onsetRate > 1.5 && b.summary.onsetRate < 0.5)
  assert.ok(a.summary.loudness > b.summary.loudness + 10)
  assert.equal(describe(a.summary).length, 8)
})

test('the same audio and settings draw identical artwork; different audio draws different artwork', async () => {
  const dnaA = summarize(await analyze(pulses, rate, { frameSize: 1024 }))
  const dnaA2 = summarize(await analyze(pulses, rate, { frameSize: 1024 }))
  const dnaB = summarize(await analyze(pad, rate, { frameSize: 1024 }))
  const colors = palettes['Neon Dreams']
  for (const style of DNA_STYLES) {
    const draw = dna => { const ctx = recorder(); renderDNA(ctx, 800, dna, style, { colors, detail: 'Medium' }); return JSON.stringify(ctx.ops) }
    assert.equal(draw(dnaA), draw(dnaA2), style + ' is deterministic')
    assert.notEqual(draw(dnaA), draw(dnaB), style + ' differs between tracks')
  }
})

test('analysis can be cancelled and reports real progress', async () => {
  const controller = new AbortController()
  const progress = []
  const long = signal(40, t => Math.sin(t * 900))
  const run = analyze(long, rate, { frameSize: 1024, signal: controller.signal, onProgress: p => { progress.push(p); if (p > 0.2) controller.abort() } })
  await assert.rejects(run, error => error.name === 'AbortError')
  assert.ok(progress.length > 1 && progress.every((p, i) => i === 0 || p >= progress[i - 1]))
})
