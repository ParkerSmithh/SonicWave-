import { test } from 'node:test'
import assert from 'node:assert/strict'
import { measure, Envelope, silentFrame, SCALE } from '../src/features.js'

const frame = (o = {}) => ({ ...silentFrame, ...o })
const run = (envelope, seconds, make, start = 0) => {
  const out = []
  for (let i = 0; i < seconds * 60; i++) {
    const t = start + i / 60
    out.push({ ...envelope.step(make(t, i), t) })
  }
  return out
}
const mean = (rows, key) => rows.reduce((s, r) => s + r[key], 0) / rows.length

test('silence stays at zero with no onsets', () => {
  const envelope = new Envelope()
  const rows = run(envelope, 3, () => silentFrame)
  for (const key of ['bass', 'mid', 'high', 'level', 'kick', 'snare', 'hat', 'activity', 'presence']) assert.equal(rows.at(-1)[key], 0, key)
  assert.ok(rows.every(r => !r.onset && !r.transition))
})

test('measure places a tone in the right band and reports spectral flux', () => {
  const sampleRate = 48000
  for (const [hz, band] of [[90, 'bass'], [900, 'mid'], [7000, 'high']]) {
    const spectrum = new Float32Array(1024).fill(-110)
    const bin = Math.round(hz / (sampleRate / 2048))
    spectrum[bin] = -12
    const previous = new Float32Array(1024).fill(-110)
    const raw = measure(Float32Array.of(-0.5, 0.5), spectrum, sampleRate, previous)
    assert.equal(raw.rms, 0.5)
    for (const other of ['bass', 'mid', 'high']) {
      if (other === band) assert.ok(raw[other + 'Db'] > -15, band)
      else assert.ok(raw[other + 'Db'] < -75, other + ' should stay quiet for a ' + band + ' tone')
    }
    assert.ok(raw[band + 'Flux'] > 0, 'a new tone is a spectral rise')
    assert.ok(Math.abs(raw.centroid - bin * sampleRate / 2048) < 1)
    assert.equal(previous[bin], -12, 'previous spectrum is updated in place')
  }
})

test('quiet and loud music stay different after the engine adapts (no flattening)', () => {
  const sustained = db => () => frame({ bassDb: db, midDb: db - 4, highDb: db - 14, rms: 10 ** ((db + 2) / 20) })
  const quiet = run(new Envelope(), 12, sustained(-45)).slice(-120)
  const loud = run(new Envelope(), 12, sustained(-18)).slice(-120)
  assert.ok(mean(loud, 'bass') - mean(quiet, 'bass') > 0.35, `bass loud ${mean(loud, 'bass').toFixed(2)} quiet ${mean(quiet, 'bass').toFixed(2)}`)
  assert.ok(mean(loud, 'level') - mean(quiet, 'level') > 0.35)
  assert.ok(mean(quiet, 'bass') > 0.05, 'quiet music is still visible')
})

test('kick pulses fire kick onsets at the pulse rate, with impulses that decay between hits', () => {
  const envelope = new Envelope()
  const rows = run(envelope, 10, t => {
    const x = t % 0.5
    const hit = x < 0.12
    return frame({ bassDb: hit ? -16 : -55, bassFlux: x < 1 / 60 ? 15 : 0.2, rms: hit ? 0.3 : 0.004 })
  })
  const kicks = rows.slice(120).filter(r => r.kickOnset).length
  assert.ok(kicks >= 14 && kicks <= 16, 'expected about 16 kicks in 8 s, got ' + kicks)
  const between = rows.filter((r, i) => i > 120 && (i / 60) % 0.5 > 0.4)
  assert.ok(Math.max(...between.map(r => r.kick)) < 0.6, 'kick impulse decays before the next hit')
  assert.ok(Math.max(...rows.map(r => r.bass)) - Math.min(...rows.slice(120).map(r => r.bass)) > 0.5, 'bass swings with each pulse')
  assert.equal(rows.filter(r => r.hatOnset).length, 0, 'kicks do not register as hats')
})

test('treble bursts drive hats, not kicks', () => {
  let burst = -1
  const rows = run(new Envelope(), 6, t => {
    const index = Math.floor(t / 0.125)
    const first = index !== burst
    burst = index
    return frame({ highDb: t % 0.125 < 0.03 ? -30 : -60, highFlux: first ? 25 : 0.1, bassDb: -90, rms: 0.05 })
  })
  const hats = rows.filter(r => r.hatOnset).length
  assert.ok(hats >= 44 && hats <= 48, 'expected about 48 hats in 6 s, got ' + hats)
  assert.equal(rows.filter(r => r.kickOnset).length, 0)
  assert.ok(mean(rows.slice(60), 'high') > mean(rows.slice(60), 'bass') + 0.2)
})

test('rhythmic music raises activity far above sustained sound', () => {
  const rhythmic = run(new Envelope(), 8, t => {
    const x = t % 0.25
    return frame({ bassDb: x < 0.06 ? -18 : -50, bassFlux: x < 1 / 60 ? 14 : 0.2, midDb: -30, rms: 0.1 })
  })
  const sustained = run(new Envelope(), 8, () => frame({ bassDb: -25, midDb: -28, rms: 0.1 }))
  assert.ok(rhythmic.at(-1).activity > 0.35, 'activity ' + rhythmic.at(-1).activity)
  assert.ok(sustained.at(-1).activity < 0.05)
})

test('a crescendo reads as rising dynamics, and a big change in balance is a transition', () => {
  const envelope = new Envelope()
  const swell = run(envelope, 6, t => frame({ bassDb: -50 + t * 5, midDb: -50 + t * 5, rms: 10 ** ((-45 + t * 6) / 20) }))
  assert.ok(swell.at(-1).dynamics > 0.05, 'level leads its slow average while rising')
  const calm = run(new Envelope(), 30, t => frame(t < 15 ? { midDb: -40, rms: 0.02 } : { bassDb: -16, highDb: -30, midDb: -20, rms: 0.3 }))
  const transitions = calm.filter(r => r.transition).length
  assert.ok(transitions >= 1 && transitions <= 2, 'transitions ' + transitions)
})

test('sensitivity decides what counts as sound; it does not inflate loud sound', () => {
  const steady = db => () => frame({ bassDb: db, rms: 10 ** ((db + 10) / 20) })
  const settle = (db, sensitivity) => { const e = new Envelope(); let v; for (let i = 0; i < 300; i++) v = e.step(steady(db)(), i / 60, sensitivity); return v }
  // A sound 5 dB under the default floor (past the soft knee) is silent at sensitivity 1 and audible at 2.
  assert.equal(settle(-59, 1).bass, 0)
  assert.ok(settle(-56, 2).bass > 0.03)
  // Loud sound barely changes with sensitivity: Effects Intensity, not Sensitivity, sets drama.
  assert.ok(Math.abs(settle(-18, 2).bass - settle(-18, 1).bass) < 0.12)
  for (const [lo, hi] of Object.values(SCALE)) assert.ok(lo < hi)
})
