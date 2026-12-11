import { ink, makeLayer, tone } from './studio-art.js'

const TAU = Math.PI * 2
const { sin, cos, hypot } = Math
const wrap = (n, size) => ((n % size) + size) % size

export function tunnel(ctx, view, t, a, colors, s, quality) {
  const { width, height, cx, cy } = view
  const size = hypot(width, height) * .51
  const speed = s.reduced ? 0 : s.travel
  const phase = t * speed * .35
  const sides = Math.round(6 + s.complexity * 16)
  const count = Math.round(23 + quality * 17)
  const aimX = s.auto && !s.reduced ? sin(t * .29) * width * .09 * s.cameraMotion : 0
  const aimY = s.auto && !s.reduced ? cos(t * .23) * height * .07 * s.cameraMotion : 0
  const steerX = s.freeFlight ? sin(s.dragX + s.pointerX * .4) * width * .24 : 0
  const steerY = s.freeFlight ? sin(s.dragY + s.pointerY * .4) * height * .23 : 0
  ctx.save()
  ctx.lineJoin = 'round'
  const index = Math.floor(phase)
  let ringCount = 0
  const rimTone = [0, 0, 0]
  const bandTone = [0, 0, 0]
  for (let layer = count; layer >= 0; layer--) {
    const z = layer + 1 - (phase - index)
    const id = layer + index
    const perspective = 2.4 / (z + 1.5)
    const ripple = Math.exp(-((z - (1 - a.beat) * 28) ** 2) / 13) * a.beat
    const r = size * perspective * (1 + a.bass * .6 + ripple * .7) * s.zoom
    const x = cx + (aimX + steerX + sin(id * .22) * width * .043) * (1 - perspective * .65)
    const y = cy + (aimY + steerY + cos(id * .21) * height * .035) * (1 - perspective * .65)
    const spin = id * .12 + sin(id * .17 + t * .31) * (.2 + a.mid * 1.3) + t * .17
    const vertices = Array.from({ length: sides }, (_, i) => {
      const theta = i / sides * TAU + spin
      // Treble adds a fine shimmer to the ring edges.
      const rr = r * (1 + sin(theta * 3 + id * .42) * (.04 + a.bass * .18 + a.snare * .1) + sin(theta * 11 + t * 7 + id) * (a.high * .035 + a.hat * .02))
      return [x + cos(theta) * rr, y + sin(theta) * rr]
    })
    const alpha = Math.min(1, z / 2) * Math.max(0, 1 - z / (count + 3)) ** 1.45
    const info = rings[ringCount] ??= {}
    Object.assign(info, { x, y, r, spin, alpha, perspective, z, id })
    ringCount++
    // Rings sit on a continuous gradient that scrolls toward the viewer as the palette evolves.
    const band = id / 5 + t * .05
    const from = Math.floor(band)
    const step = band - from
    const baseColor = tone(bandTone, colors[wrap(from, 4)], colors[wrap(from + 1, 4)], step * step * (3 - 2 * step))
    const flash = Math.min(.65, ripple * a.colorPulse * 1.8)
    for (let c = 0; c < 3; c++) rimTone[c] = Math.round(baseColor[c] + (colors[2][c] - baseColor[c]) * flash)
    const color = rimTone
    ctx.beginPath()
    vertices.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))
    ctx.closePath()
    if (s.glow && s.glowStrength > 0) {
      ctx.lineWidth = 4 + perspective * 8
      ctx.strokeStyle = ink(color, alpha * (.055 + ripple * .17) * s.glowStrength)
      ctx.stroke()
    }
    ctx.lineWidth = .75 + perspective * 2.2
    ctx.strokeStyle = ink(color, alpha * (.56 + ripple * .44))
    ctx.stroke()
    if (!s.particles) continue
    for (let i = 0; i < sides; i += 2) {
      const [px, py] = vertices[i]
      ctx.fillStyle = ink(colors[2], alpha * (.32 + a.high * .6))
      const dot = .7 + perspective * (1.4 + a.high * 3)
      ctx.fillRect(px, py, dot, dot)
      ctx.strokeStyle = ink(color, alpha * (.10 + a.high * .27))
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(px + (px - x) * perspective * .31, py + (py - y) * perspective * .31)
      ctx.stroke()
    }
  }
  tunnelLayers(ctx, view, t, a, s, ringCount, speed, size, count)
  ctx.restore()
}

const rings = []
const gate = { start: -99 }
const streams = Array.from({ length: 140 }, (_, i) => ({ angle: (i * 2.39996) % TAU, offset: ((i * 0.618034) % 1), reach: 0.55 + ((i * 0.377) % 1) * 0.4 }))
// Tunnel layers: counter-rotating inner rings, longitudinal energy struts with pulses travelling toward
// the viewer, particle streams, a light gate after major kicks and dust at the vanishing point.
function tunnelLayers(ctx, view, t, a, s, ringCount, speed, size, count) {
  const vis = (color, alpha) => ink(color, alpha * (a.layerGain ?? 1))
  const c = a.palette
  if (!c || ringCount < 2) return
  const amount = a.amount ?? 1
  ctx.lineWidth = 0.8
  for (let i = 0; i < ringCount; i += 2) {
    const ring = rings[i]
    ctx.beginPath()
    const sides = 6
    for (let k = 0; k <= sides; k++) {
      const th = k / sides * TAU - ring.spin * 1.6
      const r = ring.r * (0.6 + a.midSlow * 0.12)
      k ? ctx.lineTo(ring.x + cos(th) * r, ring.y + sin(th) * r) : ctx.moveTo(ring.x + cos(th) * r, ring.y + sin(th) * r)
    }
    ctx.strokeStyle = vis(c.secondary, ring.alpha * (0.28 + a.glow * 0.25))
    ctx.stroke()
  }
  const spokes = Math.max(3, Math.round(4 * Math.min(1.5, amount)))
  const architecture = t * 0.08
  ctx.beginPath()
  const lit = []
  for (let i = 1; i < ringCount; i++) {
    const p = rings[i - 1], q = rings[i]
    for (let k = 0; k < spokes; k++) {
      const th = k / spokes * TAU + architecture
      ctx.moveTo(p.x + cos(th) * p.r, p.y + sin(th) * p.r)
      ctx.lineTo(q.x + cos(th) * q.r, q.y + sin(th) * q.r)
      if (((q.id + Math.floor(t * 5)) % 9) === 0) lit.push(q, th)
    }
  }
  ctx.lineWidth = 1
  ctx.strokeStyle = vis(c.secondary2, 0.12 + a.glow * 0.18)
  ctx.stroke()
  ctx.beginPath()
  for (let i = 0; i < lit.length; i += 2) {
    const q = lit[i], th = lit[i + 1]
    const sz = 1.5 + q.perspective * 3
    ctx.rect(q.x + cos(th) * q.r - sz / 2, q.y + sin(th) * q.r - sz / 2, sz, sz)
  }
  ctx.fillStyle = vis(c.spark, 0.5 + a.highSlow * 0.4)
  ctx.fill()
  // Particles stream past the viewer at the speed of travel.
  const far = rings[0], near = rings[ringCount - 1]
  ctx.beginPath()
  for (let i = 0; i < Math.min(streams.length, Math.round(90 * amount)); i++) {
    const p = streams[i]
    const z = ((p.offset * (count + 1) - t * Math.max(0.25, speed) * 0.35 * 2.2) % (count + 1) + (count + 1)) % (count + 1) + 1
    const perspective = 2.4 / (z + 1.5)
    const f = Math.min(1, perspective / near.perspective)
    const x = far.x + (near.x - far.x) * f, y = far.y + (near.y - far.y) * f
    const r = size * perspective * p.reach * s.zoom
    const sz = 0.8 + perspective * 4 + a.hat * 2
    ctx.rect(x + cos(p.angle) * r - sz / 2, y + sin(p.angle) * r - sz / 2, sz, sz)
  }
  ctx.fillStyle = vis(c.primary2, 0.45 + a.high * 0.35)
  ctx.fill()
  // A bright gate rushes toward the viewer after a major kick or a climax.
  if ((a.kickHit || a.climax) && t - gate.start > 0.6) gate.start = t
  const gz = count + 1 - (t - gate.start) * Math.max(0.6, speed) * 0.35 * 6
  if (gz > 1) {
    const perspective = 2.4 / (gz + 1.5)
    const f = Math.min(1, perspective / near.perspective)
    const r = size * perspective * (1 + a.bass * 0.6) * s.zoom
    ctx.beginPath()
    ctx.arc(far.x + (near.x - far.x) * f, far.y + (near.y - far.y) * f, r, 0, TAU)
    ctx.lineWidth = 1 + perspective * 6
    ctx.strokeStyle = vis(c.accent, Math.min(1, perspective * 1.4) * 0.5)
    ctx.stroke()
  }
  ctx.beginPath()
  for (let i = 0; i < Math.round(30 * amount); i++) {
    const th = i * 2.39996 + t * 0.2
    const r = far.r * (0.2 + (i % 7) / 7) * 1.4
    ctx.rect(far.x + cos(th) * r, far.y + sin(th) * r, 1.2, 1.2)
  }
  ctx.fillStyle = vis(c.deepLight, 0.25 + a.highSlow * 0.3)
  ctx.fill()
}

export class Liquid {
  wash = makeLayer(128, 80)
  washContext = this.wash.getContext('2d')
  pigments = this.washContext.createImageData(this.wash.width, this.wash.height)

  paintWash(ctx, view, t, a, colors, s, quality) {
    const { width, height } = this.wash
    const pixels = this.pigments.data
    if (Math.floor(t * 24) !== this.washFrame) {
      this.washFrame = Math.floor(t * 24)
      const time = t * s.liquidFlow * .26
      const midMix = Math.min(.6, (a.midSlow ?? 0) * .6)
      const light = a.glow ?? 0
      for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
        const x = i / width * 2 - 1
        const y = j / height * 2 - 1
        const swell = sin(x * 2.6 + time) * (.4 + a.bass * .62)
        const u = x + sin(y * 4.8 + swell * 2 - time) * (.25 + a.mid * .42) + sin(y * 2.7 + x * 2 - time * .7) * .11
        const v = y + sin(u * 5 + time * .8) * .35
        const fold = sin(v * (8 + a.high * 3) + sin(u * 7 - time) * 2.5 + swell * 2)
        const sheen = (.5 + .5 * sin(fold * 6.3 + u * 4.1)) ** 3
        const f = .5 + .5 * sin(u * 3 - v * 2 + time)
        const g = (.5 + .5 * cos(v * 6 + u * 3 - time)) ** 3
        // Mids shift how the two main currents mix; glow lights the sheen.
        const mixed = f * (1 - midMix) + midMix * (.5 + .5 * sin(u * 2 + time * .5))
        const k = (j * width + i) * 4
        for (let channel = 0; channel < 3; channel++) {
          pixels[k + channel] = (colors[0][channel] * mixed + colors[1][channel] * (1 - mixed)) * (.55 + (.2 + light * .25) * sheen)
            + colors[3][channel] * g * .3 + colors[2][channel] * sheen * sheen * .22
        }
        pixels[k + 3] = (18 + 68 * sheen + 25 * g) * (.72 + a.level * .48)
      }
      this.washContext.putImageData(this.pigments, 0, 0)
    }
    ctx.save()
    ctx.imageSmoothingEnabled = true
    ctx.globalAlpha = .65 + quality * .35
    ctx.drawImage(this.wash, 0, 0, view.width, view.height)
    ctx.restore()
  }

  points = Array.from({ length: 1600 }, (_, i) => ({
    x: wrap(i * .61803399, 1), y: wrap(i * .75487767, 1), vx: 0, vy: 0
  }))

  vortices = [[0.3, 0.4], [0.7, 0.6], [0.5, 0.3], [0.4, 0.7]]
  vortexCount = 0
  vortexStrength = 0
  pressure = 1

  draw(ctx, view, t, a, colors, s, quality, dt) {
    const { width, height } = view
    this.paintWash(ctx, view, t, a, colors, s, quality)
    const amount = a.amount ?? 1
    this.vortexCount = Math.min(4, Math.round(1 + 2 * amount))
    this.vortexStrength = (0.35 + (a.midSlow ?? 0) * 1.1) * Math.min(1, amount + 0.3)
    for (let k = 0; k < 4; k++) {
      this.vortices[k][0] = 0.5 + 0.32 * sin(t * 0.05 * (k + 1) + k * 2.1)
      this.vortices[k][1] = 0.5 + 0.3 * cos(t * 0.04 * (k + 2) + k * 1.3)
    }
    if (a.kickHit || a.climax) this.pressure = 0
    this.pressure = Math.min(1, this.pressure + dt * 0.9)
    const aspect = width / height
    const limit = Math.floor((520 + 1080 * s.density) * quality)
    const pointer = s.interaction && !s.exhibition ? s.stagePointer : null
    const speed = dt * s.liquidFlow * (.07 + .32 * a.level)
    const turbulence = 1 + a.mid * 3.4
    ctx.save()
    ctx.lineCap = 'round'
    for (let group = 0; group < 4; group++) {
      const tone = colors[group]
      ctx.beginPath()
      for (let i = group; i < limit; i += 4) {
        const p = this.points[i]
        const x = p.x
        const y = p.y
        const field = sin(x * 8.1 + cos(y * 6.4 - t * .29) * turbulence + t * .21)
        const curl = cos(y * 9.3 + sin(x * 8 + t * .17) * turbulence)
        const dx = x - .5
        const dy = y - .5
        let u = field * .72 - dy * 1.2 + dx * a.bass
        let v = curl * .72 + dx * 1.2 + dy * a.bass
        for (let k = 0; k < this.vortexCount; k++) {
          const vx = x - this.vortices[k][0], vy = y - this.vortices[k][1]
          const pull = this.vortexStrength * Math.exp(-(vx * vx + vy * vy) * 30)
          u += -vy * pull * 7
          v += vx * pull * 7
        }
        if (this.pressure < 1) {
          const dist = Math.hypot(dx, dy) || 1
          const push = Math.exp(-((dist - this.pressure * 0.8) ** 2) * 220) * (1 - this.pressure) * 3
          u += dx / dist * push
          v += dy / dist * push
        }
        if (pointer) {
          const px = x - pointer.x / width
          const py = y - pointer.y / height
          const push = Math.exp(-24 * (px * px + py * py)) * (pointer.drag ? 3.4 : 1.5) * s.force
          u += (px - py) * push
          v += (px + py) * push
        }
        const ripple = sin((x + y) * 55 - t * 3) * (a.high * .2 + a.hat * .08)
        const smoothing = 1 - Math.exp(-dt * (3 + a.bass * 7))
        p.vx += (u + ripple - p.vx) * smoothing
        p.vy += (v - ripple - p.vy) * smoothing
        p.x = wrap(x + p.vx * speed / Math.max(.7, aspect), 1)
        p.y = wrap(y + p.vy * speed, 1)
        const len = 24 + (i % 9) * 4.7 + a.bass * 48
        ctx.moveTo(x * width, y * height)
        ctx.quadraticCurveTo(x * width + p.vx * len * .47, y * height + p.vy * len * .42,
          x * width + p.vx * len + ripple * 8, y * height + p.vy * len)
      }
      if (s.glow && s.glowStrength > 0) {
        ctx.lineWidth = 5 + a.bass * 6
        ctx.strokeStyle = ink(tone, (.03 + a.level * .025) * s.glowStrength)
        ctx.stroke()
      }
      ctx.lineWidth = group === 2 ? .65 : 1.3 + a.bass * 1.3
      ctx.strokeStyle = ink(tone, .13 + a.high * .34)
      ctx.stroke()
    }
    this.layers(ctx, view, t, a, limit)
    ctx.restore()
  }

  // Liquid layers: visible vortices, glowing particles carried by the flow, the pressure ring
  // and slow background currents.
  layers(ctx, view, t, a, limit) {
    const vis = (color, alpha) => ink(color, alpha * (a.layerGain ?? 1))
    const c = a.palette
    if (!c) return
    const { width, height } = view
    ctx.lineWidth = 0.7
    for (let k = 0; k < this.vortexCount; k++) {
      const [vx, vy] = this.vortices[k]
      ctx.beginPath()
      for (let i = 0; i <= 48; i++) {
        const th = i / 48 * TAU * 2.5 + t * (0.6 + (a.midSlow ?? 0))
        const r = (4 + i * 1.4) * (1 + a.bass * 0.4)
        i ? ctx.lineTo(vx * width + cos(th) * r, vy * height + sin(th) * r) : ctx.moveTo(vx * width + cos(th) * r, vy * height + sin(th) * r)
      }
      ctx.strokeStyle = vis(c.secondary2, 0.08 + (a.midSlow ?? 0) * 0.2)
      ctx.stroke()
    }
    ctx.beginPath()
    const step = Math.max(6, Math.round(16 / Math.max(0.3, a.amount ?? 1)))
    for (let i = 0; i < limit; i += step) {
      const p = this.points[i]
      const sz = 1.2 + (a.high ?? 0) * 2 + (a.hat ?? 0) * 1.5
      ctx.rect(p.x * width - sz / 2, p.y * height - sz / 2, sz, sz)
    }
    ctx.fillStyle = vis(c.spark, 0.5 + (a.highSlow ?? 0) * 0.3)
    ctx.fill()
    if (this.pressure < 1) {
      ctx.beginPath()
      ctx.ellipse(width / 2, height / 2, this.pressure * 0.8 * width, this.pressure * 0.8 * height, 0, 0, TAU)
      // A broad, soft swell rather than a hard outline.
      ctx.lineWidth = 10 + (1 - this.pressure) * 26
      ctx.strokeStyle = vis(c.accent, (1 - this.pressure) ** 2 * 0.09)
      ctx.stroke()
    }
    ctx.lineWidth = 18
    for (let k = 0; k < 3; k++) {
      ctx.beginPath()
      for (let i = 0; i <= 40; i++) {
        const x = i / 40 * width
        const y = height * (0.25 + k * 0.25) + sin(i * 0.25 + t * 0.12 + k * 2) * height * 0.06
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
      }
      ctx.strokeStyle = vis(c.deepLight, 0.025 + (a.atmosphere ?? 0) * 0.04)
      ctx.stroke()
    }
  }
}

export function landscape(ctx, view, t, a, colors, s, quality) {
  const { width, height, radius, cx } = view
  const rows = Math.round(17 + 25 * s.complexity * quality)
  const columns = Math.round(24 + 48 * s.complexity * quality)
  const travel = s.flyover && !s.reduced ? t * .32 + sin(t * .22) * .37 : 0
  const yaw = Math.max(-.65, Math.min(.65, s.dragX + (s.auto && !s.reduced ? sin(t * .15) * .22 * s.cameraMotion : 0)))
  const horizon = height * (.29 + Math.max(-.12, Math.min(.17, s.dragY * .13)))
  const ridge = (x, z) => {
    const bank = Math.abs(x + sin(z * .45) * .29)
    const mountain = Math.max(0, bank - .19) * (1.15 + .65 * sin(z * .63 + x * 4))
    const wave = a.beat * Math.exp(-((z - (1 - a.beat) * 7) ** 2) / .45)
    // Bass lifts the near ground most, mids the middle distance, treble the far ridges.
    const near = Math.max(0, 1 - (z - .55) / 4)
    const middle = Math.exp(-((z - 3.5) ** 2) / 3)
    const distant = Math.min(1, Math.max(0, (z - 3) / 4))
    return mountain * (.5 + a.bass * (.55 + near * .9)) + sin(x * 12 + z * 1.8 + a.mid * 2) * (.04 + a.mid * (.08 + middle * .25))
      + sin(x * 47 - z * 7) * (a.high * (.03 + distant * .12) + a.hat * .03) + wave * .45
  }
  // Sky: shadow role overhead, secondary at the horizon, with a low highlight "sun" that tracks the palette.
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + radius * .5)
  sky.addColorStop(0, ink(colors[3], 0))
  sky.addColorStop(.62, ink(colors[3], .08 + (a.atmosphere ?? 0) * .14))
  sky.addColorStop(1, ink(colors[1], .14 + a.bass * .08))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, horizon + radius * .5)
  const sunX = cx + Math.sin(t * .05) * width * .12
  const sunY = horizon + radius * .18
  const sun = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, radius * .9)
  sun.addColorStop(0, ink(colors[2], .22 + a.level * .12 + (a.glow ?? 0) * .3))
  sun.addColorStop(.25, ink(colors[1], .12))
  sun.addColorStop(1, ink(colors[1], 0))
  ctx.fillStyle = sun
  ctx.fillRect(sunX - radius * .9, sunY - radius * .9, radius * 1.8, radius * 1.8)
  landscapeBackdrop(ctx, view, t, a, horizon, yaw)
  const haze = ctx.createRadialGradient(cx, horizon + height * .11, 0, cx, horizon, width * .43)
  haze.addColorStop(0, ink(colors[1], .15 + a.level * .12))
  haze.addColorStop(.32, ink(colors[0], .13))
  haze.addColorStop(1, ink(colors[3], 0))
  ctx.fillStyle = haze
  ctx.fillRect(0, 0, width, height)
  let prior
  const elevationTone = [0, 0, 0]
  for (let j = rows; j >= 0; j--) {
    const z = .55 + j / rows * 7.7
    const perspective = 1.5 / z * s.zoom
    const fog = (1 - j / (rows + 1)) ** 1.14
    const row = Array.from({ length: columns + 1 }, (_, i) => {
      const x = i / columns * 2.9 - 1.45
      const elevation = ridge(x, z + travel)
      return [cx + (x - yaw) * radius * 1.48 * perspective + yaw * width * .15,
        horizon + (1.06 - elevation * .78) * radius * perspective, elevation]
    })
    ctx.beginPath()
    row.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
    ctx.lineWidth = .63 + fog * .49
    const tint = 1 - j / rows
    for (let c = 0; c < 3; c++) {
      const near = colors[0][c] + (colors[1][c] - colors[0][c]) * tint
      elevationTone[c] = Math.round(near + (colors[3][c] - near) * (1 - tint) * .35)
    }
    ctx.strokeStyle = ink(j % 7 === 0 ? colors[2] : elevationTone, .12 + fog * .64)
    ctx.stroke()
    if (prior) {
      ctx.beginPath()
      for (let i = 0; i <= columns; i += 2) {
        ctx.moveTo(row[i][0], row[i][1])
        ctx.lineTo(prior[i][0], prior[i][1])
      }
      ctx.lineWidth = .62
      ctx.strokeStyle = ink(colors[1], .07 + fog * .32)
      ctx.stroke()
    }
    prior = row
  }
  landscapeLayers(ctx, view, t, a, s, ridge, horizon, yaw, travel)
}

// Distant ranges behind the terrain, with parallax and fine treble detail on their ridges.
function landscapeBackdrop(ctx, view, t, a, horizon, yaw) {
  const vis = (color, alpha) => ink(color, alpha * (a.layerGain ?? 1))
  const c = a.palette
  if (!c) return
  const { width, radius } = view
  for (let layer = 0; layer < 2; layer++) {
    ctx.beginPath()
    ctx.moveTo(0, horizon + radius * 0.4)
    for (let i = 0; i <= 80; i++) {
      const u = i / 80
      const x = u * width
      const k = u * (6 + layer * 4) + yaw * (1.5 - layer * 0.6) + layer * 3
      const h = (0.55 + 0.45 * sin(k) * sin(k * 0.37 + 1.3)) * radius * (0.32 - layer * 0.1) + sin(k * 9 + t * 0.3) * radius * 0.012 * a.high
      ctx.lineTo(x, horizon + radius * (0.4 - layer * 0.06) - h)
    }
    ctx.lineTo(width, horizon + radius * 0.4)
    ctx.closePath()
    ctx.fillStyle = vis(c.deepLight, 0.05 + layer * 0.03 + (a.atmosphere ?? 0) * 0.05)
    ctx.fill()
    ctx.lineWidth = 0.8
    ctx.strokeStyle = vis(c.secondary, 0.1 + (a.glow ?? 0) * 0.15)
    ctx.stroke()
  }
}

const fireflies = Array.from({ length: 80 }, (_, i) => [((i * 0.618034) % 1) * 2.8 - 1.4, 0.7 + ((i * 0.381966) % 1) * 7, (i * 0.7548) % 1])
// Landscape layers: a glowing river along the valley with a light pulse after major kicks,
// fireflies above the terrain and floating rings in the sky.
function landscapeLayers(ctx, view, t, a, s, ridge, horizon, yaw, travel) {
  const vis = (color, alpha) => ink(color, alpha * (a.layerGain ?? 1))
  const c = a.palette
  if (!c) return
  const { width, radius, cx } = view
  const amount = a.amount ?? 1
  const place = (x, z, lift = 0) => {
    const perspective = 1.5 / z * s.zoom
    const elevation = ridge(x, z + travel) + lift
    return [cx + (x - yaw) * radius * 1.48 * perspective + yaw * width * .15, horizon + (1.06 - elevation * .78) * radius * perspective, perspective]
  }
  const river = []
  for (let i = 0; i <= 60; i++) {
    const z = 0.6 + i / 60 * 7.5
    river.push(place(-sin((z + travel) * 0.45) * 0.29, z, 0.02))
  }
  ctx.beginPath()
  river.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.lineWidth = 4 + (a.bassSlow ?? 0) * 5
  ctx.strokeStyle = vis(c.secondary2, 0.12 + (a.glow ?? 0) * 0.2)
  ctx.stroke()
  ctx.lineWidth = 1.2
  ctx.strokeStyle = vis(c.spark, 0.35 + (a.glow ?? 0) * 0.3)
  ctx.stroke()
  ctx.beginPath()
  const pulse = (a.lightWave ?? 0) > 0.02 ? (a.waveFront ?? 1) * 60 : -99
  for (let i = 0; i < river.length; i++) {
    const flowing = ((i * 0.5 - t * 3) % 6 + 6) % 6 < 0.6
    const lit = Math.abs(i - pulse) < 3
    if (!flowing && !lit) continue
    const [x, y, p] = river[i]
    const sz = (lit ? 4 : 2) * (0.6 + p)
    ctx.rect(x - sz / 2, y - sz / 2, sz, sz)
  }
  ctx.fillStyle = vis(c.accent, 0.6)
  ctx.fill()
  ctx.beginPath()
  for (let i = 0; i < Math.min(fireflies.length, Math.round(50 * amount)); i++) {
    const [x, z, w] = fireflies[i]
    const zz = ((z - travel * 0.4) % 7.5 + 7.5) % 7.5 + 0.6
    const [sx, sy, p] = place(x + sin(t * 0.3 + w * 9) * 0.05, zz, 0.18 + 0.1 * sin(t * 0.8 + w * 20))
    const sz = 1 + p * 2.5 + (a.hat ?? 0) * 2
    ctx.rect(sx, sy, sz, sz)
  }
  ctx.fillStyle = vis(c.spark, 0.4 + (a.highSlow ?? 0) * 0.4)
  ctx.fill()
  const structures = Math.min(3, Math.round(2 * amount + 0.5))
  for (let k = 0; k < structures; k++) {
    const z = 3 + k * 1.6
    const [sx, sy, p] = place((k - 1) * 0.7, z, 1.4 + 0.08 * sin(t * 0.4 + k))
    const r = radius * p * (0.28 + (a.bassSlow ?? 0) * 0.1)
    ctx.beginPath()
    ctx.ellipse(sx, sy, r, r * (0.25 + 0.2 * sin(t * 0.3 + k)), t * 0.2 + k, 0, TAU)
    ctx.lineWidth = 1
    ctx.strokeStyle = vis([c.primary, c.secondary2, c.primary2][k], 0.25 + (a.glow ?? 0) * 0.3)
    ctx.stroke()
  }
}

export class Echoes {
  events = []
  clock = 0
  lastSpark = -Infinity

  draw(ctx, view, a, colors, s, dt) {
    if (!s.echoes) {
      this.events.length = 0
      return
    }
    this.clock += dt
    const spark = a.high > .29 && this.clock - this.lastSpark > .17
    if (dt && (a.onset || spark)) {
      this.lastSpark = this.clock
      if (this.events.length === 28) this.events.shift()
      this.events.push({ at: this.clock, bass: a.bass, high: a.high, beat: a.onset, angle: this.clock * 2.39996 })
    }
    this.events = this.events.filter(event => this.clock - event.at < s.echoDuration)
    ctx.save()
    ctx.translate(view.cx, view.cy)
    for (const event of this.events) {
      const age = (this.clock - event.at) / s.echoDuration
      const alpha = (1 - age) ** 2 * s.echoIntensity
      const r = view.radius * (.19 + age * (s.reduced ? .65 : 1.95))
      const sides = event.beat ? 8 : 3
      ctx.beginPath()
      for (let i = 0; i <= sides; i++) {
        const theta = event.angle + i / sides * TAU
        const x = cos(theta) * r
        const y = sin(theta) * r * .74
        if (event.beat) i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
        else {
          ctx.fillStyle = ink(colors[2], alpha * event.high * .8)
          ctx.fillRect(x, y, 1.5 + event.high, 1.5 + event.high)
        }
      }
      if (event.beat) {
        ctx.lineWidth = 1 + event.bass * 2
        ctx.strokeStyle = ink(colors[1], alpha * (.14 + event.bass * .29))
        ctx.stroke()
      }
    }
    ctx.restore()
  }
}
