export const scenes = [
  ['The Organism', 'Life'], ['Particle Universe', 'Energy'], ['Frequency Flow', 'Movement'],
  ['Geometric Chaos', 'Structure'], ['Sound Bloom', 'Growth'],
  ['Sound Painting', 'Imprint'], ['Fractal Dimension', 'Recursion'],
  ['Infinite Sound Tunnel', 'Depth'], ['Liquid Sound', 'Currents'], ['Sound Landscape', 'Terrain'],
  ['Constellation', 'Fragments']
]

// Four roles per palette: key light, secondary material, specular highlight, atmospheric shadow.
export const palettes = {
  'Neon Dreams': ['#9b5cff', '#3de9ff', '#ff8ae2', '#3a1fb8'],
  'Solar Flare': ['#ffb02e', '#ff5e2b', '#fff0c2', '#b3123a'],
  'Ocean Depths': ['#2fd6c8', '#2f7dff', '#a8f7ff', '#123c9c'],
  Aurora: ['#46f0a4', '#c6a2ff', '#e6fff4', '#1f8f7a'],
  Cyberpunk: ['#ff3d9a', '#4a5cff', '#ffb8f0', '#7b2cf0'],
  Monochrome: ['#b8bec8', '#eef1f5', '#ffffff', '#5d6470'],
  Spectrum: ['#ff6b8b', '#ffc44d', '#5ef2b0', '#5a7dff'],
  Ultraviolet: ['#7660ff', '#45edff', '#e2faff', '#e147c4'],
  Ember: ['#ff5730', '#ff9d63', '#ffe2bc', '#8f2521'],
  Opal: ['#a697ee', '#a3fff3', '#fff3ec', '#db6db1']
}

// Palettes shown on the main screen, in order. Auto and Spectrum are generative.
export const featuredPalettes = ['Auto', 'Neon Dreams', 'Solar Flare', 'Ocean Depths', 'Aurora', 'Cyberpunk', 'Monochrome', 'Spectrum']

// The Auto journey alternates warm and cool so each change is noticeable but never abrupt.
export const autoSequence = [
  ['Neon Dreams', palettes['Neon Dreams']],
  ['Sunset', ['#ff8a3d', '#ff5d8f', '#ffe3ef', '#7a4cd9']],
  ['Emerald Current', ['#2ee6a0', '#2f8bff', '#c8fff0', '#0f6f8f']],
  ['Glacier', ['#8fd8ff', '#b4a6ff', '#f4f7ff', '#4a5aa8']],
  ['Solar Flare', palettes['Solar Flare']],
  ['Ocean Depths', palettes['Ocean Depths']],
  ['Nocturne', ['#ff5fb7', '#9a5cff', '#ffd1ef', '#1f2fb0']],
  ['Aurora', palettes.Aurora]
]

// Guided Exhibition chapters: Awakening, Energy, Transformation, Creation, Resolution.
export const guidedPalettes = ['Glacier', 'Solar Flare', 'Emerald Current', 'Nocturne', 'Ocean Depths']

export const transitionStyles = ['Automatic', 'Dissolve', 'Wave', 'Morph', 'Portal']

export const colorModes = ['Palette', 'Audio Reactive', 'Smooth Spectrum', 'Mood Adaptive', 'Monochrome']

export const ranges = {
  colorSpeed: [.25, 2.5], colorSaturation: [0, 1.5], colorBrightness: [.45, 1.35], colorVariety: [0, 1.5], beatColor: [0, 1.5],
  transitionDuration: [.5, 3], transitionIntensity: [0, 1.5],
  travel: [0, 2.5], liquidFlow: [0.15, 2], echoDuration: [0.5, 6], echoIntensity: [0.1, 1],
  intensity: [0.25, 1.8], sensitivity: [0.25, 2.8], effects: [0.3, 2], bass: [0, 2], mid: [0, 2], high: [0, 2],
  density: [0.15, 1], glowStrength: [0, 1.5], complexity: [0.2, 1],
  force: [0.1, 2], symmetry: [1, 12, 1], fractalSymmetry: [2, 12, 1], rotation: [-1, 1], zoomDepth: [0.5, 2], cameraMotion: [0, 2]
}
const options = { colorMode: colorModes, transitionStyle: transitionStyles, palette: ['Auto', ...Object.keys(palettes)], quality: ['Auto', 'High', 'Low'], reactivity: ['Subtle', 'Dynamic', 'Extreme'], visualComplexity: ['Minimal', 'Balanced', 'Immersive'], sculpture: ['Neural', 'Crystal', 'Fluid'] }
export const defaults = {
  colorMode: 'Palette', colorSpeed: 1, colorSaturation: 1, colorBrightness: 1, colorVariety: 1, beatColor: .8, monoColor: '#7bedff', reducedFlashing: false,
  transitionStyle: 'Automatic', transitionDuration: 1.55, transitionIntensity: .85,
  travel: 1, freeFlight: false, liquidFlow: 1, flyover: false, echoes: false, echoDuration: 2.5, echoIntensity: 0.45,
  palette: 'Auto', reactivity: 'Dynamic', visualComplexity: 'Balanced', effects: 1, audioCamera: true, quality: 'Auto', intensity: 1, sensitivity: 1, particles: true, glow: true,
  auto: true, trails: false, bass: 1, mid: 1, high: 1, density: 1, glowStrength: 0.9, complexity: 0.75,
  interaction: true, force: 1, symmetry: 1, fractalSymmetry: 8, rotation: 0.35, zoomDepth: 1, cameraMotion: 1,
  sculpt: false, sculpture: 'Neural'
}

export const presets = {
  Ethereal: { palette: 'Opal', intensity: 0.65, cameraMotion: 0.4, rotation: 0.15, glowStrength: 1.2, sculpture: 'Fluid' },
  'Neon Pulse': { palette: 'Neon Dreams', bass: 1.55, high: 1.35, symmetry: 6, fractalSymmetry: 6, glowStrength: 1.2, rotation: 0.53 },
  Cosmic: { palette: 'Ocean Depths', density: 1, high: 1.6, force: 1.5, zoomDepth: 1.3, trails: true },
  Minimal: { palette: 'Monochrome', intensity: 0.45, density: 0.25, complexity: 0.25, glowStrength: 0.13, cameraMotion: 0.25, rotation: 0.16, sculpture: 'Crystal' },
  Overdrive: { palette: 'Cyberpunk', intensity: 1.75, sensitivity: 1.55, complexity: 1, symmetry: 9, fractalSymmetry: 9, cameraMotion: 1.6, rotation: 0.8, force: 1.7, glowStrength: 1.5 }
}

export function cleanSettings(input) {
  const result = { ...defaults }
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = input?.[key]
    if (ranges[key] && Number.isFinite(value)) {
      const [min, max, step] = ranges[key]
      result[key] = Math.min(max, Math.max(min, step ? Math.round(value) : value))
    } else if (key === 'monoColor' && typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
      result[key] = value.toLowerCase()
    } else if (options[key]?.includes(value) || (typeof fallback === 'boolean' && typeof value === 'boolean')) {
      result[key] = value
    }
  }
  // Soundscapes 3.1 stored fixed palettes as 'Custom Palette'; older presets named only a palette.
  if (input?.colorMode === 'Custom Palette' || (input?.colorMode === undefined && Object.hasOwn(palettes, input?.palette ?? ''))) result.colorMode = 'Palette'
  return result
}

export function readPresets(raw) {
  try {
    const { version, items } = JSON.parse(raw) ?? {}
    if (version !== 1 || !Array.isArray(items)) return []
    const seen = new Set()
    return items.slice(0, 32).flatMap(item => {
      const name = typeof item?.name === 'string' ? item.name.trim().slice(0, 40) : ''
      if (!name || seen.has(name) || !item.settings || typeof item.settings !== 'object') return []
      seen.add(name)
      return [{ name, settings: cleanSettings(item.settings) }]
    })
  } catch {
    return []
  }
}

export function nextScene(current, included) {
  return included[(included.indexOf(current) + 1) % included.length] ?? current
}

export function fit(sourceWidth, sourceHeight, width, height) {
  const scale = Math.min(width / sourceWidth, height / sourceHeight)
  const w = sourceWidth * scale
  const h = sourceHeight * scale
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h }
}
