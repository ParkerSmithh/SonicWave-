import { SceneTransition } from './transitions.js'

import { tunnel, Liquid, landscape, Echoes } from './worlds.js'
import { ColorEngine } from './colors.js'
import { Constellation } from './constellation.js'
import { Effects, sceneProfiles } from './effects.js'
import { sceneLayers, visualComplexity, layerColors, makeLayerColors } from './layers.js'
import { splitSignal, secondaryView, composite } from './fusion.js'
import { defaults } from './studio-settings.js'
import { Painting, fractal, sculpture, makeLayer, ink, tone } from './studio-art.js'

const TAU = Math.PI * 2
const { sin, cos, PI } = Math
const mix = (a, b, t) => a + (b - a) * t

let seed = 733
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

const clusterTones = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
const ribbonTones = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
const particles = Array.from({ length: 3300 }, () => [random(), random(), random(), random(), random()])
const rings = Array.from({ length: 105 }, (_, ring) => {
  const phi = (ring + 0.45) / 105 * PI
  return Array.from({ length: 146 }, (_, i) => {
    const theta = i / 145 * TAU
    const grain = random()
    return [sin(phi) * cos(theta), cos(phi), sin(phi) * sin(theta), phi, theta, grain]
  })
})

function path(ctx, points, closed = false) {
  ctx.beginPath()
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  if (closed) ctx.closePath()
}

function organism(ctx, project, radius, t, a, colors, config, quality) {
  const [primary, bright, white, dark] = colors
  const hop = quality > 0.84 ? 1 : 2
  const strands = []
  const breathe = 1 + 0.025 * sin(t * 1.2) + a.bass * 0.34 + a.kick * 0.16
  for (let j = 0; j < rings.length; j += hop) {
    const strand = []
    for (let i = 0; i < rings[j].length; i += hop) {
      const [x, y, z, phi, theta, grain] = rings[j][i]
      const lobes = sin(4 * theta + 3 * phi + t * 0.58 + a.mid * 1.2) * sin(phi) ** 2
      const pleat = cos(6 * phi - 3 * theta + t * 0.45 + sin(theta * 2 + t * .24) * a.mid * 1.8)
      const ruffle = sin(15 * theta + 11 * phi + t + a.mid * 4 + sin(phi * 9 - t * .6) * .75)
      const wave = a.beat * sin(phi * 11 - (1 - a.beat) * 12) * 0.16
      const r = radius * breathe * (0.75 + lobes * (0.2 + a.mid * 0.32) + pleat * (0.1 + a.mid * 0.1) + ruffle * (0.028 + a.high * 0.16 + a.hat * 0.05) + wave)
      const twist = theta + y * 1.1 + 0.17 * sin(t * 0.52 + phi * 3)
      const point = project(sin(phi) * cos(twist) * r + 0.12 * radius * sin(phi * 4 + t * 0.4),
        (y * 1.05 + 0.09 * sin(3 * theta) * sin(phi) ** 2) * r, sin(phi) * sin(twist) * r)
      point.push(grain)
      strand.push(point)
    }
    strands.push(strand)
    const accent = j % 17 < 4
    const light = Math.max(0, sin(j * .11 + t * .24))
    const phase = 0.5 + 0.5 * sin(j * 0.09 + t * 0.45)
    const thread = (accent ? bright : primary).map((channel, k) => Math.round(mix(channel, dark[k], phase * (accent ? 0.17 : 0.50))))
    const travelling = a.lightWave ? a.lightWave * Math.exp(-((j / rings.length - a.waveFront) ** 2) / 0.006) * 0.45 : 0
    ctx.strokeStyle = ink(thread, 0.15 + phase * .11 + light * .11 + a.level * .12 + (a.glow ?? 0) * .08 + travelling)
    ctx.lineWidth = accent ? 0.89 : 0.59
    path(ctx, strand, true)
    ctx.stroke()
  }
  for (let i = 0; i < strands[0].length; i += 4) {
    ctx.strokeStyle = ink(i % 12 ? dark : bright, i % 12 ? 0.12 : 0.30)
    ctx.lineWidth = 0.62
    path(ctx, strands.map(strand => strand[i]))
    ctx.stroke()
  }
  if (!config.particles) return
  for (let tone = 0; tone < 3; tone++) {
    ctx.fillStyle = ink([primary, bright, white][tone], [0.38, 0.61, 0.76][tone] + a.high * 0.2)
    ctx.beginPath()
    for (const strand of strands) for (const [x, y, z, grain] of strand) {
      if (grain < [0.54, 0.83, 0.975][tone] || grain >= [0.83, 0.975, 1][tone]) continue
      const size = (0.58 + tone * 0.31) * (1 + z * 0.25 + a.high * tone)
      ctx.rect(x, y, size, size)
    }
    ctx.fill()
  }
}

function universe(ctx, project, radius, t, a, colors, config, quality, physics) {
  const { offsets, pointer, shock, dt } = physics
  const limit = config.particles ? Math.round(3200 * quality * config.density) : 320
  const reach = radius * 0.65
  const ring = shock ? shock.age * radius * 2.5 : 0
  const damping = Math.exp(-dt * 5.4)
  for (let group = 0; group < 4; group++) {
    // Each spiral arm drifts toward the next role on its own slow clock, so clusters trade colors.
    const cluster = tone(clusterTones[group], colors[group], colors[(group + 1) % 4], Math.min(1, (0.5 - 0.5 * cos(t * 0.09 + group * 1.7)) * 0.7 + (a.midSlow ?? 0) * 0.3))
    ctx.fillStyle = ink(cluster, [0.67, 0.55, 0.82, 0.43][group])
    ctx.beginPath()
    for (let i = group; i < limit; i += 4) {
      const [u, v, w, grain, arm] = particles[i]
      const branch = Math.floor(arm * 4)
      const orbit = (0.04 + u ** 1.22 * 1.88) * radius * (1 - a.bass * 0.45 + a.kick * (0.12 + u * 0.5))
      const theta = branch * TAU / 4 + u * (5.4 + a.mid * 3.2) + t * (0.14 + 0.22 * (1 - u)) + (v - 0.5) * (0.14 + u * .71) + sin(u * 13 - t * .55 + branch) * .14
      const y = (w - 0.5) * radius * (0.11 + u * 0.73) + sin(theta * 2 + t) * radius * (0.055 + a.mid * 0.1)
      const [x, sy, depth] = project(cos(theta) * orbit, y, sin(theta) * orbit)
      const size = (0.65 + grain ** 6 * 2 + a.high * 1.6 + a.hat * grain * 2.4) * (1 + depth * 0.27)
      const stretch = group === 1 ? size * (1.9 + a.mid * 4) : size * (1 + a.beat * 0.75)
      const k = i * 4
      if (dt) {
        let fx = -offsets[k] * 28
        let fy = -offsets[k + 1] * 28
        if (config.interaction && pointer) {
          const dx = pointer.x - x - offsets[k]
          const dy = pointer.y - sy - offsets[k + 1]
          const distance = Math.hypot(dx, dy)
          if (distance < reach) {
            const pull = (1 - distance / reach) * config.force * (pointer.repel ? -34 : pointer.drag ? 49 : 23)
            fx += dx * pull
            fy += dy * pull
          }
        }
        if (shock) {
          const dx = x + offsets[k] - shock.x
          const dy = sy + offsets[k + 1] - shock.y
          const distance = Math.hypot(dx, dy)
          const wave = Math.max(0, 1 - Math.abs(distance - ring) / (radius * 0.24)) * (1 - shock.age)
          fx += dx / (distance || 1) * wave * radius * 24 * config.force
          fy += dy / (distance || 1) * wave * radius * 24 * config.force
        }
        offsets[k + 2] = (offsets[k + 2] + fx * dt) * damping
        offsets[k + 3] = (offsets[k + 3] + fy * dt) * damping
        offsets[k] += offsets[k + 2] * dt
        offsets[k + 1] += offsets[k + 3] * dt
      }
      ctx.rect(x + offsets[k], sy + offsets[k + 1], stretch, size)
    }
    ctx.fill()
  }
  if (shock) {
    ctx.beginPath()
    ctx.arc(shock.x, shock.y, ring, 0, TAU)
    ctx.strokeStyle = ink(colors[1], (1 - shock.age) * 0.42)
    ctx.lineWidth = 1.1
    ctx.stroke()
  }
  if (a.beat > 0.12) {
    const shock = radius * (0.3 + (1 - a.beat) * 2.0)
    const rim = Array.from({ length: 91 }, (_, i) => project(cos(i / 90 * TAU) * shock, 0, sin(i / 90 * TAU) * shock))
    path(ctx, rim)
    ctx.lineWidth = 1
    ctx.strokeStyle = ink(colors[2], a.beat * 0.48)
    ctx.stroke()
  }
}

function flow(ctx, project, radius, t, a, colors, config, quality) {
  const lines = Math.round(26 * quality)
  for (let ribbon = 0; ribbon < 5; ribbon++) {
    // Two gradient anchors per ribbon, each sliding between neighbouring roles at its own pace.
    const head = tone(ribbonTones[0], colors[ribbon % 4], colors[(ribbon + 1) % 4], 0.5 + 0.5 * sin(t * 0.11 + ribbon * 1.3))
    const tail = tone(ribbonTones[1], colors[(ribbon + 1) % 4], colors[(ribbon + 2) % 4], 0.5 + 0.5 * sin(t * 0.083 - ribbon))
    const edges = []
    const gradients = []
    for (let line = 0; line < lines; line++) {
      const strand = []
      for (let i = 0; i < 104; i++) {
        const u = i / 103 * 2 - 1
        const band = (line / lines - 0.5) * (0.3 + a.mid * 0.62)
        const phase = ribbon * 0.76 + u * (4.2 + a.mid * 5.5) - t * (0.65 + ribbon * 0.021)
        const wave = sin(phase) * (0.2 + a.bass * 0.72)
        const ripple = sin(u * 35 - t * 3 + ribbon) * (0.015 + a.high * 0.12 + a.hat * 0.05)
        const fold = sin(phase * .71 + ribbon * .12) * band
        const hit = a.beat * 0.36 * sin(u * 9 + a.beat * 8) * (1 - Math.abs(u))
        strand.push(project(u * radius * 2.4, radius * (wave + ripple + fold + (ribbon - 2) * 0.19 + hit), radius * (band * cos(phase) + ribbon * 0.18 - 0.36)))
      }
      const accent = line % 7 === 0 ? 1 : 0
      if (!gradients[accent]) {
        const grad = ctx.createLinearGradient(strand[0][0], strand[0][1], strand.at(-1)[0] + .001, strand.at(-1)[1])
        const opacity = (accent ? .60 : .17) + a.level * .14
        grad.addColorStop(0, ink(colors[3], 0))
        grad.addColorStop(.32, ink(head, opacity))
        grad.addColorStop(.59, ink(tail, opacity))
        grad.addColorStop(1, ink(colors[2], 0))
        gradients[accent] = grad
      }
      path(ctx, strand)
      ctx.strokeStyle = gradients[accent]
      ctx.lineWidth = line % 7 === 0 ? 1.2 + a.bass * 1.6 : 0.52 + a.bass * 0.4
      ctx.stroke()
      if (line === 0 || line === lines - 1) edges.push(strand)
      if (config.particles && line % 5 === 0) {
        const [x, y] = strand[Math.floor(((t * 12 + ribbon * 23 + line * 3) % 104 + 104) % 104)]
        ctx.fillStyle = ink(colors[2], 0.42 + a.high * 0.4)
        ctx.fillRect(x, y, 1.4, 1.4)
      }
    }
    path(ctx, edges[0].concat(edges[1].slice().reverse()), true)
    const wash = ctx.createLinearGradient(edges[0][0][0], 0, edges[0].at(-1)[0] + 0.001, 0)
    wash.addColorStop(0, ink(colors[3], 0))
    wash.addColorStop(0.34, ink(head, 0.04 + a.level * 0.08 + (a.glow ?? 0) * 0.08))
    wash.addColorStop(0.7, ink(tail, 0.07 + a.high * 0.12))
    wash.addColorStop(1, ink(colors[2], 0))
    ctx.fillStyle = wash
    ctx.fill()
  }
}

const solids = [
  { vertices: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]], edges: [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]] },
  { vertices: [[0,-1.4,0],[-1,0,0],[0,0,1],[1,0,0],[0,0,-1],[0,1.4,0]], edges: [[0,1],[0,2],[0,3],[0,4],[5,1],[5,2],[5,3],[5,4],[1,2],[2,3],[3,4],[4,1]] },
  { vertices: [[0,-1,0],[-1,1,0],[1,1,0],[0,0,1.5]], edges: [[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]] }
]

function chaos(ctx, project, radius, t, a, colors, config, quality) {
  for (let ring = 0; ring < 5; ring++) {
    const points = Array.from({ length: 96 }, (_, i) => {
      const angle = i / 95 * TAU + t * 0.12
      const orbit = radius * (0.44 + ring * (0.17 + a.bass * 0.08) + a.kick * 0.3)
      return project(cos(angle) * orbit, sin(angle * 2 + ring) * radius * (0.12 + a.mid * 0.45), sin(angle) * orbit)
    })
    path(ctx, points, true)
    ctx.strokeStyle = ink(colors[ring % 4], 0.19 + a.high * 0.32)
    ctx.lineWidth = ring % 2 ? 1 : 0.65
    ctx.stroke()
  }
  const limit = Math.round((config.particles ? 420 : 125) * quality)
  const facet = [0, 0, 0]
  for (let i = 0; i < limit; i++) {
    const [u, v, w, grain, arm] = particles[i]
    const band = i % 3
    const response = [a.bass, a.mid, a.high][band]
    const angle = Math.floor(u * 8) * TAU / 8 + t * (0.12 + band * 0.06) + a.snare * u * 1.4 + a.kick * u * 0.5
    const orbit = radius * (.23 + Math.floor(v * 7) * .18 * (0.85 + a.bass * 0.45) + a.beat * w * .5)
    const height = radius * ((Math.floor(w * 9) / 4 - 1) * (.36 + v * .58) + sin(angle * 3 + t + arm) * .13)
    const size = radius * (0.011 + (1 - band * 0.24) * grain ** 5 * 0.15) * (1 + response * 1.6)
    const spin = t * (0.3 + a.mid * 1.4) + u * TAU
    const shape = solids[band]
    const vertices = shape.vertices.map(([x, y, z]) => project(
      cos(angle) * orbit + (x * cos(spin) - z * sin(spin)) * size,
      height + (y * cos(spin * 0.73) - z * sin(spin * 0.73)) * size,
      sin(angle) * orbit + (x * sin(spin) + z * cos(spin)) * size
    ))
    ctx.beginPath()
    for (const [from, to] of shape.edges) {
      ctx.moveTo(vertices[from][0], vertices[from][1])
      ctx.lineTo(vertices[to][0], vertices[to][1])
    }
    const tint = Math.min(1, .18 + .52 * u * w + (a.midSlow ?? 0) * .3)
    for (let c = 0; c < 3; c++) facet[c] = Math.round(mix(colors[band][c], colors[(band + 1) % 4][c], tint))
    ctx.strokeStyle = ink(facet, .2 + grain * .44 + response * .2 + (a.glow ?? 0) * .14)
    ctx.lineWidth = 0.55 + grain * 0.63
    ctx.stroke()
  }
}

function bloom(ctx, project, radius, t, a, colors, config, quality, bloomAge) {
  const strands = Math.round(18 * quality)
  const rotation = t * 0.075
  for (let layer = 0; layer < 5; layer++) {
    const petals = [11, 11, 8, 8, 5][layer]
    const petalColor = [0, 0, 0]
    const scale = radius * (1.29 - layer * 0.2) * (0.9 + a.bass * 0.5 + a.kick * 0.12)
    for (let petal = 0; petal < petals; petal++) {
      const tint = (.5 + .5 * sin(petal / petals * TAU + rotation * 2 + t * 0.13 + layer * 0.9)) * .85
      for (let c = 0; c < 3; c++) petalColor[c] = Math.round(mix(colors[layer % 4][c], colors[(layer + 1) % 4][c], tint))
      const angle = petal * TAU / petals + rotation * (layer % 2 ? -0.6 : 1) + layer * 0.33
      for (let vein = 0; vein < strands; vein++) {
        const points = []
        const edge = vein / Math.max(1, strands - 1) * 2 - 1
        for (let i = 0; i < 56; i++) {
          const u = i / 55
          const widening = sin(PI * u) ** (1.24 + layer * .09)
          const theta = angle + u * (0.45 + 0.29 * sin(t * 0.41 + layer)) + edge * widening * (0.28 + a.mid * 0.45)
          const r = scale * (0.045 + u * (0.92 - Math.abs(edge) * 0.17) + sin(u * (47 + layer * 3) - t * 3) * (.01 + .035 * a.high) * widening)
          const z = (sin(u * PI * 1.5 + layer * 0.3) * 0.19 + layer * 0.045) * scale
          points.push(project(cos(theta) * r, sin(theta) * r, z))
        }
        path(ctx, points)
        ctx.strokeStyle = ink(petalColor, (vein % 5 === 0 ? 0.56 : 0.2) + a.level * 0.1 + (a.glow ?? 0) * 0.1 + (a.lightWave ?? 0) * 0.18)
        ctx.lineWidth = vein % 5 === 0 ? 0.85 : 0.48
        ctx.stroke()
        if (config.particles && vein % 3 === 0) {
          const [x, y] = points[40 + (vein % 11)]
          ctx.fillStyle = ink(colors[2], 0.3 + a.high * 0.6)
          ctx.fillRect(x, y, 1.2, 1.2)
        }
      }
    }
  }
  if (bloomAge < 1.8) {
    for (let lobe = 0; lobe < 13; lobe++) {
      const points = Array.from({ length: 58 }, (_, i) => {
        const u = i / 57 * TAU
        const theta = lobe * TAU / 13 + sin(u) * 0.29 + rotation
        const r = radius * (0.2 + (1 - cos(u)) * 0.33) * (0.45 + bloomAge * 0.65)
        return project(cos(theta) * r, sin(theta) * r, sin(u) * radius * 0.15)
      })
      path(ctx, points, true)
      ctx.lineWidth = 0.7
      ctx.strokeStyle = ink(colors[2], (1 - bloomAge / 1.8) * 0.55)
      ctx.stroke()
    }
  }
}

// Landing-only orrery: tilted orbits and travelling beads frame the hero sculpture, fading as the stage opens.
const orbits = [[0.18, 1.62, 0.96, 0], [-0.42, 1.38, 0.88, 1], [0.66, 1.8, 0.72, 3]]
function halo(ctx, project, radius, t, a, colors, presence, reduced) {
  const spin = reduced ? 0 : t
  for (const [tilt, reach, squash, role] of orbits) {
    const r = radius * reach * (1 + a.bass * 0.06)
    const ct = cos(tilt), st = sin(tilt)
    const point = theta => {
      const x = cos(theta) * r
      const z = sin(theta) * r * squash
      return project(x, z * st, z * ct)
    }
    ctx.beginPath()
    for (let i = 0; i <= 160; i++) {
      const [x, y] = point(i / 160 * TAU)
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
    }
    ctx.lineWidth = 0.6
    ctx.strokeStyle = ink(colors[role], (0.11 + a.level * 0.1) * presence)
    ctx.stroke()
    for (let bead = 0; bead < 7; bead++) {
      const theta = bead / 7 * TAU + spin * (0.07 + role * 0.018) * (tilt > 0 ? 1 : -1)
      const [x, y, depth] = point(theta)
      const size = (1.1 + (bead % 3) * 0.6) * (1 + depth * 0.35) + a.high * 1.6
      ctx.fillStyle = ink(bead % 3 ? colors[2] : colors[1], (0.38 + depth * 0.25) * presence)
      ctx.fillRect(x - size / 2, y - size / 2, size, size)
    }
  }
}

const renderers = [organism, universe, flow, chaos, bloom]
export const sceneRenderers = { organism, universe, flow, chaos, bloom }
// Reactivity presets scale how strongly audio drives each effect.
export const reactivity = { Subtle: 0.5, Dynamic: 1, Extreme: 1.45 }
const clampRange = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

export function mountArt(target, state, audio, onFrame) {
  let raf = 0
  let last = 0
  let tick = 0
  let running = false
  let width = 0
  let height = 0
  let frameTime = 0
  let bloomAge = 2
  let previousMode = 0
  const transition = new SceneTransition()
  let painting
  let guidedPainting
  let liquid
  const echoes = new Echoes()
  const constellation = new Constellation()
  const effects = new Effects()
  const layerPalette = makeLayerColors()
  // Scene Fusion: one reusable offscreen buffer for the secondary scene and a quarter-size glow buffer.
  // Neither is added to the page.
  let fusionBuffer = null
  let fusionGlow = null
  const primarySignal = {}
  const secondarySignal = {}
  const secondaryColors = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
  // Climax events come from the existing energy states: a jump into Peak, or into Energetic straight
  // from a build. They have a long cooldown so they stay special.
  let previousState = 0
  let climaxAge = 9
  let lastClimax = -99
  const physics = { offsets: new Float32Array(3200 * 4), shock: null, pointer: null, dt: 0 }
  let art = {}
  let quality = 1
  let average = 16.7
  let reset = -1
  const camera = { x: 0, y: 0, zoom: 1 }
  const palette = new ColorEngine()
  let layout = 0
  const density = () => state.quality === 'Low' ? 1 : state.quality === 'High' ? Math.min(2, devicePixelRatio) : Math.min(1.35, devicePixelRatio)

  const canvas = makeLayer(0, 0)
  const ctx = canvas.getContext('2d')
  canvas.setAttribute('aria-hidden', 'true')
  target.append(canvas)
  target.closest('main').hidden = false

  function draw(now) {
    if (!running) return
    raf = requestAnimationFrame(draw)
    if (last && now - last < 15.5) return
    const delta = last ? now - last : 16.7
    last = now
    width = target.clientWidth
    height = target.clientHeight
    if (!width || !height) return
    const ratio = density()
    const pixelWidth = Math.max(1, Math.round(width * ratio))
    const pixelHeight = Math.max(1, Math.round(height * ratio))
    const realDt = Math.min(0.07, delta / 1000)
    average = mix(average, delta, 0.025)
    if (state.quality === 'Auto' && ++tick % 90 === 0) {
      if (average > 23) quality = Math.max(0.48, quality - 0.16)
      else if (average < 18) quality = Math.min(1, quality + 0.08)
    }
    const detail = state.quality === 'Low' ? 0.48 : state.quality === 'High' ? 1 : quality
    const guided = state.guided
    const config = guided ? { ...defaults, reduced: state.reduced, reducedFlashing: state.reducedFlashing, exhibition: true, glowStrength: guided.glow } : state
    const a = audio.frame(now / 1000, config.sensitivity, realDt)
    if (state.reset !== reset) {
      reset = state.reset
      frameTime = 0
      bloomAge = 2
      camera.x = 0
      camera.y = 0
      camera.zoom = 1
    }
    const frozen = guided ? guided.paused : state.frozen && state.started && !state.exhibition
    // Once music is present it sets the pace: ambient slows the art, dense rhythm speeds it up.
    // Effects Intensity: how dramatic an accepted reaction looks (preset x Studio slider).
    // Sensitivity, applied inside the audio engine, decides what counts as a reaction at all.
    const drive = (reactivity[guided ? 'Dynamic' : state.reactivity] ?? 1) * (guided ? 1 : state.effects ?? 1)
    const tempo = clampRange(0.35 + a.levelSlow * 0.45 + a.activity * 0.6 + a.intensity * 0.2, 0.3, drive > 1 ? 1.6 : 1.4)
    const pace = 1 + a.presence * (tempo - 1) * Math.min(1, drive)
    if (!frozen) frameTime += realDt * (state.reduced ? 0.26 : 1) * (0.63 + (guided?.intensity ?? state.intensity) * 0.37) * pace
    if (!frozen) bloomAge = a.major && !state.reduced ? 0 : bloomAge + realDt
    if (previousMode !== state.mode) {
      transition.start(canvas, previousMode, state.mode, state)
      physics.offsets.fill(0)
      physics.shock = null
      effects.reset()
      previousMode = state.mode
    }
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth
      canvas.height = pixelHeight
    }
    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0)
    const tuned = palette.update(a, config, state.mode, guided?.chapter, frozen ? 0 : realDt)
    const scheduled = audio.composition.mapped ? audio.composerFrame()?.pulse : null
    const cue = guided ? { camera: guided.camera } : state.cue
    const cueAge = guided ? guided.progress : cue ? Math.min(1, (performance.now() - cue.from) / (cue.seconds * 1000)) : 0
    const crescendo = cue?.crescendo ? Math.sin(Math.PI * cueAge) * .38 : 0
    if (!frozen || !('level' in art)) {
      const gain = (guided?.intensity ?? state.intensity) + crescendo
      const cap = drive > 1 ? 1.45 : 1
      art = {
        onset: a.onset, kickOnset: a.kickOnset, snareOnset: a.snareOnset, hatOnset: a.hatOnset, transition: a.transition, drive,
        kickHit: a.kickHit, snareHit: a.snareHit, hatHit: a.hatHit, major: a.major, energyState: a.energyState
      }
      for (const key of ['bass', 'mid', 'high', 'level', 'beat', 'kick', 'snare', 'hat']) {
        const band = key === 'kick' ? 'bass' : key === 'snare' ? 'mid' : key === 'hat' ? 'high' : key
        art[key] = Math.min(cap, a[key] * gain * (config[band] ?? 1) * drive)
      }
      for (const key of ['bassSlow', 'midSlow', 'highSlow', 'levelSlow', 'activity', 'transient', 'presence', 'dynamics', 'centroid', 'glow', 'atmosphere', 'energy', 'intensity', 'stateLevel']) art[key] = a[key]
      const level = a.stateLevel ?? 0
      const climax = !state.reduced && frameTime - lastClimax > 12 && ((level === 4 && previousState <= 3) || (level === 3 && previousState === 2))
      if (climax) { lastClimax = frameTime; climaxAge = 0 }
      previousState = level
      art.climax = climax
      // A light wave travels through the sculpture after a major bass hit.
      art.lightWave = (1 - effects.waveFront) * effects.waveStrength * Math.min(1.4, drive)
      art.waveFront = effects.waveFront
      if (scheduled) {
        art.bass = Math.max(art.bass, scheduled[0] * .82)
        art.beat = Math.max(art.beat, scheduled[1] * .91)
        art.mid = Math.max(art.mid, scheduled[2] * .66)
        art.high = Math.max(art.high, scheduled[3] * .78)
      }
      art.colorPulse = config.colorMode === 'Monochrome' ? 0 : palette.pulse
      art.air = Math.min(1, a.air * drive)
      if (state.reduced) for (const key of ['beat', 'kick', 'snare']) art[key] *= 0.2
    }

    const home = !state.started
    const wide = width >= 860
    layout = mix(layout, home ? 0 : 1, 1 - Math.exp(-realDt * (state.reduced ? 25 : 4.8)))
    const cx = width * mix(wide ? 0.72 : 0.50, 0.50, layout)
    const cy = height * mix(wide ? 0.49 : 0.32, state.studio && !state.exhibition ? 0.50 : 0.47, layout)
    const radius = (guided?.scale ?? 1) * Math.min(width * mix(wide ? 0.247 : 0.37, 0.35, layout), height * mix(wide ? 0.395 : 0.25, 0.37, layout))
    const ease = 1 - Math.exp(-realDt * 5)
    const pointer = state.stagePointer
    const view = { width, height, cx, cy, radius }
    const profile = sceneProfiles[state.mode] ?? sceneProfiles[0]
    const step = frozen ? 0 : realDt * (state.reduced ? .23 : 1)
    if (art.climax && !home) effects.climax(view, drive)
    effects.update(home ? 0 : step, art, view, profile, drive, state.reduced)
    climaxAge += step
    art.climaxAge = climaxAge
    // Visual Complexity sets how much detail the layers draw. It is lowered automatically on slower
    // devices (Auto quality) and with reduced motion, and never changes how the audio is analysed.
    const complexity = (visualComplexity[guided ? 'Balanced' : state.visualComplexity] ?? 1) * (detail < 0.7 ? 0.6 : 1) * (state.reduced ? 0.6 : 1)
    const boost = climaxAge < 3 ? Math.exp(-climaxAge * 1.2) : 0
    // Silence keeps a calm base layer; builds add detail; a climax briefly reaches peak complexity.
    art.amount = complexity * (0.3 + 0.7 * (art.presence ?? 0) * (0.35 + 0.65 * (art.intensity ?? 0)) + boost * 0.4)
    art.palette = layerColors(layerPalette, tuned, boost)
    art.layerGain = 1.7 * (0.65 + 0.35 * Math.min(1.6, art.amount))
    // Audio camera: slow bass push-in, a tiny eased impulse on major kicks, perspective shifts on transitions.
    const audioCamera = (config.audioCamera ?? true) && !state.reduced && !home && profile.camera > 0
    const cam = effects.updateCamera(frozen ? 0 : realDt, art, drive, audioCamera)
    camera.x = mix(camera.x, state.dragX + (state.reduced ? 0 : state.pointerX * 0.14), ease)
    camera.y = mix(camera.y, state.dragY + (state.reduced ? 0 : state.pointerY * 0.13), ease)
    camera.zoom = mix(camera.zoom, (guided ? 1 : state.zoom) * (1 + (cam.push + cam.impulse) * profile.camera), ease)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    const persistence = home || state.reduced ? 0 : effects.persistence(art, profile, config.trails)
    ctx.fillStyle = persistence ? 'rgba(0,0,0,' + (1 - persistence).toFixed(3) + ')' : '#000'
    ctx.fillRect(0, 0, width, height)
    // Light accumulates when frames persist, so atmosphere is scaled down to match.
    const glow = config.glowStrength * (state.reducedFlashing ? .75 : 1) * (1 - persistence * 0.8)
    if (config.glow && glow > 0) {
      // Atmospheric lighting: two slow pools of colored light drift behind the work,
      // then the key-light field sits directly behind the subject.
      // Mids slowly turn the direction of the light; bass and loudness brighten it.
      const drift = frameTime * 0.045 + art.midSlow * 1.3
      const pulse = art.atmosphere * 0.07 * Math.min(1.4, drive)
      const pools = [
        [cx + cos(drift) * width * 0.28, cy - height * 0.22 + sin(drift * 1.3) * height * 0.08, Math.max(width, height) * 0.55, tuned[1], 0.06 + pulse],
        [cx - cos(drift * 0.8) * width * 0.32, cy + height * 0.3, Math.max(width, height) * 0.6, tuned[3], 0.1 + pulse]
      ]
      for (const [x, y, r, color, strength] of pools) {
        const pool = ctx.createRadialGradient(x, y, 0, x, y, r)
        pool.addColorStop(0, ink(color, strength * glow))
        pool.addColorStop(1, ink(color, 0))
        ctx.fillStyle = pool
        ctx.fillRect(Math.max(0, x - r), Math.max(0, y - r), r * 2, r * 2)
      }
      const field = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.8)
      field.addColorStop(0, ink(tuned[3], (0.12 + art.glow * 0.22 * Math.min(1.4, drive)) * glow))
      field.addColorStop(0.48, ink(tuned[0], (0.1 + art.glow * 0.14 * Math.min(1.4, drive)) * glow))
      field.addColorStop(1, ink(tuned[3], 0))
      ctx.fillStyle = field
      ctx.fillRect(cx - radius * 1.8, cy - radius * 1.8, radius * 3.6, radius * 3.6)
      if (!home) effects.drawBackground(ctx, view, art, tuned, profile, drive)
    }
    if (config.particles) {
      const sky = guided?.chapter === 0 ? .18 + guided.progress * .36 : 1
      for (let group = 0; group < 3; group++) {
        // Distant sparkle: treble brightens the far field slowly; hat hits add a brief glint.
        ctx.fillStyle = ink(tuned[group], (0.15 + group * .07 + art.highSlow * .16 + (group === 2 ? art.hat * .22 : 0)) * sky)
        ctx.beginPath()
        for (let i = group; i < 620 * detail * config.density; i += 3) {
          const [u, v, w, size, grain] = particles[i]
          const xx = (u * width + sin(frameTime * 0.22 + w * 20) * (3 + w * 19))
          const yy = (v * height + cos(frameTime * 0.16 + grain * 12) * 8)
          ctx.rect(xx, yy, size ** 4 * 1.7 + 0.42, size ** 4 * 1.7 + 0.42)
        }
        ctx.fill()
      }
    }

    const cueOrbit = cue && !state.reduced && cue.camera === 'Orbit'
    const cueX = cueOrbit ? Math.sin(cueAge * TAU) * 1.15 : 0
    const cueY = cueOrbit ? Math.cos(cueAge * TAU) * .32 : 0
    // Glow brightens with the music at medium speed; crescendos widen the camera's own drift.
    const glowStrength = Math.min(1.9, config.glowStrength * (0.65 + art.glow * 0.75 * Math.min(1.4, drive)))
    const motion = (guided?.motion ?? state.cameraMotion) * (audioCamera ? 0.75 + art.intensity * 0.6 : 1)
    const base = cue ? { ...config, zoom: guided ? 1 : state.zoom, auto: cue.camera !== 'Still', dragX: cueX, dragY: cueY,
      freeFlight: cue.camera !== 'Still', flyover: cue.camera !== 'Still', travel: cue.camera === 'Still' ? 0 : config.travel } : state
    const world = { ...base, glowStrength, cameraMotion: motion, zoom: (base.zoom ?? 1) * (1 + (cam.push + cam.impulse) * profile.camera), dragX: (base.dragX ?? 0) + cam.yaw * profile.camera, dragY: (base.dragY ?? 0) + cam.pitch * profile.camera }
    const sceneConfig = { ...config, glowStrength }
    // Draw one scene into a target context with its own placement, signal and colors.
    // Only the primary scene owns pointer interaction and the painting guide.
    function drawScene(index, g, v, sig, colors, primary) {
      const { cx, cy, radius } = v
      g.globalCompositeOperation = config.glow && glowStrength > 0 ? 'lighter' : 'source-over'
      if (index === 7) return tunnel(g, v, frameTime, sig, colors, world, detail)
      if (index === 8) return (liquid ??= new Liquid()).draw(g, v, frameTime, sig, colors, primary ? world : { ...world, interaction: false }, detail, step)
      if (index === 9) return landscape(g, v, frameTime, sig, colors, world, detail)
      if (index === 5) {
        g.globalCompositeOperation = 'source-over'
        const paint = state.guided ? (guidedPainting ??= new Painting(0)) : (painting ??= new Painting())
        const guide = primary && state.interaction && pointer && !state.exhibition
          ? paint.point(pointer.x, pointer.y, width, height) : null
        paint.paint(sig, colors, state.exhibition ? { ...config, frozen: Boolean(guided?.paused), paintPaused: false } : state,
          step * (state.reduced ? 0.75 : 1), detail, guide)
        paint.draw(g, width, height)
        if (primary && !paint.started && !state.exhibition) {
          const box = paint.bounds(width, height)
          const margin = Math.min(13, box.width * 0.03)
          g.strokeStyle = ink(colors[0], 0.29)
          g.lineWidth = 1
          g.strokeRect(box.x + margin, box.y + margin, box.width - margin * 2, box.height - margin * 2)
        }
        return
      }
      if (index === 6) {
        fractal(g, cx, cy, radius * camera.zoom, frameTime, sig, colors, sceneConfig, detail)
        return
      }
      const auto = world.auto && !state.reduced ? frameTime * world.cameraMotion : 0
      const yaw = (cue ? cueX : camera.x) + cam.yaw * profile.camera + (index === 0 ? -0.48 + sin(auto * 0.29) * 0.45 : index === 1 ? -0.38 + auto * 0.12
        : index === 10 ? -0.3 + (state.reduced ? 0 : frameTime * 0.09) : sin(auto * 0.2) * 0.24)
      const pitch = (cue ? cueY : camera.y) + cam.pitch * profile.camera + ([0.35, 0.86, -0.12, 0.26, -0.24][index] ?? 0.16) + sin(auto * 0.19) * 0.11
      const roll = [-0.37, -0.31, -0.22, 0.25, 0][index] ?? -0.06
      const cosY = cos(yaw), sinY = sin(yaw), cosP = cos(pitch), sinP = sin(pitch)
      const cosR = cos(roll), sinR = sin(roll)
      const distance = radius * 4.4
      // No beat shake: the audio camera moves smoothly instead.
      const dx = 0
      const dy = 0
      const project = (x, y, z) => {
        const tx = x * cosY + z * sinY
        const tz = -x * sinY + z * cosY
        const ty = y * cosP - tz * sinP
        const depth = y * sinP + tz * cosP
        const scale = distance / (distance - depth) * camera.zoom
        return [cx + dx + (tx * cosR - ty * sinR) * scale, cy + dy + (tx * sinR + ty * cosR) * scale, depth / radius]
      }
      if (index === 10) return constellation.draw(g, project, radius * 0.86, frameTime, sig, colors, sceneConfig, detail, step, state.reduced, v)
      if (index === 0 && primary && layout < 0.995) halo(g, project, radius, frameTime, sig, colors, 1 - layout, state.reduced)
      const layer = sceneLayers[index]
      if (layer && !home) layer(g, { project, a: sig, t: frameTime, c: sig.palette, radius, view: v, amount: sig.amount, gain: sig.layerGain, dt: step, yaw })
      if (index === 0 && config.sculpt && !home) {
        sculpture(g, project, radius, frameTime, sig, colors, state, detail)
      } else if (index === 1) {
        physics.dt = frozen ? 0 : Math.min(realDt, 0.033)
        physics.pointer = state.exhibition || !primary ? null : pointer
        if (sig.kickHit && !physics.shock && !state.reduced) physics.shock = { x: cx, y: cy, age: 0.18 }
        if (physics.shock) {
          physics.shock.age += physics.dt
          if (physics.shock.age >= 1) physics.shock = null
        }
        universe(g, project, radius, frameTime, sig, colors, sceneConfig, detail, physics)
      } else {
        const sceneDetail = index === 0 ? detail : detail * (0.68 + config.complexity * 0.42)
        renderers[index](g, project, radius, frameTime, sig, colors, sceneConfig, sceneDetail * (primary ? 1 : 0.8), bloomAge)
      }
    }
    // Scene Fusion: the secondary scene renders into the offscreen buffer and is composited by style.
    // Depth Blend and Cinematic place it behind the primary; the other styles lay it over the top.
    const fusion = state.fusion
    const fusing = fusion?.active && !home && !state.guided && fusion.secondary !== state.mode
    let behind = false
    let fusionView = null
    if (fusing) {
      fusionBuffer ??= makeLayer(0, 0)
      fusionGlow ??= makeLayer(1, 1)
      if (fusionBuffer.width !== pixelWidth || fusionBuffer.height !== pixelHeight) {
        fusionBuffer.width = pixelWidth
        fusionBuffer.height = pixelHeight
      }
      const g = fusionBuffer.getContext('2d')
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, pixelWidth, pixelHeight)
      g.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0)
      g.globalAlpha = 1
      splitSignal(secondarySignal, art, fusion, 'secondary')
      // The secondary plays the palette with its first two roles swapped, so the scenes contrast but agree.
      for (let c = 0; c < 3; c++) {
        secondaryColors[0][c] = tuned[1][c]; secondaryColors[1][c] = tuned[0][c]
        secondaryColors[2][c] = tuned[2][c]; secondaryColors[3][c] = tuned[3][c]
      }
      fusionView = secondaryView(state.mode, fusion.secondary, view, frameTime, art)
      drawScene(fusion.secondary, g, fusionView, secondarySignal, secondaryColors, false)
      behind = fusion.style === 'Depth Blend' || fusion.style === 'Cinematic'
      const weight = Math.min(1, fusion.blend * 2) * fusionView.fade
      if (behind) composite(ctx, fusionBuffer, fusionGlow, fusion.style, weight, view, frameTime, art)
    } else if (fusionBuffer && !fusion?.active) {
      // Release the buffers when fusion ends so repeated use cannot grow memory.
      fusionBuffer.width = fusionBuffer.height = 0
      fusionGlow.width = fusionGlow.height = 1
      fusionBuffer = fusionGlow = null
    }
    const primaryWeight = fusing ? Math.min(1, (1 - fusion.blend) * 2) : 1
    ctx.globalAlpha = primaryWeight
    drawScene(state.mode, ctx, view, fusing ? splitSignal(primarySignal, art, fusion, 'primary') : art, tuned, true)
    ctx.globalAlpha = 1
    if (fusing && !behind) composite(ctx, fusionBuffer, fusionGlow, fusion.style, Math.min(1, fusion.blend * 2) * fusionView.fade, view, frameTime, art)
    if (!home && config.particles) {
      ctx.globalCompositeOperation = config.glow ? 'lighter' : 'source-over'
      effects.drawParticles(ctx, tuned)
    }
    if (!home) echoes.draw(ctx, view, art, tuned, config, step)
    ctx.globalCompositeOperation = 'source-over'
    transition.draw(ctx, view, delta / 1000, art, tuned, state, detail)
    onFrame(a, average)
  }

  function pause() {
    running = false
    cancelAnimationFrame(raf)
  }
  function resume() {
    if (running) return
    running = true
    last = 0
    raf = requestAnimationFrame(draw)
  }
  function releasePaint(paint) {
    if (!paint) return
    paint.canvas.width = 0
    paint.history.forEach(item => { item.canvas.width = 0 })
  }
  resume()
  return {
    get painting() { return painting ??= new Painting() },
    colors: () => palette.output,
    signal: () => art,
    colorName: () => palette.name,
    guidedCanvas: () => guidedPainting?.started ? guidedPainting.canvas : null,
    clearGuided: () => { releasePaint(guidedPainting); guidedPainting = undefined },
    shock: (x, y) => { physics.shock = { x, y, age: 0 } },
    dissolve: () => transition.start(canvas, previousMode, state.mode, { ...state, transitionStyle: 'Dissolve' }),
    shatter: () => constellation.kick(2, 1.9),
    canvas: () => canvas,
    pause,
    resume,
    dispose: () => {
      pause()
      canvas.remove()
      releasePaint(painting)
      releasePaint(guidedPainting)
      if (liquid) liquid.wash.width = 0
      transition.clear()
      if (fusionBuffer) fusionBuffer.width = 0
    }
  }
}
