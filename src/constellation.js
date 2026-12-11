import { ink, tone } from './studio-art.js'

// Constellation: thousands of outlined triangles hold an organic, brain-like form.
// The form is cut into shards. Beats crack it apart — each shard drifts outward and tumbles
// as a rigid piece while its triangles scatter — then the music lets it reassemble.

const TAU = Math.PI * 2
const { sin, cos, sqrt, exp, min, max } = Math
const COUNT = 4200
const AMBIENT = 110
const SHARDS = 16
const BUCKETS = 8

let seed = 4021
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

// Radius of the form along a direction: two lobes, folded cortex, a midline groove, a flatter base.
function surface(x, y, z) {
  const folds = .1 * sin(9 * x + 4 * y) * sin(7 * z + 5 * y) + .045 * sin(13 * y - 6 * x + 3 * z)
  const groove = y > 0 ? .24 * exp(-(z * z) / .012) * y : 0
  const base = y < -.3 ? .16 * (-.3 - y) : 0
  return 1 + folds - groove - base
}

const centers = Array.from({ length: SHARDS }, (_, i) => {
  const y = 1 - 2 * (i + .5) / SHARDS
  const r = sqrt(1 - y * y)
  return [cos(i * 2.39996) * r, y, sin(i * 2.39996) * r]
})

const particles = Array.from({ length: COUNT }, () => {
  const y = random() * 2 - 1
  const theta = random() * TAU
  const ring = sqrt(1 - y * y)
  const dir = [cos(theta) * ring, y, sin(theta) * ring]
  const shell = 1 - random() ** 4 * .3
  const r = surface(...dir) * shell
  let shard = 0
  let best = -2
  centers.forEach((c, k) => {
    const dot = c[0] * dir[0] + c[1] * dir[1] + c[2] * dir[2]
    if (dot > best) { best = dot; shard = k }
  })
  // Coherent color regions with a little grain, like neighbourhoods of thought.
  const region = .5 + .5 * sin(dir[0] * 2.3 + dir[1] * 3.4 - dir[2] * 1.2)
  const jitterY = random() * 2 - 1
  const jitterT = random() * TAU
  const jitterR = sqrt(1 - jitterY * jitterY)
  return {
    home: [dir[0] * r * 1.32, dir[1] * r * .96, dir[2] * r * 1.06],
    dir, shard,
    bucket: Math.floor(((region + random() * .3) % 1) * BUCKETS),
    size: 1.2 + random() ** 5 * 4.2,
    spin: random() * TAU,
    spinRate: (random() - .5) * 1.6,
    delay: random() * .4,
    scatter: [cos(jitterT) * jitterR, jitterY, sin(jitterT) * jitterR],
    twinkle: random() < .14
  }
})

const shards = centers.map((center, k) => {
  const members = particles.filter(p => p.shard === k)
  const centroid = [0, 0, 0]
  for (const p of members) for (let c = 0; c < 3; c++) centroid[c] += p.home[c] / max(1, members.length)
  const ax = [random() - .5, random() - .5, random() - .5]
  const length = Math.hypot(...ax) || 1
  return {
    center, centroid,
    axis: ax.map(v => v / length),
    tumble: (random() < .5 ? -1 : 1) * (.8 + random() * 1.4),
    reach: .45 + random() * .55,
    lag: random() * .25,
    matrix: new Float64Array(9),
    offset: [0, 0, 0]
  }
})

// Each shard links to its two nearest neighbours.
const synapses = []
centers.forEach((p, i) => {
  centers.map((q, j) => [j, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])])
    .filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 2)
    .forEach(([j]) => synapses.push([i, j]))
})

const ambient = Array.from({ length: AMBIENT }, () => ({
  x: random(), y: random(), size: 3 + random() ** 3 * 12, spin: random() * TAU,
  rate: (random() - .5) * .5, drift: random() * TAU, bucket: Math.floor(random() * BUCKETS), alpha: .18 + random() * .4
}))

function rotation(out, [x, y, z], angle) {
  const c = cos(angle), s = sin(angle), t = 1 - c
  out[0] = t * x * x + c; out[1] = t * x * y - s * z; out[2] = t * x * z + s * y
  out[3] = t * x * y + s * z; out[4] = t * y * y + c; out[5] = t * y * z - s * x
  out[6] = t * x * z - s * y; out[7] = t * y * z + s * x; out[8] = t * z * z + c
}

function triangle(ctx, x, y, size, angle) {
  for (let k = 0; k < 3; k++) {
    const a = angle + k * TAU / 3
    const px = x + cos(a) * size
    const py = y + sin(a) * size
    k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  }
  ctx.closePath()
}

export class Constellation {
  shatter = 0
  target = 0
  cooldown = 0
  tones = Array.from({ length: BUCKETS }, () => [0, 0, 0])

  kick(amount, cap = 1.15) {
    this.target = min(cap, this.target + amount)
  }

  // Palette roles become eight tones: the four roles plus their neighbouring blends.
  paletteTones(colors) {
    for (let i = 0; i < BUCKETS; i++) {
      const role = i >> 1
      tone(this.tones[i], colors[role], colors[(role + 1) % 4], i % 2 ? .5 : 0)
    }
    return this.tones
  }

  update(a, dt, reduced) {
    if (!dt) return
    this.cooldown -= dt
    if (a.major && this.cooldown <= 0) {
      this.kick((.14 + a.bass * .3 + a.beat * .12) * (reduced ? .3 : 1))
      this.cooldown = .45
    }
    this.target *= exp(-dt * 1.9)
    const rate = this.target > this.shatter ? 8.5 : 3.2
    this.shatter += (this.target - this.shatter) * (1 - exp(-dt * rate))
  }

  draw(ctx, project, radius, t, a, colors, config, quality, dt, reduced, view) {
    this.update(a, dt, reduced)
    const tones = this.paletteTones(colors)
    const s = this.shatter
    const breathe = 1 + a.bass * .08 + a.level * .03

    // Ambient field: sparse, larger triangles drifting across the whole stage.
    if (config.particles) {
      ctx.lineWidth = 1
      for (let b = 0; b < BUCKETS; b++) {
        ctx.beginPath()
        for (let i = b; i < AMBIENT; i += BUCKETS) {
          const p = ambient[i]
          const x = p.x * view.width + sin(t * .05 + p.drift) * 24
          const y = p.y * view.height + cos(t * .04 + p.drift) * 18
          triangle(ctx, x, y, p.size * (1 + s * .3), p.spin + t * p.rate)
        }
        ctx.strokeStyle = ink(tones[b], .22 + a.high * .2)
        ctx.stroke()
      }
    }

    for (const shard of shards) {
      const local = max(0, min(1, (s - shard.lag) / (1 - shard.lag)))
      const eased = local * local * (3 - 2 * local)
      rotation(shard.matrix, shard.axis, eased * shard.tumble)
      const push = eased * shard.reach * radius * 1.1
      for (let c = 0; c < 3; c++) shard.offset[c] = shard.center[c] * push
    }

    const limit = Math.round(COUNT * quality * (config.particles ? config.density : .45))
    const paths = BUCKETS * 2
    for (let layer = 0; layer < paths; layer++) {
      const bucket = layer % BUCKETS
      const front = layer >= BUCKETS
      ctx.beginPath()
      for (let i = 0; i < limit; i++) {
        const p = particles[i]
        if (p.bucket !== bucket) continue
        const shard = shards[p.shard]
        const m = shard.matrix
        const scatter = max(0, min(1, (s - p.delay) / (1 - p.delay))) * radius * .12
        const ripple = 1 + sin(p.dir[1] * 8 + t * 2) * a.mid * .045
        const hx = (p.home[0] - shard.centroid[0])
        const hy = (p.home[1] - shard.centroid[1])
        const hz = (p.home[2] - shard.centroid[2])
        const x = (shard.centroid[0] + m[0] * hx + m[1] * hy + m[2] * hz) * radius * breathe * ripple + shard.offset[0] + p.scatter[0] * scatter
        const y = (shard.centroid[1] + m[3] * hx + m[4] * hy + m[5] * hz) * radius * breathe * ripple + shard.offset[1] + p.scatter[1] * scatter
        const z = (shard.centroid[2] + m[6] * hx + m[7] * hy + m[8] * hz) * radius * breathe * ripple + shard.offset[2] + p.scatter[2] * scatter
        const [sx, sy, depth] = project(x, y, z)
        if ((depth > -.05) !== front) continue
        const glint = p.twinkle ? 1 + a.high * 1.8 * (.5 + .5 * sin(t * 7 + p.spin * 9)) : 1
        const size = p.size * (1 + depth * .28) * glint * (1 + s * .35)
        triangle(ctx, sx, sy, size, p.spin + t * p.spinRate + s * 2.4)
      }
      ctx.lineWidth = front ? 1.15 : .85
      ctx.strokeStyle = ink(tones[bucket], (front ? .92 : .42) + a.level * .1)
      ctx.stroke()
    }
    this.layers(ctx, project, radius, t, a, dt, breathe)
  }

  // Constellation layers: synaptic links between shards that stretch as the form breaks,
  // neural signals that fire and chain along them, a glowing nucleus and orbiting satellites.
  signals = Array.from({ length: 24 }, () => ({ link: 0, f: 1, hops: 0 }))
  layers(ctx, project, radius, t, a, dt, breathe) {
    const vis = (color, alpha) => ink(color, alpha * (a.layerGain ?? 1))
    const c = a.palette
    if (!c) return
    const amount = a.amount ?? 1
    const nodes = shards.map(shard => project(
      shard.centroid[0] * radius * breathe + shard.offset[0],
      shard.centroid[1] * radius * breathe + shard.offset[1],
      shard.centroid[2] * radius * breathe + shard.offset[2]))
    ctx.beginPath()
    for (const [i, j] of synapses) { ctx.moveTo(nodes[i][0], nodes[i][1]); ctx.lineTo(nodes[j][0], nodes[j][1]) }
    ctx.lineWidth = 1.1 + this.shatter * 0.8
    ctx.strokeStyle = vis(c.secondary2, 0.16 + (a.glow ?? 0) * 0.2 + this.shatter * 0.2)
    ctx.stroke()
    // Fire signals: a few always, more as the music builds, a burst on major hits.
    const fire = n => {
      for (const sig of this.signals) {
        if (n <= 0) break
        if (sig.f < 1) continue
        sig.link = Math.floor(Math.random() * synapses.length)
        sig.f = 0
        sig.hops = 2
        n--
      }
    }
    if (dt) {
      if (Math.random() < dt * (0.6 + (a.intensity ?? 0) * 4) * amount) fire(1)
      if (a.kickHit || a.snareHit) fire(Math.round(3 * Math.min(1.5, amount)))
      if (a.climax) fire(12)
    }
    ctx.beginPath()
    for (const sig of this.signals) {
      if (sig.f >= 1) continue
      sig.f += dt * (1.6 + (a.levelSlow ?? 0) * 2)
      if (sig.f >= 1 && sig.hops > 0) {
        const end = synapses[sig.link][1]
        const next = synapses.findIndex(([i]) => i === end)
        if (next >= 0) { sig.link = next; sig.f = 0; sig.hops-- }
      }
      if (sig.f >= 1) continue
      const [i, j] = synapses[sig.link]
      const x = nodes[i][0] + (nodes[j][0] - nodes[i][0]) * sig.f, y = nodes[i][1] + (nodes[j][1] - nodes[i][1]) * sig.f
      ctx.rect(x - 3, y - 3, 6, 6)
    }
    ctx.fillStyle = vis(c.accent, 0.9)
    ctx.fill()
    const core = project(0, 0, 0)
    const nucleus = ctx.createRadialGradient(core[0], core[1], 0, core[0], core[1], radius * 0.55)
    nucleus.addColorStop(0, vis(c.primary2, 0.06 + (a.glow ?? 0) * 0.16))
    nucleus.addColorStop(1, vis(c.primary2, 0))
    ctx.fillStyle = nucleus
    ctx.fillRect(core[0] - radius * 0.55, core[1] - radius * 0.55, radius * 1.1, radius * 1.1)
    const moons = Math.round(12 * amount)
    ctx.beginPath()
    for (let k = 0; k < moons; k++) {
      const th = k / Math.max(1, moons) * TAU + t * 0.18
      const r = radius * (1.75 + a.bassSlow * 0.12)
      const y = sin(th) * r * 0.35, z = sin(th) * r * 0.9
      const p = project(cos(th) * r, y, z)
      triangle(ctx, p[0], p[1], 3 + (1 + p[2]) * 2 + a.hat * 2, t * 0.6 + k)
    }
    ctx.lineWidth = 0.9
    ctx.strokeStyle = vis(c.secondary2, 0.4 + a.highSlow * 0.3)
    ctx.stroke()
  }
}
