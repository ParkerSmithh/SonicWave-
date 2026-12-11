import test from 'node:test'
import assert from 'node:assert/strict'
import { Constellation } from '../src/constellation.js'

const silence = { onset: false, beat: 0, bass: 0, mid: 0, high: 0, level: 0 }
const step = (form, signal, seconds, reduced = false) => {
  for (let i = 0; i < seconds * 60; i++) form.update(i === 0 ? signal : { ...signal, onset: false }, 1 / 60, reduced)
  return form.shatter
}

test('the constellation holds its form in silence', () => {
  const form = new Constellation()
  assert.equal(step(form, silence, 5), 0)
})

test('an onset breaks the form apart and it reassembles', () => {
  const form = new Constellation()
  const peak = step(form, { ...silence, onset: true, major: true, beat: 1, bass: .9, level: .7 }, .35)
  assert.ok(peak > .25, 'shatter after onset was ' + peak)
  assert.ok(step(form, silence, 4) < .05, 'form should reassemble within a few seconds')
})

test('a click shatters fully, and steady beats stay below a full break', () => {
  const clicked = new Constellation()
  clicked.kick(2, 1.9)
  assert.ok(step(clicked, silence, .4) > .7)
  const steady = new Constellation()
  let highest = 0
  for (let beat = 0; beat < 40; beat++) highest = Math.max(highest, step(steady, { ...silence, onset: true, major: true, beat: .8, bass: .6, level: .5 }, .5))
  assert.ok(highest < .75, 'steady music should crack, not explode: ' + highest)
})

test('reduced motion softens the break', () => {
  const calm = new Constellation()
  const full = new Constellation()
  const hit = { ...silence, onset: true, major: true, beat: 1, bass: 1, level: .8 }
  assert.ok(step(calm, hit, .3, true) < step(full, hit, .3) * .5)
})
