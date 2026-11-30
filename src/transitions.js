import { makeLayer, ink } from './studio-art.js'

export function transitionStyle(style, from, to) {
  if (style !== 'Automatic') return style
  if (from === 7 || to === 7 || to === 9) return 'Portal'
  if (from === 1 || to === 1 || to === 5) return 'Dissolve'
  if ([2, 8].includes(from) || [2, 8].includes(to)) return 'Wave'
  return 'Morph'
}

const TAU = Math.PI * 2
const ease = t => t * t * (3 - 2 * t)
const random = i => {
  const n = Math.sin(i * 72.216 + 9.277) * 43758.5453
  return n - Math.floor(n)
}

export class SceneTransition {
  layer = makeLayer(0, 0)
  progress = 1

  start(canvas, from, to, settings) {
    this.clear()
    if (settings.reduced || !canvas.width || !canvas.height) return
    const scale = Math.min(1, 1024 / Math.max(canvas.width, canvas.height))
    const { layer } = this
    layer.width = Math.max(1, Math.round(canvas.width * scale))
    layer.height = Math.max(1, Math.round(canvas.height * scale))
    layer.getContext('2d').drawImage(canvas, 0, 0, layer.width, layer.height)
    this.style = transitionStyle(settings.transitionStyle, from, to)
    this.duration = settings.transitionDuration
    this.from = from
    this.to = to
    this.progress = 0
  }

  clear() {
    this.layer.width = this.layer.height = 0
    this.progress = 1
  }

  draw(ctx, view, dt, audio, colors, settings, quality) {
    if (this.progress >= 1) return
    const t = this.progress = Math.min(1, this.progress + dt / this.duration)
    if (t >= 1 || settings.reduced) return this.clear()
    const { width, height, cx, cy, radius } = view
    const amount = ease(t)
    const strength = settings.transitionIntensity * (.52 + audio.bass * .54 + audio.beat * .24)
    const rim = Math.sin(Math.PI * t)
    const layer = this.layer
    const old = () => ctx.drawImage(layer, 0, 0, width, height)
    ctx.save()
    if (this.style === 'Dissolve') {
      ctx.globalAlpha = (1 - amount) ** 2
      old()
      const count = Math.round(85 + 110 * quality)
      const columns = 16
      for (let i = 0; i < count; i++) {
        const x = ((i % columns) + .16 + random(i) * .67) / columns
        const y = (Math.floor(i / columns) + .14 + random(i + 33) * .72) / Math.ceil(count / columns)
        const angle = random(i + 73) * TAU
        const travel = rim * (12 + random(i + 81) * 110) * strength
        const span = (1 - amount) * (.018 + random(i + 5) * .022)
        const xx = x * width + Math.cos(angle + t * 2) * travel
        const yy = y * height + Math.sin(angle + t * 2) * travel
        ctx.globalAlpha = rim * (.42 + audio.high * .39)
        ctx.drawImage(layer, x * layer.width, y * layer.height, span * layer.width, span * layer.height,
          xx, yy, span * width, span * height)
        ctx.fillStyle = ink(colors[i % 3], .46)
        ctx.fillRect(xx, yy, 1 + audio.high * 2, 1 + audio.high * 2)
      }
    } else if (this.style === 'Wave' || this.style === 'Portal') {
      const portal = this.style === 'Portal'
      const r = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) * (portal ? 1.48 : 1.04) * amount
      const shape = () => {
        if (!portal) {
          ctx.moveTo(cx + r, cy)
          return ctx.arc(cx, cy, r, 0, TAU)
        }
        for (let i = 0; i <= 8; i++) {
          const theta = i / 8 * TAU + rim * .34
          const x = cx + Math.cos(theta) * r
          const y = cy + Math.sin(theta) * r * .82
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
        }
        ctx.closePath()
      }
      ctx.save()
      ctx.beginPath()
      ctx.rect(-1, -1, width + 2, height + 2)
      shape()
      ctx.clip('evenodd')
      ctx.globalAlpha = Math.min(1, (1 - t) * 6)
      ctx.translate(cx, cy)
      const zoom = 1 + rim * strength * (portal ? .12 : .042)
      ctx.scale(zoom, zoom)
      ctx.translate(-cx, -cy)
      old()
      ctx.restore()
      ctx.beginPath()
      shape()
      ctx.lineWidth = 5 + 11 * strength
      ctx.strokeStyle = ink(colors[0], rim * strength * .24)
      ctx.stroke()
      ctx.lineWidth = 1.2 + strength * 1.7
      ctx.strokeStyle = ink(colors[1], rim * .84)
      ctx.stroke()
    } else {
      ctx.globalAlpha = 1 - amount
      old()
      ctx.globalAlpha = 1
      for (let layer = 0; layer < 5; layer++) {
        ctx.beginPath()
        for (let i = 0; i <= 100; i++) {
          const angle = i / 100 * TAU
          const a = Math.sin(angle * (3 + this.from % 5) + layer * .31)
          const b = Math.cos(angle * (3 + this.to % 6) - layer * .26)
          const r = radius * (.27 + layer * .14 + (.1 + strength * .12) * (a * (1 - amount) + b * amount))
          const theta = angle + amount * .68
          const x = cx + Math.cos(theta) * r
          const y = cy + Math.sin(theta) * r
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
        }
        ctx.strokeStyle = ink(colors[layer % 4], rim * (.31 + strength * .22))
        ctx.lineWidth = layer === 2 ? 2 : 1
        ctx.stroke()
      }
    }
    ctx.restore()
  }
}
