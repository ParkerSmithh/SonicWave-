import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanPerformance } from '../src/performance.js'
import { cleanComposition, patternGrid, patterns } from '../src/composer.js'

test('performance storage retains order and repeated scenes and bounds cue data', () => {
  assert.deepEqual(cleanPerformance({ title: ' Night ', crescendo: true, scenes: [
    { scene: 9, seconds: -40, camera: 'Orbit' }, { scene: 20 }, { scene: 7, seconds: 999 },
    { scene: 9, seconds: 12, camera: 'Still' }
  ] }), {
    title: 'Night', crescendo: true,
    scenes: [{ scene: 9, seconds: 5, camera: 'Orbit' }, { scene: 7, seconds: 180, camera: 'Drift' },
      { scene: 9, seconds: 12, camera: 'Still' }]
  })
  assert.equal(cleanPerformance({ scenes: [] }), null)
})

test('the composer normalizes a 4 by 16 pattern, tempo and instrument controls', () => {
  const sound = cleanComposition({ bpm: 210, steps: patternGrid(patterns.Undertow), solo: [true], muted: [false, true], mapped: true })
  assert.equal(sound.bpm, 180)
  assert.deepEqual(sound.steps.map(row => row.length), [16, 16, 16, 16])
  assert.equal(sound.steps[0][3], true)
  assert.equal(sound.steps[0][5], false)
  assert.deepEqual(sound.solo, [true, false, false, false])
  assert.deepEqual(sound.muted, [false, true, false, false])
  assert.equal(sound.mapped, true)
})
