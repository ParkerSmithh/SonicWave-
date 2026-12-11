import test from 'node:test'
import assert from 'node:assert/strict'
import { sceneRenderers, reactivity } from '../src/art.js'
import { tunnel, landscape } from '../src/worlds.js'
import { fractal } from '../src/studio-art.js'

// A stand-in 2D context that records every point drawn.
function recorder() {
  const points = []
  const target = {
    points,
    moveTo: (x, y) => points.push([x, y]), lineTo: (x, y) => points.push([x, y]),
    quadraticCurveTo: (a, b, x, y) => points.push([x, y]), bezierCurveTo: (a, b, c, d, x, y) => points.push([x, y]),
    // Rectangles record both corners so a change in particle size counts as a change.
    rect: (x, y, w, h) => points.push([x, y], [x + w, y + h]), fillRect: (x, y, w, h) => points.push([x, y], [x + w, y + h]),
    arc: (x, y, r) => points.push([x + r, y]),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} })
  }
  return new Proxy(target, { get: (t, key) => key in t ? t[key] : () => {}, set: () => true })
}
const colors = [[180, 120, 255], [60, 230, 255], [255, 200, 240], [60, 30, 180]]
const config = { particles: true, density: 1, complexity: 0.75, glow: true, glowStrength: 0.9, interaction: false, force: 1, fractalSymmetry: 8, rotation: 0.35, zoomDepth: 1, travel: 1, zoom: 1, auto: false, cameraMotion: 1, reduced: false, freeFlight: false, flyover: false, dragX: 0, dragY: 0, pointerX: 0, pointerY: 0 }
const silent = { bass: 0, mid: 0, high: 0, level: 0, beat: 0, kick: 0, snare: 0, hat: 0, air: 0, colorPulse: 0, onset: false }
const project = (x, y, z) => [x, y, z / 100]
const physics = () => ({ offsets: new Float32Array(3200 * 4), shock: null, pointer: null, dt: 0 })
const view = { width: 1280, height: 800, cx: 640, cy: 400, radius: 100 }

const scenes = {
  'The Organism': (ctx, a) => sceneRenderers.organism(ctx, project, 100, 3, a, colors, config, 1),
  'Particle Universe': (ctx, a) => sceneRenderers.universe(ctx, project, 100, 3, a, colors, config, 1, physics()),
  'Frequency Flow': (ctx, a) => sceneRenderers.flow(ctx, project, 100, 3, a, colors, config, 1),
  'Geometric Chaos': (ctx, a) => sceneRenderers.chaos(ctx, project, 100, 3, a, colors, config, 1),
  'Sound Bloom': (ctx, a) => sceneRenderers.bloom(ctx, project, 100, 3, a, colors, config, 1, 2),
  'Fractal Dimension': (ctx, a) => fractal(ctx, 0, 0, 100, 3, a, colors, config, 1),
  'Infinite Sound Tunnel': (ctx, a) => tunnel(ctx, view, 3, a, colors, config, 1),
  'Sound Landscape': (ctx, a) => landscape(ctx, view, 3, a, colors, config, 1)
}
const draw = (scene, a) => { const ctx = recorder(); scenes[scene](ctx, { ...silent, ...a }); return ctx.points }
const spread = points => {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length
  return points.reduce((s, p) => s + Math.hypot(p[0] - cx, p[1] - cy), 0) / points.length
}
const change = (a, b) => {
  const n = Math.min(a.length, b.length)
  let d = 0
  for (let i = 0; i < n; i++) d += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1])
  return d / n
}

test('bass changes the scale of every major form (Particle Universe contracts, the rest expand)', () => {
  for (const scene of Object.keys(scenes)) {
    const quiet = spread(draw(scene, {}))
    const loud = spread(draw(scene, { bass: 1, kick: 1, beat: 1, level: 1 }))
    const ratio = loud / quiet
    if (scene === 'Sound Landscape') assert.ok(change(draw(scene, {}), draw(scene, { bass: 1, kick: 1, beat: 1, level: 1 })) > 3, 'bass should raise the terrain')
    else if (scene === 'Particle Universe') assert.ok(spread(draw(scene, { bass: 1, level: 1 })) < quiet * 0.95, 'bass should pull the galaxy in')
    else assert.ok(ratio > 1.05, `${scene}: spread ${quiet.toFixed(1)} -> ${loud.toFixed(1)}`)
  }
})

test('bass, mids and treble each reshape every scene in their own way', () => {
  for (const scene of Object.keys(scenes)) {
    const base = draw(scene, {})
    const moved = {}
    for (const band of ['bass', 'mid', 'high']) {
      moved[band] = change(base, draw(scene, { [band]: 1, level: 0.5 }))
      assert.ok(moved[band] > 0.2, `${scene}: ${band} moved points by only ${moved[band].toFixed(2)}`)
    }
    const shapeBass = draw(scene, { bass: 1, level: 0.5 })
    const shapeHigh = draw(scene, { high: 1, level: 0.5 })
    assert.ok(change(shapeBass, shapeHigh) > 0.2, `${scene}: bass and treble produce the same shape`)
  }
})

test('kicks and snares trigger visible events', () => {
  for (const scene of ['The Organism', 'Particle Universe', 'Geometric Chaos', 'Sound Bloom', 'Infinite Sound Tunnel']) {
    const base = draw(scene, { bass: 0.5, level: 0.5 })
    const hit = draw(scene, { bass: 0.5, level: 0.5, kick: 1, snare: 1, beat: 1 })
    assert.ok(change(base, hit) > 0.5, scene + ' does not react to a hit')
  }
})

test('Reactivity presets are ordered from calm to dramatic', () => {
  assert.ok(reactivity.Subtle < reactivity.Dynamic && reactivity.Dynamic < reactivity.Extreme)
  assert.equal(reactivity.Dynamic, 1)
  assert.ok(reactivity.Extreme <= 1.6, 'Extreme stays within comfort limits')
})
