// SonicWave audio feature engine.
// measure() turns one analyser frame (time-domain samples + dB spectrum) into raw features.
// Envelope turns raw features into the values the scenes read, keeping absolute loudness
// so quiet and loud music, and different songs, stay visibly different.

export const BANDS = { bass: [30, 250], mid: [250, 3000], high: [3000, 16000] }
const KEYS = ['bass', 'mid', 'high']
// Band power (dB, summed over the band's bins) mapped to 0..1, then expanded by a curve so pulses
// stand out from sustained sound. Measured: loud mixes reach about -15 dB bass and -25 dB mids,
// quiet ambient sits near -45 dB, silence near -100 dB.
export const SCALE = { bass: [-60, -14], mid: [-55, -18], high: [-68, -28] }
const CURVE = { bass: 1.5, mid: 1.3, high: 1.2 }
const LEVEL = [-45, -8]
const FLOOR_DB = -110

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
const ease = (dt, rate) => 1 - Math.exp(-dt * rate)

// previous: Float32Array of last frame's dB per bin, updated in place for spectral flux.
export function measure(wave, spectrum, sampleRate, previous) {
  let sum = 0, peak = 0
  for (let i = 0; i < wave.length; i++) {
    const s = wave[i]
    sum += s * s
    if (Math.abs(s) > peak) peak = Math.abs(s)
  }
  const binWidth = sampleRate / (2 * spectrum.length)
  const power = [0, 0, 0]
  const flux = [0, 0, 0]
  const counts = [0, 0, 0]
  let mass = 0, moment = 0
  for (let i = 1; i < spectrum.length; i++) {
    const hz = i * binWidth
    if (hz < BANDS.bass[0] || hz > BANDS.high[1]) continue
    const band = hz < BANDS.mid[0] ? 0 : hz < BANDS.high[0] ? 1 : 2
    const db = Number.isFinite(spectrum[i]) ? Math.max(FLOOR_DB, spectrum[i]) : FLOOR_DB
    const p = 10 ** (db / 10)
    power[band] += p
    counts[band]++
    mass += p
    moment += hz * p
    if (previous) {
      const rise = db - previous[i]
      if (rise > 0 && db > -95) flux[band] += rise
      previous[i] = db
    }
  }
  const toDb = p => p > 0 ? 10 * Math.log10(p) : FLOOR_DB
  return {
    rms: Math.sqrt(sum / (wave.length || 1)),
    peak,
    bassDb: toDb(power[0]), midDb: toDb(power[1]), highDb: toDb(power[2]),
    bassFlux: flux[0] / (counts[0] || 1), midFlux: flux[1] / (counts[1] || 1), highFlux: flux[2] / (counts[2] || 1),
    centroid: mass > 1e-12 ? moment / mass : 0
  }
}

export const silentFrame = { rms: 0, peak: 0, bassDb: FLOOR_DB, midDb: FLOOR_DB, highDb: FLOOR_DB, bassFlux: 0, midFlux: 0, highFlux: 0, centroid: 0 }

// Onset detection per band: spectral flux against an adaptive mean + deviation threshold.
const ONSET = {
  bass: { k: 2.1, min: 0.9, gate: 0.12, cooldown: 0.17, decay: 5.5, impulse: 'kick' },
  mid: { k: 2.3, min: 0.7, gate: 0.07, cooldown: 0.13, decay: 8, impulse: 'snare' },
  high: { k: 2.2, min: 0.8, gate: 0.06, cooldown: 0.07, decay: 14, impulse: 'hat' }
}

export class Envelope {
  value = {
    bass: 0, mid: 0, high: 0, level: 0,
    bassSlow: 0, midSlow: 0, highSlow: 0, levelSlow: 0,
    kick: 0, snare: 0, hat: 0, beat: 0, onset: false, air: 0, kickOnset: false, snareOnset: false, hatOnset: false,
    activity: 0, transient: 0, dynamics: 0, presence: 0, centroid: 0, transition: false, rms: 0
  }
  mean = { bass: 0, mid: 0, high: 0 }
  fluxMean = { bass: 0, mid: 0, high: 0 }
  fluxVar = { bass: 1, mid: 1, high: 1 }
  last = { bass: -Infinity, mid: -Infinity, high: -Infinity }
  events = []
  reference = [0, 0, 0, 0]
  lastTransition = -Infinity

  step(raw, time, sensitivity = 1, dt = 1 / 60) {
    const v = this.value
    const level = clamp((20 * Math.log10(raw.rms || 1e-9) - LEVEL[0]) / (LEVEL[1] - LEVEL[0])) ** 1.4
    v.presence += ((level > 0.04 ? 1 : 0) - v.presence) * ease(dt, 2.5)
    let kickOnset = false, snareOnset = false, hatOnset = false, transient = 0

    for (const key of KEYS) {
      const [lo, hi] = SCALE[key]
      const x = clamp((raw[key + 'Db'] - lo) / (hi - lo))
      // Gentle loudness compensation: a long-term average pulls only 30% of the way to the middle,
      // so a quiet song still looks quieter than a loud one.
      this.mean[key] += (x - this.mean[key]) * ease(dt, 0.1)
      // Only bands with sound are compensated, so an empty band stays at zero.
      const lifted = v.presence > 0.5 ? x + (0.5 - this.mean[key]) * 0.3 * Math.min(1, x * 4) : x
      const target = clamp(lifted * sensitivity) ** CURVE[key]
      v[key] += (target - v[key]) * ease(dt, target > v[key] ? 30 : 8)
      v[key + 'Slow'] += (target - v[key + 'Slow']) * ease(dt, 1.1)

      // Spectral-flux onset with an adaptive threshold and cooldown.
      const rule = ONSET[key]
      const flux = raw[key + 'Flux']
      const sd = Math.sqrt(this.fluxVar[key])
      const threshold = this.fluxMean[key] + rule.k * sd + rule.min
      const fired = flux > threshold && v[key] > rule.gate && time - this.last[key] > rule.cooldown
      // Onset frames are left out of the noise statistics so one hit does not hide the next.
      const deviation = flux - this.fluxMean[key]
      if (!fired) {
        this.fluxMean[key] += deviation * ease(dt, 2)
        this.fluxVar[key] += (deviation * deviation - this.fluxVar[key]) * ease(dt, 2)
      }
      transient = Math.max(transient, clamp((flux - this.fluxMean[key]) / (rule.k * sd + rule.min + 1e-6) - 0.3))
      const impulse = rule.impulse
      if (fired) {
        this.last[key] = time
        v[impulse] = Math.min(1, (0.55 + v[key] * 0.6) * Math.min(1.25, sensitivity))
        this.events.push(time)
        if (key === 'bass') kickOnset = true
        if (key === 'mid') snareOnset = true
        if (key === 'high') hatOnset = true
      } else v[impulse] *= Math.exp(-dt * rule.decay)
    }

    v.level += (level * sensitivity - v.level) * ease(dt, level * sensitivity > v.level ? 24 : 6)
    v.level = clamp(v.level)
    v.levelSlow += (v.level - v.levelSlow) * ease(dt, 0.7)
    v.dynamics = clamp(v.level - v.levelSlow, -1, 1)
    while (this.events.length && time - this.events[0] > 4) this.events.shift()
    v.activity += (clamp(this.events.length / 4 / 7) - v.activity) * ease(dt, 1.5)
    v.transient += (transient - v.transient) * ease(dt, transient > v.transient ? 25 : 6)
    v.beat = Math.max(v.kick, v.snare * 0.85)
    v.onset = kickOnset || snareOnset
    v.kickOnset = kickOnset
    v.snareOnset = snareOnset
    v.hatOnset = hatOnset
    v.air = v.hat
    const hz = raw.centroid
    const centroid = hz > 0 ? clamp(Math.log2(hz / 150) / Math.log2(8000 / 150)) : 0
    v.centroid += (centroid - v.centroid) * ease(dt, 4)
    v.rms = raw.rms

    // A musical transition: the slow balance of bands and loudness moves far from its recent past.
    const balance = [v.bassSlow, v.midSlow, v.highSlow, v.levelSlow]
    const distance = Math.hypot(...balance.map((b, i) => b - this.reference[i]))
    v.transition = v.presence > 0.6 && distance > 0.28 && time - this.lastTransition > 8
    if (v.transition) this.lastTransition = time
    // With no music the reference simply follows, so starting playback is not itself a transition.
    const follow = v.presence > 0.6 ? 0.35 : 20
    for (let i = 0; i < 4; i++) this.reference[i] += (balance[i] - this.reference[i]) * ease(dt, follow)
    return v
  }
}
