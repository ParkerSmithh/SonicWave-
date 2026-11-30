import test from 'node:test'
import assert from 'node:assert/strict'
import { ColorEngine } from '../src/colors.js'
import { defaults, cleanSettings, palettes } from '../src/studio-settings.js'

const quiet = { bass: 0, mid: 0, high: 0, level: 0, centroid: 0, beat: 0 }
const settle = (engine, signal, config, scene = 0, chapter) => {
  for (let i = 0; i < 240; i++) engine.update(signal, config, scene, chapter, 1 / 60)
  return engine.output.map(color => [...color])
}

test('bass warms the key light while dominant mids cool it', () => {
  const low = settle(new ColorEngine(), { ...quiet, bass: .9, level: .7 }, defaults)
  const mid = settle(new ColorEngine(), { ...quiet, mid: .9, level: .7, centroid: .3 }, defaults)
  assert.ok(low[0][0] > low[0][2] + 35)
  assert.ok(mid[0][2] > mid[0][0] + 35)
  assert.notDeepEqual(mid, settle(new ColorEngine(), { ...quiet, mid: .9, level: .7, centroid: .3 }, defaults, 8))
})

test('fixed palettes retain their tones and monochrome uses one hue', () => {
  const spectral = { ...quiet, bass: .9, high: .7, beat: 1, level: .8 }
  const fixed = settle(new ColorEngine(), spectral, { ...defaults, colorMode: 'Custom Palette', palette: 'Ember' })
  assert.deepEqual(fixed, palettes.Ember.map(color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))))
  const mono = settle(new ColorEngine(), spectral, { ...defaults, colorMode: 'Monochrome', monoColor: '#ff0000' })
  assert.ok(mono.every(([r, g, b]) => r > g && g === b))
})

test('reduced flashing disables beat color accents and mode changes ease in', () => {
  const config = { ...defaults, reducedFlashing: true }
  const engine = new ColorEngine()
  const before = settle(engine, quiet, config)
  const after = engine.update({ ...quiet, beat: 1 }, config, 0, undefined, 1 / 60)
  assert.deepEqual(after, before)
  engine.update(quiet, { ...config, colorMode: 'Monochrome', monoColor: '#ff0000' }, 0, undefined, 1 / 60)
  assert.ok(engine.colors[0].every((value, i) => Math.abs(value - before[0][i]) < 12))
})

test('named palettes from older presets retain their fixed colors', () => {
  assert.equal(cleanSettings({ palette: 'Ember' }).colorMode, 'Custom Palette')
  assert.equal(cleanSettings({ monoColor: 'red' }).monoColor, defaults.monoColor)
  assert.equal(cleanSettings({ colorMode: 'Mood Adaptive', colorSpeed: 2 }).colorSpeed, 2)
})

test('guided Energy warms and Resolution cools the same audio', () => {
  const signal = { ...quiet, bass: .4, mid: .4, high: .3, level: .5 }
  const energy = settle(new ColorEngine(), signal, defaults, 0, 1)
  const resolution = settle(new ColorEngine(), signal, defaults, 0, 4)
  assert.ok(energy[0][0] > energy[0][2])
  assert.ok(resolution[0][2] > resolution[0][0])
})
