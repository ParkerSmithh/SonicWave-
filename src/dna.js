// Sound DNA: analyse a whole track and draw a deterministic visual fingerprint.
// analyze() measures real audio frame by frame (FFT), summarize() turns the frames into segments,
// onsets and whole-track features, and renderDNA() draws one of three styles from those features.
// Everything runs locally; nothing is uploaded.

export const DNA_STYLES = ['Radial Signature', 'Frequency Constellation', 'Sonic Landscape']
export const DETAIL = { Low: 0.55, Medium: 1, High: 1.6 }
const TAU = Math.PI * 2

// ---------------------------------------------------------------- FFT (radix-2, in place)
export function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = -TAU / size
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const angle = step * k, wr = Math.cos(angle), wi = Math.sin(angle)
        const a = start + k, b = a + half
        const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr
        re[b] = re[a] - tr; im[b] = im[a] - ti
        re[a] += tr; im[a] += ti
      }
    }
  }
}

const BAND_EDGES = [30, 250, 3000, 16000]
const PROFILE_BANDS = 24
const yieldToBrowser = () => new Promise(resolve => setTimeout(resolve, 0))

// channels: Float32Array[] of PCM. Returns per-frame features. Yields to keep the page responsive.
export async function analyze(channels, sampleRate, { onProgress, signal, frameSize = 2048 } = {}) {
  const length = channels[0].length
  const frames = Math.max(1, Math.floor(length / frameSize))
  const out = {
    sampleRate, frameSize, frames, duration: length / sampleRate,
    rms: new Float32Array(frames), bass: new Float32Array(frames), mid: new Float32Array(frames), high: new Float32Array(frames),
    centroid: new Float32Array(frames), flux: new Float32Array(frames), profile: new Float32Array(frames * PROFILE_BANDS)
  }
  const re = new Float32Array(frameSize), im = new Float32Array(frameSize)
  const window = Float32Array.from({ length: frameSize }, (_, i) => 0.5 - 0.5 * Math.cos(TAU * i / (frameSize - 1)))
  const previous = new Float32Array(frameSize / 2).fill(-120)
  const binHz = sampleRate / frameSize
  const profileEdges = Array.from({ length: PROFILE_BANDS + 1 }, (_, i) => 40 * (16000 / 40) ** (i / PROFILE_BANDS))
  for (let f = 0; f < frames; f++) {
    if (f % 256 === 0) {
      if (signal?.aborted) throw new DOMException('Analysis cancelled.', 'AbortError')
      onProgress?.(f / frames)
      await yieldToBrowser()
    }
    let sum = 0
    const offset = f * frameSize
    for (let i = 0; i < frameSize; i++) {
      let v = 0
      for (const channel of channels) v += channel[offset + i]
      v /= channels.length
      sum += v * v
      re[i] = v * window[i]
      im[i] = 0
    }
    fft(re, im)
    let bass = 0, mid = 0, high = 0, mass = 0, moment = 0, flux = 0, band = 0
    for (let k = 1; k < frameSize / 2; k++) {
      const hz = k * binHz
      const power = (re[k] * re[k] + im[k] * im[k]) / frameSize
      if (hz >= BAND_EDGES[0] && hz < BAND_EDGES[1]) bass += power
      else if (hz < BAND_EDGES[2]) mid += power
      else if (hz < BAND_EDGES[3]) high += power
      if (hz >= 30 && hz <= 16000) { mass += power; moment += power * hz }
      const db = 10 * Math.log10(power + 1e-12)
      if (db > previous[k] && db > -90) flux += db - previous[k]
      previous[k] = db
      while (band < PROFILE_BANDS - 1 && hz >= profileEdges[band + 1]) band++
      if (hz >= profileEdges[0] && hz < profileEdges[PROFILE_BANDS]) out.profile[f * PROFILE_BANDS + band] += power
    }
    out.rms[f] = 20 * Math.log10(Math.sqrt(sum / frameSize) + 1e-9)
    out.bass[f] = 10 * Math.log10(bass + 1e-12)
    out.mid[f] = 10 * Math.log10(mid + 1e-12)
    out.high[f] = 10 * Math.log10(high + 1e-12)
    out.centroid[f] = mass > 1e-12 ? moment / mass : 0
    out.flux[f] = flux / (frameSize / 2)
    for (let b = 0; b < PROFILE_BANDS; b++) out.profile[f * PROFILE_BANDS + b] = 10 * Math.log10(out.profile[f * PROFILE_BANDS + b] + 1e-12)
  }
  onProgress?.(1)
  return out
}

const quantile = (values, q) => {
  const sorted = Array.from(values).sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))]
}
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))

// Whole-track features: segments over time, onsets, and summary measurements.
export function summarize(a, segmentCount = 240) {
  const frameTime = a.frameSize / a.sampleRate
  const S = Math.max(8, Math.min(segmentCount, a.frames))
  const audible = Array.from(a.rms).filter(v => v > -70)
  const loudness = audible.length ? audible.reduce((s, v) => s + v, 0) / audible.length : -120
  const dynamicRange = audible.length ? quantile(audible, 0.95) - quantile(audible, 0.1) : 0
  // Onsets: flux peaks over an adaptive (1 s) mean + deviation threshold, at least 100 ms apart.
  const onsets = []
  const win = Math.max(4, Math.round(1 / frameTime))
  let last = -Infinity
  for (let f = 1; f < a.frames - 1; f++) {
    let m = 0, v = 0, n = 0
    for (let k = Math.max(0, f - win); k < f; k++) { m += a.flux[k]; n++ }
    m /= n || 1
    for (let k = Math.max(0, f - win); k < f; k++) v += (a.flux[k] - m) ** 2
    const sd = Math.sqrt(v / (n || 1))
    const x = a.flux[f]
    if (x > m + 1.2 * sd + 0.3 && x >= a.flux[f - 1] && x >= a.flux[f + 1] && a.rms[f] > -60 && (f - last) * frameTime > 0.1) {
      last = f
      const bands = [a.bass[f], a.mid[f], a.high[f]]
      const band = bands.indexOf(Math.max(...bands))
      onsets.push({ t: f * frameTime / a.duration, strength: clamp((x - m) / (4 * sd + 1)), band, centroid: a.centroid[f] })
    }
  }
  // Rhythm: autocorrelation of the flux envelope between 60 and 180 BPM.
  const lagMin = Math.round(60 / 180 / frameTime), lagMax = Math.round(60 / 60 / frameTime)
  const env = Array.from(a.flux, (v, i) => a.rms[i] > -60 ? v : 0)
  const meanEnv = env.reduce((s, v) => s + v, 0) / env.length
  let zero = 0
  for (const v of env) zero += (v - meanEnv) ** 2
  let bestLag = 0, best = 0
  for (let lag = lagMin; lag <= Math.min(lagMax, env.length / 2); lag++) {
    let c = 0
    for (let i = 0; i + lag < env.length; i++) c += (env[i] - meanEnv) * (env[i + lag] - meanEnv)
    c /= zero || 1
    if (c > best) { best = c; bestLag = lag }
  }
  const tempo = bestLag ? 60 / (bestLag * frameTime) : 0
  const regularity = clamp(best * 2)
  // Segments.
  const segments = []
  const lin = db => 10 ** (db / 10)
  let shares = [0, 0, 0]
  for (let s = 0; s < S; s++) {
    const from = Math.floor(s * a.frames / S), to = Math.max(from + 1, Math.floor((s + 1) * a.frames / S))
    let rms = 0, bass = 0, mid = 0, high = 0, centroid = 0, flux = 0, cw = 0
    const profile = new Array(PROFILE_BANDS).fill(0)
    for (let f = from; f < to; f++) {
      rms += a.rms[f]; flux += a.flux[f]
      bass += lin(a.bass[f]); mid += lin(a.mid[f]); high += lin(a.high[f])
      if (a.centroid[f] > 0) { centroid += a.centroid[f]; cw++ }
      for (let b = 0; b < PROFILE_BANDS; b++) profile[b] += a.profile[f * PROFILE_BANDS + b]
    }
    const n = to - from
    const total = bass + mid + high + 1e-12
    shares = [shares[0] + bass, shares[1] + mid, shares[2] + high]
    segments.push({
      loud: clamp((rms / n + 60) / 55),
      bass: bass / total, mid: mid / total, high: high / total,
      energy: clamp((10 * Math.log10(total / n) + 70) / 60),
      centroid: cw ? centroid / cw : 0,
      flux: flux / n,
      profile: profile.map(v => clamp((v / n + 90) / 70))
    })
  }
  const shareTotal = shares[0] + shares[1] + shares[2] + 1e-12
  const energies = segments.map(s => s.energy)
  const median = quantile(energies, 0.5)
  const energetic = segments.filter(s => s.energy > median + 0.08 && s.loud > 0.3).length / S
  const fluxMax = Math.max(...segments.map(s => s.flux)) || 1
  for (const s of segments) s.flux = clamp(s.flux / fluxMax)
  const summary = {
    duration: a.duration,
    loudness, dynamicRange,
    bassShare: shares[0] / shareTotal, midShare: shares[1] / shareTotal, highShare: shares[2] / shareTotal,
    centroid: quantile(Array.from(a.centroid).filter(c => c > 0), 0.5) || 0,
    onsetRate: onsets.length / a.duration,
    tempo, regularity, energetic
  }
  summary.seed = hash([summary.loudness, summary.dynamicRange, summary.bassShare, summary.centroid, summary.onsetRate, summary.duration].map(v => Math.round(v * 100)).join(','))
  return { summary, segments, onsets: onsets.slice(0, 900) }
}

export function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
export function seeded(seed) {
  let s = seed >>> 0 || 1
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}

// ---------------------------------------------------------------- drawing
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`
const mixColor = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))

// dna: { summary, segments, onsets }. colors: four hex colors. Returns nothing; draws into ctx at size.
export function renderDNA(ctx, size, dna, style, { colors, detail = 'Medium', seed = 0 } = {}) {
  const palette = colors.map(rgb)
  const rng = seeded(dna.summary.seed ^ hash(style) ^ seed)
  const k = DETAIL[detail] ?? 1
  ctx.save()
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, size, size)
  ctx.lineCap = 'round'
  ctx.globalCompositeOperation = 'lighter'
  if (style === 'Frequency Constellation') constellationStyle(ctx, size, dna, palette, rng, k)
  else if (style === 'Sonic Landscape') landscapeStyle(ctx, size, dna, palette, rng, k)
  else radialStyle(ctx, size, dna, palette, rng, k)
  ctx.restore()
}

function radialStyle(ctx, size, dna, palette, rng, k) {
  const { segments, onsets, summary } = dna
  const c = size / 2, R = size * 0.46
  const S = segments.length
  const angle = t => -Math.PI / 2 + t * TAU
  // Atmosphere: a glow whose size follows how energetic the track is.
  const glow = ctx.createRadialGradient(c, c, 0, c, c, R * (0.6 + summary.energetic * 0.6))
  glow.addColorStop(0, rgba(palette[3], 0.35)); glow.addColorStop(1, rgba(palette[3], 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, size, size)
  // Symmetry from rhythm: regular rhythms leave rotated echoes of the bass ring.
  const echoes = 1 + Math.round(summary.regularity * 5)
  // Three rings of radial strokes: bass inside, mids in the middle, treble outside.
  const rings = [[0.24, 'bass', palette[0]], [0.47, 'mid', palette[1]], [0.68, 'high', palette[2]]]
  for (const [base, band, color] of rings) {
    for (let e = 0; e < (band === 'bass' ? echoes : 1); e++) {
      ctx.beginPath()
      for (let i = 0; i < S; i++) {
        const s = segments[i]
        const th = angle(i / S) + e * TAU / echoes
        const len = R * (0.04 + s[band] * 0.28 * (0.4 + s.loud))
        const r0 = R * base
        ctx.moveTo(c + Math.cos(th) * r0, c + Math.sin(th) * r0)
        ctx.lineTo(c + Math.cos(th) * (r0 + len), c + Math.sin(th) * (r0 + len))
      }
      ctx.lineWidth = Math.max(1, size / S * (band === 'bass' ? 2.2 : 1.4))
      ctx.strokeStyle = rgba(color, e ? 0.12 : 0.55)
      ctx.stroke()
    }
  }
  // Onset spikes with branches; stronger hits branch more.
  for (const o of onsets) {
    const th = angle(o.t)
    const r0 = R * 0.84, len = R * (0.03 + o.strength * 0.14)
    const color = palette[o.band]
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(th) * r0, c + Math.sin(th) * r0)
    const x2 = c + Math.cos(th) * (r0 + len), y2 = c + Math.sin(th) * (r0 + len)
    ctx.lineTo(x2, y2)
    if (o.strength > 0.5) {
      const spread = 0.12 + (o.centroid / 8000) * 0.25
      for (const side of [-1, 1]) {
        ctx.moveTo(x2, y2)
        ctx.lineTo(x2 + Math.cos(th + side * spread) * len * 0.6, y2 + Math.sin(th + side * spread) * len * 0.6)
      }
    }
    ctx.lineWidth = 1 + o.strength * 1.5
    ctx.strokeStyle = rgba(color, 0.35 + o.strength * 0.5)
    ctx.stroke()
  }
  // Treble dust: particles in the outer band, as many as the treble energy allows.
  ctx.beginPath()
  for (let i = 0; i < S; i++) {
    const s = segments[i]
    const n = Math.round(s.high * 18 * k * (0.3 + s.loud))
    for (let j = 0; j < n; j++) {
      const th = angle((i + rng()) / S)
      const r = R * (0.72 + rng() * 0.12)
      const d = 0.6 + rng() * 1.6
      ctx.rect(c + Math.cos(th) * r, c + Math.sin(th) * r, d, d)
    }
  }
  ctx.fillStyle = rgba(palette[2], 0.65)
  ctx.fill()
  // A continuous loudness contour and a core sized by dynamic range.
  ctx.beginPath()
  for (let i = 0; i <= S; i++) {
    const s = segments[i % S]
    const th = angle(i / S), r = R * (0.12 + s.loud * 0.08)
    i ? ctx.lineTo(c + Math.cos(th) * r, c + Math.sin(th) * r) : ctx.moveTo(c + Math.cos(th) * r, c + Math.sin(th) * r)
  }
  ctx.lineWidth = 1.5
  ctx.strokeStyle = rgba(palette[1], 0.7)
  ctx.stroke()
  const tempoRings = Math.min(8, Math.round(summary.tempo / 30))
  for (let i = 1; i <= tempoRings; i++) {
    ctx.beginPath()
    ctx.arc(c, c, R * 0.02 * i * (1 + summary.dynamicRange / 40), 0, TAU)
    ctx.lineWidth = 0.8
    ctx.strokeStyle = rgba(palette[2], 0.3)
    ctx.stroke()
  }
}

function constellationStyle(ctx, size, dna, palette, rng, k) {
  const { segments, onsets, summary } = dna
  const c = size / 2, R = size * 0.45
  const turns = 1.4 + summary.regularity
  // Nodes: the strongest musical events, placed on a time spiral and pulled by their brightness.
  const ranked = onsets.map((o, i) => [o, i]).sort((a, b) => b[0].strength - a[0].strength).slice(0, Math.round(220 * k)).sort((a, b) => a[1] - b[1]).map(([o]) => o)
  const nodes = ranked.map(o => {
    const th = o.t * TAU * turns + (Math.min(o.centroid, 8000) / 8000 - 0.5) * 0.9
    const r = R * (0.12 + 0.8 * o.t) * (0.92 + o.band * 0.06)
    return { x: c + Math.cos(th) * r, y: c + Math.sin(th) * r, o }
  })
  // Nebulae where the track is most energetic.
  segments.forEach((s, i) => {
    if (s.energy < 0.6 || i % 4) return
    const t = i / segments.length
    const th = t * TAU * turns, r = R * (0.12 + 0.8 * t)
    const x = c + Math.cos(th) * r, y = c + Math.sin(th) * r
    const g = ctx.createRadialGradient(x, y, 0, x, y, R * 0.18 * s.energy)
    g.addColorStop(0, rgba(palette[3], 0.12 * s.energy)); g.addColorStop(1, rgba(palette[3], 0))
    ctx.fillStyle = g
    ctx.fillRect(x - R * 0.2, y - R * 0.2, R * 0.4, R * 0.4)
  })
  // The song's thread through time.
  ctx.beginPath()
  nodes.forEach((n, i) => i ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y))
  ctx.lineWidth = 0.8
  ctx.strokeStyle = rgba(palette[1], 0.18)
  ctx.stroke()
  // Links between events that sound alike (same band, similar brightness) and fall close in time.
  ctx.beginPath()
  for (let i = 0; i < nodes.length; i++) {
    let links = 0
    for (let j = i - 1; j >= Math.max(0, i - 24) && links < 2; j--) {
      const a = nodes[i].o, b = nodes[j].o
      const similar = a.band === b.band && Math.abs(a.centroid - b.centroid) < 600
      if (!similar) continue
      ctx.moveTo(nodes[i].x, nodes[i].y)
      ctx.lineTo(nodes[j].x, nodes[j].y)
      links++
    }
  }
  ctx.lineWidth = 1
  ctx.strokeStyle = rgba(palette[0], 0.3)
  ctx.stroke()
  // Nodes and treble branches.
  for (const n of nodes) {
    const radius = 1.5 + n.o.strength * 7
    const color = palette[n.o.band]
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, radius * 3)
    g.addColorStop(0, rgba(color, 0.9)); g.addColorStop(0.3, rgba(color, 0.35)); g.addColorStop(1, rgba(color, 0))
    ctx.fillStyle = g
    ctx.fillRect(n.x - radius * 3, n.y - radius * 3, radius * 6, radius * 6)
    if (n.o.band === 2) {
      ctx.beginPath()
      const arms = 2 + Math.round(rng() * 3)
      for (let a = 0; a < arms; a++) {
        const th = rng() * TAU, l = radius * (2 + rng() * 3)
        ctx.moveTo(n.x, n.y)
        ctx.lineTo(n.x + Math.cos(th) * l, n.y + Math.sin(th) * l)
      }
      ctx.lineWidth = 0.7
      ctx.strokeStyle = rgba(palette[2], 0.5)
      ctx.stroke()
    }
  }
}

function landscapeStyle(ctx, size, dna, palette, rng, k) {
  const { segments, onsets, summary } = dna
  const rows = Math.min(segments.length, Math.round(64 * k))
  const margin = size * 0.08
  const width = size - margin * 2
  const top = size * 0.16, bottom = size * 0.9
  const amplitude = size * (0.05 + summary.dynamicRange / 600)
  const sky = ctx.createLinearGradient(0, 0, 0, size)
  sky.addColorStop(0, rgba(palette[3], 0.25)); sky.addColorStop(0.6, rgba(palette[3], 0)); sky.addColorStop(1, rgba(palette[1], 0.08))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, size, size)
  const cols = 96
  const ridge = []
  for (let r = 0; r < rows; r++) {
    // Back rows (top) are the start of the track; the front row (bottom) is the end.
    const from = Math.floor(r * segments.length / rows), to = Math.max(from + 1, Math.floor((r + 1) * segments.length / rows))
    const profile = new Array(24).fill(0)
    let loud = 0, centroid = 0
    for (let s = from; s < to; s++) {
      segments[s].profile.forEach((v, b) => { profile[b] += v / (to - from) })
      loud += segments[s].loud / (to - from)
      centroid += segments[s].centroid / (to - from)
    }
    const depth = r / Math.max(1, rows - 1)
    const y0 = top + (bottom - top) * depth
    const squeeze = 0.62 + depth * 0.38
    const pts = []
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      const p = u * 23, b = Math.floor(p), f = p - b
      const v = profile[b] * (1 - f) + profile[Math.min(23, b + 1)] * f
      const envelope = Math.sin(Math.PI * u) ** 1.5
      const x = size / 2 + (u - 0.5) * width * squeeze
      pts.push([x, y0 - v * amplitude * (0.5 + loud) * envelope * (1 + depth * 0.6)])
    }
    ridge.push({ pts, depth, loud, centroid, y0 })
  }
  for (const row of ridge) {
    ctx.globalCompositeOperation = 'source-over'
    ctx.beginPath()
    row.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
    ctx.lineTo(row.pts.at(-1)[0], row.y0 + size * 0.02)
    ctx.lineTo(row.pts[0][0], row.y0 + size * 0.02)
    ctx.closePath()
    ctx.fillStyle = '#000'
    ctx.fill()
    ctx.globalCompositeOperation = 'lighter'
    ctx.beginPath()
    row.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
    const tint = Math.min(1, row.centroid / 5000)
    ctx.strokeStyle = rgba(mixColor(palette[0], palette[1], tint), 0.25 + row.loud * 0.6)
    ctx.lineWidth = 0.8 + row.depth * 1.2
    ctx.stroke()
  }
  // Onsets become small lights on the ridge of their moment in time.
  ctx.beginPath()
  for (const o of onsets) {
    if (o.strength < 0.3) continue
    const row = ridge[Math.min(ridge.length - 1, Math.floor(o.t * ridge.length))]
    const p = row.pts[Math.floor(rng() * row.pts.length)]
    const d = 1.2 + o.strength * 3
    ctx.rect(p[0] - d / 2, p[1] - d / 2, d, d)
  }
  ctx.fillStyle = rgba(palette[2], 0.8)
  ctx.fill()
}

// Feature table for comparison. Reported as measurements, not genre or mood.
export function describe(summary) {
  const pct = v => Math.round(v * 100) + '%'
  const time = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0')
  return [
    ['Duration', time(summary.duration)],
    ['Average loudness', summary.loudness.toFixed(1) + ' dBFS'],
    ['Bass / mid / treble', `${pct(summary.bassShare)} / ${pct(summary.midShare)} / ${pct(summary.highShare)}`],
    ['Dynamic range', summary.dynamicRange.toFixed(1) + ' dB'],
    ['Onsets per second', summary.onsetRate.toFixed(2)],
    ['Pulse estimate', summary.regularity > 0.15 ? Math.round(summary.tempo) + ' BPM' : 'No steady pulse'],
    ['Median brightness', Math.round(summary.centroid) + ' Hz'],
    ['Energetic sections', pct(summary.energetic)]
  ]
}
