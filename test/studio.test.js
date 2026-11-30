import test from 'node:test'
import assert from 'node:assert/strict'
import { scenes, defaults, presets, cleanSettings, readPresets, fit, nextScene } from '../src/studio-settings.js'

test('the exhibition follows the selected subset and wraps', () => {
  assert.equal(scenes.length, 11)
  assert.equal(nextScene(1, [1, 5, 6]), 5)
  assert.equal(nextScene(6, [1, 5, 6]), 1)
  assert.equal(nextScene(0, []), 0)
})

test('preset settings validate input and preserve valid older fields', () => {
  assert.equal(Object.keys(presets).length, 5)
  assert.deepEqual(cleanSettings({ intensity: 99, symmetry: 5.4, palette: 'unknown', interaction: false }), {
    ...defaults, intensity: 1.8, symmetry: 5, interaction: false
  })
  assert.deepEqual(readPresets('{bad'), [])
  assert.deepEqual(readPresets('{"version":2,"items":[]}'), [])
  assert.deepEqual(readPresets(JSON.stringify({ version: 1, items: [{ name: ' Study ', settings: { bass: 1.5 } }] })), [
    { name: 'Study', settings: { ...defaults, bass: 1.5 } }
  ])
})

test('fit preserves artwork proportions and centers it on a portrait stage', () => {
  assert.deepEqual(fit(1440, 960, 400, 800), { x: 0, y: 266.66666666666663, width: 400, height: 266.6666666666667 })
})
