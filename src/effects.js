// Shared audio-reactive effects layered around every scene: background color waves and haze,
// a bounded particle pool, light waves, adaptive trails and afterimages, and a gentle audio camera.
// Each scene chooses its own mix through a profile, so scenes stay visually distinct.
import { ink } from './studio-art.js'

const TAU = Math.PI * 2
const { sin, cos, exp, min, max } = Math
const POOL = 360
const FIELDS = 8 // x, y, vx, vy, life, maxLife, size, tone

// rings: kick particle rings · bursts: snare bursts · sparks: hat sparks · swirl: mid swirl
// waves: background bass waves · haze: atmospheric haze · trail: adaptive trails · camera: audio camera
export const sceneProfiles = [
  { rings: 0.6, bursts: 0.3, sparks: 0.6, swirl: 0.4, waves: 0.7, haze: 0.5, trail: 0, camera: 1 },     // The Organism
  { rings: 1, bursts: 0.8, sparks: 0.8, swirl: 1, waves: 0.5, haze: 0.4, trail: 0.6, camera: 1 },       // Particle Universe
  { rings: 0, bursts: 0.4, sparks: 0.7, swirl: 0.6, waves: 0.5, haze: 0.6, trail: 1, camera: 0.8 },     // Frequency Flow
  { rings: 0.4, bursts: 1, sparks: 0.5, swirl: 0.3, waves: 0.6, haze: 0.3, trail: 0, camera: 1 },       // Geometric Chaos
  { rings: 0.5, bursts: 0.2, sparks: 0.9, swirl: 0.5, waves: 0.8, haze: 0.6, trail: 0, camera: 0.7 },   // Sound Bloom
  { rings: 0, bursts: 0, sparks: 0.3, swirl: 0, waves: 0.3, haze: 0.2, trail: 0, camera: 0 },           // Sound Painting
  { rings: 0.7, bursts: 0.3, sparks: 1, swirl: 0.6, waves: 1, haze: 0.4, trail: 0.4, camera: 0 },       // Fractal Dimension
  { rings: 0.3, bursts: 0.4, sparks: 0.7, swirl: 0.2, waves: 0.4, haze: 0.5, trail: 0.5, camera: 1 },   // Infinite Sound Tunnel
  { rings: 0.2, bursts: 0.3, sparks: 0.6, swirl: 1, waves: 0.4, haze: 0.4, trail: 0.7, camera: 0 },     // Liquid Sound
  { rings: 0, bursts: 0.2, sparks: 0.5, swirl: 0.2, waves: 0.6, haze: 1, trail: 0, camera: 1 },         // Sound Landscape
  { rings: 0.8, bursts: 0.6, sparks: 0.7, swirl: 0.5, waves: 0.6, haze: 0.4, trail: 0.5, camera: 1 }    // Constellation
]

let seed = 9001
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

export class Effects {
  pool = new Float32Array(POOL * FIELDS)
  cursor = 0
  waves = Array.from({ length: 6 }, () => ({ age: 1, strength: 0 }))
  waveFront = 1
  waveStrength = 0
  afterimage = 0
  drift = 0
  camera = { push: 0, impulse: 0, impulseTarget: 0, yaw: 0, yawTarget: 0, pitch: 0, pitchTarget: 0 }

  reset() {
    this.pool.fill(0)
    for (const wave of this.waves) wave.age = 1
    this.afterimage = 0
    this.waveFront = 1
  }

  emit(x, y, vx, vy, life, size, tone) {
    const p = this.cursor * FIELDS
    this.cursor = (this.cursor + 1) % POOL
    const d = this.pool
    d[p] = x; d[p + 1] = y; d[p + 2] = vx; d[p + 3] = vy
    d[p + 4] = life; d[p + 5] = life; d[p + 6] = size; d[p + 7] = tone
  }

  // Advance effects. fx is Effects Intensity (Reactivity preset x slider); dt is scaled time.
  update(dt, a, view, profile, fx, reduced) {
    if (!dt) return
    const { cx, cy, radius } = view
    const calm = reduced ? 0.35 : 1
    if (a.kickHit) {
      const strength = a.kick
      if (profile.rings) {
        const count = Math.round((14 + strength * 18) * profile.rings * min(1.4, fx) * calm)
        for (let i = 0; i < count; i++) {
          const theta = i / count * TAU + random() * 0.2
          const speed = radius * (0.9 + strength * 1.1) * (0.85 + random() * 0.3)
          this.emit(cx + cos(theta) * radius * 0.3, cy + sin(theta) * radius * 0.3, cos(theta) * speed, sin(theta) * speed, 0.9 + random() * 0.4, 1.4 + strength * 1.6, 1)
        }
      }
      if (profile.waves) {
        const wave = this.waves.find(w => w.age >= 1) ?? this.waves[0]
        wave.age = 0
        wave.strength = strength * profile.waves
      }
      this.waveFront = 0
      this.waveStrength = strength
      if (profile.trail) this.afterimage = max(this.afterimage, 0.6 * strength * profile.trail)
    }
    if (a.snareHit && profile.bursts) {
      const count = Math.round((8 + a.snare * 10) * profile.bursts * min(1.4, fx) * calm)
      const ox = cx + (random() - 0.5) * radius * 0.9
      const oy = cy + (random() - 0.5) * radius * 0.7
      for (let i = 0; i < count; i++) {
        const theta = random() * TAU
        const speed = radius * (0.6 + random() * 1.2)
        this.emit(ox, oy, cos(theta) * speed, sin(theta) * speed, 0.35 + random() * 0.3, 1 + random() * 1.4, 2)
      }
    }
    if (a.hatHit && profile.sparks) {
      const count = Math.round(5 * profile.sparks * min(1.4, fx) * calm)
      for (let i = 0; i < count; i++) {
        const theta = random() * TAU
        const r = radius * (0.4 + random() * 1.1)
        this.emit(cx + cos(theta) * r, cy + sin(theta) * r, (random() - 0.5) * 40, (random() - 0.5) * 40, 0.25 + random() * 0.2, 0.8 + random(), 2)
      }
    }
    // Crescendos thicken the drifting field gradually; quiet music leaves only a few slow motes.
    this.drift += dt * (0.4 + a.intensity * 9 + max(0, a.dynamics) * 12) * profile.swirl * min(1.3, fx)
    while (this.drift >= 1) {
      this.drift -= 1
      const theta = random() * TAU
      const r = radius * (0.5 + random() * 1.3)
      this.emit(cx + cos(theta) * r, cy + sin(theta) * r, (random() - 0.5) * 12, (random() - 0.5) * 12, 2.5 + random() * 2, 0.7 + random() * 0.9, random() < 0.5 ? 0 : 1)
    }
    // Mids swirl the pool around the centre; everything else drifts and slows.
    const swirl = (0.15 + a.midSlow * 1.4) * profile.swirl * calm
    const drag = exp(-dt * 1.6)
    const d = this.pool
    for (let p = 0; p < d.length; p += FIELDS) {
      if (d[p + 4] <= 0) continue
      d[p + 4] -= dt
      const dx = d[p] - cx, dy = d[p + 1] - cy
      const dist = Math.hypot(dx, dy) || 1
      d[p + 2] = d[p + 2] * drag - dy / dist * swirl * 30 * dt * 4
      d[p + 3] = d[p + 3] * drag + dx / dist * swirl * 30 * dt * 4
      d[p] += d[p + 2] * dt
      d[p + 1] += d[p + 3] * dt
    }
    for (const wave of this.waves) if (wave.age < 1) wave.age = min(1, wave.age + dt / (1.6 + (1 - a.intensity) * 0.8))
    this.waveFront = min(1, this.waveFront + dt / 0.9)
    this.afterimage *= exp(-dt * 5)
  }

  climax(view, fx) {
    const { cx, cy, radius } = view
    const n = Math.round(48 * min(1.4, fx))
    for (let i = 0; i < n; i++) {
      const theta = i / n * TAU
      const speed = radius * (1.6 + random() * 0.8)
      this.emit(cx, cy, cos(theta) * speed, sin(theta) * speed, 1.3 + random() * 0.5, 2 + random() * 1.5, i % 3 === 0 ? 2 : 1)
    }
    for (const [i, wave] of this.waves.entries()) if (i < 2) { wave.age = i * 0.15; wave.strength = 1 }
    this.waveFront = 0
    this.waveStrength = 1
    this.afterimage = 0.5
    this.camera.impulseTarget = min(0.02, this.camera.impulseTarget + 0.014)
  }

  // How much of the previous frame to keep: long trails for slow music, short for fast,
  // plus a brief afterimage after a major hit. 0 clears the frame completely.
  persistence(a, profile, userTrails) {
    if (!profile.trail && !userTrails) return 0
    const weight = userTrails ? max(profile.trail, 0.6) : profile.trail
    const length = a.presence * weight * (0.18 + 0.32 * (1 - a.activity))
    return min(0.62, max(length, this.afterimage))
  }

  updateCamera(dt, a, fx, enabled) {
    const c = this.camera
    const k = 1 - exp(-dt * 0.9)
    if (!enabled) {
      c.push += (0 - c.push) * k
      c.impulseTarget = 0
      c.impulse *= exp(-dt * 6)
      c.yaw += (0 - c.yaw) * k
      c.pitch += (0 - c.pitch) * k
      return c
    }
    if (a.transition) {
      c.yawTarget = (random() - 0.5) * 0.5
      c.pitchTarget = (random() - 0.5) * 0.16
    }
    // A major kick sets a small target the camera eases toward, so even the impulse has no hard step.
    if (a.kickHit) c.impulseTarget = min(0.02, c.impulseTarget + a.kick * 0.012 * min(1.3, fx))
    c.impulseTarget *= exp(-dt * 4)
    c.impulse += (c.impulseTarget - c.impulse) * (1 - exp(-dt * 10))
    c.push += (a.bassSlow * 0.06 * min(1.4, fx) + a.intensity * 0.03 - c.push) * k
    c.yaw += (c.yawTarget - c.yaw) * (1 - exp(-dt * 0.35))
    c.pitch += (c.pitchTarget - c.pitch) * (1 - exp(-dt * 0.35))
    return c
  }

  drawBackground(ctx, view, a, colors, profile, fx) {
    const { cx, cy, radius, width, height } = view
    // Atmospheric haze rises from the floor with the slow energy of the music.
    if (profile.haze && a.atmosphere > 0.02) {
      const haze = ctx.createLinearGradient(0, height, 0, height * 0.35)
      haze.addColorStop(0, ink(colors[3], a.atmosphere * 0.22 * profile.haze * min(1.3, fx)))
      haze.addColorStop(1, ink(colors[3], 0))
      ctx.fillStyle = haze
      ctx.fillRect(0, height * 0.35, width, height * 0.65)
    }
    // Bass color waves expand behind the work as soft rings.
    for (const wave of this.waves) {
      if (wave.age >= 1) continue
      const r = radius * (0.6 + wave.age * 2.6)
      const alpha = (1 - wave.age) ** 2 * wave.strength * 0.18 * min(1.4, fx)
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, TAU)
      ctx.lineWidth = radius * (0.12 + wave.age * 0.3)
      ctx.strokeStyle = ink(colors[0], alpha)
      ctx.stroke()
    }
  }

  drawParticles(ctx, colors) {
    const d = this.pool
    for (let tone = 0; tone < 3; tone++) {
      ctx.beginPath()
      let any = false
      for (let p = 0; p < d.length; p += FIELDS) {
        if (d[p + 4] <= 0 || d[p + 7] !== tone) continue
        const fade = d[p + 4] / d[p + 5]
        const s = d[p + 6] * (0.5 + fade * 0.5)
        ctx.rect(d[p] - s / 2, d[p + 1] - s / 2, s, s)
        any = true
      }
      if (!any) continue
      ctx.fillStyle = ink(colors[tone], tone === 2 ? 0.85 : 0.6)
      ctx.fill()
    }
  }

  active() {
    let n = 0
    for (let p = 4; p < this.pool.length; p += FIELDS) if (this.pool[p] > 0) n++
    return n
  }
}
