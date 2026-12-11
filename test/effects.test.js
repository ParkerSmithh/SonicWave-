import test from 'node:test'
import assert from 'node:assert/strict'
import { Effects, sceneProfiles } from '../src/effects.js'
import { ColorEngine, rgbToOklch } from '../src/colors.js'
import { defaults } from '../src/studio-settings.js'
import { scenes } from '../src/studio-settings.js'

const view = { width: 1280, height: 800, cx: 640, cy: 400, radius: 200 }
const calm = { kickHit: false, snareHit: false, hatHit: false, kick: 0, snare: 0, hat: 0, midSlow: 0, bassSlow: 0, intensity: 0, dynamics: 0, presence: 0, activity: 0, atmosphere: 0, transition: false }
const run = (fx, signal, seconds, profile = sceneProfiles[1], intensity = 1) => {
  for (let i = 0; i < seconds * 60; i++) fx.update(1 / 60, typeof signal === 'function' ? signal(i) : signal, view, profile, intensity, false)
}

test('every scene has a distinct effects profile', () => {
  assert.equal(sceneProfiles.length, scenes.length)
  const keys = sceneProfiles.map(p => JSON.stringify(p))
  assert.equal(new Set(keys).size, keys.length)
})

test('silence produces no bursts, rings or waves', () => {
  const fx = new Effects()
  run(fx, calm, 5)
  assert.ok(fx.active() < 6, 'only a few slow drifting motes, got ' + fx.active())
  assert.ok(fx.waves.every(w => w.age >= 1))
  assert.equal(fx.persistence(calm, sceneProfiles[2], false), 0, 'no trails without music')
})

test('a major kick emits a particle ring and a color wave; ordinary hits do not', () => {
  const fx = new Effects()
  run(fx, { ...calm, kickOnset: true, kick: 0.4, presence: 1 }, 1 / 60)
  assert.ok(fx.active() < 3, 'a minor hit should not burst')
  fx.update(1 / 60, { ...calm, kickHit: true, kick: 0.9, presence: 1 }, view, sceneProfiles[1], 1, false)
  assert.ok(fx.active() > 20, 'ring of particles, got ' + fx.active())
  assert.ok(fx.waves.some(w => w.age < 1))
})

test('the particle pool is bounded no matter how many hits arrive', () => {
  const fx = new Effects()
  run(fx, { ...calm, kickHit: true, snareHit: true, hatHit: true, kick: 1, snare: 1, hat: 1, intensity: 1, presence: 1, midSlow: 1 }, 10, sceneProfiles[1], 2)
  assert.ok(fx.active() <= 360)
  assert.equal(fx.pool.length, 360 * 8)
})

test('Effects Intensity scales the size of a reaction', () => {
  const ring = intensity => {
    const fx = new Effects()
    fx.update(1 / 60, { ...calm, kickHit: true, kick: 0.9, presence: 1 }, view, sceneProfiles[1], intensity, false)
    return fx.active()
  }
  assert.ok(ring(1.4) > ring(0.5) * 1.8)
})

test('trails are long for slow music and short for busy music', () => {
  const fx = new Effects()
  const slow = fx.persistence({ ...calm, presence: 1, activity: 0 }, sceneProfiles[2], false)
  const busy = fx.persistence({ ...calm, presence: 1, activity: 1 }, sceneProfiles[2], false)
  assert.ok(slow > busy * 2, `slow ${slow} busy ${busy}`)
  assert.ok(slow <= 0.62)
})

test('the audio camera is smooth, bounded and can be switched off', () => {
  const fx = new Effects()
  let maxStep = 0, last = 0
  for (let i = 0; i < 600; i++) {
    const c = fx.updateCamera(1 / 60, { ...calm, bassSlow: 1, intensity: 1, kickHit: i % 30 === 0, kick: 1, transition: i === 120 }, 1.45, true)
    const zoom = c.push + c.impulse
    maxStep = Math.max(maxStep, Math.abs(zoom - last))
    last = zoom
  }
  assert.ok(last > 0.04 && last < 0.13, 'push-in ' + last)
  assert.ok(maxStep < 0.015, 'no camera jolt, largest step ' + maxStep)
  assert.ok(Math.abs(fx.camera.yaw) > 0.005, 'a transition shifts perspective')
  for (let i = 0; i < 600; i++) fx.updateCamera(1 / 60, calm, 1, false)
  assert.ok(Math.abs(fx.camera.push) < 0.002 && Math.abs(fx.camera.yaw) < 0.01, 'disabled camera returns to rest')
})

// Colors: audio shapes color inside the chosen palette.
const quiet = { bass: 0, mid: 0, high: 0, level: 0, centroid: 0, beat: 0 }
const settle = (engine, signal, config, seconds = 3) => {
  for (let i = 0; i < seconds * 60; i++) engine.update(typeof signal === 'function' ? signal(i) : signal, config, 0, undefined, 1 / 60)
  return engine.output.map(c => [...c])
}
const hueGap = (a, b) => Math.abs(((b - a + 540) % 360) - 180)

test('a major bass hit sends a warm color wave through Auto', () => {
  const calmEngine = new ColorEngine()
  const hitEngine = new ColorEngine()
  const before = settle(calmEngine, quiet, defaults)
  settle(hitEngine, quiet, defaults)
  const after = settle(hitEngine, i => ({ ...quiet, kickHit: i % 20 === 0, kick: 1, level: 0.6, energy: 0.6 }), defaults, 1)
  const warmth = c => { const [, , h] = rgbToOklch(c); return hueGap(h, 10) }
  assert.ok(warmth(after[0]) < warmth(settle(calmEngine, quiet, defaults, 1)[0]), 'key light moves toward red/magenta')
  assert.ok(before.length === 4)
})

test('a fixed palette keeps its own colors under heavy audio', () => {
  const config = { ...defaults, palette: 'Ocean Depths' }
  const engine = new ColorEngine()
  const colors = settle(engine, i => ({ ...quiet, kickHit: i % 15 === 0, kick: 1, bass: 1, mid: 1, midSlow: 1, high: 1, highSlow: 1, level: 1, energy: 1, intensity: 1 }), config, 6)
  const key = rgbToOklch(colors[0])[2]
  assert.ok(key > 150 && key < 270, 'Ocean Depths key stays in teal-blue, hue ' + key.toFixed(0))
})

test('energy enriches saturation; quiet music stays softer', () => {
  const soft = settle(new ColorEngine(), { ...quiet, level: 0.1, energy: 0.05 }, defaults)
  const rich = settle(new ColorEngine(), { ...quiet, level: 0.9, energy: 0.95 }, defaults)
  // Key light and shadow carry saturation; very light colors are already at the edge of the display gamut.
  const chroma = colors => (rgbToOklch(colors[0])[1] + rgbToOklch(colors[3])[1]) / 2
  assert.ok(chroma(rich) > chroma(soft) * 1.15, `rich ${chroma(rich).toFixed(3)} soft ${chroma(soft).toFixed(3)}`)
})
