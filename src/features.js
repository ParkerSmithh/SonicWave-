// Soundscapes audio feature engine.
// measure() turns one analyser frame (time-domain samples + dB spectrum) into raw features.
// Envelope turns raw features into the values the scenes read:
//   - absolute, calibrated band levels behind a soft-knee noise floor (quiet stays quiet),
//   - three response speeds (fast impulses, medium shape values, slow atmosphere),
//   - graded hits with a separate "major" flag that only strong, loud transients earn,
//   - a musical energy state (Quiet, Calm, Building, Energetic, Peak) with dwell times.
// Sensitivity moves the noise floor and hit gates: it decides what counts as a reaction,
// not how large the reaction looks (that is the renderer's Effects Intensity).

export const BANDS = { bass: [30, 250], mid: [250, 3000], high: [3000, 16000] }
const KEYS = ['bass', 'mid', 'high']
// Band power (dB, summed over the band's bins) mapped to 0..1. Measured: loud mixes reach about
// -15 dB bass and -25 dB mids, quiet ambient sits near -45 dB, silence near -100 dB.
export const SCALE = { bass: [-60, -14], mid: [-55, -18], high: [-68, -28] }
// Noise floor per band at sensitivity 1: below it a band fades to zero through a soft knee.
export const NOISE_FLOOR = { bass: -54, mid: -50, high: -60 }
const CURVE = { bass: 1.35, mid: 1.25, high: 1.15 }
// The level floor (-46 dB at sensitivity 1) must sit inside this range so silence reads exactly zero.
const LEVEL = [-55, -8]
const FLOOR_DB = -110
export const STATES = ['Quiet', 'Calm', 'Building', 'Energetic', 'Peak']

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
const ease = (dt, rate) => 1 - Math.exp(-dt * rate)
const unit = (db, [lo, hi]) => clamp((db - lo) / (hi - lo))
// Soft-knee gate: 0 below the threshold, a smooth quadratic through the knee, linear above,
// rescaled so the full range above the threshold still reaches 1.
export function softKnee(x, threshold, knee = 0.12) {
  const lo = threshold - knee / 2
  if (x <= lo) return 0
  const y = x < threshold + knee / 2 ? (x - lo) ** 2 / (2 * knee) : x - threshold
  return clamp(y / (1 - threshold))
}
// Sensitivity 1 = default. Each doubling lowers the floor and gates by 8 dB
// (the Studio range 0.25-2.8 spans about +16 dB to -12 dB).
const shift = sensitivity => -8 * Math.log2(Math.max(0.1, sensitivity))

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

// Hit detection per band. gateDb is an absolute band level a hit must exceed; major hits must also
// reach majorStrength while the music has real energy.
const ONSET = {
  bass: { k: 2.1, min: 0.9, gateDb: -40, cooldown: 0.17, decay: 6, impulse: 'kick', hit: 'kickHit', majorStrength: 0.5, majorCooldown: 0.25 },
  mid: { k: 2.4, min: 0.9, gateDb: -42, cooldown: 0.14, decay: 9, impulse: 'snare', hit: 'snareHit', majorStrength: 0.6, majorCooldown: 0.3 },
  high: { k: 2.3, min: 1, gateDb: -52, cooldown: 0.08, decay: 15, impulse: 'hat', hit: 'hatHit', majorStrength: 0.7, majorCooldown: 0.4 }
}
// Medium response for shapes; slow for atmosphere and palette.
const MEDIUM = { attack: 14, release: 4.5 }
const SLOW = { attack: 0.9, release: 0.55 }

export class Envelope {
  value = {
    bass: 0, mid: 0, high: 0, level: 0,
    bassSlow: 0, midSlow: 0, highSlow: 0, levelSlow: 0,
    kick: 0, snare: 0, hat: 0, beat: 0, air: 0,
    onset: false, kickOnset: false, snareOnset: false, hatOnset: false,
    kickHit: false, snareHit: false, hatHit: false, major: false,
    activity: 0, transient: 0, dynamics: 0, presence: 0, centroid: 0, transition: false, rms: 0,
    glow: 0, atmosphere: 0, energy: 0, energyState: 'Quiet', stateLevel: 0, intensity: 0
  }
  mean = { bass: 0, mid: 0, high: 0 }
  fluxMean = { bass: 0, mid: 0, high: 0 }
  fluxVar = { bass: 1, mid: 1, high: 1 }
  last = { bass: -Infinity, mid: -Infinity, high: -Infinity }
  lastMajor = { bass: -Infinity, mid: -Infinity, high: -Infinity }
  presentSince = 0
  events = []
  reference = [0, 0, 0, 0]
  lastTransition = -Infinity
  energyLong = 0
  candidate = 'Quiet'
  candidateSince = 0
  stateSince = -Infinity

  step(raw, time, sensitivity = 1, dt = 1 / 60) {
    const v = this.value
    const offset = shift(sensitivity)
    const levelDb = 20 * Math.log10(raw.rms || 1e-9)
    const level = softKnee(unit(levelDb, LEVEL), unit(-46 + offset, LEVEL), 0.1) ** 1.3
    v.presence += ((level > 0.02 ? 1 : 0) - v.presence) * ease(dt, 2.5)
    let kickOnset = false, snareOnset = false, hatOnset = false, transient = 0
    const hits = { bass: false, mid: false, high: false }

    for (const key of KEYS) {
      const x = unit(raw[key + 'Db'], SCALE[key])
      // The noise floor comes first, so nothing below it can be lifted back into view.
      const gated = softKnee(x, unit(NOISE_FLOOR[key] + offset, SCALE[key]))
      // Gentle loudness compensation for sound that passed the floor: a quiet song still looks quieter.
      this.mean[key] += (gated - this.mean[key]) * ease(dt, 0.1)
      const lifted = gated > 0 && v.presence > 0.5 ? clamp(gated + (0.5 - this.mean[key]) * 0.2 * Math.min(1, gated * 4)) : gated
      const target = lifted ** CURVE[key]
      v[key] += (target - v[key]) * ease(dt, target > v[key] ? MEDIUM.attack : MEDIUM.release)
      v[key + 'Slow'] += (target - v[key + 'Slow']) * ease(dt, target > v[key + 'Slow'] ? SLOW.attack : SLOW.release)

      // Spectral-flux hit with an adaptive threshold, an absolute level gate and a cooldown.
      const rule = ONSET[key]
      const flux = raw[key + 'Flux']
      const sd = Math.sqrt(this.fluxVar[key])
      const threshold = this.fluxMean[key] + rule.k * sd + rule.min
      const loudEnough = raw[key + 'Db'] > rule.gateDb + offset
      // A kick's attack also lifts the mids; one sound should make one hit.
      const masked = key === 'mid' && hits.bass
      const fired = flux > threshold && loudEnough && !masked && time - this.last[key] > rule.cooldown
      const deviation = flux - this.fluxMean[key]
      if (!fired) {
        this.fluxMean[key] += deviation * ease(dt, 2)
        this.fluxVar[key] += (deviation * deviation - this.fluxVar[key]) * ease(dt, 2)
      }
      transient = Math.max(transient, clamp((flux - this.fluxMean[key]) / (rule.k * sd + rule.min + 1e-6) - 0.3))
      v[rule.hit] = false
      if (fired) {
        // Strength grows with how far the hit clears its threshold and how loud the band is.
        const excess = clamp((flux - threshold) / (threshold + 1e-6))
        const strength = clamp((0.35 + excess * 0.65) * (0.35 + target * 0.65))
        hits[key] = true
        this.last[key] = time
        v[rule.impulse] = Math.max(v[rule.impulse], strength)
        // Major hits drive the big effects, so they also need real energy and their own spacing.
        v[rule.hit] = strength >= rule.majorStrength && v.levelSlow > 0.18 && time - this.lastMajor[key] > rule.majorCooldown
        if (v[rule.hit]) this.lastMajor[key] = time
        this.events.push([time, strength])
        if (key === 'bass') kickOnset = true
        if (key === 'mid') snareOnset = true
        if (key === 'high') hatOnset = true
      } else v[rule.impulse] *= Math.exp(-dt * rule.decay)
    }

    v.level += (level - v.level) * ease(dt, level > v.level ? 18 : 5)
    v.levelSlow += (v.level - v.levelSlow) * ease(dt, 0.7)
    v.dynamics = clamp(v.level - v.levelSlow, -1, 1)
    while (this.events.length && time - this.events[0][0] > 4) this.events.shift()
    // Activity counts hits weighted by strength, so many faint hits do not read as a busy rhythm.
    let weighted = 0
    for (const [, strength] of this.events) weighted += strength
    v.activity += (clamp(weighted / 4 / 4) - v.activity) * ease(dt, 1.2)
    v.transient += (transient - v.transient) * ease(dt, transient > v.transient ? 25 : 6)
    v.beat = Math.max(v.kick, v.snare * 0.85)
    v.onset = kickOnset || snareOnset
    v.kickOnset = kickOnset
    v.snareOnset = snareOnset
    v.hatOnset = hatOnset
    v.major = v.kickHit || v.snareHit
    v.air = v.hat
    const hz = raw.centroid
    v.centroid += ((hz > 0 ? clamp(Math.log2(hz / 150) / Math.log2(8000 / 150)) : 0) - v.centroid) * ease(dt, 3)
    v.rms = raw.rms

    // Glow follows energy at medium-slow speed; atmosphere at slow speed.
    const drive = clamp(v.level * 0.55 + v.bass * 0.3 + v.high * 0.15)
    v.glow += (drive - v.glow) * ease(dt, drive > v.glow ? 3 : 1.2)
    v.atmosphere += (drive - v.atmosphere) * ease(dt, 0.35)

    // Musical energy state with hysteresis: a candidate must persist before the state changes,
    // and a state is held for a minimum time.
    v.energy = clamp(v.levelSlow * 0.6 + Math.max(v.bassSlow, v.midSlow) * 0.25 + v.activity * 0.15)
    // Music starting from silence is not a build: the reference follows energy for the first 3 s.
    if (v.presence < 0.5) this.presentSince = time
    if (time - this.presentSince < 3) this.energyLong = v.energy
    else this.energyLong += (v.energy - this.energyLong) * ease(dt, 0.25)
    const rising = v.energy - this.energyLong
    const s = v.stateLevel
    const candidate = v.energy < (s <= 0 ? 0.14 : 0.1) ? 'Quiet'
      : v.energy >= (s >= 4 ? 0.66 : 0.72) ? 'Peak'
      : v.energy >= (s >= 3 ? 0.46 : 0.5) ? 'Energetic'
      : rising > (s === 2 ? 0.03 : 0.06) && v.energy >= 0.18 ? 'Building'
      : 'Calm'
    if (candidate !== this.candidate) {
      this.candidate = candidate
      this.candidateSince = time
    }
    const dwell = candidate === 'Peak' || candidate === 'Quiet' ? 0.8 : 1.4
    if (candidate !== v.energyState && time - this.candidateSince >= dwell && time - this.stateSince >= 2) {
      v.energyState = candidate
      this.stateSince = time
    }
    v.stateLevel = STATES.indexOf(v.energyState)
    v.intensity += (v.stateLevel / 4 - v.intensity) * ease(dt, 0.8)

    // A musical transition: the slow balance of bands and loudness moves far from its recent past.
    const balance = [v.bassSlow, v.midSlow, v.highSlow, v.levelSlow]
    const distance = Math.hypot(...balance.map((b, i) => b - this.reference[i]))
    v.transition = v.presence > 0.6 && distance > 0.28 && time - this.lastTransition > 8
    if (v.transition) this.lastTransition = time
    const follow = v.presence > 0.6 ? 0.35 : 20
    for (let i = 0; i < 4; i++) this.reference[i] += (balance[i] - this.reference[i]) * ease(dt, follow)
    return v
  }
}
