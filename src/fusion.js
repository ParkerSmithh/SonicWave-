// Scene Fusion: combine two scenes into one composition.
// The primary scene draws directly (and keeps interaction); the secondary draws into one reusable
// offscreen buffer and is composited with a fusion style. Both read the same audio analysis.
import { scenes, palettes } from './studio-settings.js'
import { icon } from './icons.js'

export const fusionStyles = ['Overlay', 'Additive Glow', 'Depth Blend', 'Interwoven', 'Cinematic']
export const audioMappings = ['Shared Audio', 'Split Frequencies', 'Custom Mapping']
export const styleNotes = {
  Overlay: 'The second scene sits over the first.',
  'Additive Glow': 'Light from both scenes adds up, with a soft bloom.',
  'Depth Blend': 'The second scene sits behind the first, in depth.',
  Interwoven: 'The second scene shows through rings that breathe with the bass.',
  Cinematic: 'The second scene becomes a soft, defocused backdrop.'
}

// Scene audit. object: a central sculpture; field: a wide field that can surround an object;
// world: a full-frame environment; canvas: Sound Painting's persistent bitmap.
export const sceneRoles = ['object', 'field', 'field', 'object', 'object', 'canvas', 'object', 'world', 'world', 'world', 'object']
export const roleNotes = {
  object: 'floats as a sculpture',
  field: 'surrounds the other scene',
  world: 'fills the frame as an environment',
  canvas: 'keeps its strokes and blends in screen space'
}

export const fusionPresets = [
  { name: 'Cosmic Core', primary: 0, secondary: 1, style: 'Additive Glow', mapping: 'Shared Audio', blend: 0.5, description: 'The Organism pulses inside a particle galaxy; every bass hit sends a shockwave through the field.' },
  { name: 'Infinite Geometry', primary: 7, secondary: 3, style: 'Depth Blend', mapping: 'Split Frequencies', blend: 0.55, description: 'Geometric structures travel through the tunnel; bass widens it while treble turns the solids.' },
  { name: 'Living Frequencies', primary: 4, secondary: 2, style: 'Interwoven', mapping: 'Shared Audio', blend: 0.5, description: 'Ribbons weave between the petals and carry their light along the branches.' },
  { name: 'Digital Horizon', primary: 9, secondary: 6, style: 'Overlay', mapping: 'Split Frequencies', blend: 0.5, description: 'Fractal structures float above the terrain, sharing one sky of color.' },
  { name: 'Liquid Energy', primary: 8, secondary: 1, style: 'Additive Glow', mapping: 'Shared Audio', blend: 0.45, description: 'A particle galaxy turns within moving currents of light.' },
  { name: 'Celestial Garden', primary: 9, secondary: 4, style: 'Cinematic', mapping: 'Shared Audio', blend: 0.55, description: 'A flower blooms in the sky above a living landscape.' }
]

export const defaultFusion = () => ({ active: false, secondary: 1, blend: 0.5, style: 'Depth Blend', mapping: 'Shared Audio', swap: false, custom: { bass: 1, mid: 1, high: 1 } })

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export function cleanFusion(input, primary = 0) {
  const base = defaultFusion()
  const secondary = Number.isInteger(input?.secondary) && scenes[input.secondary] && input.secondary !== primary ? input.secondary : (primary === 1 ? 0 : 1)
  const custom = {}
  for (const band of ['bass', 'mid', 'high']) custom[band] = Number.isFinite(input?.custom?.[band]) ? clamp(input.custom[band], 0, 1.5) : 1
  return {
    ...base,
    active: Boolean(input?.active),
    secondary,
    blend: Number.isFinite(input?.blend) ? clamp(input.blend, 0, 1) : base.blend,
    style: fusionStyles.includes(input?.style) ? input.style : base.style,
    mapping: audioMappings.includes(input?.mapping) ? input.mapping : base.mapping,
    swap: Boolean(input?.swap),
    custom
  }
}

export const presetKey = 'sonicwave.fusion.presets'
export function readFusionPresets(raw) {
  try {
    const parsed = JSON.parse(raw)
    if (parsed?.version !== 1 || !Array.isArray(parsed.items)) return []
    return parsed.items.slice(0, 24).flatMap(item => {
      const name = typeof item?.name === 'string' ? item.name.trim().slice(0, 40) : ''
      const primary = Number.isInteger(item?.primary) && scenes[item.primary] ? item.primary : null
      if (!name || primary === null) return []
      return [{ name, primary, ...cleanFusion(item, primary), active: true, description: 'Your saved fusion.' }]
    })
  } catch { return [] }
}

// Which bands each scene hears. Shared: both hear everything. Split: the primary hears bass and
// mids, the secondary hears treble (or the reverse when swapped); both keep loudness, energy and
// major events, so big moments still land together. Custom: per-band weights for the secondary.
const BANDS = { bass: ['bass', 'kick', 'bassSlow'], mid: ['mid', 'snare', 'midSlow'], high: ['high', 'hat', 'highSlow', 'air'] }
export function splitSignal(out, art, fusion, role) {
  for (const key in out) if (!(key in art)) delete out[key]
  Object.assign(out, art)
  let weights = { bass: 1, mid: 1, high: 1 }
  if (fusion.mapping === 'Split Frequencies') {
    const low = role === 'primary' ? !fusion.swap : fusion.swap
    weights = low ? { bass: 1, mid: 1, high: 0.3 } : { bass: 0.3, mid: 0.35, high: 1.25 }
  } else if (fusion.mapping === 'Custom Mapping' && role === 'secondary') weights = fusion.custom
  for (const [band, keys] of Object.entries(BANDS)) for (const key of keys) {
    if (typeof out[key] === 'number') out[key] = Math.min(1.45, out[key] * weights[band])
  }
  return out
}

// Place the secondary scene in relation to the primary.
export function secondaryView(primary, secondary, base, t, a) {
  const p = sceneRoles[primary], s = sceneRoles[secondary]
  const view = { ...base, fade: 1 }
  if (s === 'world' || s === 'canvas') return view
  if (p === 'world') {
    if (primary === 7) {
      // Objects travel toward the viewer through the tunnel, fading in from the depth.
      const f = (t * 0.07) % 1
      view.radius = base.radius * (0.28 + f * 0.62)
      view.fade = Math.sin(Math.PI * f)
    } else if (primary === 9) {
      view.radius = base.radius * 0.5
      view.cy = base.height * 0.2 + Math.sin(t * 0.35) * base.radius * 0.06 - (a.bassSlow ?? 0) * base.radius * 0.08
    } else {
      view.radius = base.radius * 0.6
      view.cy = base.cy + Math.sin(t * 0.3) * base.radius * 0.05
    }
    return view
  }
  if (p === 'canvas') { view.radius = base.radius * 0.7; return view }
  // Two objects or fields: the secondary surrounds the primary.
  view.radius = base.radius * (s === 'field' ? 1.3 : 1.45)
  return view
}

// Composite the secondary buffer onto the main canvas.
export function composite(ctx, buffer, glow, style, weight, view, t, a) {
  const { width, height, cx, cy, radius } = view
  const alpha = Math.max(0, Math.min(1, weight))
  if (alpha <= 0.01) return
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const W = ctx.canvas.width, H = ctx.canvas.height
  const sx = W / width
  if (style === 'Overlay') {
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = alpha
    ctx.drawImage(buffer, 0, 0)
  } else if (style === 'Additive Glow') {
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = alpha * 0.9
    ctx.drawImage(buffer, 0, 0)
    bloom(glow, buffer)
    ctx.globalAlpha = alpha * (0.35 + (a.glow ?? 0) * 0.35)
    ctx.drawImage(glow, 0, 0, W, H)
  } else if (style === 'Depth Blend') {
    // Already behind the primary: drawn first by the renderer, slightly smaller and dimmer.
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = alpha * 0.78
    const scale = 0.92
    ctx.drawImage(buffer, cx * sx * (1 - scale), cy * sx * (1 - scale), W * scale, H * scale)
  } else if (style === 'Interwoven') {
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = alpha
    ctx.beginPath()
    const rings = 7
    const breathe = 1 + (a.bassSlow ?? 0) * 0.12
    for (let i = 0; i < rings; i++) {
      const inner = (i + 0.45 + ((t * 0.08) % 1)) * radius * 0.42 * breathe * sx
      const outer = inner + radius * 0.24 * sx * (0.8 + (a.mid ?? 0) * 0.5)
      ctx.moveTo(cx * sx + outer, cy * sx)
      ctx.arc(cx * sx, cy * sx, outer, 0, Math.PI * 2)
      ctx.moveTo(cx * sx + inner, cy * sx)
      ctx.arc(cx * sx, cy * sx, inner, 0, Math.PI * 2, true)
    }
    ctx.clip()
    ctx.drawImage(buffer, 0, 0)
  } else {
    // Cinematic: a soft, defocused backdrop with a touch of scale.
    bloom(glow, buffer)
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = alpha * 0.9
    const scale = 1.08
    ctx.drawImage(glow, -W * (scale - 1) / 2, -H * (scale - 1) / 2, W * scale, H * scale)
    ctx.globalAlpha = alpha * 0.35
    ctx.drawImage(buffer, 0, 0)
  }
  ctx.restore()
}

// Quarter-resolution copy used for bloom and defocus (cheap, no filters).
function bloom(glow, buffer) {
  const w = Math.max(1, Math.round(buffer.width / 4)), h = Math.max(1, Math.round(buffer.height / 4))
  if (glow.width !== w || glow.height !== h) { glow.width = w; glow.height = h }
  const g = glow.getContext('2d')
  g.clearRect(0, 0, w, h)
  g.imageSmoothingEnabled = true
  g.drawImage(buffer, 0, 0, w, h)
}

export const fusionTitle = (primary, secondary) => `${scenes[primary][0]} × ${scenes[secondary][0]}`

const sceneIcons = ['organism', 'universe', 'flow', 'chaos', 'bloom', 'painting', 'fractal', 'tunnel', 'liquid', 'landscape', 'constellation']
// Preview: two intersecting fields of color carrying each scene's glyph.
export function fusionPreview(preset, colors = palettes['Neon Dreams']) {
  const [a, b, c] = colors
  const id = 'f' + preset.primary + '-' + preset.secondary + '-' + preset.style.replace(/\W/g, '')
  const glyph = (scene, x, color) => `<g transform="translate(${x} 20) scale(1)" color="${color}">${icon(sceneIcons[scene]).replace('<svg ', '<svg x="0" y="0" width="24" height="24" ')}</g>`
  return `<svg viewBox="0 0 96 64" aria-hidden="true"><defs>
    <radialGradient id="${id}a" cx="38%" cy="50%" r="55%"><stop offset="0" stop-color="${a}" stop-opacity=".85"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}b" cx="62%" cy="50%" r="55%"><stop offset="0" stop-color="${b}" stop-opacity=".85"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient></defs>
    <rect width="96" height="64" fill="#050508"/>
    <circle cx="38" cy="32" r="26" fill="url(#${id}a)"/><circle cx="58" cy="32" r="26" fill="url(#${id}b)" style="mix-blend-mode:screen"/>
    <circle cx="38" cy="32" r="22" fill="none" stroke="${a}" stroke-opacity=".6"/><circle cx="58" cy="32" r="22" fill="none" stroke="${b}" stroke-opacity=".6"/>
    ${glyph(preset.primary, 18, c)}${glyph(preset.secondary, 54, c)}</svg>`
}
