import p5 from 'p5'

export const scenes = [
  ['The Organism', 'Life'], ['Particle Universe', 'Energy'], ['Frequency Flow', 'Movement'],
  ['Geometric Chaos', 'Structure'], ['Sound Bloom', 'Growth']
]
export const palettes = {
  Ultraviolet: ['#7660ff', '#45edff', '#e2faff', '#e147c4'],
  Ember: ['#ff5730', '#ff9d63', '#ffe2bc', '#8f2521'],
  'Neon Dreams': ['#aa52ff', '#4affed', '#ff69d6', '#3122bc'],
  'Solar Flare': ['#ffac46', '#ff6423', '#fff2c9', '#c72d43'],
  'Ocean Depths': ['#419dff', '#26d9c3', '#94faff', '#2549ae'],
  Monochrome: ['#a4a9b0', '#e6e9ec', '#ffffff', '#676d78'],
  Cyberpunk: ['#ff417e', '#555dff', '#ffa6f6', '#ae36e0'],
  Aurora: ['#53ebaa', '#50bed1', '#e0b1ff', '#687cf1']
}

const TAU = Math.PI * 2
const { sin, cos, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
const rgb = hex => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16))
const ink = (color, opacity) => 'rgba(' + color.join(',') + ',' + Math.max(0, Math.min(1, opacity)) + ')'

let seed = 733
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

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
  const breathe = 1 + 0.025 * sin(t * 1.2) + a.bass * 0.28
  for (let j = 0; j < rings.length; j += hop) {
    const strand = []
    for (let i = 0; i < rings[j].length; i += hop) {
      const [x, y, z, phi, theta, grain] = rings[j][i]
      const lobes = sin(4 * theta + 3 * phi + t * 0.58) * sin(phi) ** 2
      const pleat = cos(6 * phi - 3 * theta + t * 0.45)
      const ruffle = sin(15 * theta + 11 * phi + t + a.mid * 4)
      const wave = a.beat * sin(phi * 11 - (1 - a.beat) * 12) * 0.095
      const r = radius * breathe * (0.75 + lobes * (0.23 + a.mid * 0.15) + pleat * 0.13 + ruffle * (0.032 + a.high * 0.09) + wave)
      const twist = theta + y * 1.1 + 0.17 * sin(t * 0.52 + phi * 3)
      const point = project(sin(phi) * cos(twist) * r + 0.12 * radius * sin(phi * 4 + t * 0.4),
        (y * 1.05 + 0.09 * sin(3 * theta) * sin(phi) ** 2) * r, sin(phi) * sin(twist) * r)
      point.push(grain)
      strand.push(point)
    }
    strands.push(strand)
    const accent = j % 17 < 4
    const phase = 0.5 + 0.5 * sin(j * 0.09 + t * 0.45)
    const thread = (accent ? bright : primary).map((channel, k) => Math.round(mix(channel, dark[k], phase * (accent ? 0.17 : 0.50))))
    ctx.strokeStyle = ink(thread, 0.18 + phase * 0.14 + a.level * 0.18)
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

function universe(ctx, project, radius, t, a, colors, config, quality) {
  const limit = config.particles ? Math.round(3200 * quality) : 320
  for (let group = 0; group < 4; group++) {
    ctx.fillStyle = ink(colors[group], [0.67, 0.55, 0.82, 0.43][group])
    ctx.strokeStyle = ink(colors[group], 0.26)
    ctx.beginPath()
    for (let i = group; i < limit; i += 4) {
      const [u, v, w, grain, arm] = particles[i]
      const branch = Math.floor(arm * 4)
      const orbit = (0.04 + u ** 0.94 * 1.88) * radius * (1 - a.bass * 0.39 + a.beat * (0.09 + u * 0.32))
      const theta = branch * TAU / 4 + u * (5.4 + a.mid * 1.5) + t * (0.14 + 0.22 * (1 - u)) + (v - 0.5) * (0.26 + u * 0.81)
      const y = (w - 0.5) * radius * (0.11 + u * 0.73) + sin(theta * 2 + t) * radius * (0.055 + a.mid * 0.1)
      const [x, sy, depth] = project(cos(theta) * orbit, y, sin(theta) * orbit)
      const size = (0.65 + grain ** 6 * 2 + a.high * 1.5) * (1 + depth * 0.27)
      const stretch = group === 1 ? size * (1.9 + a.mid * 4) : size * (1 + a.beat * 0.75)
      ctx.rect(x, sy, stretch, size)
    }
    ctx.fill()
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
    const edges = []
    for (let line = 0; line < lines; line++) {
      const strand = []
      for (let i = 0; i < 104; i++) {
        const u = i / 103 * 2 - 1
        const band = (line / lines - 0.5) * (0.36 + a.mid * 0.29)
        const phase = ribbon * 0.76 + u * (4.2 + a.mid * 3.5) - t * (0.65 + ribbon * 0.021)
        const wave = sin(phase) * (0.24 + a.bass * 0.51)
        const ripple = sin(u * 35 - t * 3 + ribbon) * (0.019 + a.high * 0.091)
        const fold = sin(phase * 0.71) * band
        const hit = a.beat * 0.23 * sin(u * 9 + a.beat * 8) * (1 - Math.abs(u))
        strand.push(project(u * radius * 2.4, radius * (wave + ripple + fold + (ribbon - 2) * 0.19 + hit), radius * (band * cos(phase) + ribbon * 0.18 - 0.36)))
      }
      const grad = ctx.createLinearGradient(strand[0][0], 0, strand.at(-1)[0] + 0.001, 0)
      const opacity = (line % 7 === 0 ? 0.64 : 0.19) + a.level * 0.16
      grad.addColorStop(0, ink(colors[3], 0))
      grad.addColorStop(0.32, ink(colors[ribbon % 4], opacity))
      grad.addColorStop(0.64, ink(colors[(ribbon + 1) % 4], opacity))
      grad.addColorStop(1, ink(colors[2], 0))
      path(ctx, strand)
      ctx.strokeStyle = grad
      ctx.lineWidth = line % 7 === 0 ? 1.2 : 0.52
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
    wash.addColorStop(0.34, ink(colors[ribbon % 4], 0.045 + a.level * 0.10))
    wash.addColorStop(0.7, ink(colors[(ribbon + 1) % 4], 0.07 + a.high * 0.12))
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
      const orbit = radius * (0.44 + ring * 0.19 + a.beat * 0.2)
      return project(cos(angle) * orbit, sin(angle * 2 + ring) * radius * (0.15 + a.mid * 0.25), sin(angle) * orbit)
    })
    path(ctx, points, true)
    ctx.strokeStyle = ink(colors[ring % 4], 0.19 + a.high * 0.32)
    ctx.lineWidth = ring % 2 ? 1 : 0.65
    ctx.stroke()
  }
  const limit = Math.round((config.particles ? 420 : 125) * quality)
  for (let i = 0; i < limit; i++) {
    const [u, v, w, grain, arm] = particles[i]
    const band = i % 3
    const response = [a.bass, a.mid, a.high][band]
    const angle = Math.floor(u * 8) * TAU / 8 + t * (0.12 + band * 0.06) + a.beat * u * 0.72
    const orbit = radius * (0.16 + Math.floor(v * 9) * 0.15 + a.beat * w * 0.56)
    const height = radius * (Math.floor(w * 13) / 6 - 1 + sin(angle * 3 + t + arm) * 0.11)
    const size = radius * (0.011 + (1 - band * 0.24) * grain ** 5 * 0.15) * (1 + response * 1.6)
    const spin = t * (0.3 + a.mid * 0.62) + u * TAU
    const shape = solids[band]
    const vertices = shape.vertices.map(([x, y, z]) => project(
      cos(angle) * orbit + (x * cos(spin) - z * sin(spin)) * size,
      height + (y * cos(spin * 0.73) - z * sin(spin * 0.73)) * size,
      sin(angle) * orbit + (x * sin(spin) + z * cos(spin)) * size
    ))
    ctx.beginPath()
    for (const [from, to] of shape.edges) {
      ctx.moveTo(...vertices[from].slice(0, 2))
      ctx.lineTo(...vertices[to].slice(0, 2))
    }
    ctx.strokeStyle = ink(colors[band], 0.21 + grain * 0.46 + response * 0.22)
    ctx.lineWidth = 0.55 + grain * 0.63
    ctx.stroke()
  }
}

function bloom(ctx, project, radius, t, a, colors, config, quality, bloomAge) {
  const strands = Math.round(18 * quality)
  const rotation = t * 0.075
  for (let layer = 0; layer < 5; layer++) {
    const petals = [11, 11, 8, 8, 5][layer]
    const scale = radius * (1.29 - layer * 0.2) * (1 + a.bass * 0.35)
    for (let petal = 0; petal < petals; petal++) {
      const angle = petal * TAU / petals + rotation * (layer % 2 ? -0.6 : 1) + layer * 0.33
      for (let vein = 0; vein < strands; vein++) {
        const points = []
        const edge = vein / Math.max(1, strands - 1) * 2 - 1
        for (let i = 0; i < 56; i++) {
          const u = i / 55
          const widening = sin(PI * u) ** 1.45
          const theta = angle + u * (0.45 + 0.29 * sin(t * 0.41 + layer)) + edge * widening * (0.33 + a.mid * 0.23)
          const r = scale * (0.045 + u * (0.92 - Math.abs(edge) * 0.17) + sin(u * 55 - t * 3) * 0.027 * a.high)
          const z = (sin(u * PI * 1.5 + layer * 0.3) * 0.19 + layer * 0.045) * scale
          points.push(project(cos(theta) * r, sin(theta) * r, z))
        }
        path(ctx, points)
        ctx.strokeStyle = ink(colors[layer % 4], (vein % 5 === 0 ? 0.58 : 0.21) + a.level * 0.13)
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

const renderers = [organism, universe, flow, chaos, bloom]

export function mountArt(target, state, audio, onFrame) {
  let instance
  let frameTime = 0
  let bloomAge = 2
  let previousMode = 0
  let outgoing = 0
  let transition = 1
  let quality = 1
  let average = 16.7
  let reset = -1
  const camera = { x: 0, y: 0, zoom: 1 }
  const palette = palettes[state.palette].map(rgb)
  let layout = 0
  const density = () => state.quality === 'High' ? Math.min(2, devicePixelRatio) : Math.min(1.35, devicePixelRatio)

  instance = new p5(p => {
    p.setup = () => {
      target.closest('main').hidden = false
      p.pixelDensity(density())
      const canvas = p.createCanvas(target.clientWidth, target.clientHeight)
      canvas.parent(target)
      canvas.elt.setAttribute('aria-hidden', 'true')
    }
    p.windowResized = () => p.resizeCanvas(target.clientWidth, target.clientHeight)
    p.draw = () => {
      const realDt = Math.min(0.07, p.deltaTime / 1000 || 1 / 60)
      average = mix(average, p.deltaTime || 16.7, 0.025)
      if (state.quality === 'Auto' && p.frameCount % 90 === 0) {
        if (average > 23) quality = Math.max(0.48, quality - 0.16)
        else if (average < 18) quality = Math.min(1, quality + 0.08)
      }
      const detail = state.quality === 'Low' ? 0.48 : state.quality === 'High' ? 1 : quality
      if (p.pixelDensity() !== density()) p.pixelDensity(density())
      const a = audio.frame(performance.now() / 1000, state.sensitivity, realDt)
      if (state.reset !== reset) {
        reset = state.reset
        frameTime = 0
        bloomAge = 2
        camera.x = 0
        camera.y = 0
        camera.zoom = 1
      }
      frameTime += realDt * (state.reduced ? 0.26 : 1) * (0.63 + state.intensity * 0.37)
      bloomAge = a.onset && !state.reduced ? 0 : bloomAge + realDt
      if (previousMode !== state.mode) {
        outgoing = previousMode
        previousMode = state.mode
        transition = 0
      }
      transition = Math.min(1, transition + realDt * (state.reduced ? 12 : 1.35))
      const colors = palettes[state.palette].map(rgb)
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) palette[i][j] = mix(palette[i][j], colors[i][j], realDt * 4)
      const tuned = palette.map(color => color.map(channel => Math.round(channel)))
      tuned[0] = tuned[0].map((value, channel) => Math.round(mix(value, tuned[1][channel], a.centroid * 0.55)))
      const art = {}
      for (const key of ['bass', 'mid', 'high', 'level', 'beat']) art[key] = Math.min(1, a[key] * state.intensity)
      if (state.reduced) art.beat *= 0.2

      const ctx = p.drawingContext
      const { width, height } = p
      const home = !state.started
      const wide = width >= 860
      layout = mix(layout, home ? 0 : 1, 1 - Math.exp(-realDt * (state.reduced ? 25 : 4.8)))
      const cx = width * mix(wide ? 0.72 : 0.50, 0.50, layout)
      const cy = height * mix(wide ? 0.49 : 0.32, 0.47, layout)
      const radius = Math.min(width * mix(wide ? 0.247 : 0.37, 0.35, layout), height * mix(wide ? 0.395 : 0.25, 0.37, layout))
      const ease = 1 - Math.exp(-realDt * 5)
      camera.x = mix(camera.x, state.dragX + (state.reduced ? 0 : state.pointerX * 0.14), ease)
      camera.y = mix(camera.y, state.dragY + (state.reduced ? 0 : state.pointerY * 0.13), ease)
      camera.zoom = mix(camera.zoom, state.zoom * (1 + (state.auto && !state.reduced ? art.bass * 0.075 : 0)), ease)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = state.trails && !home && !state.reduced ? 'rgba(5,5,8,0.39)' : '#050508'
      ctx.fillRect(0, 0, width, height)

      if (state.glow) {
        const field = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.8)
        field.addColorStop(0, ink(tuned[3], 0.15 + art.level * 0.12))
        field.addColorStop(0.48, ink(tuned[0], 0.14 + art.level * 0.08))
        field.addColorStop(1, ink(tuned[3], 0))
        ctx.fillStyle = field
        ctx.fillRect(0, 0, width, height)
      }
      if (state.particles) {
        for (let group = 0; group < 3; group++) {
          ctx.fillStyle = ink(tuned[group], 0.17 + group * 0.08 + art.high * 0.12)
          ctx.beginPath()
          for (let i = group; i < 620 * detail; i += 3) {
            const [u, v, w, size, grain] = particles[i]
            const xx = (u * width + sin(frameTime * 0.22 + w * 20) * (3 + w * 19))
            const yy = (v * height + cos(frameTime * 0.16 + grain * 12) * 8)
            ctx.rect(xx, yy, size ** 4 * 1.7 + 0.42, size ** 4 * 1.7 + 0.42)
          }
          ctx.fill()
        }
      }

      function drawScene(index, alpha) {
        if (alpha <= 0) return
        const auto = state.auto && !state.reduced ? frameTime : 0
        const yaw = camera.x + (index === 0 ? -0.48 + sin(auto * 0.29) * 0.45 : index === 1 ? -0.38 + auto * 0.12 : sin(auto * 0.2) * 0.24)
        const pitch = camera.y + [0.35, 0.86, -0.12, 0.26, -0.24][index] + sin(auto * 0.19) * 0.11
        const roll = [-0.37, -0.31, -0.22, 0.25, 0][index]
        const cosY = cos(yaw), sinY = sin(yaw), cosP = cos(pitch), sinP = sin(pitch)
        const cosR = cos(roll), sinR = sin(roll)
        const distance = radius * 4.4
        const jitter = state.auto && !state.reduced ? art.beat * 2.5 : 0
        const dx = sin(frameTime * 41) * jitter
        const dy = cos(frameTime * 37) * jitter
        const project = (x, y, z) => {
          const tx = x * cosY + z * sinY
          const tz = -x * sinY + z * cosY
          const ty = y * cosP - tz * sinP
          const depth = y * sinP + tz * cosP
          const scale = distance / (distance - depth) * camera.zoom
          return [cx + dx + (tx * cosR - ty * sinR) * scale, cy + dy + (tx * sinR + ty * cosR) * scale, depth / radius]
        }
        ctx.globalAlpha = alpha
        ctx.globalCompositeOperation = state.glow ? 'lighter' : 'source-over'
        renderers[index](ctx, project, radius, frameTime, art, tuned, state, detail, bloomAge)
      }
      const amount = transition * transition * (3 - 2 * transition)
      if (amount < 1) drawScene(outgoing, 1 - amount)
      drawScene(state.mode, amount)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      onFrame(a, average)
    }
  })

  return {
    canvas: () => target.querySelector('canvas'),
    pause: () => instance.noLoop(),
    resume: () => instance.loop(),
    dispose: () => instance.remove()
  }
}
