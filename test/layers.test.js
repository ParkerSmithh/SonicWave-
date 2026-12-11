import test from 'node:test'
import assert from 'node:assert/strict'
import { sceneLayers, visualComplexity, layerColors, makeLayerColors } from '../src/layers.js'
import { tunnel, landscape } from '../src/worlds.js'
import { fractal } from '../src/studio-art.js'
import { defaults } from '../src/studio-settings.js'

function recorder() {
  const points = []
  const target = {
    points,
    moveTo: (x, y) => points.push([x, y]), lineTo: (x, y) => points.push([x, y]),
    quadraticCurveTo: (a, b, x, y) => points.push([x, y]), rect: (x, y, w, h) => points.push([x, y], [x + w, y + h]),
    fillRect: (x, y) => points.push([x, y]), arc: (x, y, r) => points.push([x + r, y]), ellipse: (x, y, r) => points.push([x + r, y]),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} })
  }
  return new Proxy(target, { get: (t, key) => key in t ? t[key] : () => {}, set: () => true })
}
const palette = layerColors(makeLayerColors(), [[180, 120, 255], [60, 230, 255], [255, 210, 240], [60, 30, 180]], 0)
const calm = { bass: 0, mid: 0, high: 0, level: 0, beat: 0, kick: 0, snare: 0, hat: 0, glow: 0, atmosphere: 0, bassSlow: 0, midSlow: 0, highSlow: 0, levelSlow: 0, intensity: 0, presence: 0, lightWave: 0, waveFront: 1, colorPulse: 0, onset: false }
const view = { width: 1280, height: 800, cx: 640, cy: 400, radius: 200 }
const project = (x, y, z) => [640 + x, 400 + y, z / 200]
const drawLayer = (index, amount, a = {}) => {
  const ctx = recorder()
  sceneLayers[index](ctx, { project, a: { ...calm, ...a, amount, palette }, t: 4, c: palette, radius: 200, view, amount, gain: 1.7, dt: 1 / 60, yaw: 0 })
  return ctx.points.length
}

test('Visual Complexity levels are ordered and Balanced is the reference', () => {
  assert.ok(visualComplexity.Minimal < visualComplexity.Balanced && visualComplexity.Balanced < visualComplexity.Immersive)
  assert.equal(visualComplexity.Balanced, 1)
  assert.equal(defaults.visualComplexity, 'Balanced')
})

test('every projected scene draws more secondary detail at higher complexity', () => {
  for (const index of Object.keys(sceneLayers)) {
    const minimal = drawLayer(index, 0.4 * 0.3)
    const immersive = drawLayer(index, 1.6)
    assert.ok(immersive > minimal * 1.4, `scene ${index}: ${minimal} -> ${immersive} drawn points`)
  }
})

test('major hits add event geometry; calm music does not', () => {
  for (const index of ['0', '2', '3']) {
    const quiet = drawLayer(index, 1)
    const hit = drawLayer(index, 1, { lightWave: 0.8, waveFront: 0.4, kick: 1, bass: 0.6 })
    assert.ok(hit > quiet, `scene ${index} should add a light wave or shockwave on a major hit`)
  }
})

test('the module scenes draw their own layers when a palette is present', () => {
  const config = { ...defaults, reduced: false, auto: false, dragX: 0, dragY: 0, pointerX: 0, pointerY: 0, zoom: 1, glow: true, glowStrength: 1 }
  const count = (draw, a) => { const ctx = recorder(); draw(ctx, a); return ctx.points.length }
  for (const [name, draw] of Object.entries({
    tunnel: (ctx, a) => tunnel(ctx, view, 4, a, [[180, 120, 255], [60, 230, 255], [255, 210, 240], [60, 30, 180]], config, 1),
    landscape: (ctx, a) => landscape(ctx, view, 4, a, [[180, 120, 255], [60, 230, 255], [255, 210, 240], [60, 30, 180]], config, 1),
    fractal: (ctx, a) => fractal(ctx, 0, 0, 200, 4, a, [[180, 120, 255], [60, 230, 255], [255, 210, 240], [60, 30, 180]], config, 1)
  })) {
    const plain = count(draw, { ...calm })
    const layered = count(draw, { ...calm, palette, amount: 1, layerGain: 1.7 })
    // The terrain and tunnel already draw thousands of points, so require a solid absolute addition.
    assert.ok(layered - plain > 120, `${name}: ${plain} -> ${layered}`)
  }
})

test('layer colors come from the current palette, with a brighter accent during a climax', () => {
  const tuned = [[200, 80, 40], [40, 120, 220], [250, 240, 200], [30, 20, 90]]
  const calmColors = layerColors(makeLayerColors(), tuned, 0)
  const climax = layerColors(makeLayerColors(), tuned, 1)
  assert.deepEqual(calmColors.primary, tuned[0])
  for (const color of Object.values(calmColors)) assert.ok(color.every(v => v >= 0 && v <= 255))
  const brightness = c => c[0] + c[1] + c[2]
  assert.ok(brightness(climax.accent) > brightness(calmColors.accent))
})
