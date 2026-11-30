import test from 'node:test'
import assert from 'node:assert/strict'
import { guidedPlan, cueAt } from '../src/guided.js'
import { transitionStyle } from '../src/transitions.js'

test('both guided edits contain all five chapters with audio-clock cue boundaries', () => {
  for (const [duration, short] of [[240, false], [90, true]]) {
    const plan = guidedPlan(short)
    assert.equal(plan.duration, duration)
    assert.equal(new Set(plan.cues.map(cue => cue.chapter)).size, 5)
    assert.equal(cueAt(plan, plan.cues[3].start).scene, 2)
    assert.equal(cueAt(plan, duration).scene, 0)
  }
})
test('automatic transitions follow scene context and an explicit style overrides it', () => {
  assert.equal(transitionStyle('Automatic', 0, 7), 'Portal')
  assert.equal(transitionStyle('Automatic', 1, 4), 'Dissolve')
  assert.equal(transitionStyle('Morph', 0, 7), 'Morph')
})
