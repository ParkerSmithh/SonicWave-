export function measure(wave, spectrum, sampleRate) {
  let sum = 0, peak = 0, mass = 0, moment = 0
  const energy = [0, 0, 0]
  const counts = [0, 0, 0]
  for (const sample of wave) {
    sum += sample * sample
    peak = Math.max(peak, Math.abs(sample))
  }
  const binWidth = sampleRate / (2 * spectrum.length)
  for (let i = 1; i < spectrum.length; i++) {
    const hz = i * binWidth
    if (hz < 20 || hz > 20000) continue
    const band = hz < 250 ? 0 : hz < 4000 ? 1 : 2
    const power = (spectrum[i] / 255) ** 3
    energy[band] += power
    counts[band]++
    mass += power
    moment += hz * power
  }
  const [bass, mid, high] = energy.map((value, i) => Math.sqrt(value / (counts[i] || 1)))
  return { rms: Math.sqrt(sum / (wave.length || 1)), peak, bass, mid, high, centroid: moment / (mass || 1) }
}

export class Envelope {
  floor = 0.025
  bands = { bass: 0.14, mid: 0.09, high: 0.065 }
  previous = 0
  previousHigh = 0
  highFlux = 0
  flux = 0
  lastOnset = -Infinity
  value = { bass: 0, mid: 0, high: 0, level: 0, centroid: 0, rms: 0, air: 0, beat: 0, onset: false }

  step(raw, time, sensitivity = 1, dt = 1 / 60) {
    const signal = raw.rms * 0.65 + raw.bass * 0.35 + raw.high * 0.12
    const rise = Math.max(0, signal - this.previous)
    const highRise = Math.max(0, raw.high - this.previousHigh)
    const airOnset = highRise > Math.max(.055, this.highFlux * 3.2) && raw.rms > .006
    const onset = time - this.lastOnset > .24 && (rise > Math.max(.017, this.flux * 2.8) || airOnset)
    this.previousHigh = raw.high
    this.highFlux += (highRise - this.highFlux) * .09
    if (onset) this.lastOnset = time
    this.previous = signal
    this.flux += (rise - this.flux) * 0.07
    this.floor += (Math.max(0.025, raw.rms) - this.floor) * (1 - Math.exp(-dt * 0.8))
    const normalized = {}
    for (const [key, reference] of Object.entries({ bass: 0.18, mid: 0.11, high: 0.08 })) {
      const input = raw[key]
      const baseline = this.bands[key]
      const timeConstant = input > baseline ? 2.4 : 0.85
      this.bands[key] += (Math.max(reference * 0.18, input) - baseline) * (1 - Math.exp(-dt * timeConstant))
      normalized[key] = input / (reference * 0.6 + this.bands[key] * 1.25)
    }
    const result = this.value
    for (const [key, input] of Object.entries({
      ...normalized,
      level: raw.rms / (0.09 + this.floor * 0.75)
    })) {
      const target = Math.min(1, input * sensitivity)
      result[key] += (target - result[key]) * (1 - Math.exp(-dt * (target > result[key] ? 22 : 5)))
    }
    result.centroid += (Math.min(1, raw.centroid / 6500) - result.centroid) * (1 - Math.exp(-dt * 4))
    result.rms = raw.rms
    result.air = Math.max(Math.min(1, highRise * 5.5), result.air * Math.exp(-dt * 8))
    result.beat = onset ? 1 : result.beat * Math.exp(-dt * 4)
    result.onset = onset
    return result
  }
}
