// Soundscapes Sound Library: ten original generative compositions synthesized live with Web Audio.
// Each track renders events for a window of track time [t0, t1). Patterns are seeded by step index,
// so pausing, seeking and resuming reproduce the same music. A lookahead scheduler on AudioContext
// time feeds a per-track bus (reverb + echo sends, limiter, crossfade fader) into the shared analyser.

const mtof = m => 440 * 2 ** ((m - 69) / 12)
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))

export function rand(i, salt = 0) {
  let x = (Math.imul(i | 0, 374761393) + Math.imul(salt | 0, 668265263)) | 0
  x = Math.imul(x ^ (x >>> 13), 1274126177)
  x ^= x >>> 16
  return (x >>> 0) / 4294967296
}

// Piecewise-linear automation over track time: level(t, [[0, 0], [30, 1], ...]).
export function level(t, keys) {
  if (t <= keys[0][0]) return keys[0][1]
  for (let k = 1; k < keys.length; k++) {
    const [t1, v1] = keys[k]
    if (t <= t1) {
      const [t0, v0] = keys[k - 1]
      return v0 + (v1 - v0) * (t - t0) / (t1 - t0 || 1)
    }
  }
  return keys.at(-1)[1]
}

// Calls fn(i, t) for every grid point start + i * step inside [t0, t1) and before end.
export function each(t0, t1, start, step, fn, end = Infinity) {
  for (let i = Math.max(0, Math.ceil((t0 - start) / step - 1e-9)); ; i++) {
    const t = start + i * step
    if (t >= t1 || t >= end) break
    if (t >= t0) fn(i, t)
  }
}

const shared = new WeakMap()
function resources(ctx) {
  let store = shared.get(ctx)
  if (store) return store
  const rate = ctx.sampleRate
  const noise = ctx.createBuffer(1, rate * 2, rate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = rand(i, 77) * 2 - 1
  store = { noise, impulses: new Map() }
  shared.set(ctx, store)
  return store
}
function impulse(ctx, seconds) {
  const store = resources(ctx)
  if (store.impulses.has(seconds)) return store.impulses.get(seconds)
  const rate = ctx.sampleRate
  const length = Math.round(rate * seconds)
  const buffer = ctx.createBuffer(2, length, rate)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    for (let i = 0; i < length; i++) data[i] = (rand(i, 11 + channel) * 2 - 1) * (1 - i / length) ** 3.4
  }
  store.impulses.set(seconds, buffer)
  return buffer
}

export class LibraryPlayer {
  // Every player that has not been disposed; at most two (during a crossfade) should ever exist.
  static live = new Set()
  stopped = false
  ended = false
  voices = new Set()
  nodes = []

  constructor(ctx, destination, track, { offset = 0, fade = 0.25, realtime = true } = {}) {
    this.ctx = ctx
    this.track = track
    this.offset = clamp(offset, 0, track.duration)
    this.cursor = this.offset
    this.anchor = ctx.currentTime + 0.06
    const space = track.space
    const node = make => { const n = make(); this.nodes.push(n); return n }

    this.fader = node(() => ctx.createGain())
    this.fader.gain.setValueAtTime(0, ctx.currentTime)
    this.fader.gain.linearRampToValueAtTime(1, this.anchor + fade)
    this.limiter = node(() => ctx.createDynamicsCompressor())
    Object.entries({ threshold: -15, knee: 8, ratio: 8, attack: 0.003, release: 0.25 })
      .forEach(([key, value]) => { this.limiter[key].value = value })
    this.master = node(() => ctx.createGain())
    this.master.gain.value = track.level
    this.master.connect(this.limiter).connect(this.fader).connect(destination)

    this.verbIn = node(() => ctx.createGain())
    const convolver = node(() => ctx.createConvolver())
    convolver.buffer = impulse(ctx, space.reverb)
    const verbOut = node(() => ctx.createGain())
    verbOut.gain.value = space.wet
    this.verbIn.connect(convolver).connect(verbOut).connect(this.master)

    this.echoIn = node(() => ctx.createGain())
    const delay = node(() => ctx.createDelay(2))
    delay.delayTime.value = space.echo.time
    const tone = node(() => ctx.createBiquadFilter())
    tone.frequency.value = space.echo.tone
    const feedback = node(() => ctx.createGain())
    feedback.gain.value = space.echo.feedback
    const echoOut = node(() => ctx.createGain())
    echoOut.gain.value = 0.55
    this.echoIn.connect(delay).connect(tone).connect(feedback).connect(delay)
    tone.connect(echoOut).connect(this.master)
    echoOut.connect(this.verbIn)

    this.api = this.instruments()
    LibraryPlayer.live.add(this)
    if (realtime) {
      this.timer = setInterval(() => this.pump(), 40)
      this.pump()
    }
  }

  at(t) { return this.anchor + t - this.offset }

  get position() {
    return Math.min(this.track.duration, this.offset + Math.max(0, this.ctx.currentTime - this.anchor))
  }

  pump() {
    if (this.stopped) return
    const ahead = typeof document !== 'undefined' && document.hidden ? 1.6 : 0.3
    this.renderTo(this.offset + this.ctx.currentTime + ahead - this.anchor)
    if (!this.ended && this.position >= this.track.duration) {
      this.ended = true
      this.onend?.()
    }
  }

  renderTo(until) {
    until = Math.min(until, this.track.duration)
    if (until <= this.cursor) return
    this.track.render(this.api, this.cursor, until)
    this.cursor = until
  }

  fadeOut(seconds = 0.12) {
    if (this.stopped) return
    this.stopped = true
    clearInterval(this.timer)
    const now = this.ctx.currentTime
    const gain = this.fader.gain
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(gain.value, now)
    gain.linearRampToValueAtTime(0, now + seconds)
    setTimeout(() => this.dispose(), (seconds + 0.12) * 1000)
  }

  dispose() {
    LibraryPlayer.live.delete(this)
    this.stopped = true
    clearInterval(this.timer)
    for (const voice of this.voices) {
      voice.onended = null
      try { voice.stop() } catch { /* already stopped */ }
      voice.cleanup()
    }
    this.voices.clear()
    for (const n of this.nodes) n.disconnect()
    this.nodes = []
  }

  instruments() {
    const { ctx } = this
    const store = resources(ctx)
    const player = this
    function envelope(param, time, dur, peak, a, r) {
      r = r ?? Math.min(dur * 0.5, 0.3)
      param.setValueAtTime(0, time)
      param.linearRampToValueAtTime(peak, time + a)
      param.setTargetAtTime(0, Math.max(time + a, time + dur - r), Math.max(0.004, r / 5))
    }
    function finish(source, parts, out, time, dur, { pan = 0, verb = 0, echo = 0 }) {
      if (pan) {
        const panner = ctx.createStereoPanner()
        panner.pan.value = clamp(pan, -1, 1)
        out.connect(panner)
        parts.push(panner)
        out = panner
      }
      out.connect(player.master)
      for (const [amount, bus] of [[verb, player.verbIn], [echo, player.echoIn]]) {
        if (!amount) continue
        const send = ctx.createGain()
        send.gain.value = amount
        out.connect(send).connect(bus)
        parts.push(send)
      }
      source.cleanup = () => {
        player.voices.delete(source)
        for (const part of parts) part.disconnect()
      }
      source.onended = source.cleanup
      player.voices.add(source)
      source.start(time, source.startOffset ?? 0)
      source.stop(time + dur + 0.06)
    }
    function filtered(input, parts, time, dur, { cutoff, cutoffEnd, q = 0.7, filter = 'lowpass' }) {
      if (!cutoff) return input
      const biquad = ctx.createBiquadFilter()
      biquad.type = filter
      biquad.frequency.setValueAtTime(cutoff, time)
      if (cutoffEnd) biquad.frequency.exponentialRampToValueAtTime(cutoffEnd, time + dur)
      biquad.Q.value = q
      input.connect(biquad)
      parts.push(biquad)
      return biquad
    }
    const live = t => {
      const time = player.at(t)
      return time >= ctx.currentTime - 0.02 ? time : null
    }

    const api = {
      mtof, rand, each, level,
      note(o) {
        const time = live(o.t)
        if (time === null) return
        const { f, dur, type = 'sine', gain = 0.1, a = 0.01, r, glide, glideTime, detune = 0 } = o
        const osc = ctx.createOscillator()
        osc.type = type
        osc.frequency.setValueAtTime(f, time)
        if (glide) osc.frequency.exponentialRampToValueAtTime(glide, time + (glideTime ?? dur * 0.9))
        if (detune) osc.detune.value = detune
        const parts = [osc]
        const shaped = filtered(osc, parts, time, dur, o)
        const env = ctx.createGain()
        envelope(env.gain, time, dur, gain, a, r)
        shaped.connect(env)
        parts.push(env)
        finish(osc, parts, env, time, dur, o)
      },
      noise(o) {
        const time = live(o.t)
        if (time === null) return
        const { dur, gain = 0.05, a = 0.005, r } = o
        const source = ctx.createBufferSource()
        source.buffer = store.noise
        source.loop = true
        source.startOffset = rand(Math.round(o.t * 997), 5) * 1.5
        const parts = [source]
        const shaped = filtered(source, parts, time, dur, { filter: 'bandpass', ...o, cutoff: o.f, cutoffEnd: o.f2 })
        const env = ctx.createGain()
        envelope(env.gain, time, dur, gain, a, r)
        shaped.connect(env)
        parts.push(env)
        finish(source, parts, env, time, dur, o)
      },
      kick(t, gain = 0.5, pitch = 150, low = 44, dur = 0.42) {
        api.note({ t, f: pitch, glide: low, glideTime: 0.09, dur, gain, a: 0.002, r: dur })
        api.noise({ t, dur: 0.02, gain: gain * 0.25, f: 3200, filter: 'highpass' })
      },
      snare(t, gain = 0.2, o = {}) {
        api.noise({ t, dur: 0.2, gain, f: 1900, q: 0.8, r: 0.2, ...o })
        api.note({ t, f: 196, glide: 150, dur: 0.12, gain: gain * 0.6, type: 'triangle', a: 0.002, r: 0.12 })
      },
      clap(t, gain = 0.16, o = {}) {
        for (const [k, d] of [[0, 0.03], [0.011, 0.03], [0.023, 0.16]]) api.noise({ t: t + k, dur: d, gain, f: 1300, q: 1.1, r: d, ...o })
      },
      hat(t, gain = 0.05, open = false, o = {}) {
        api.noise({ t, dur: open ? 0.3 : 0.045, gain, f: 7600, filter: 'highpass', r: open ? 0.28 : 0.045, ...o })
      },
      tom(t, f = 120, gain = 0.3, o = {}) {
        api.note({ t, f, glide: f * 0.52, glideTime: 0.28, dur: 0.5, gain, a: 0.002, r: 0.5, ...o })
      },
      pad(t, notes, dur, o = {}) {
        const gain = (o.gain ?? 0.03) / Math.sqrt(notes.length)
        notes.forEach((n, k) => {
          for (const detune of o.detunes ?? [-7, 7]) {
            api.note({ type: 'sawtooth', cutoff: 900, a: dur * 0.3, r: dur * 0.4, ...o, t, f: mtof(n), dur, gain, detune, pan: (o.pan ?? 0) + (k / notes.length - 0.5) * (o.width ?? 0.6) })
          }
        })
      },
      chord(t, notes, o) { for (const n of notes) api.note({ ...o, t, f: mtof(n) }) }
    }
    return api
  }
}

// ---------------------------------------------------------------- compositions

const sixteenth = bpm => 60 / bpm / 4
const pent = [0, 3, 5, 7, 10]

function cosmicDrift(s, t0, t1) {
  const chords = [[38, 45, 50, 53, 57, 64], [34, 41, 46, 50, 53, 57], [31, 38, 43, 46, 50, 57], [33, 40, 45, 49, 52, 55]]
  const body = t => level(t, [[0, 0.45], [40, 1], [170, 1], [208, 0.2]])
  s.each(t0, t1, 0, 16, (i, t) => {
    const chord = chords[i % 4]
    const lift = body(t)
    s.note({ t, f: mtof(chord[0] - 12), dur: 19, gain: 0.2 * lift, a: 5, r: 7 })
    s.pad(t, i < 2 ? chord.slice(0, 3) : chord, 20, { gain: 0.05 * lift, cutoff: 420 + 260 * rand(i, 3), cutoffEnd: 900, a: 6, r: 8, verb: 0.7 })
  }, 196)
  s.each(t0, t1, 3, 8, (i, t) => {
    s.noise({ t, dur: 10, gain: 0.05, f: 260 + rand(i, 1) * 300, f2: 1300 + rand(i, 2) * 1600, q: 5, a: 4.5, r: 5, verb: 0.6, pan: rand(i, 4) * 1.4 - 0.7 })
  }, 200)
  s.each(t0, t1, 0, 0.5, (i, t) => {
    const density = level(t, [[0, 0], [34, 0], [60, 0.14], [150, 0.2], [185, 0.05], [200, 0]])
    if (rand(i, 7) > density) return
    const n = 69 + pent[Math.floor(rand(i, 8) * 5)] + 12 * Math.floor(rand(i, 9) * 2)
    s.note({ t, f: mtof(n), dur: 3.2, gain: 0.035, a: 0.004, r: 3.1, verb: 0.8, echo: 0.45, pan: rand(i, 10) * 1.6 - 0.8 })
  })
}

function neonPulse(s, t0, t1) {
  const step = sixteenth(124)
  const end = 96 * 16 * step
  const roots = [33, 29, 36, 31]
  const triads = [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]]
  s.each(t0, t1, 0, step, (i, t) => {
    const bar = Math.floor(i / 16)
    const p = i % 16
    const breakdown = bar >= 40 && bar < 48
    const outro = bar >= 88
    const root = roots[Math.floor(bar / 2) % 4]
    if (!breakdown && p % 4 === 0) s.kick(t, 0.6)
    if (bar >= 4 && !breakdown && (p === 4 || p === 12)) s.clap(t, 0.17, { verb: 0.25 })
    if (p % 4 === 2) s.hat(t, 0.06, true, { pan: 0.25 })
    else if (p % 2 === 1 && bar >= 2) s.hat(t, 0.028 + rand(i, 1) * 0.015, false, { pan: -0.2 })
    if (bar >= 8 && !breakdown && !outro) {
      const pattern = [0, null, 12, 0, null, 0, 12, null, 0, null, 12, 0, 7, 0, 12, 10]
      if (pattern[p] !== null) s.note({ t, f: mtof(root + pattern[p]), dur: step * 0.9, type: 'sawtooth', gain: 0.11, a: 0.003, r: step * 0.8, cutoff: 260 + (p % 4 === 0 ? 900 : 380), cutoffEnd: 180, q: 6 })
    }
    if (bar >= 8 && !outro && (p === 6 || p === 14) && !breakdown) {
      s.chord(t, triads[Math.floor(bar / 2) % 4], { dur: 0.2, type: 'square', gain: 0.022, a: 0.002, r: 0.18, cutoff: 2600, cutoffEnd: 900, echo: 0.35 })
    }
    if (bar >= 48 && bar < 88) {
      const chord = triads[Math.floor(bar / 2) % 4]
      const n = chord[[0, 1, 2, 1][p % 4]] + 12 * (1 + (p >> 3 & 1))
      s.note({ t, f: mtof(n), dur: step * 1.6, type: 'triangle', gain: 0.045, a: 0.003, r: step * 1.4, echo: 0.25, pan: p % 2 ? 0.35 : -0.35 })
    }
    if (breakdown && p === 0 && bar % 2 === 0) s.pad(t, triads[Math.floor(bar / 2) % 4], step * 32, { gain: 0.06, cutoff: 700, cutoffEnd: 2400, verb: 0.6 })
    if (bar === 44 && p === 0) s.noise({ t, dur: step * 64, gain: 0.09, f: 400, f2: 9000, filter: 'highpass', a: step * 60, r: 0.1, verb: 0.3 })
    if (bar === 47 && p >= 8) s.snare(t, 0.06 + (p - 8) * 0.018)
  }, end)
}

function oceanDreams(s, t0, t1) {
  const eighth = 60 / 72 / 2
  const end = 58 * 8 * eighth
  const chords = [[52, 56, 59, 63], [49, 52, 56, 59], [45, 52, 56, 59, 61], [47, 51, 54, 56]]
  const scale = [64, 66, 68, 71, 73, 76, 78, 80, 83]
  s.each(t0, t1, 0, 7.5, (i, t) => {
    s.noise({ t, dur: 8.5, gain: 0.11, f: 220, f2: 900 + rand(i, 2) * 500, filter: 'lowpass', q: 0.4, a: 3.4, r: 4.6, pan: i % 2 ? 0.55 : -0.55, verb: 0.25 })
  }, end)
  s.each(t0, t1, 0, eighth * 16, (i, t) => {
    const chord = chords[i % 4]
    const warm = level(t, [[0, 0.5], [30, 1], [160, 1], [end, 0.3]])
    s.note({ t, f: mtof(chord[0] - 12), dur: eighth * 14, gain: 0.12 * warm, a: 0.6, r: 3 })
    s.chord(t, chord, { dur: eighth * 15, type: 'triangle', gain: 0.02 * warm, a: 1.6, r: 3.2, cutoff: 1200, verb: 0.7 })
  }, end)
  let pitch = 3
  s.each(t0, t1, eighth * 16, eighth, (i, t) => {
    const phrase = Math.floor(i / 16)
    const slot = i % 16
    const rest = [0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1][slot] === 1 ? 0.35 : 0.85
    if (rand(i, 3) > rest || t > end - 12) return
    pitch = clamp(Math.round(3 + Math.sin(phrase * 1.7 + slot * 0.45) * 3 + (rand(i, 4) - 0.5) * 2), 0, scale.length - 1)
    const f = mtof(scale[pitch])
    s.note({ t, f, dur: 1.4, gain: 0.05, a: 0.008, r: 1.35, verb: 0.55, echo: 0.3, pan: (pitch / scale.length - 0.5) * 0.8 })
    s.note({ t, f: f * 2, dur: 0.6, gain: 0.012, type: 'triangle', a: 0.006, r: 0.6, verb: 0.4 })
  }, end)
  s.each(t0, t1, 1.3, 2.2, (i, t) => {
    if (rand(i, 6) > 0.32) return
    s.note({ t, f: mtof(88 + pent[Math.floor(rand(i, 7) * 5)]), dur: 2.4, gain: 0.018, a: 0.003, r: 2.3, verb: 0.85, pan: rand(i, 8) * 1.8 - 0.9 })
  }, end)
}

function fractalMind(s, t0, t1) {
  const step = sixteenth(100)
  const end = 80 * 16 * step
  const chords = [[48, 51, 55, 58, 62], [44, 48, 51, 55, 58], [51, 55, 58, 62, 65], [46, 50, 53, 57, 60]]
  s.each(t0, t1, 0, step, (i, t) => {
    const bar = Math.floor(i / 16)
    const p = i % 16
    const shift = bar >= 32 && bar < 56 ? 3 : 0
    const chord = chords[Math.floor(bar / 2) % 4].map(n => n + shift)
    const thin = bar >= 72
    const a = [0, 2, 4, 1, 3, 0, 4][i % 7]
    s.note({ t, f: mtof(chord[a] + 12), dur: step * 1.8, type: 'triangle', gain: 0.042, a: 0.003, r: step * 1.6, echo: 0.22, pan: -0.45 })
    if (bar >= 8 && !thin && i % 2 === 0) {
      const b = [4, 3, 1, 2, 0][(i / 2) % 5]
      s.note({ t, f: mtof(chord[b] + 24), dur: step * 2.4, type: 'square', gain: 0.016, a: 0.004, r: step * 2, cutoff: 2800, echo: 0.35, pan: 0.45 })
    }
    if (bar >= 16 && !thin && i % 3 === 0) {
      const c = [0, 2, 4][(i / 3) % 3]
      s.note({ t, f: mtof(chord[c] + 36), dur: 0.9, gain: 0.022, a: 0.002, r: 0.85, verb: 0.55, pan: Math.sin(i * 0.3) * 0.6 })
    }
    if (p % 8 === 0) s.note({ t, f: mtof(chord[0] - 12), dur: step * 7.6, type: 'triangle', gain: 0.14, a: 0.01, r: step * 3, cutoff: 650 })
    if (bar >= 16 && !thin && [0, 3, 6, 10, 12].includes(p)) s.note({ t, f: 1760 + (p === 0 ? 0 : 220), dur: 0.05, gain: 0.05, a: 0.001, r: 0.05, pan: 0.1 })
    if (bar >= 32 && bar < 56 && p % 4 === 0 && rand(i, 2) < 0.6) {
      const counter = chord[Math.floor(rand(i, 3) * 5)] + 12
      s.note({ t, f: mtof(counter), dur: step * 3.6, type: 'sawtooth', gain: 0.02, a: 0.05, r: step * 2, cutoff: 1500, verb: 0.4 })
    }
  }, end)
}

function digitalChaos(s, t0, t1) {
  const step = sixteenth(140)
  const end = 180
  s.each(t0, t1, 0, step, (i, t) => {
    const bar = Math.floor(i / 16)
    const p = i % 16
    const density = level(t, [[0, 0.3], [28, 0.45], [32, 0.85], [88, 0.9], [92, 0.12], [110, 0.15], [114, 1], [168, 1], [180, 0.2]])
    const dropout = rand(bar, 40) < 0.12 && bar > 6
    const kickWeight = [1, 0, 0.2, 0.1, 0.1, 0, 0.6, 0.3, 0.7, 0, 0.3, 0.5, 0.1, 0.2, 0.4, 0.1][p]
    if (!dropout && rand(i, 1) < kickWeight * density) s.kick(t, 0.5, 170, 38, 0.3)
    if (!dropout && (p === 4 || p === 12) && rand(i, 2) < 0.8 * density + 0.1) {
      const nudge = rand(i, 3) < 0.2 ? step * 0.5 : 0
      s.snare(t + nudge, 0.16, { f: 2400, q: 1.6 })
    }
    if (rand(i, 4) < 0.35 * density + 0.08) {
      const high = 1800 + rand(i, 5) * 7000
      s.note({ t, f: high, glide: high * (0.08 + rand(i, 6) * 0.3), glideTime: 0.04 + rand(i, 7) * 0.08, dur: 0.05 + rand(i, 8) * 0.09, type: rand(i, 9) < 0.5 ? 'square' : 'sawtooth', gain: 0.028, a: 0.001, r: 0.05, pan: rand(i, 10) * 2 - 1, echo: density < 0.3 ? 0.6 : 0.1 })
    }
    if (rand(i, 11) < 0.5 * density) s.hat(t, 0.035, false, { pan: rand(i, 12) * 1.2 - 0.6 })
    if (p % 4 === 0 && rand(i, 13) < 0.11 * density) {
      for (let k = 0; k < 4; k++) s.hat(t + k * step / 2, 0.03 + k * 0.01, false, { f: 5200 + k * 800 })
    }
    if (p % 4 === 0 && !dropout && density > 0.4) {
      const n = 33 + pent[Math.floor(rand(Math.floor(i / 4), 14) * 5)]
      s.note({ t, f: mtof(n), glide: mtof(n + (rand(i, 15) < 0.3 ? 12 : 0)), dur: step * 3.5, type: 'square', gain: 0.07, a: 0.004, r: step * 2, cutoff: 420, cutoffEnd: 160, q: 8 })
    }
    if (rand(i, 16) < 0.04 * density) s.noise({ t, dur: 0.18, gain: 0.07, f: 600 + rand(i, 17) * 4000, q: 9, pan: rand(i, 18) * 2 - 1, echo: 0.4 })
  }, end)
}

function etherealBloom(s, t0, t1) {
  const eighth = 60 / 84 / 2
  const end = 70 * 8 * eighth
  const chords = [[53, 57, 60, 64], [50, 53, 57, 60, 64], [46, 50, 53, 57], [48, 53, 55, 57]]
  const scale = [65, 67, 69, 72, 74, 76, 77, 79, 81, 84]
  const phrases = [[0, 2, 4, 3, 2, 4, 5, 4], [4, 5, 7, 5, 4, 2, 3, 2], [7, 6, 5, 4, 5, 3, 2, 0], [2, 4, 5, 7, 8, 7, 5, 4]]
  s.each(t0, t1, 0, eighth, (i, t) => {
    const bar = Math.floor(i / 8)
    const p = i % 8
    const chord = chords[Math.floor(bar / 2) % 4]
    const bloom = level(t, [[0, 0.4], [20, 1], [175, 1], [end, 0.3]])
    if (p === 0 && bar % 2 === 0) s.pad(t, chord, eighth * 17, { type: 'triangle', gain: 0.08 * bloom, cutoff: 1400, a: 1.8, r: 3, verb: 0.65, detunes: [-4, 4] })
    s.note({ t, f: mtof(chord[i % chord.length] - 12), dur: eighth * 2.2, type: 'triangle', gain: 0.06 * bloom, a: 0.01, r: eighth * 2, cutoff: 1500, verb: 0.35, pan: (p / 8 - 0.5) * 0.5 })
    if (bar >= 4 && t < end - 10) {
      const phrase = phrases[Math.floor(rand(Math.floor(bar / 2), 1) * phrases.length)]
      const play = [1, 1, 0, 1, 1, 0, 1, 0][p] || rand(i, 2) < 0.25
      if (play) {
        const f = mtof(scale[phrase[p]] + 12 * (bar % 8 >= 6 ? 1 : 0))
        s.note({ t, f, dur: 1.8, gain: 0.08, a: 0.003, r: 1.75, verb: 0.6, echo: 0.22, pan: 0.15 })
        s.note({ t, f: f * 3.01, dur: 0.5, gain: 0.02, a: 0.002, r: 0.5, verb: 0.5, pan: 0.15 })
      }
    }
    if (p === 0 && bar % 8 === 7) {
      for (let k = 0; k < 10; k++) s.note({ t: t + k * 0.055, f: mtof(scale[k]), dur: 1.4, type: 'triangle', gain: 0.022, a: 0.002, r: 1.3, verb: 0.7, pan: k / 10 - 0.5 })
    }
  }, end)
}

function solarStorm(s, t0, t1) {
  const step = sixteenth(90)
  const bar = step * 16
  const end = 80 * bar
  const minor = [38, 41, 45]
  const impact = b => (b >= 16 && b < 32) || (b >= 48 && b < 72)
  const build = b => (b >= 8 && b < 16) || (b >= 40 && b < 48)
  s.each(t0, t1, 0, step, (i, t) => {
    const b = Math.floor(i / 16)
    const p = i % 16
    const big = b >= 48
    if (p === 0 && !impact(b) && !build(b)) {
      s.note({ t, f: mtof(26), dur: bar * 1.1, gain: 0.16, a: 1.2, r: 1.5 })
      s.pad(t, [50, 53, 57, 62], bar * 1.05, { gain: 0.035, cutoff: 500, cutoffEnd: 900, a: 1, r: 1.2, verb: 0.55 })
    }
    if (!impact(b) && !build(b) && (p === 0 || p === 3)) s.note({ t, f: 62, glide: 48, dur: 0.35, gain: 0.22, a: 0.004, r: 0.35 })
    if (build(b)) {
      const progress = (b % 8 * 16 + p) / 128
      if (p === 0 && b % 8 === 0) {
        s.note({ t, f: 55, glide: 880, glideTime: bar * 7.9, dur: bar * 8, type: 'sawtooth', gain: 0.05, a: bar * 7.5, r: 0.05, cutoff: 600, cutoffEnd: 4000 })
        s.noise({ t, dur: bar * 8, gain: 0.08, f: 300, f2: 8000, filter: 'highpass', a: bar * 7.6, r: 0.05 })
      }
      const every = progress < 0.5 ? 4 : progress < 0.8 ? 2 : 1
      if (p % every === 0) s.tom(t, 110 + progress * 60, 0.14 + progress * 0.18, { verb: 0.3 })
    }
    if (impact(b)) {
      if (p === 0) {
        s.note({ t, f: 72, glide: 36, glideTime: 0.6, dur: 2.4, gain: big ? 0.6 : 0.5, a: 0.003, r: 2.3 })
        s.noise({ t, dur: 0.6, gain: 0.22, f: 180, filter: 'lowpass', r: 0.6, verb: 0.5 })
      }
      if ([0, 3, 6, 8, 11, 14].includes(p)) s.tom(t, p % 8 === 0 ? 96 : 132, 0.26, { verb: 0.25, pan: p % 3 ? 0.3 : -0.3 })
      if (p === 0 || p === 10) {
        const root = [38, 34, 36, 33][Math.floor(b / 2) % 4]
        s.chord(t, [root, root + 12, root + 15, root + 19], { dur: 1.1, type: 'sawtooth', gain: 0.03, a: 0.01, r: 0.8, cutoff: 500, cutoffEnd: 3200, verb: 0.4, detune: 6 })
      }
      if (big) {
        s.note({ t, f: mtof([62, 65, 69, 65][p % 4] + (b >= 60 ? 2 : 0)), dur: step * 0.9, type: 'sawtooth', gain: 0.022, a: 0.002, r: step * 0.8, cutoff: 1800, pan: p % 2 ? 0.4 : -0.4 })
        if (p % 2 === 1) s.hat(t, 0.04)
      }
    }
    if (b >= 72 && p === 0 && b % 2 === 0) {
      s.note({ t, f: 70, glide: 34, glideTime: 1, dur: bar * 1.8, gain: 0.5, a: 0.003, r: bar * 1.7 })
      s.chord(t, minor.map(n => n + 12), { dur: bar * 1.9, type: 'sawtooth', gain: 0.025, a: 0.02, r: bar * 1.6, cutoff: 2200, cutoffEnd: 300, verb: 0.7 })
    }
  }, end)
}

function echoChamber(s, t0, t1) {
  const beat = 60 / 66
  const end = 198
  const notes = [69, 72, 74, 76, 79, 81, 84]
  s.each(t0, t1, 0, beat, (i, t) => {
    const busy = level(t, [[0, 0.22], [50, 0.38], [120, 0.48], [160, 0.25], [end, 0.1]])
    if (rand(i, 1) < busy && t < end - 8) {
      const n = notes[Math.floor(rand(i, 2) * notes.length)] - (rand(i, 3) < 0.25 ? 12 : 0)
      s.note({ t: t + (rand(i, 4) < 0.3 ? beat / 2 : 0), f: mtof(n), dur: 0.3, type: 'triangle', gain: 0.12, a: 0.002, r: 0.28, echo: 0.95, verb: 0.35, pan: i % 2 ? 0.6 : -0.6 })
    }
    if (i % 8 === 0) s.note({ t, f: 58, glide: 46, glideTime: 0.6, dur: 1.4, gain: 0.3, a: 0.01, r: 1.3, verb: 0.35 })
    if (i % 8 === 4 && t > 60 && t < 160) s.note({ t, f: 58, glide: 50, dur: 0.6, gain: 0.12, a: 0.01, r: 0.6, verb: 0.5 })
  }, end)
  s.each(t0, t1, 6, 12, (i, t) => {
    s.noise({ t, dur: 9, gain: 0.03, f: 900, f2: 600, q: 1.4, a: 4, r: 4.5, verb: 0.7, pan: rand(i, 5) - 0.5 })
  }, end - 6)
  s.each(t0, t1, 20, 26, (i, t) => {
    const root = [45, 48, 43, 50][i % 4]
    s.chord(t, [root + 12, root + 19], { dur: 14, gain: 0.022, a: 4, r: 6, verb: 0.8 })
  }, end - 14)
}

function infiniteMotion(s, t0, t1) {
  const step = sixteenth(118)
  const end = 96 * 16 * step
  s.each(t0, t1, 0, step, (i, t) => {
    const bar = Math.floor(i / 16)
    const p = i % 16
    const key = 38 + [0, 2, 4][Math.min(2, Math.floor(bar / 32))]
    const sweep = 0.5 + 0.5 * Math.sin(i / 64 * Math.PI * 2)
    const outro = bar >= 92
    const shape = [0, 0, 12, 0, 7, 0, 12, 10, 0, 0, 12, 0, 3, 0, 12, 7][p]
    s.note({ t, f: mtof(key + shape), dur: step * 0.85, type: 'sawtooth', gain: (p % 4 === 0 ? 0.1 : 0.075) * (outro ? 0.6 : 1), a: 0.003, r: step * 0.7, cutoff: 260 + sweep * 1500, cutoffEnd: 200, q: 5 })
    if (bar >= 4 && !outro) {
      if (p === 0 || p === 8 || (bar >= 16 && p === 10)) s.kick(t, 0.5, 130, 46, 0.3)
      if (bar >= 8 && (p === 4 || p === 12)) s.snare(t, 0.13, { verb: 0.15 })
      if (p % 2 === 0) s.hat(t, p === 14 ? 0.05 : 0.03, p === 14)
    }
    if (bar >= 12 && !outro) {
      const tones = [12, 15, 19, 22, 24, 19]
      const accent = (i + Math.floor(bar / 4)) % 6 === 0
      s.note({ t, f: mtof(key + 24 + tones[i % 6]), dur: step * 1.2, type: 'square', gain: accent ? 0.032 : 0.016, a: 0.002, r: step, cutoff: 2600, echo: 0.2, pan: Math.sin(i * 0.2) * 0.5 })
    }
    if (p === 0 && bar % 32 === 0) s.pad(t, [key + 12, key + 19, key + 24, key + 27], step * 128, { gain: 0.05, cutoff: 600, cutoffEnd: 2200, a: 6, r: 4, verb: 0.5 })
  }, end)
}

// Spectrum: five movements that travel from dawn through a storm to resolution.
function spectrum(s, t0, t1) {
  const sections = [
    [0, 48, (s, a, b, o) => {
      s.each(a, b, 0, 12, (i, t) => {
        s.note({ t: t + o, f: mtof(33), dur: 14, gain: 0.16, a: 4, r: 5 })
        s.pad(t + o, [57, 61, 64, 68], 14, { gain: 0.04, cutoff: 500, cutoffEnd: 1100, a: 4, r: 5, verb: 0.6 })
      }, 40)
      s.each(a, b, 2, 0.75, (i, t) => {
        if (rand(i, 21) > 0.3) return
        s.note({ t: t + o, f: mtof(81 + [0, 2, 4, 7, 9][Math.floor(rand(i, 22) * 5)]), dur: 2.5, gain: 0.03, a: 0.004, r: 2.4, verb: 0.75, echo: 0.4, pan: rand(i, 23) - 0.5 })
      }, 46)
    }],
    [48, 96, (s, a, b, o) => {
      const step = sixteenth(96)
      const chords = [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]]
      s.each(a, b, 0, step, (i, t) => {
        const p = i % 16
        const chord = chords[Math.floor(i / 32) % 4]
        if (p % 8 === 0) s.kick(t + o, 0.35, 110, 48, 0.3)
        if (p === 8) s.clap(t + o, 0.08, { verb: 0.3 })
        s.note({ t: t + o, f: mtof(chord[[0, 1, 2, 3, 2, 1][i % 6]] + 12), dur: step * 1.5, type: 'triangle', gain: 0.035, a: 0.003, r: step * 1.3, echo: 0.25, pan: Math.sin(i * 0.25) * 0.5 })
        if (p === 0 || p === 6 || p === 10) s.note({ t: t + o, f: mtof(chord[0] - 12), dur: step * 4, type: 'triangle', gain: 0.12, a: 0.005, r: step * 3, cutoff: 700 })
      }, 48)
    }],
    [96, 144, (s, a, b, o) => {
      const step = sixteenth(128)
      const roots = [40, 36, 43, 38]
      s.each(a, b, 0, step, (i, t) => {
        const p = i % 16
        const bar = Math.floor(i / 16)
        const root = roots[Math.floor(bar / 2) % 4]
        if (p % 4 === 0) s.kick(t + o, 0.6)
        if (p === 4 || p === 12) s.snare(t + o, 0.18, { verb: 0.2 })
        s.hat(t + o, p % 2 ? 0.03 : 0.05, p % 4 === 2)
        s.note({ t: t + o, f: mtof(root - 12 + (p % 2) * 12), dur: step * 0.9, type: 'sawtooth', gain: 0.09, a: 0.002, r: step * 0.8, cutoff: 500 + (p % 4 === 0 ? 800 : 0), cutoffEnd: 200, q: 5 })
        if (p === 0 || p === 10) s.chord(t + o, [root + 12, root + 15, root + 19], { dur: 0.5, type: 'sawtooth', gain: 0.022, a: 0.003, r: 0.4, cutoff: 3200, cutoffEnd: 700, echo: 0.2 })
        if (bar === 23 && p === 0) s.noise({ t: t + o, dur: step * 16, gain: 0.08, f: 500, f2: 9000, filter: 'highpass', a: step * 15, r: 0.05 })
      }, 48)
    }],
    [144, 192, (s, a, b, o) => {
      const beat = 60 / 80
      s.each(a, b, 0, beat / 2, (i, t) => {
        if (rand(i, 31) > 0.33) return
        s.note({ t: t + o, f: mtof([76, 79, 81, 83, 86, 88][Math.floor(rand(i, 32) * 6)]), dur: 0.35, type: 'triangle', gain: 0.06, a: 0.002, r: 0.33, echo: 0.9, verb: 0.4, pan: rand(i, 33) * 1.4 - 0.7 })
      }, 46)
      s.each(a, b, 0, beat * 8, (i, t) => s.note({ t: t + o, f: 52, glide: 44, dur: 1.6, gain: 0.25, a: 0.01, r: 1.5, verb: 0.4 }), 46)
    }],
    [192, 240, (s, a, b, o) => {
      const chords = [[41, 48, 53, 57, 60], [43, 50, 55, 59, 62], [45, 52, 57, 60, 64], [45, 52, 57, 61, 64]]
      s.each(a, b, 0, 6, (i, t) => {
        const chord = chords[Math.min(3, i % 8 >> 1)]
        s.note({ t: t + o, f: mtof(chord[0] - 12), dur: 7, gain: 0.15, a: 1, r: 3 })
        s.pad(t + o, chord, 7, { gain: 0.05, cutoff: 1300, a: 1.5, r: 3, verb: 0.6, type: 'triangle' })
      }, 42)
      s.each(a, b, 0.75, 0.75, (i, t) => {
        const melody = [76, 74, 72, 69, null, 72, 74, 76, 79, null, 76, 74, 72, null, 69, null]
        const n = melody[i % 16]
        if (n && t < 44) s.note({ t: t + o, f: mtof(n), dur: 1.4, gain: 0.04, a: 0.01, r: 1.3, verb: 0.55, echo: 0.2 })
      }, 44)
    }]
  ]
  for (const [from, to, play] of sections) {
    const a = Math.max(t0, from)
    const b = Math.min(t1, to)
    if (a < b) play(s, a - from, b - from, from)
  }
}

// ---------------------------------------------------------------- catalogue

const room = (reverb, wet, time, feedback, tone = 2400) => ({ reverb, wet, echo: { time, feedback, tone } })

export const tracks = [
  { name: 'Cosmic Drift', mood: 'Ambient · Drone', description: 'Deep drones and slow pads drift through starlit noise.', scene: 1, palette: 'Neon Dreams', duration: 208, level: 0.62, space: room(6, 0.6, 0.75, 0.35, 1800), render: cosmicDrift, art: 'stars' },
  { name: 'Neon Pulse', mood: 'Electronic · 124 BPM', description: 'Four-on-the-floor drums, rolling bass and bright stabs.', scene: 0, palette: 'Cyberpunk', duration: 96 * 16 * sixteenth(124), level: 0.5, space: room(2.5, 0.3, 60 / 124 * 0.75, 0.3), render: neonPulse, art: 'bars' },
  { name: 'Ocean Dreams', mood: 'Ambient · Tidal', description: 'Waves of filtered noise beneath a gentle pentatonic melody.', scene: 8, palette: 'Ocean Depths', duration: 58 * 8 * 60 / 72 / 2, level: 0.6, space: room(5, 0.55, 60 / 72, 0.3, 2000), render: oceanDreams, art: 'waves' },
  { name: 'Fractal Mind', mood: 'Arpeggio · Polymeter', description: 'Arpeggios of seven, five and three notes interlock and modulate.', scene: 6, palette: 'Aurora', duration: 80 * 16 * sixteenth(100), level: 0.56, space: room(3.5, 0.4, 60 / 100 * 0.75, 0.32), render: fractalMind, art: 'fractal' },
  { name: 'Digital Chaos', mood: 'Glitch · 140 BPM', description: 'Stuttering percussion, pitch-dropping blips and sudden dropouts.', scene: 3, palette: 'Monochrome', duration: 180, level: 0.42, space: room(1.6, 0.25, 60 / 140 * 0.5, 0.4, 3600), render: digitalChaos, art: 'glitch' },
  { name: 'Ethereal Bloom', mood: 'Music box · Warm', description: 'Bell-like melodies unfold over soft triangle harmonies.', scene: 4, palette: 'Opal', duration: 70 * 8 * 60 / 84 / 2, level: 0.7, space: room(4.5, 0.5, 60 / 84, 0.28, 2200), render: etherealBloom, art: 'petals' },
  { name: 'Solar Storm', mood: 'Cinematic · Builds', description: 'Risers and accelerating toms break into massive impacts.', scene: 9, palette: 'Solar Flare', duration: 80 * 16 * sixteenth(90), level: 0.46, space: room(4, 0.45, 60 / 90 * 0.5, 0.25, 2000), render: solarStorm, art: 'sun' },
  { name: 'Echo Chamber', mood: 'Minimal · Spacious', description: 'Single notes multiply in long delays and wide reverb.', scene: 2, palette: 'Ultraviolet', duration: 198, level: 0.7, space: room(7, 0.6, 60 / 66 * 0.75, 0.62, 2400), render: echoChamber, art: 'rings' },
  { name: 'Infinite Motion', mood: 'Motorik · 118 BPM', description: 'A driving sequencer climbs through three keys without stopping.', scene: 7, palette: 'Ember', duration: 96 * 16 * sixteenth(118), level: 0.5, space: room(2.8, 0.3, 60 / 118 * 0.75, 0.3), render: infiniteMotion, art: 'chevrons' },
  { name: 'Spectrum', mood: 'Suite · Five movements', description: 'Dawn, Pulse, Storm, Glass and Horizon in one evolving piece.', scene: 5, palette: 'Spectrum', duration: 240, level: 0.55, space: room(4, 0.45, 0.5, 0.3), render: spectrum, art: 'arcs' }
]

export const defaultTrack = 1

// Small generative SVG thumbnail per track, drawn in its suggested palette.
export function thumbnail(track, colors) {
  const [a, b, c, d] = colors
  const id = 'g' + (track.thumbId ?? track.art)
  const shapes = {
    stars: Array.from({ length: 18 }, (_, i) => `<circle cx="${(rand(i, 1) * 56 + 4).toFixed(1)}" cy="${(rand(i, 2) * 56 + 4).toFixed(1)}" r="${(0.6 + rand(i, 3) * 1.8).toFixed(1)}" fill="${[a, b, c][i % 3]}"/>`).join(''),
    bars: Array.from({ length: 9 }, (_, i) => { const h = 10 + rand(i, 4) * 40; return `<rect x="${6 + i * 6}" y="${(60 - h) / 2}" width="3" height="${h.toFixed(1)}" rx="1.5" fill="${i % 2 ? a : b}"/>` }).join(''),
    waves: [0, 1, 2].map(k => `<path d="M0 ${24 + k * 8} Q16 ${16 + k * 8} 32 ${24 + k * 8} T64 ${24 + k * 8}" fill="none" stroke="${[a, b, c][k]}" stroke-width="2"/>`).join(''),
    fractal: [0, 1, 2].map(k => `<polygon points="${Array.from({ length: 7 }, (_, i) => { const r = 24 - k * 7, th = i / 7 * Math.PI * 2 + k; return (32 + Math.cos(th) * r).toFixed(1) + ',' + (32 + Math.sin(th) * r).toFixed(1) }).join(' ')}" fill="none" stroke="${[a, b, c][k]}" stroke-width="1.5"/>`).join(''),
    glitch: Array.from({ length: 12 }, (_, i) => `<rect x="${(rand(i, 5) * 50).toFixed(1)}" y="${(rand(i, 6) * 56).toFixed(1)}" width="${(4 + rand(i, 7) * 14).toFixed(1)}" height="${(2 + rand(i, 8) * 4).toFixed(1)}" fill="${[a, b, c][i % 3]}"/>`).join(''),
    petals: Array.from({ length: 6 }, (_, i) => `<ellipse cx="32" cy="18" rx="6" ry="13" fill="none" stroke="${i % 2 ? a : b}" stroke-width="1.5" transform="rotate(${i * 60} 32 32)"/>`).join('') + `<circle cx="32" cy="32" r="3" fill="${c}"/>`,
    sun: `<circle cx="32" cy="32" r="10" fill="${a}"/>` + Array.from({ length: 12 }, (_, i) => `<line x1="32" y1="14" x2="32" y2="${6 + (i % 2) * 4}" stroke="${i % 2 ? b : c}" stroke-width="2" stroke-linecap="round" transform="rotate(${i * 30} 32 32)"/>`).join(''),
    rings: [22, 16, 10, 4].map((r, k) => `<circle cx="32" cy="32" r="${r}" fill="none" stroke="${[a, b, c, a][k]}" stroke-opacity="${1 - k * 0.2}" stroke-width="1.5"/>`).join(''),
    chevrons: [0, 1, 2, 3].map(k => `<path d="M${10 + k * 11} 18 L${20 + k * 11} 32 L${10 + k * 11} 46" fill="none" stroke="${[a, b, c, b][k]}" stroke-width="2.5" stroke-linecap="round"/>`).join(''),
    arcs: [a, b, c, d].map((color, k) => `<path d="M${10 + k * 5} 48 A${22 - k * 5} ${22 - k * 5} 0 0 1 ${54 - k * 5} 48" fill="none" stroke="${color}" stroke-width="3"/>`).join('')
  }
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="${id}" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="${d}" stop-opacity=".55"/><stop offset="1" stop-color="#000"/></radialGradient></defs><rect width="64" height="64" fill="url(#${id})"/>${shapes[track.art]}</svg>`
}
