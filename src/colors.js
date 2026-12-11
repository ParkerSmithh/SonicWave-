import { defaults, palettes, autoSequence, guidedPalettes } from './studio-settings.js'

// Soundscapes color engine.
// Every scene reads four color roles from one shared engine per frame:
//   0 key light, 1 secondary material, 2 specular highlight, 3 atmospheric shadow.
// Palettes are stored and interpolated in OKLCH so blends stay vivid (no muddy gray midpoints)
// and lightness steps look even to the eye. Only four colors are computed per frame;
// scenes mix those cached roles rather than converting colors per particle.

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const mix = (a, b, t) => a + (b - a) * t
const turn = angle => ((angle % 360) + 360) % 360
const arc = (a, b) => ((b - a + 540) % 360) - 180
const hueMix = (a, b, t) => turn(a + arc(a, b) * t)
const smooth = t => t * t * (3 - 2 * t)
const RAD = Math.PI / 180

const toLinear = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
const toGamma = c => 255 * (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055)

export function rgbToOklch([r8, g8, b8]) {
  const r = toLinear(r8), g = toLinear(g8), b = toLinear(b8)
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b)
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b)
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b)
  const L = .2104542553 * l + .7936177850 * m - .0040720468 * s
  const A = 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s
  const B = .0259040371 * l + .7827717662 * m - .8086757660 * s
  return [L, Math.hypot(A, B), turn(Math.atan2(B, A) / RAD)]
}

function linearFromOklch(L, C, h, out) {
  const A = C * Math.cos(h * RAD), B = C * Math.sin(h * RAD)
  const l = (L + .3963377774 * A + .2158037573 * B) ** 3
  const m = (L - .1055613458 * A - .0638541728 * B) ** 3
  const s = (L - .0894841775 * A - 1.2914855480 * B) ** 3
  out[0] = 4.0767416621 * l - 3.3077115913 * m + .2309699292 * s
  out[1] = -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s
  out[2] = -.0041960863 * l - .7034186147 * m + 1.7076147010 * s
  return out
}

const scratch = [0, 0, 0]
const inGamut = c => c[0] >= -1e-4 && c[0] <= 1.0001 && c[1] >= -1e-4 && c[1] <= 1.0001 && c[2] >= -1e-4 && c[2] <= 1.0001
// Converts OKLCH to sRGB, reducing chroma (never hue or lightness) until the color fits the display gamut.
export function oklchToRgb(L, C, h, out = [0, 0, 0]) {
  L = clamp(L, 0, 1)
  if (!inGamut(linearFromOklch(L, C, h, scratch))) {
    let low = 0, high = C
    for (let i = 0; i < 9; i++) {
      const mid = (low + high) / 2
      if (inGamut(linearFromOklch(L, mid, h, scratch))) low = mid
      else high = mid
    }
    linearFromOklch(L, low, h, scratch)
  }
  for (let c = 0; c < 3; c++) out[c] = clamp(toGamma(clamp(scratch[c])), 0, 255)
  return out
}

const hex = color => [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16))
const lch = Object.fromEntries(Object.entries(palettes).map(([name, colors]) => [name, colors.map(color => rgbToOklch(hex(color)))]))
const sequence = autoSequence.map(([name, colors]) => ({ name, colors: colors.map(color => rgbToOklch(hex(color))) }))
const guidedSet = guidedPalettes.map(name => lch[name] ?? sequence.find(item => item.name === name).colors)

// Role lightness windows keep the artwork luminous against the near-black stage.
const floors = [.6, .64, .84, .3]
const ceilings = [.88, .92, .985, .62]
const DWELL = 15
const BLEND = 9
const STEP = DWELL + BLEND

// Legacy generative modes (Studio): per-scene hue offsets and guided chapter hues.
const profiles = [
  [0, 34, -18], [-12, 73, 12], [22, 101, -34], [14, 134, 24], [-24, 59, 34],
  [0, 94, 18], [-15, 116, -22], [16, 43, -35], [-33, 110, 10], [1, 49, -42]
]
const legacyLight = [.49, .53, .76, .35]
function hsl(out, angle, saturation, light) {
  const t = turn(angle) / 30
  const amplitude = saturation * Math.min(light, 1 - light)
  for (let channel = 0; channel < 3; channel++) {
    const k = ([0, 8, 4][channel] + t) % 12
    out[channel] = (light - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255
  }
}

function blendRole(out, from, to, t) {
  let [L1, C1, h1] = from
  let [L2, C2, h2] = to
  // Achromatic colors have no meaningful hue: borrow the other color's hue so the blend never swings.
  if (C1 < .03) h1 = h2
  if (C2 < .03) h2 = h1
  out[0] = mix(L1, L2, t)
  out[1] = mix(C1, C2, t)
  out[2] = hueMix(h1, h2, t)
  return out
}

export class ColorEngine {
  // Float sRGB (colors) and rounded output, both [role][channel].
  colors = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
  output = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
  target = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
  current = null
  goal = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
  clock = 0
  phase = 0
  energy = 0
  bass = 0
  mid = 0
  high = 0
  centroid = 0
  pulse = 0
  wave = 0
  blend = 0
  shimmer = 0
  base = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
  name = sequence[0].name
  lastDt = 1 / 60
  monoName = ''
  mono = [0, 0, 0]

  constructor(clock = 0) {
    this.clock = clock
  }

  // Seconds of auto-cycle time; exposed so the UI and tests can reason about where Auto is.
  autoPosition(role = 0) {
    return this.clock / STEP - role * .075
  }

  autoRole(role, out) {
    const position = this.autoPosition(role)
    const index = Math.floor(position)
    const local = (position - index) * STEP
    const n = sequence.length
    const from = sequence[((index % n) + n) % n]
    const to = sequence[(((index + 1) % n) + n) % n]
    const t = smooth(clamp((local - DWELL) / BLEND))
    if (role === 0) this.name = t < .5 ? from.name : to.name
    return blendRole(out, from.colors[role], to.colors[role], t)
  }

  spectrumRole(role, out) {
    const base = this.clock * 4
    const offsets = [0, 52, 165, -38]
    const tones = [[.74, .17], [.79, .15], [.93, .07], [.46, .16]]
    out[0] = tones[role][0]
    out[1] = tones[role][1]
    out[2] = turn(base + offsets[role] + Math.sin(this.clock * .05 + role) * 10)
    return out
  }

  fixedRole(colors, role, out, variety) {
    // Fixed palettes breathe inside their own colors: key and secondary slowly trade places
    // and hues wander a few degrees, but nothing outside the palette is introduced.
    const breathe = (.5 - .5 * Math.cos(this.clock * .16)) * .32 * variety
    const partner = role === 0 ? 1 : role === 1 ? 0 : role
    blendRole(out, colors[role], colors[partner], breathe)
    out[2] = turn(out[2] + Math.sin(this.clock * .11 + role * 1.7) * 5 * variety)
    return out
  }

  update(signal, settings, scene, chapter, dt) {
    this.lastDt = dt
    const guided = chapter !== undefined
    const mode = guided ? 'Palette' : settings.colorMode === 'Custom Palette' ? 'Palette' : settings.colorMode
    const calm = settings.reducedFlashing || settings.reduced
    const speed = settings.colorSpeed ?? 1
    const response = 1 - Math.exp(-dt * (calm ? .95 : 1.9) * speed)
    // Musical energy (slow) sets saturation; the fast level is only a fallback for older callers.
    this.energy = mix(this.energy, signal.energy ?? signal.level, response)
    this.bass = mix(this.bass, signal.bass, response)
    this.mid = mix(this.mid, signal.mid, response)
    this.high = mix(this.high, signal.high, response)
    this.centroid = mix(this.centroid, signal.centroid, response)
    // Time always advances, so colors keep evolving in silence; music only quickens it.
    // The energy state decides how quickly Auto travels: calm music drifts, peaks move on sooner.
    this.clock += dt * speed * (calm ? .6 : 1) * (1 + (signal.intensity ?? this.energy) * .8)
    // A big change in the music nudges Auto toward its next palette; the output still eases over a second.
    if (signal.transition && !calm) this.clock += STEP * 0.4
    this.phase = (this.phase + dt * speed * (calm ? 1.3 : 4.5)) % 360
    const accent = calm ? 0 : Math.min(.6, signal.beat * settings.beatColor)
    this.pulse = calm ? 0 : mix(this.pulse, accent, 1 - Math.exp(-dt * (accent > this.pulse ? 5 : 3)))
    // A major bass hit sends a warm color wave that fades over about half a second.
    if (signal.kickHit && !calm) this.wave = Math.min(1, this.wave + (signal.kick ?? 0.6) * settings.beatColor)
    this.wave *= Math.exp(-dt * 2.2)
    this.blend = mix(this.blend, signal.midSlow ?? this.mid, 1 - Math.exp(-dt * 1.5))
    this.shimmer = mix(this.shimmer, Math.max(signal.highSlow ?? 0, (signal.hat ?? 0) * .8), 1 - Math.exp(-dt * 6))

    const legacy = mode === 'Audio Reactive' || mode === 'Smooth Spectrum' || mode === 'Mood Adaptive'
    if (legacy) this.legacy(mode, settings, scene)
    else this.palette(mode, settings, guided ? guidedSet[chapter] : null)
    return this.output
  }

  palette(mode, settings, guide) {
    const { bass, mid, high, energy, pulse } = this
    const variety = settings.colorVariety ?? 1
    const choice = settings.palette ?? defaults.palette
    const monochrome = mode === 'Monochrome'
    const auto = !monochrome && !guide && (choice === 'Auto' || !lch[choice])
    const spectrum = !monochrome && !guide && choice === 'Spectrum'
    const living = auto || spectrum || Boolean(guide)
    if (monochrome && settings.monoColor !== this.monoName) {
      this.monoName = settings.monoColor
      this.mono = rgbToOklch(hex(this.monoName))
    }
    const warm = clamp((bass - mid * .51 - high * .29) * 1.38)
    const air = clamp((high - mid * .33) * 1.4)
    const goal = this.goal
    for (let role = 0; role < 4; role++) {
      const out = goal[role]
      if (monochrome) {
        out[0] = [.72, .86, .97, .42][role]
        out[1] = this.mono[1] * [1, .7, .25, .9][role]
        out[2] = this.mono[2]
      } else if (spectrum) this.spectrumRole(role, out)
      else if (auto) this.autoRole(role, out)
      else this.fixedRole(guide ?? lch[choice], role, out, variety)
      if (auto || spectrum) {
        // Slow wander inside the current palette so even a long dwell keeps moving.
        out[2] = turn(out[2] + Math.sin(this.clock * .13 + role * 2.1) * 9 * variety)
      }
    }
    // Audio color, second pass, so roles can lean toward one another.
    const base = this.base
    for (let role = 0; role < 4; role++) for (let c = 0; c < 3; c++) base[role][c] = goal[role][c]
    const wave = this.wave * variety
    // A fixed palette's warm accent comes from its own warmest color.
    let warmest = 0
    if (!living && !monochrome) {
      let best = 999
      for (let role = 0; role < 3; role++) {
        const gap = Math.abs(((base[role][2] - 25 + 540) % 360) - 180)
        if (gap < best) { best = gap; warmest = role }
      }
    }
    for (let role = 0; role < 4; role++) {
      const out = goal[role]
      if (!monochrome) {
        // Mids blend the key light toward the secondary color, shifting the main gradients.
        if (role === 0) blendRole(out, out, base[1], this.blend * .3 * variety)
        // Bass color wave: living palettes swing toward magenta-red; fixed palettes lean on their warmest color.
        if (wave > .01 && (role === 0 || role === 3)) {
          if (living) out[2] = hueMix(out[2], 350, wave * .4)
          else if (role === 0 && warmest !== 0) blendRole(out, out, base[warmest], wave * .45)
          out[1] *= 1 + wave * .2
          out[0] += wave * .04
        }
        // Treble shimmers the highlight.
        if (role === 2) out[0] += this.shimmer * .05
      }

      // Audio shaping. Living palettes may bend hue; fixed palettes only change light and chroma.
      if (living && role !== 2) out[2] = hueMix(out[2], 48, warm * .32 * variety)
      if (living && role === 2) out[2] = hueMix(out[2], this.centroid > .57 ? 95 : 215, air * .3 * variety)
      if (living && role === 1) out[2] = turn(out[2] + pulse * 16 * variety)
      out[1] *= (living ? .84 : .9) + energy * (living ? .32 : .2) + (role === 1 ? pulse * .25 : 0)
      out[0] += energy * .03 + (role === 2 ? air * .05 : 0) + (role === 1 ? pulse * .07 : pulse * .02)
      if (role === 3) out[0] -= energy * .06

      if (!monochrome && role < 2 && out[1] < .09) out[1] = .09
      out[0] = clamp(clamp(out[0], floors[role], ceilings[role]) * settings.colorBrightness, .15, .99)
      out[1] = Math.max(0, out[1] * settings.colorSaturation)
    }
    this.ease(settings)
  }

  ease(settings) {
    const goal = this.goal
    if (!this.current) this.current = goal.map(role => [...role])
    const calm = settings.reducedFlashing || settings.reduced
    // Palette changes glide over roughly a second instead of cutting.
    const k = 1 - Math.exp(-this.lastDt * (calm ? 1.6 : 2.8) * Math.max(.5, settings.colorSpeed ?? 1))
    for (let role = 0; role < 4; role++) {
      const now = this.current[role]
      const want = goal[role]
      if (now[1] < .03) now[2] = want[2]
      now[0] = mix(now[0], want[0], k)
      now[1] = mix(now[1], want[1], k)
      now[2] = hueMix(now[2], want[2], k)
      oklchToRgb(now[0], now[1], now[2], this.colors[role])
      for (let c = 0; c < 3; c++) {
        this.target[role][c] = this.colors[role][c]
        this.output[role][c] = Math.round(this.colors[role][c])
      }
    }
  }

  legacy(mode, settings, scene) {
    const { bass, mid, high, energy, centroid, pulse } = this
    const total = bass + mid + high
    const warm = clamp((bass - mid * .51 - high * .29) * 1.38)
    const air = clamp((high - mid * .33) * 1.4)
    // Idle drift: in silence these modes slowly wander around the wheel instead of freezing on blue.
    const drift = this.clock * 2.2 * (1 - clamp(energy * 1.4) * .7)
    const coolHue = mix(237, 173, centroid * .78 + mid * .16) + drift
    const warmHue = 350 + (bass + centroid) * 23 + drift * .5
    const livingHue = hueMix(coolHue, warmHue, warm)
    const [offset, spread, highlight] = profiles[scene] ?? profiles[0]
    const variety = settings.colorVariety
    const sweep = Math.sin(this.phase * RAD) * (5 + energy * 16) * variety
    const base = mode === 'Smooth Spectrum' ? 225 + this.phase
      : mode === 'Mood Adaptive' ? hueMix(coolHue + energy * 35, 358 + energy * 50, clamp(warm * 1.22 + energy * .19))
      : livingHue
    const quiet = clamp(total * 1.6 + energy)
    const secondary = mode === 'Mood Adaptive' ? 166 + (spread - 90) * .32 : spread
    const paint = this.target
    for (let role = 0; role < 4; role++) {
      let angle = base + offset * variety * quiet + sweep
      if (role === 1) angle += secondary * variety - mid * 26
      if (role === 2) angle = hueMix(angle + highlight * variety, centroid > .57 ? 54 : 182, air * .82)
      if (role === 3) angle += 29 * variety + mid * 25
      angle += pulse * (role === 1 ? -24 : 31) * variety
      const saturation = clamp((.5 + quiet * .18 + energy * .25 + pulse * .21) * settings.colorSaturation * (role === 2 ? .69 : 1), 0, .94)
      const brightness = clamp((legacyLight[role] + .04 + energy * .075 + air * (role === 2 ? .075 : .016) + pulse * .036) * settings.colorBrightness, .13, .9)
      hsl(paint[role], angle, saturation, brightness)
      this.goal[role] = rgbToOklch(paint[role])
    }
    this.ease(settings)
  }
}

// CSS-ready swatch colors for the palette selector.
export function swatch(name) {
  if (name === 'Auto') return autoSequence.slice(0, 6).map(([, colors]) => colors[0])
  return palettes[name] ?? []
}
