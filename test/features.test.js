import { test } from 'node:test'
import assert from 'node:assert/strict'
import { measure, Envelope } from '../src/features.js'

test('silence has zero energy and centroid', () => {
  assert.deepEqual(measure(new Float32Array(8), new Uint8Array(24), 1000), {
    rms: 0, peak: 0, bass: 0, mid: 0, high: 0, centroid: 0
  })
})

test('a spectral tone lands in the correct band and preserves its centroid', () => {
  for (const [bin, band] of [[1, 'bass'], [9, 'mid'], [100, 'high']]) {
    const spectrum = new Uint8Array(256)
    spectrum[bin] = 220
    const features = measure(Float32Array.of(-0.5, 0.5), spectrum, 48000)
    assert.equal(features.rms, 0.5)
    assert.equal(features.peak, 0.5)
    assert.ok(features[band] > 0)
    assert.ok(Math.abs(features.centroid - bin * 48000 / 512) < 0.001)
  }
})

test('transients trigger once within the refractory window', () => {
  const envelope = new Envelope()
  const base = { rms: 0, peak: 0, bass: 0, mid: 0, high: 0, centroid: 0 }
  assert.equal(envelope.step(base, 0).onset, false)
  assert.equal(envelope.step({ ...base, rms: 0.3, bass: 0.6 }, 0.1).onset, true)
  envelope.step(base, 0.15)
  assert.equal(envelope.step({ ...base, rms: 0.3, bass: 0.6 }, 0.18).onset, false)
})
