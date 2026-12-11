import { fit } from './studio-settings.js'

const PAINT_WIDTH = 1800
const PAINT_HEIGHT = 1200
const TAU = Math.PI * 2
const { sin, cos, hypot, atan2 } = Math
export const ink = (color, alpha) => 'rgba(' + color.join(',') + ',' + Math.max(0, Math.min(1, alpha)) + ')'
// Mixes two cached palette roles into a reusable array (no per-frame allocation, no color-space work).
export function tone(out, a, b, t) {
  for (let c = 0; c < 3; c++) out[c] = Math.round(a[c] + (b[c] - a[c]) * t)
  return out
}

export function makeLayer(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export class Painting {
  canvas = makeLayer(2400, 1600)
  ctx = this.canvas.getContext('2d')
  history = []
  elapsed = 0
  cooldown = 0
  center = [900, 600]
  brushes = []
  started = false

  constructor(historyLimit = 4) { this.historyLimit = historyLimit }

  checkpoint() {
    this.cooldown = 1.8
    if (!this.historyLimit) return
    if (this.history.length === this.historyLimit) {
      const oldest = this.history.shift()
      oldest.canvas.width = 0
    }
    const copy = makeLayer(this.canvas.width, this.canvas.height)
    copy.getContext('2d').drawImage(this.canvas, 0, 0)
    this.history.push({ canvas: copy, center: [...this.center], brushes: this.brushes.map(brush => ({ ...brush })), started: this.started })
  }

  undo() {
    const last = this.history.pop()
    if (!last) return false
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.ctx.drawImage(last.canvas, 0, 0)
    last.canvas.width = 0
    Object.assign(this, { center: last.center, brushes: last.brushes, started: last.started, cooldown: 1.8 })
    return true
  }

  clear() {
    this.checkpoint()
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.brushes = []
    this.center = [900, 600]
    this.started = false
  }

  origin(x, y) {
    this.checkpoint()
    this.center = [x, y]
    this.brushes = []
  }

  bounds(width, height) {
    return fit(this.canvas.width, this.canvas.height, width, height)
  }

  point(x, y, width, height) {
    const box = this.bounds(width, height)
    if (x < box.x || y < box.y || x > box.x + box.width || y > box.y + box.height) return null
    return [(x - box.x) / box.width * PAINT_WIDTH, (y - box.y) / box.height * PAINT_HEIGHT]
  }

  paint(a, colors, config, dt, detail, guide) {
    if (config.paintPaused || config.frozen || a.level < 0.013) return
    const { ctx, canvas } = this
    this.elapsed += dt
    this.cooldown -= dt
    if (this.cooldown <= 0) this.checkpoint()
    this.started = true
    const [ox, oy] = this.center
    const t = this.elapsed
    const count = Math.round((5 + config.complexity * 11) * detail * config.density)
    const symmetry = config.symmetry
    const strength = config.glow ? config.glowStrength : 0
    ctx.save()
    ctx.scale(canvas.width / PAINT_WIDTH, canvas.height / PAINT_HEIGHT)
    ctx.lineCap = 'round'
    for (let i = 0; i < count; i++) {
      const phase = i * 2.399963
      const taper = .65 + .35 * Math.min(1, (this.brushes[i]?.life ?? 1) * 2)
      const width = taper * (2.6 + 20 * a.bass) * (0.34 + 0.66 * (i % 5) / 4)
      let brush = this.brushes[i]
      if (!brush || brush.life <= 0 || brush.x < 12 || brush.y < 12 || brush.x > PAINT_WIDTH - 12 || brush.y > PAINT_HEIGHT - 12) {
        const spread = 45 + 155 * (i % 5) / 5 + a.bass * 90
        brush = this.brushes[i] = { x: ox + cos(phase + t * 0.46) * spread, y: oy + sin(phase + t * 0.46) * spread, angle: phase, life: 3.4 + i % 6 * 0.58 }
      }
      const { x, y, angle } = brush
      const dx = x - ox
      const dy = y - oy
      const orbit = atan2(dy, dx) + 1.18 + sin(hypot(dx, dy) * 0.008 - t * 0.52) * 0.52
      const field = orbit + sin(y * 0.009 + t * 0.58) * (0.45 + a.mid) + cos(x * 0.011 - t * 0.39) * 0.37
      const steering = guide ? atan2(guide[1] - y, guide[0] - x) : field
      const turn = (to, from) => atan2(sin(to - from), cos(to - from))
      const heading = angle + turn(field, angle) * dt * (3 + a.mid * 7)
        + turn(steering, angle) * dt * (config.dragging ? 6 : 0.85) * config.force
        + (a.onset ? 0.44 * sin(phase + t) : 0)
      const speed = (92 + i % 4 * 28 + a.mid * 153 + a.beat * 110) * dt
      const xx = x + cos(heading) * speed
      const yy = y + sin(heading) * speed
      Object.assign(brush, { x: xx, y: yy, angle: heading, life: brush.life - dt })
      const shade = i + t / 6
      const base = Math.floor(shade)
      const first = colors[base % 4]
      const second = colors[(base + 1) % 4]
      const tone = first.map((value, channel) => Math.round(value + (second[channel] - value) * (shade - base)))
      for (let s = 0; s < symmetry; s++) {
        ctx.save()
        ctx.translate(ox, oy)
        ctx.rotate(s * TAU / symmetry)
        ctx.translate(-ox, -oy)
        for (let filament = 0; filament < 4; filament++) {
          const offset = (filament - 1.5) * width * 0.55
          const px = x + sin(angle) * offset
          const py = y - cos(angle) * offset
          const nx = xx + sin(heading) * offset
          const ny = yy - cos(heading) * offset
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.bezierCurveTo(px + cos(angle) * speed * 0.42, py + sin(angle) * speed * 0.42,
            nx - cos(heading) * speed * 0.42, ny - sin(heading) * speed * 0.42, nx, ny)
          if (filament === 1 && strength) {
            ctx.strokeStyle = ink(tone, (0.025 + a.level * 0.09) * strength)
            ctx.lineWidth = width * 2.5
            ctx.stroke()
          }
          ctx.strokeStyle = ink(filament === 2 ? colors[2] : tone, 0.08 + a.level * (filament === 2 ? 0.36 : 0.63))
          ctx.lineWidth = filament === 2 ? 0.65 + a.high : width * (filament === 1 ? 0.72 : 0.22)
          ctx.stroke()
        }
        if (config.particles && (a.major || a.hatHit || a.high > 0.08)) {
          ctx.fillStyle = ink(colors[2], 0.2 + a.high * 0.65)
          for (let n = 0; n < (a.major ? 12 : a.hatHit ? 8 : 2 + a.high * 6); n++) {
            const direction = phase + n * 2.399963 + t
            const distance = (4 + n * 3.7) * (1 + a.beat * 2.8)
            const sx = xx + cos(direction) * distance
            const sy = yy + sin(direction) * distance
            ctx.fillRect(sx, sy, n % 3 ? 0.85 : 1.7, n % 3 ? 0.85 : 1.7)
            if (a.onset && n % 3 === 0) {
              ctx.beginPath()
              ctx.moveTo(xx, yy)
              ctx.quadraticCurveTo(sx - sin(direction) * 8, sy + cos(direction) * 8, sx, sy)
              ctx.strokeStyle = ink(colors[1], 0.23 + a.high * 0.27)
              ctx.lineWidth = 0.8
              ctx.stroke()
            }
          }
        }
        ctx.restore()
      }
    }
    ctx.restore()
  }

  draw(ctx, width, height) {
    const box = this.bounds(width, height)
    ctx.drawImage(this.canvas, box.x, box.y, box.width, box.height)
  }
}

const fractalTone = [0, 0, 0]
export function fractal(ctx, cx, cy, radius, t, a, colors, config, quality) {
  const symmetry = config.fractalSymmetry
  const slice = TAU / symmetry
  const depth = Math.round(4 + config.complexity * 7 * quality)
  const zoom = config.zoomDepth
  const rotation = t * config.rotation * (0.15 + a.mid * 0.6)
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rotation)
  for (let layer = depth - 1; layer >= 0; layer--) {
    const phase = layer / depth
    const r = radius * 1.17 * (1 + a.bass * 0.42 + a.kick * 0.1) * Math.exp(-phase * 3 / zoom)
    const twist = sin(t * 0.33 + phase * 6) * (0.2 + a.mid * 0.45) + a.beat * (1 - phase) * 0.5
    for (let strand = 0; strand < 3 + config.complexity * 4; strand++) {
      const hue = tone(fractalTone, colors[(layer + strand) % 4], colors[(layer + strand + 1) % 4], Math.min(1, (a.midSlow ?? 0) * 0.6))
      ctx.beginPath()
      for (let i = 0; i <= symmetry * 22; i++) {
        const f = i / 22
        const fold = Math.abs((f % 1) * 2 - 1)
        const theta = f * slice + twist + strand * 0.012
        const petal = sin(fold * Math.PI * 0.8 + phase * 2)
        const teeth = sin(fold * Math.PI * (10 + a.high * 8) + t * 1.4) * (0.014 + a.high * 0.07)
        const rr = r * (0.74 + petal * (0.25 + strand * 0.036) + teeth + strand * 0.032)
        if (i) ctx.lineTo(cos(theta) * rr, sin(theta) * rr)
        else ctx.moveTo(cos(theta) * rr, sin(theta) * rr)
      }
      ctx.closePath()
      if (strand === 0 && config.glow) {
        ctx.lineWidth = 6.5 * config.glowStrength
        if (ctx.lineWidth > 0 && config.glowStrength > 0) {
          ctx.strokeStyle = ink(hue, 0.065 + a.level * 0.07)
          ctx.stroke()
        }
      }
      ctx.lineWidth = strand === 0 ? 1.45 : 0.65
      ctx.strokeStyle = ink(hue, (strand === 0 ? .68 : .19 + a.high * .2) * (1 - phase * .45))
      ctx.stroke()
    }
    for (let arm = 0; arm < symmetry; arm++) {
      ctx.save()
      ctx.rotate(arm * slice + twist)
      ctx.beginPath()
      const tip = r * (1.17 + a.beat * 0.1)
      ctx.moveTo(r * 0.74, 0)
      ctx.quadraticCurveTo(r, r * slice * 0.34, tip, 0)
      ctx.quadraticCurveTo(r, -r * slice * 0.34, r * 0.74, 0)
      ctx.fillStyle = ink(colors[layer % 4], 0.045 + a.mid * 0.1)
      ctx.fill()
      ctx.strokeStyle = ink(colors[2], 0.26 + a.high * 0.4 + (a.glow ?? 0) * 0.12)
      ctx.lineWidth = 0.8
      ctx.stroke()
      ctx.fillStyle = ink(colors[2], 0.55)
      ctx.fillRect(tip, -1, 2, 2)
      ctx.restore()
    }
  }
  ctx.restore()
}

export function sculpture(ctx, project, radius, t, a, colors, config, quality) {
  radius *= 0.83
  const style = config.sculpture
  const crystal = style === 'Crystal'
  const neural = style === 'Neural'
  const base = crystal ? 5 : neural ? 12 : 22
  const rows = Math.round(base + config.complexity * quality * (crystal ? 9 : 23))
  const columns = rows * 2
  const mesh = Array.from({ length: rows + 1 }, (_, j) => {
    const phi = j / rows * Math.PI
    return Array.from({ length: columns + 1 }, (_, i) => {
      const theta = i / columns * TAU + (crystal && j % 2 ? Math.PI / columns : 0)
      const fold = sin(phi) ** 2
      const dilation = 0.84 + a.bass * (0.29 + 0.12 * cos(phi * 4 - t))
      const lobe = sin(theta * (crystal ? 6 : 3) + phi * 4 - t * 0.86) * fold
      const ripple = sin(theta * (crystal || neural ? 11 : 7) - phi * 9 + t * 2) * (0.02 + a.high * 0.12)
      const r = radius * (dilation + lobe * (0.22 + a.mid * 0.29) + ripple + a.beat * sin(theta * 3 + phi * 7) * 0.08)
      const twist = theta + (crystal ? 0.24 : 0.63) * cos(phi) + sin(phi * 4 - t) * 0.12
      return project(sin(phi) * cos(twist) * r, cos(phi) * r * 1.16, sin(phi) * sin(twist) * r)
    })
  })
  if (neural) {
    for (const row of mesh) {
      ctx.beginPath()
      row.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
      ctx.strokeStyle = ink(colors[0], 0.36 + a.level * 0.35)
      ctx.lineWidth = 0.8
      ctx.stroke()
    }
    for (let i = 0; i < columns; i += 3) {
      ctx.beginPath()
      mesh.forEach((row, j) => j ? ctx.lineTo(...row[i].slice(0, 2)) : ctx.moveTo(...row[i].slice(0, 2)))
      ctx.strokeStyle = ink(colors[1], 0.29 + a.mid * 0.4)
      ctx.stroke()
      ctx.fillStyle = ink(colors[2], 0.53 + a.high * 0.44)
      mesh.forEach((row, j) => { if ((j + i) % 5 < 2) ctx.fillRect(row[i][0], row[i][1], 1.8, 1.8) })
    }
    return
  }
  const facets = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const points = [mesh[j][i], mesh[j + 1][i], mesh[j + 1][i + 1], mesh[j][i + 1]]
    const faces = crystal ? [points.slice(0, 3), [points[0], points[2], points[3]]] : [points]
    for (const face of faces) facets.push({ face, z: face.reduce((sum, p) => sum + p[2], 0) / face.length })
  }
  facets.sort((a, b) => a.z - b.z)
  ctx.globalCompositeOperation = 'source-over'
  for (const { face, z } of facets) {
    const [p, q, r] = face
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = (q[2] - p[2]) * radius
    const vx = r[0] - p[0], vy = r[1] - p[1], vz = (r[2] - p[2]) * radius
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const normal = hypot(nx, ny, nz) || 1
    const light = Math.abs((-nx * 0.48 - ny * 0.36 + nz * 0.8) / normal)
    const reflect = light ** (crystal ? 3 : 9)
    const color = colors[0].map((value, k) => Math.round(value * 0.18 + colors[1][k] * light * 0.39 + colors[2][k] * reflect * 0.42))
    ctx.beginPath()
    ctx.moveTo(p[0], p[1])
    face.slice(1).forEach(([x, y]) => ctx.lineTo(x, y))
    ctx.closePath()
    ctx.fillStyle = ink(color, 0.64 + Math.max(0, z) * 0.26)
    ctx.fill()
    ctx.lineWidth = crystal ? 0.77 : 0.72
    ctx.strokeStyle = crystal ? ink(colors[2], 0.12 + reflect * 0.42) : ctx.fillStyle
    ctx.stroke()
  }
}
