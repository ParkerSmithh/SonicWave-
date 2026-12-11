// Secondary, particle, atmosphere and event layers for the projected scenes.
// Each scene gets its own connected system that reads the shared signal (no extra audio analysis):
// fast impulses light details, medium values shape structures, slow values set atmosphere,
// and `amount` (Visual Complexity x musical energy) decides how much of each layer appears.
import { ink, tone } from './studio-art.js'

// Layer gain: scales the opacity of every layer with Visual Complexity and musical energy.
let gain = 1
const vis = (color, alpha) => ink(color, alpha * gain)

const TAU = Math.PI * 2
const { sin, cos, exp, min, max, sqrt, floor, round, abs } = Math

let seed = 20261
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const unit = () => {
  const y = random() * 2 - 1
  const t = random() * TAU
  const r = sqrt(1 - y * y)
  return [cos(t) * r, y, sin(t) * r]
}
const rotY = (p, a) => [p[0] * cos(a) + p[2] * sin(a), p[1], -p[0] * sin(a) + p[2] * cos(a)]
const rotX = (p, a) => [p[0], p[1] * cos(a) - p[2] * sin(a), p[1] * sin(a) + p[2] * cos(a)]
const count = (base, L) => round(base * L.amount)
// Brightening after a climax, decaying over a couple of seconds.
const surge = a => (a.climaxAge ?? 9) < 3 ? exp(-(a.climaxAge ?? 9) * 1.2) : 0

// ------------------------------------------------------------------ The Organism
const phi = (1 + sqrt(5)) / 2
const lattice = [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]]
  .map(p => p.map(v => v / sqrt(1 + phi * phi)))
const latticeEdges = []
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
  const d = Math.hypot(lattice[i][0] - lattice[j][0], lattice[i][1] - lattice[j][1], lattice[i][2] - lattice[j][2])
  if (d < 1.1) latticeEdges.push([i, j])
}
const fragments = Array.from({ length: 48 }, () => ({ dir: unit(), r: 1.28 + random() * 0.5, spin: random() * TAU, rate: (random() - 0.5) * 1.2, size: 0.03 + random() * 0.045, band: floor(random() * 3), node: floor(random() * 12) }))

function organism(ctx, L) {
  const { project, a, t, c, radius } = L
  const pulse = a.bass * 0.08 + a.kick * 0.12 + surge(a) * 0.1
  const spin = t * (0.18 + a.midSlow * 0.5)
  const core = lattice.map(p => {
    const q = rotX(rotY(p, spin), spin * 0.6 + a.mid * 0.4)
    const s = radius * (0.48 + pulse)
    return project(q[0] * s, q[1] * s, q[2] * s)
  })
  // Glowing internal lattice, brighter with the medium glow and after big moments.
  ctx.beginPath()
  for (const [i, j] of latticeEdges) { ctx.moveTo(core[i][0], core[i][1]); ctx.lineTo(core[j][0], core[j][1]) }
  ctx.lineWidth = 1.3
  ctx.strokeStyle = vis(c.secondary, 0.26 + a.glow * 0.32 + surge(a) * 0.3)
  ctx.stroke()
  // Energy flows along the lattice edges.
  ctx.beginPath()
  const flows = min(latticeEdges.length, count(latticeEdges.length, L))
  for (let e = 0; e < flows; e++) {
    const [i, j] = latticeEdges[e]
    const f = (t * (0.35 + a.midSlow * 0.6) + e * 0.137) % 1
    const x = core[i][0] + (core[j][0] - core[i][0]) * f, y = core[i][1] + (core[j][1] - core[i][1]) * f
    const s = 1.6 + a.high * 1.6
    ctx.rect(x - s / 2, y - s / 2, s, s)
  }
  ctx.fillStyle = vis(c.spark, 0.55 + a.high * 0.35)
  ctx.fill()
  // Fragments orbit the body; tendrils tie each to a lattice node and carry signals outward after a hit.
  const n = min(fragments.length, count(30, L))
  const front = a.waveFront ?? 1
  ctx.beginPath()
  const tips = []
  for (let k = 0; k < n; k++) {
    const f = fragments[k]
    const d = rotY(f.dir, spin * 0.4 + t * f.rate * 0.3)
    const breathe = 1 + a.bass * 0.18 + [a.bass, a.mid, a.high][f.band] * 0.12
    const r = radius * f.r * breathe
    const p = project(d[0] * r, d[1] * r, d[2] * r)
    tips.push(p)
    const node = core[f.node]
    ctx.moveTo(node[0], node[1])
    ctx.lineTo(p[0], p[1])
  }
  ctx.lineWidth = 0.5
  ctx.strokeStyle = vis(c.secondary2, 0.09 + a.glow * 0.12)
  ctx.stroke()
  if (a.lightWave > 0.02) {
    ctx.beginPath()
    for (let k = 0; k < n; k++) {
      const node = core[fragments[k].node], p = tips[k]
      const x = node[0] + (p[0] - node[0]) * front, y = node[1] + (p[1] - node[1]) * front
      ctx.rect(x - 1.5, y - 1.5, 3, 3)
    }
    ctx.fillStyle = vis(c.accent, a.lightWave * 0.9)
    ctx.fill()
  }
  for (let band = 0; band < 3; band++) {
    ctx.beginPath()
    for (let k = band; k < n; k += 3) {
      const f = fragments[k], p = tips[k]
      const s = radius * f.size * 1.4 * (1 + p[2] * 0.3) * (1 + [a.kick, a.snare, a.hat][band] * 0.6)
      const ang = f.spin + t * f.rate
      for (let v = 0; v < 3; v++) {
        const th = ang + v * TAU / 3
        v ? ctx.lineTo(p[0] + cos(th) * s, p[1] + sin(th) * s) : ctx.moveTo(p[0] + cos(th) * s, p[1] + sin(th) * s)
      }
      ctx.closePath()
    }
    ctx.lineWidth = 0.9
    ctx.strokeStyle = vis([c.primary, c.secondary, c.spark][band], 0.3 + [a.bass, a.mid, a.high][band] * 0.5)
    ctx.stroke()
  }
  // Three bead orbits at different tilts.
  for (let o = 0; o < 3; o++) {
    const beads = count(26, L)
    ctx.beginPath()
    for (let b = 0; b < beads; b++) {
      const th = b / beads * TAU + t * (0.25 + o * 0.08) * (o % 2 ? -1 : 1)
      const r = radius * (1.75 + o * 0.22 + a.bassSlow * 0.15)
      const q = rotX([cos(th) * r, 0, sin(th) * r], 0.5 + o * 0.7)
      const p = project(q[0], q[1], q[2])
      const s = 1 + (1 + p[2]) * 0.7 + a.hat * 1.2
      ctx.rect(p[0] - s / 2, p[1] - s / 2, s, s)
    }
    ctx.fillStyle = vis([c.spark, c.primary2, c.secondary2][o], 0.32 + a.highSlow * 0.3)
    ctx.fill()
  }
  // A slowly circling light source.
  const lt = t * 0.12
  const lp = project(cos(lt) * radius * 1.2, -radius * 0.5, sin(lt) * radius * 1.2)
  const glow = ctx.createRadialGradient(lp[0], lp[1], 0, lp[0], lp[1], radius * 0.7)
  glow.addColorStop(0, vis(c.accent, 0.08 + a.glow * 0.14))
  glow.addColorStop(1, vis(c.accent, 0))
  ctx.fillStyle = glow
  ctx.fillRect(lp[0] - radius * 0.7, lp[1] - radius * 0.7, radius * 1.4, radius * 1.4)
}

// ------------------------------------------------------------------ Particle Universe
const stars = Array.from({ length: 260 }, () => [random(), random(), 0.2 + random() * 0.8, random()])
const clusters = [0, 1, 2].map(band => ({ band, angle: band * TAU / 3 + 0.4, dist: 1.85 + band * 0.25, tilt: (band - 1) * 0.35, members: Array.from({ length: 70 }, unit), seeds: Array.from({ length: 70 }, random) }))

function universe(ctx, L) {
  const { project, a, t, c, radius, view } = L
  // Distant star field with slow parallax.
  ctx.beginPath()
  const starCount = count(200, L)
  for (let i = 0; i < min(stars.length, starCount); i++) {
    const [u, v, depth, tw] = stars[i]
    const x = ((u * view.width + t * 4 * depth + (L.yaw ?? 0) * depth * 80) % view.width + view.width) % view.width
    const s = depth * 1.3 * (0.7 + 0.3 * sin(t * 2 + tw * 20) * a.highSlow)
    ctx.rect(x, v * view.height, s, s)
  }
  ctx.fillStyle = vis(c.deepLight, 0.35 + a.highSlow * 0.25)
  ctx.fill()
  const bands = [a.bass, a.mid, a.high]
  const centres = clusters.map(cl => {
    const th = cl.angle + t * 0.05 * (1 + cl.band * 0.35)
    const r = radius * cl.dist
    const q = rotX([cos(th) * r, 0, sin(th) * r], cl.tilt)
    return project(q[0], q[1], q[2])
  })
  const core = project(0, 0, 0)
  // Energy bridges between clusters and to the core, lit by mids, with pulses travelling along them.
  ctx.beginPath()
  for (let i = 0; i < 3; i++) {
    const p = centres[i], q = centres[(i + 1) % 3]
    ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(core[0], core[1], q[0], q[1])
  }
  ctx.lineWidth = 0.7 + a.midSlow * 1.2
  ctx.strokeStyle = vis(c.secondary, 0.05 + a.midSlow * 0.22 + surge(a) * 0.2)
  ctx.stroke()
  // Streams flow from each cluster into the galaxy core.
  for (let i = 0; i < 3; i++) {
    const p = centres[i]
    const ctrlX = (p[0] + core[0]) / 2 + (p[1] - core[1]) * 0.35, ctrlY = (p[1] + core[1]) / 2 - (p[0] - core[0]) * 0.35
    ctx.beginPath()
    const n = count(18, L)
    for (let k = 0; k < n; k++) {
      const f = (t * (0.12 + bands[i] * 0.3) + k / n) % 1
      const x = (1 - f) ** 2 * p[0] + 2 * (1 - f) * f * ctrlX + f * f * core[0]
      const y = (1 - f) ** 2 * p[1] + 2 * (1 - f) * f * ctrlY + f * f * core[1]
      const s = 1.2 + (1 - f) * 1.4
      ctx.rect(x - s / 2, y - s / 2, s, s)
    }
    ctx.fillStyle = vis([c.primary, c.secondary2, c.spark][i], 0.4 + bands[i] * 0.4)
    ctx.fill()
  }
  // Satellite clusters: each answers its own band.
  clusters.forEach((cl, i) => {
    const p = centres[i]
    const spread = radius * (0.18 + bands[i] * 0.22 + [a.kick, a.snare, a.hat][i] * 0.12)
    ctx.beginPath()
    const n = min(cl.members.length, count(46, L))
    for (let k = 0; k < n; k++) {
      const m = rotY(cl.members[k], t * (0.4 + cl.band * 0.2))
      const r = spread * (0.3 + cl.seeds[k] * 0.7)
      const s = (0.8 + cl.seeds[k] * 1.4) * (1 + p[2] * 0.3)
      ctx.rect(p[0] + m[0] * r, p[1] + m[1] * r * 0.8, s, s)
    }
    ctx.fillStyle = vis([c.primary2, c.secondary, c.spark][i], 0.5 + bands[i] * 0.35)
    ctx.fill()
  })
  // Gravitational rings around the core.
  for (let o = 0; o < 2; o++) {
    ctx.beginPath()
    for (let s = 0; s <= 96; s++) {
      const th = s / 96 * TAU
      const r = radius * (2.05 + o * 0.45) * (1 + a.bassSlow * 0.06)
      const p = project(cos(th) * r, sin(th * 2 + t * 0.3) * radius * 0.05, sin(th) * r)
      s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])
    }
    ctx.lineWidth = 0.6 + a.bassSlow * 1.6
    ctx.strokeStyle = vis(c.secondary, 0.05 + a.bassSlow * 0.12)
    ctx.stroke()
  }
}

// ------------------------------------------------------------------ Frequency Flow
const flowY = (ribbon, u, t, a, radius, deep = 0) => {
  const phase = ribbon * 0.76 + u * (4.2 + a.mid * 5.5) - t * (0.65 + ribbon * 0.021) * (deep ? 0.6 : 1)
  return radius * (sin(phase) * (0.2 + a.bass * 0.72) * (deep ? 0.7 : 1) + (ribbon - 2) * 0.19)
}
function flow(ctx, L) {
  const { project, a, t, c, radius } = L
  // Deep background ribbons, slower and larger, for parallax.
  for (let r = 0; r < count(3, L); r++) {
    ctx.beginPath()
    for (let i = 0; i <= 60; i++) {
      const u = i / 60 * 2 - 1
      const p = project(u * radius * 3, flowY(r + 0.5, u * 0.8, t, a, radius * 1.4, 1) - radius * 0.2, -radius * (1.6 + r * 0.4))
      i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])
    }
    ctx.lineWidth = 6 + a.bassSlow * 6
    ctx.strokeStyle = vis(c.deepLight, 0.05 + a.atmosphere * 0.06)
    ctx.stroke()
  }
  // Thin treble strands woven through the main ribbons.
  for (let s = 0; s < count(6, L); s++) {
    ctx.beginPath()
    for (let i = 0; i <= 90; i++) {
      const u = i / 90 * 2 - 1
      const y = flowY(s % 5, u, t, a, radius) + sin(u * 24 + t * 2.5 + s) * radius * (0.02 + a.high * 0.07)
      const p = project(u * radius * 2.4, y + radius * 0.05 * (s - 3), radius * (s % 5 * 0.18 - 0.3))
      i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])
    }
    ctx.lineWidth = 0.45
    ctx.strokeStyle = vis(c.secondary2, 0.16 + a.highSlow * 0.3)
    ctx.stroke()
  }
  // Particles ride along the ribbons; sparks appear where neighbouring ribbons cross.
  ctx.beginPath()
  for (let r = 0; r < 5; r++) {
    const n = count(9, L)
    for (let k = 0; k < n; k++) {
      const u = ((t * (0.1 + a.levelSlow * 0.12) * (1 + r * 0.1) + k / n) % 1) * 2 - 1
      const p = project(u * radius * 2.4, flowY(r, u, t, a, radius), radius * (r * 0.18 - 0.36))
      const s = 1.4 + (1 + p[2]) * 0.6 + a.hat
      ctx.rect(p[0] - s / 2, p[1] - s / 2, s, s)
    }
  }
  ctx.fillStyle = vis(c.spark, 0.6)
  ctx.fill()
  ctx.beginPath()
  for (let r = 0; r < 4; r++) for (let i = 0; i < 40; i++) {
    const u = i / 40 * 2 - 1
    const y1 = flowY(r, u, t, a, radius), y2 = flowY(r + 1, u, t, a, radius)
    if (abs(y1 - y2) < radius * 0.05) {
      const p = project(u * radius * 2.4, (y1 + y2) / 2, radius * (r * 0.18 - 0.27))
      const s = 2 + a.high * 3 + a.hat * 3
      ctx.rect(p[0] - s / 2, p[1] - s / 2, s, s)
    }
  }
  ctx.fillStyle = vis(c.accent, 0.4 + a.high * 0.5)
  ctx.fill()
  // A light wave sweeps across the ribbons after a major kick.
  if (a.lightWave > 0.02) {
    const x = (-1 + (a.waveFront ?? 1) * 2) * radius * 2.4
    const top = project(x, -radius * 0.9, 0), bottom = project(x, radius * 0.9, 0)
    const g = ctx.createLinearGradient(top[0], top[1], bottom[0], bottom[1])
    g.addColorStop(0, vis(c.accent, 0)); g.addColorStop(0.5, vis(c.accent, a.lightWave * 0.4)); g.addColorStop(1, vis(c.accent, 0))
    ctx.strokeStyle = g
    ctx.lineWidth = radius * 0.06
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(bottom[0], bottom[1]); ctx.stroke()
  }
}

// ------------------------------------------------------------------ Geometric Chaos
const NODES = 30
const shellA = Array.from({ length: NODES }, (_, i) => {
  const y = 1 - 2 * (i + 0.5) / NODES, r = sqrt(1 - y * y), th = i * 2.39996
  return [cos(th) * r * 1.35, y * 1.35, sin(th) * r * 1.35]
})
const shellB = Array.from({ length: NODES }, (_, i) => {
  const th = i / NODES * TAU * 2, ring = i % 2
  return [cos(th) * (1.1 + ring * 0.55), sin(th * 3) * 0.25 + (ring - 0.5) * 0.5, sin(th) * (1.1 + ring * 0.55)]
})
const links = []
shellA.forEach((p, i) => {
  const near = shellA.map((q, j) => [j, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 2)
  for (const [j] of near) if (i < j) links.push([i, j])
})
const solids = [
  { v: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]] },
  { v: [[0, -1.4, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1], [0, 1.4, 0]], e: [[0, 1], [0, 2], [0, 3], [0, 4], [5, 1], [5, 2], [5, 3], [5, 4], [1, 2], [2, 3], [3, 4], [4, 1]] },
  { v: [[0, -1, 0], [-1, 1, 0], [1, 1, 0], [0, 0, 1.5]], e: [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]] }
]
const chaosState = { morph: 0, target: 0, last: -99 }
function chaos(ctx, L) {
  const { project, a, t, c, radius } = L
  // Beat-triggered rearrangement between two formations (a shell and a double ring).
  if ((a.snareHit || a.climax) && t - chaosState.last > 4) { chaosState.target = 1 - chaosState.target; chaosState.last = t }
  chaosState.morph += (chaosState.target - chaosState.morph) * (1 - exp(-(L.dt || 0) * 1.6))
  const m = chaosState.morph * chaosState.morph * (3 - 2 * chaosState.morph)
  const spin = t * (0.08 + a.midSlow * 0.25)
  const nodes = shellA.map((p, i) => {
    const q = shellB[i]
    const mixed = [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m, p[2] + (q[2] - p[2]) * m]
    const r = radius * (1 + a.bass * 0.2 + a.kick * 0.12)
    const s = rotX(rotY(mixed, spin), spin * 0.5)
    return project(s[0] * r, s[1] * r, s[2] * r)
  })
  // Network lines with a light pulse travelling along them after a major kick.
  ctx.beginPath()
  for (const [i, j] of links) { ctx.moveTo(nodes[i][0], nodes[i][1]); ctx.lineTo(nodes[j][0], nodes[j][1]) }
  ctx.lineWidth = 0.6
  ctx.strokeStyle = vis(c.secondary, 0.1 + a.glow * 0.2 + surge(a) * 0.25)
  ctx.stroke()
  ctx.beginPath()
  for (let n = 0; n < NODES; n++) {
    const s = 2 + (1 + nodes[n][2]) * 1.2 + a.snare * 3
    ctx.rect(nodes[n][0] - s / 2, nodes[n][1] - s / 2, s, s)
  }
  ctx.fillStyle = vis(c.spark, 0.4 + a.high * 0.4)
  ctx.fill()
  if (a.lightWave > 0.02) {
    ctx.beginPath()
    const f = a.waveFront ?? 1
    for (const [i, j] of links) {
      const x = nodes[i][0] + (nodes[j][0] - nodes[i][0]) * f, y = nodes[i][1] + (nodes[j][1] - nodes[i][1]) * f
      ctx.rect(x - 1.5, y - 1.5, 3, 3)
    }
    ctx.fillStyle = vis(c.accent, a.lightWave * 0.8)
    ctx.fill()
  }
  // Distant wireframe solids, slowly turning, lit by the glow.
  const big = count(3, L)
  for (let k = 0; k < min(3, big); k++) {
    const solid = solids[k]
    const th = t * 0.06 + k * TAU / 3
    const centre = [cos(th) * radius * 2.4, (k - 1) * radius * 0.5, sin(th) * radius * 2.4]
    const size = radius * (0.32 + a.bassSlow * 0.1)
    const pts = solid.v.map(v => {
      const r = rotX(rotY(v, t * (0.2 + k * 0.07)), t * 0.13)
      return project(centre[0] + r[0] * size, centre[1] + r[1] * size, centre[2] + r[2] * size)
    })
    ctx.beginPath()
    for (const [i, j] of solid.e) { ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]) }
    ctx.lineWidth = 0.8
    ctx.strokeStyle = vis([c.primary2, c.secondary2, c.primary][k], 0.12 + a.glow * 0.2)
    ctx.stroke()
  }
  // Tilted orbit rings and an expanding geometric shockwave after a major kick.
  for (let o = 0; o < 2; o++) {
    ctx.beginPath()
    for (let s = 0; s <= 72; s++) {
      const th = s / 72 * TAU + t * 0.2 * (o ? -1 : 1)
      const q = rotX([cos(th) * radius * 1.9, 0, sin(th) * radius * 1.9], 1.1 + o * 0.9)
      const p = project(q[0], q[1], q[2])
      s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])
    }
    ctx.lineWidth = 0.7
    ctx.strokeStyle = vis(c.secondary2, 0.1 + a.midSlow * 0.18)
    ctx.stroke()
    // Beads travel the ring at their own speed; more appear at higher complexity.
    ctx.beginPath()
    const beads = count(28, L)
    for (let b = 0; b < beads; b++) {
      const th = b / Math.max(1, beads) * TAU - t * (0.35 + a.mid * 0.5) * (o ? 1 : -1)
      const q = rotX([cos(th) * radius * 1.9, 0, sin(th) * radius * 1.9], 1.1 + o * 0.9)
      const p = project(q[0], q[1], q[2])
      const sz = 1.4 + (1 + p[2]) * 1.1 + a.hat * 1.5
      ctx.rect(p[0] - sz / 2, p[1] - sz / 2, sz, sz)
    }
    ctx.fillStyle = vis(c.spark, 0.45 + a.highSlow * 0.3)
    ctx.fill()
  }
  if (a.lightWave > 0.02) {
    const r = radius * (0.6 + (a.waveFront ?? 1) * 2.4)
    ctx.beginPath()
    for (let s = 0; s <= 6; s++) {
      const th = s / 6 * TAU + t * 0.3
      const p = project(cos(th) * r, 0, sin(th) * r)
      s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])
    }
    ctx.lineWidth = 1.2
    ctx.strokeStyle = vis(c.accent, a.lightWave * 0.5)
    ctx.stroke()
  }
}

// ------------------------------------------------------------------ Sound Bloom
const spores = Array.from({ length: 90 }, () => [random(), random(), random(), random()])
function bloom(ctx, L) {
  const { project, a, t, c, radius, view } = L
  const flowers = count(5, L)
  const grow = 1 + surge(a) * 0.5
  const bands = [a.bass, a.mid, a.high]
  for (let f = 0; f < min(6, flowers); f++) {
    const th = f / min(6, flowers) * TAU + t * 0.04
    const dist = radius * (1.55 + 0.15 * sin(t * 0.3 + f))
    const centre = project(cos(th) * dist, sin(th) * dist, -radius * 0.1)
    const band = f % 3
    // Glowing vine from the main bloom, with a growth pulse travelling outward.
    const root = project(cos(th) * radius * 0.3, sin(th) * radius * 0.3, 0)
    const ctrl = project(cos(th + 0.6) * dist * 0.75, sin(th + 0.6) * dist * 0.75, radius * 0.1)
    ctx.beginPath()
    ctx.moveTo(root[0], root[1])
    ctx.quadraticCurveTo(ctrl[0], ctrl[1], centre[0], centre[1])
    ctx.lineWidth = 0.8 + bands[band] * 1.2
    ctx.strokeStyle = vis(c.secondary, 0.12 + a.glow * 0.22)
    ctx.stroke()
    const g = (t * 0.4 + f * 0.21) % 1
    const gx = (1 - g) ** 2 * root[0] + 2 * (1 - g) * g * ctrl[0] + g * g * centre[0]
    const gy = (1 - g) ** 2 * root[1] + 2 * (1 - g) * g * ctrl[1] + g * g * centre[1]
    ctx.fillStyle = vis(c.spark, 0.6)
    ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3)
    // A small flower whose opening answers its band.
    const size = radius * (0.14 + bands[band] * 0.16) * grow
    const petals = 6 + band * 2
    ctx.beginPath()
    for (let p = 0; p < petals; p++) {
      const pa = p / petals * TAU + t * (0.2 + band * 0.1) * (f % 2 ? 1 : -1)
      ctx.moveTo(centre[0], centre[1])
      ctx.quadraticCurveTo(centre[0] + cos(pa + 0.35) * size, centre[1] + sin(pa + 0.35) * size, centre[0] + cos(pa) * size * 1.4, centre[1] + sin(pa) * size * 1.4)
    }
    ctx.lineWidth = 0.7
    ctx.strokeStyle = vis([c.primary, c.secondary2, c.spark][band], 0.35 + bands[band] * 0.45)
    ctx.stroke()
  }
  // Rotating symmetry stars behind the bloom.
  for (let s = 0; s < 2; s++) {
    const points = s ? 9 : 12
    ctx.beginPath()
    for (let i = 0; i <= points * 2; i++) {
      const th = i / (points * 2) * TAU + t * 0.05 * (s ? -1 : 1)
      const r = radius * (i % 2 ? 1.1 : 2) * (1.05 + s * 0.2) * (1 + a.bassSlow * 0.08)
      const p = project(cos(th) * r, sin(th) * r, -radius * 0.4)
      i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])
    }
    ctx.lineWidth = 0.6
    ctx.strokeStyle = vis(c.deepLight, 0.08 + a.atmosphere * 0.12)
    ctx.stroke()
  }
  // Spores drift upward around the garden.
  ctx.beginPath()
  for (let i = 0; i < min(spores.length, count(60, L)); i++) {
    const [u, v, depth, wob] = spores[i]
    const y = view.cy + radius * 1.6 - ((v + t * 0.03 * (0.5 + depth)) % 1) * radius * 3.4
    const x = view.cx + (u - 0.5) * radius * 4 + sin(t * 0.7 + wob * 20) * 14
    const s = 0.8 + depth * 1.8 + a.high * 1.2
    ctx.rect(x, y, s, s)
  }
  ctx.fillStyle = vis(c.spark, 0.3 + a.highSlow * 0.4)
  ctx.fill()
}

const scenes = { 0: organism, 1: universe, 2: flow, 3: chaos, 4: bloom }
export const sceneLayers = Object.fromEntries(Object.entries(scenes).map(([k, draw]) => [k, (ctx, L) => { gain = L.gain ?? 1; draw(ctx, L) }]))
export const visualComplexity = { Minimal: 0.4, Balanced: 1, Immersive: 1.6 }

// Coordinated colors for layers: primary gradient, secondary complement, bright sparks, deep atmosphere
// and an event accent. All drawn from the current palette roles so fixed palettes stay coherent.
export function layerColors(out, tuned, flash) {
  tone(out.primary, tuned[0], tuned[0], 0)
  tone(out.primary2, tuned[1], tuned[1], 0)
  tone(out.secondary, tuned[3], tuned[1], 0.45)
  tone(out.secondary2, tuned[1], tuned[2], 0.35)
  tone(out.spark, tuned[2], [255, 255, 255], 0.3)
  tone(out.deepLight, tuned[3], tuned[2], 0.25)
  tone(out.accent, tuned[2], [255, 255, 255], 0.25 + flash * 0.45)
  return out
}
export const makeLayerColors = () => ({ primary: [0, 0, 0], primary2: [0, 0, 0], secondary: [0, 0, 0], secondary2: [0, 0, 0], spark: [0, 0, 0], deepLight: [0, 0, 0], accent: [0, 0, 0] })
