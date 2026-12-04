import test from 'node:test'
import assert from 'node:assert/strict'
import { tracks, LibraryPlayer, each, rand, defaultTrack, thumbnail } from '../src/library.js'
import { scenes, palettes } from '../src/studio-settings.js'

// Minimal Web Audio stand-in that records every scheduled voice.
class Param {
  value = 0
  events = []
  setValueAtTime(v, t) { this.events.push(['set', v, t]); return this }
  linearRampToValueAtTime(v, t) { this.events.push(['linear', v, t]); return this }
  exponentialRampToValueAtTime(v, t) { if (!(v > 0)) throw new Error('exponential ramp to ' + v); this.events.push(['exp', v, t]); return this }
  setTargetAtTime(v, t, c) { this.events.push(['target', v, t, c]); return this }
  cancelScheduledValues() { return this }
}
class Node {
  constructor(ctx, kind) { this.ctx = ctx; this.kind = kind; this.connections = 0; ctx.live++ }
  connect(target) { this.connections++; return target }
  disconnect() { if (!this.gone) { this.gone = true; this.ctx.live-- } }
}
class FakeContext {
  currentTime = 0
  sampleRate = 8000
  live = 0
  voices = []
  node(kind, params = []) {
    const n = new Node(this, kind)
    for (const p of params) n[p] = new Param()
    return n
  }
  createGain() { return this.node('gain', ['gain']) }
  createBiquadFilter() { return this.node('filter', ['frequency', 'Q']) }
  createStereoPanner() { return this.node('pan', ['pan']) }
  createDelay() { return this.node('delay', ['delayTime']) }
  createConvolver() { return this.node('convolver') }
  createDynamicsCompressor() { return this.node('compressor', ['threshold', 'knee', 'ratio', 'attack', 'release']) }
  createBuffer(channels, length) { const data = Array.from({ length: channels }, () => new Float32Array(length)); return { getChannelData: c => data[c] } }
  source(kind) {
    const n = this.node(kind, ['frequency', 'detune'])
    n.start = time => { n.time = time; this.voices.push(n) }
    n.stop = time => { n.end = time }
    return n
  }
  createOscillator() { return this.source('osc') }
  createBufferSource() { return this.source('noise') }
}

const renderTrack = (track, seconds, offset = 0) => {
  const ctx = new FakeContext()
  const player = new LibraryPlayer(ctx, ctx.createGain(), track, { offset, realtime: false })
  player.renderTo(offset + seconds)
  return { ctx, player, voices: ctx.voices.map(v => ({ time: v.time - player.at(offset) + offset, kind: v.kind, f: v.frequency.events[0]?.[1], type: v.type })) }
}

test('the library offers ten distinct, well-formed tracks', () => {
  assert.equal(tracks.length, 10)
  assert.equal(new Set(tracks.map(t => t.name)).size, 10)
  assert.deepEqual(tracks.map(t => t.name), ['Cosmic Drift', 'Neon Pulse', 'Ocean Dreams', 'Fractal Mind', 'Digital Chaos', 'Ethereal Bloom', 'Solar Storm', 'Echo Chamber', 'Infinite Motion', 'Spectrum'])
  for (const track of tracks) {
    assert.ok(track.duration >= 120 && track.duration <= 260, track.name + ' lasts ' + track.duration)
    assert.ok(scenes[track.scene], track.name + ' recommends a real scene')
    assert.ok(palettes[track.palette], track.name + ' suggests a real palette')
    assert.ok(track.level > 0 && track.level <= 0.7)
    assert.match(thumbnail(track, palettes[track.palette]), /^<svg/)
  }
  assert.equal(tracks[defaultTrack].name, 'Neon Pulse')
})

test('the grid helper never schedules a point twice across window boundaries', () => {
  const seen = []
  for (let t = 0; t < 10; t += 0.37) each(t, Math.min(10, t + 0.37), 0, 0.1, i => seen.push(i))
  assert.deepEqual(seen, Array.from({ length: 100 }, (_, i) => i))
  assert.equal(rand(5, 1), rand(5, 1))
  assert.notEqual(rand(5, 1), rand(6, 1))
})

test('every track keeps sounding from start to finish with no long silences', () => {
  for (const track of tracks) {
    const { voices } = renderTrack(track, track.duration)
    const times = voices.map(v => v.time).sort((a, b) => a - b)
    assert.ok(times.length > 150, track.name + ' scheduled only ' + times.length + ' voices')
    let gap = times[0]
    for (let k = 1; k < times.length; k++) gap = Math.max(gap, times[k] - times[k - 1])
    assert.ok(gap < 12, track.name + ' has a silent gap of ' + gap.toFixed(1) + 's')
    assert.ok(times.at(-1) > track.duration - 25, track.name + ' stops early at ' + times.at(-1))
    assert.ok(times.every(t => t >= 0 && t < track.duration + 0.5))
  }
})

test('tracks have genuinely different rhythmic density and pitch range', () => {
  const profile = tracks.map(track => {
    const { voices } = renderTrack(track, 60, 60)
    const pitched = voices.filter(v => v.kind === 'osc' && v.f).map(v => Math.log2(v.f))
    pitched.sort((a, b) => a - b)
    const median = pitched[Math.floor(pitched.length / 2)]
    return { name: track.name, rate: voices.length / 60, noise: voices.filter(v => v.kind === 'noise').length / voices.length, median }
  })
  for (let a = 0; a < profile.length; a++) for (let b = a + 1; b < profile.length; b++) {
    const x = profile[a], y = profile[b]
    const distance = Math.abs(Math.log(x.rate / y.rate)) + Math.abs(x.noise - y.noise) * 3 + Math.abs(x.median - y.median)
    assert.ok(distance > 0.25, `${x.name} and ${y.name} are too similar (${distance.toFixed(2)})`)
  }
  const ambient = profile.find(p => p.name === 'Cosmic Drift')
  const dance = profile.find(p => p.name === 'Neon Pulse')
  assert.ok(dance.rate > ambient.rate * 5, 'Neon Pulse should be far busier than Cosmic Drift')
})

test('resuming mid-track reproduces the same events (deterministic schedule)', () => {
  for (const track of [tracks[1], tracks[4], tracks[9]]) {
    const whole = renderTrack(track, 50).voices.filter(v => v.time >= 30 && v.time < 50)
    const resumed = renderTrack(track, 20, 30).voices
    const key = v => v.kind + Math.round(v.time * 1000) + ':' + Math.round(v.f ?? 0)
    assert.deepEqual(resumed.map(key).sort(), whole.map(key).sort(), track.name)
  }
})

test('voices are released and disposing a player frees every node', () => {
  const { ctx, player } = renderTrack(tracks[1], 20)
  assert.ok(ctx.voices.every(v => v.end > v.time), 'every voice has a stop time after its start')
  assert.ok(player.voices.size > 0)
  player.dispose()
  assert.equal(player.voices.size, 0)
  assert.equal(ctx.live, 1, 'only the external destination node should remain')
})

test('envelopes never ramp exponentially to zero and gains stay modest', () => {
  for (const track of tracks) {
    const ctx = new FakeContext()
    const gains = []
    const create = ctx.createGain.bind(ctx)
    ctx.createGain = () => { const g = create(); gains.push(g); return g }
    const player = new LibraryPlayer(ctx, ctx.createGain(), track, { realtime: false })
    player.renderTo(track.duration)
    const peaks = gains.flatMap(g => g.gain.events.filter(e => e[0] === 'linear').map(e => e[1]))
    assert.ok(Math.max(...peaks) <= 1, track.name + ' has a voice gain above 1')
  }
})
