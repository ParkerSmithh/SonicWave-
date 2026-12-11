// Surprise Me: curated, weighted combinations of scene (or fusion), track, palette and look.
// Pure selection logic; the interface lives in surprise-ui.js.
import { scenes, featuredPalettes } from './studio-settings.js'
import { tracks } from './library.js'
import { sceneRoles, fusionStyles } from './fusion.js'

// Energy class per Sound Library track, from the measured onset rates and loudness of each track.
export const trackEnergy = ['calm', 'high', 'calm', 'medium', 'high', 'calm', 'high', 'calm', 'high', 'medium']
export const sceneCharacter = ['organic', 'particles', 'flowing', 'geometric', 'organic', 'painting', 'geometric', 'geometric', 'flowing', 'flowing', 'particles']
const affinity = {
  calm: { flowing: 3, organic: 2.5, particles: 1.5, geometric: 0.8, painting: 1.2 },
  medium: { flowing: 2, organic: 2, particles: 2, geometric: 2, painting: 1 },
  high: { particles: 3, geometric: 3, organic: 1.6, flowing: 1.2, painting: 0.6 }
}
const paletteMood = {
  calm: ['Ocean Depths', 'Aurora', 'Monochrome', 'Opal', 'Ultraviolet', 'Auto'],
  medium: ['Auto', 'Neon Dreams', 'Aurora', 'Spectrum', 'Ocean Depths', 'Opal'],
  high: ['Cyberpunk', 'Solar Flare', 'Neon Dreams', 'Ember', 'Spectrum', 'Auto']
}
// Visual looks change only how the scene is drawn, never Sensitivity or Reactivity.
export const looks = {
  Luminous: { glowStrength: 1.3, trails: false, cameraMotion: 1, effects: 1, visualComplexity: 'Balanced' },
  'Fine Line': { glowStrength: 0.55, trails: false, cameraMotion: 0.7, effects: 0.85, visualComplexity: 'Minimal' },
  Cinematic: { glowStrength: 1.05, trails: false, cameraMotion: 1.35, effects: 1.15, visualComplexity: 'Immersive' },
  Afterglow: { glowStrength: 1.15, trails: true, cameraMotion: 0.9, effects: 1, visualComplexity: 'Balanced' },
  Bold: { glowStrength: 1.45, trails: false, cameraMotion: 1.5, effects: 1.45, visualComplexity: 'Immersive' }
}
export const lookKeys = ['glowStrength', 'trails', 'cameraMotion', 'effects', 'visualComplexity']
const lookMood = { calm: ['Luminous', 'Fine Line', 'Afterglow'], medium: ['Luminous', 'Cinematic', 'Afterglow', 'Fine Line'], high: ['Cinematic', 'Luminous', 'Bold'] }

const adjectives = { Auto: 'Cosmic', 'Neon Dreams': 'Neon', 'Solar Flare': 'Solar', 'Ocean Depths': 'Abyssal', Aurora: 'Boreal', Cyberpunk: 'Electric', Monochrome: 'Silver', Spectrum: 'Prismatic', Ultraviolet: 'Ultraviolet', Ember: 'Ember', Opal: 'Opaline' }
const nouns = ['Heart', 'Pulse', 'Current', 'Lattice', 'Garden', 'Ink', 'Mandala', 'Passage', 'Tide', 'Horizon', 'Mind']

function weighted(items, weight, rng) {
  const weights = items.map(weight)
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rng() * total
  for (let i = 0; i < items.length; i++) if ((r -= weights[i]) <= 0) return items[i]
  return items.at(-1)
}
// Recently used choices are much less likely, so the same few do not keep returning.
const fresh = (value, recent) => recent.includes(value) ? 0.15 : 1

function fusionPartner(primary, rng, recent, experimental) {
  const role = sceneRoles[primary]
  const candidates = scenes.map((_, i) => i).filter(i => i !== primary)
  return weighted(candidates, i => {
    const other = sceneRoles[i]
    let w = 1
    if (role === 'object' && (other === 'world' || other === 'field')) w = 3
    if (role === 'world' && other === 'object') w = 3
    if (role === 'field' && other === 'object') w = 2.5
    if (role === 'world' && other === 'world') w = experimental ? 1 : 0.3
    if (other === 'canvas' || role === 'canvas') w = experimental ? 0.6 : 0.15
    return w * fresh(i, recent.secondary)
  }, rng)
}

// mode: 'quick' | 'full' | 'experimental'. context: { energy (0..1 live musical energy), track, lowPower }
export function chooseSurprise(mode, context = {}, recent = {}, rng = Math.random) {
  const history = { scene: [], palette: [], track: [], look: [], secondary: [], ...recent }
  let track = null
  let energy
  if (mode === 'quick') {
    // Quick keeps the current audio and reads its live energy instead of a track label.
    const e = context.energy ?? 0.4
    energy = e < 0.25 ? 'calm' : e < 0.55 ? 'medium' : 'high'
  } else {
    track = weighted(tracks.map((_, i) => i).filter(i => i !== context.track), i => fresh(i, history.track), rng)
    energy = trackEnergy[track]
  }
  const experimental = mode === 'experimental'
  const scene = weighted(scenes.map((_, i) => i), i => {
    const base = experimental ? 1 + (affinity[energy][sceneCharacter[i]] < 1.5 ? 1 : 0) : affinity[energy][sceneCharacter[i]]
    return base * fresh(i, history.scene)
  }, rng)
  let fusion = null
  if (experimental || (mode === 'full' && rng() < 0.35)) {
    const secondary = fusionPartner(scene, rng, history, experimental)
    const style = experimental ? weighted(fusionStyles, s => ['Interwoven', 'Cinematic', 'Additive Glow'].includes(s) ? 2 : 1, rng)
      : weighted(fusionStyles, s => s === 'Depth Blend' || s === 'Additive Glow' ? 2 : 1, rng)
    fusion = { active: true, secondary, style, blend: experimental ? 0.55 : 0.5, mapping: experimental || rng() < 0.4 ? 'Split Frequencies' : 'Shared Audio', swap: rng() < 0.3 }
  }
  const palettePool = experimental ? featuredPalettes.concat(['Ultraviolet', 'Ember', 'Opal']) : paletteMood[energy]
  const palette = weighted(palettePool, p => fresh(p, history.palette), rng)
  const lookName = weighted(experimental ? ['Bold', 'Afterglow', 'Cinematic'] : lookMood[energy], l => fresh(l, history.look), rng)
  const look = { ...looks[lookName] }
  if (context.lowPower && look.visualComplexity === 'Immersive') look.visualComplexity = 'Balanced'
  const title = `${adjectives[palette] ?? 'Cosmic'} ${nouns[scene]}`
  const parts = [scenes[scene][0] + (fusion ? ' + ' + scenes[fusion.secondary][0] : ''), track !== null ? tracks[track].name : null, palette]
  return { mode, scene, fusion, palette, look, lookName, track, title, subtitle: parts.filter(Boolean).join(' · ') }
}

export const favoritesKey = 'sonicwave.surprise.favorites'
export function readFavorites(raw) {
  try {
    const parsed = JSON.parse(raw)
    if (parsed?.version !== 1 || !Array.isArray(parsed.items)) return []
    return parsed.items.slice(0, 20).filter(item => typeof item?.title === 'string' && Number.isInteger(item.scene) && scenes[item.scene])
  } catch { return [] }
}
