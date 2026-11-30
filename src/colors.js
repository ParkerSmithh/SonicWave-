import { defaults, palettes } from './studio-settings.js'

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const mix = (a, b, t) => a + (b - a) * t
const hue = (a, b, t) => a + (((b - a + 540) % 360 + 360) % 360 - 180) * t
const channels = color => [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16))
const fixed = Object.fromEntries(Object.entries(palettes).map(([name, colors]) => [name, colors.map(channels)]))

// Key light, secondary material, specular highlight, and atmospheric shadow.
const profiles = [
  [0, 34, -18], [-12, 73, 12], [22, 101, -34], [14, 134, 24], [-24, 59, 34],
  [0, 94, 18], [-15, 116, -22], [16, 43, -35], [-33, 110, 10], [1, 49, -42]
]
const chapters = [
  [226, 267, 201, 245], [12, 323, 47, 348], [166, 197, 71, 272],
  [319, 165, 45, 230], [224, 266, 217, 245]
]
const lightness = [.49, .53, .76, .35]

function hsl(out, angle, saturation, light) {
  const turn = ((angle % 360) + 360) % 360 / 30
  const amplitude = saturation * Math.min(light, 1 - light)
  for (let channel = 0; channel < 3; channel++) {
    const offset = channel === 0 ? 0 : channel === 1 ? 8 : 4
    const k = (offset + turn) % 12
    out[channel] = (light - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255
  }
}

export class ColorEngine {
  colors = fixed[defaults.palette].map(color => [...color])
  output = fixed[defaults.palette].map(color => [...color])
  target = fixed[defaults.palette].map(color => [...color])
  phase = 0
  energy = 0
  bass = 0
  mid = 0
  high = 0
  centroid = 0
  pulse = 0
  monoName = ''
  mono = [255, 255, 255]

  update(signal, settings, scene, chapter, dt) {
    const mode = chapter === undefined ? settings.colorMode : 'Audio Reactive'
    const calm = settings.reducedFlashing || settings.reduced
    const response = 1 - Math.exp(-dt * (calm ? .95 : 1.9) * settings.colorSpeed)
    this.energy = mix(this.energy, signal.level, response)
    this.bass = mix(this.bass, signal.bass, response)
    this.mid = mix(this.mid, signal.mid, response)
    this.high = mix(this.high, signal.high, response)
    this.centroid = mix(this.centroid, signal.centroid, response)
    this.phase = (this.phase + dt * settings.colorSpeed * (calm ? 1.3 : 4.5)) % 360
    const accent = calm ? 0 : Math.min(.6, signal.beat * settings.beatColor)
    this.pulse = calm ? 0 : mix(this.pulse, accent, 1 - Math.exp(-dt * (accent > this.pulse ? 5 : 3)))

    const { bass, mid, high, energy, centroid, pulse } = this
    const total = bass + mid + high
    const warm = clamp((bass - mid * .51 - high * .29) * 1.38)
    const air = clamp((high - mid * .33) * 1.4)
    const coolHue = mix(237, 173, centroid * .78 + mid * .16)
    const warmHue = 350 + (bass + centroid) * 23
    const livingHue = hue(coolHue, warmHue, warm)
    const [offset, spread, highlight] = profiles[scene] ?? profiles[0]
    const variety = settings.colorVariety
    const sweep = Math.sin(this.phase * Math.PI / 180) * (5 + energy * 16) * variety
    const guide = chapters[chapter]
    const paint = this.target

    if (mode === 'Custom Palette' || mode === 'Monochrome') {
      if (settings.monoColor !== this.monoName) {
        this.monoName = settings.monoColor
        this.mono = channels(this.monoName)
      }
      const selected = fixed[settings.palette] ?? fixed[defaults.palette]
      for (let role = 0; role < 4; role++) {
        const source = mode === 'Monochrome' ? this.mono : selected[role]
        const gray = (source[0] * .2126 + source[1] * .7152 + source[2] * .0722)
        const tone = mode === 'Monochrome' ? [.73, .89, 1, .48][role] : 1
        for (let c = 0; c < 3; c++) {
          paint[role][c] = clamp(mix(gray, source[c], settings.colorSaturation) * tone * settings.colorBrightness, 0, 255)
        }
      }
    } else {
      const base = mode === 'Smooth Spectrum' ? 225 + this.phase
        : mode === 'Mood Adaptive' ? hue(coolHue + energy * 35, 358 + energy * 50, clamp(warm * 1.22 + energy * .19))
        : livingHue
      const quiet = clamp(total * 1.6 + energy)
      const secondary = mode === 'Mood Adaptive' ? 166 + (spread - 90) * .32 : spread
      for (let role = 0; role < 4; role++) {
        let angle = base + offset * variety * quiet + sweep
        if (role === 1) angle += secondary * variety - mid * 26
        if (role === 2) angle = hue(angle + highlight * variety, centroid > .57 ? 54 : 182, air * .82)
        if (role === 3) angle += 29 * variety + mid * 25
        if (guide) angle = hue(guide[role] + sweep, angle, .15 + energy * .11)
        angle += pulse * (role === 1 ? -24 : 31) * variety
        const saturation = clamp((.38 + quiet * .22 + energy * .29 + pulse * .21) * settings.colorSaturation * (role === 2 ? .69 : 1), 0, .94)
        const brightness = clamp((lightness[role] + energy * .075 + air * (role === 2 ? .075 : .016) + pulse * .036) * settings.colorBrightness, .13, .9)
        hsl(paint[role], angle, saturation, brightness)
      }
    }

    const ease = 1 - Math.exp(-dt * (calm ? 1.3 : 3.05) * settings.colorSpeed)
    const limit = dt * (calm ? 76 : 205) * Math.max(.5, settings.colorSpeed)
    for (let role = 0; role < 4; role++) for (let c = 0; c < 3; c++) {
      const current = this.colors[role][c]
      this.colors[role][c] = current + clamp((paint[role][c] - current) * ease, -limit, limit)
      this.output[role][c] = Math.round(this.colors[role][c])
    }
    return this.output
  }
}
