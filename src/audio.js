import { patterns, patternGrid, cleanComposition } from './composer.js'
import { measure, Envelope } from './features.js'

const semitone = (note) => 440 * 2 ** ((note - 69) / 12)
export const soundscapes = ['Pulse', 'Atmosphere', 'Chaos']

class Demo {
  constructor(ctx, output, name, composition, startStep = 0) {
    this.ctx = ctx
    this.bus = ctx.createGain()
    this.bus.gain.value = 0.68
    this.bus.connect(output)
    this.name = name
    this.composition = composition
    this.events = []
    this.voices = new Set()
    this.step = startStep
    this.next = ctx.currentTime + 0.035
    this.timer = setInterval(() => this.schedule(), 45)
    this.schedule()
  }

  voice(time, pitch, duration, volume, type, endPitch = pitch, attack = 0.02, cutoff = 2500) {
    const { ctx } = this
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    filter.frequency.value = cutoff
    osc.type = type
    osc.frequency.setValueAtTime(pitch, time)
    osc.frequency.exponentialRampToValueAtTime(endPitch, time + duration * 0.85)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(volume, time + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    osc.connect(filter).connect(gain).connect(this.bus)
    this.voices.add(osc)
    osc.onended = () => {
      this.voices.delete(osc)
      osc.disconnect()
      filter.disconnect()
      gain.disconnect()
    }
    osc.start(time)
    osc.stop(time + duration + 0.015)
  }

  schedule() {
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.04
    while (this.next < this.ctx.currentTime + 0.18) {
      const t = this.next
      const i = this.step++
      const roots = [33, 29, 36, 31]
      if (this.composition) {
        this.scheduleComposition(t, i % 16)
        continue
      }
      if (this.name === 'Atmosphere') {
        const root = roots[i % roots.length]
        for (const interval of [0, 12, 19, 24, 27]) {
          const pitch = semitone(root + interval)
          this.voice(t + interval * 0.035, pitch, 7.3, interval ? 0.056 : 0.13, 'sine', pitch * 1.003, 1.65, 1300)
        }
        this.next += 3.5
      } else if (this.name === 'Chaos') {
        const pitch = semitone([45, 48, 55, 62, 68, 72, 79][Math.floor(Math.random() * 7)])
        this.voice(t, pitch, 0.2 + Math.random() * 0.6, 0.13, i % 3 ? 'triangle' : 'sawtooth', pitch * (i % 2 ? 1.5 : 0.53), 0.011, 3500)
        if (i % 4 === 0) this.voice(t, 116, 0.28, 0.35, 'sine', 40)
        this.next += 0.085 + Math.random() * 0.28
      } else {
        const root = roots[Math.floor(i / 16) % roots.length]
        if (i % 4 === 0) this.voice(t, 124, 0.31, 0.54, 'sine', 41, 0.008)
        if (i % 4 === 2) this.voice(t, 6900, 0.075, 0.065, 'square', 4600, 0.004, 9500)
        if (i % 8 === 0) this.voice(t + 0.035, semitone(root), 0.84, 0.19, 'triangle', semitone(root), 0.07, 780)
        const arp = [24, 31, 27, 36, 34, 31, 39, 27]
        this.voice(t + (i % 2) * 0.017, semitone(root + arp[i % 8]), 0.62, i % 2 ? 0.09 : 0.12, 'triangle')
        this.next += 60 / 103 / 4
      }
    }
  }

  scheduleComposition(time, step) {
    const { bpm, steps, muted, solo } = this.composition
    const duration = 15 / bpm
    const onlySolo = solo.some(Boolean)
    const active = steps.map((track, row) => track[step] && !muted[row] && (!onlySolo || solo[row]))
    const note = [0, 7, 12, 15, 12, 7, 3, 10][Math.floor(step / 2)]
    if (active[0]) this.voice(time, semitone(35 + note % 5), duration * 2.1, .26, 'triangle', semitone(34 + note % 5), .012, 650)
    if (active[1]) this.voice(time, step % 4 === 0 ? 136 : 2400, .145, .25, step % 4 === 0 ? 'sine' : 'square', step % 4 === 0 ? 45 : 680, .003, 3200)
    if (active[2]) for (const interval of [0, 7, 12]) this.voice(time, semitone(47 + interval), duration * 6, .048, 'sine', semitone(47 + interval), .12, 1300)
    if (active[3]) this.voice(time, semitone(59 + note), duration * 2.2, .1, 'triangle', semitone(59 + note), .009, 3500)
    this.events.push({ time, step, active })
    while (this.events.length > 24) this.events.shift()
    this.next += duration
  }

  stop() {
    clearInterval(this.timer)
    this.bus.disconnect()
    for (const voice of this.voices) voice.stop()
    this.voices.clear()
  }
}

export class AudioEngine {
  mode = ''
  compositionStep = 0
  composition = cleanComposition({ steps: patternGrid(patterns.Afterglow) })
  playing = false
  volume = 0.65
  loop = false
  name = ''
  demoName = 'Pulse'
  revision = 0
  offset = 0
  envelope = new Envelope()

  async prepare() {
    if (!this.ctx || this.ctx.state === 'closed') {
      const Context = window.AudioContext || window.webkitAudioContext
      if (!Context) throw new Error('Web Audio is unavailable in this browser.')
      this.ctx = new Context()
      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 4096
      this.analyser.smoothingTimeConstant = 0.52
      this.analyser.minDecibels = -88
      this.analyser.maxDecibels = -12
      this.output = this.ctx.createGain()
      this.output.gain.value = this.volume
      this.output.connect(this.ctx.destination)
      this.analyser.connect(this.output)
      this.micAnalyser = this.ctx.createAnalyser()
      this.micAnalyser.fftSize = this.analyser.fftSize
      this.micAnalyser.smoothingTimeConstant = 0.52
      this.micAnalyser.minDecibels = -88
      this.micAnalyser.maxDecibels = -12
      this.spectrum = new Uint8Array(this.analyser.frequencyBinCount)
      this.wave = new Float32Array(this.analyser.fftSize)
    }
    await this.ctx.resume()
  }

  async select(mode, file) {
    const request = ++this.revision
    await this.prepare()
    if (request !== this.revision) return false
    let media
    if (mode === 'mic') {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access requires localhost or HTTPS.')
      media = await navigator.mediaDevices.getUserMedia({ audio: true })
    }
    if (mode === 'file') {
      try {
        media = await this.ctx.decodeAudioData(await file.arrayBuffer())
      } catch {
        throw new Error('This audio could not be decoded. Try an MP3, WAV, or browser-supported M4A file.')
      }
    }
    if (request !== this.revision) {
      if (mode === 'mic') media.getTracks().forEach(track => track.stop())
      return false
    }
    this.clear()
    this.mode = mode
    if (mode === 'mic') {
      this.stream = media
      this.node = this.ctx.createMediaStreamSource(media)
      this.node.connect(this.micAnalyser)
      for (const track of media.getAudioTracks()) track.onended = () => {
        if (this.stream === media) {
          this.stop()
          this.onchange?.()
        }
      }
      this.playing = true
    } else if (mode === 'file') {
      this.buffer = media
      this.name = file.name
      this.start()
    } else {
      this.demoName = soundscapes.includes(file) ? file : this.demoName
      this.start()
    }
    return true
  }

  start() {
    if (this.playing) return
    if (this.mode === 'demo') this.demo = new Demo(this.ctx, this.analyser, this.demoName)
    if (this.mode === 'composer') this.demo = new Demo(this.ctx, this.analyser, 'Composer', this.composition, this.compositionStep)
    if (this.mode === 'file') {
      if (this.offset >= this.duration) this.offset = 0
      const node = this.ctx.createBufferSource()
      this.node = node
      node.buffer = this.buffer
      node.loop = this.loop
      node.connect(this.analyser)
      this.started = this.ctx.currentTime
      node.onended = () => {
        if (this.node !== node) return
        node.disconnect()
        this.node = null
        this.playing = false
        this.offset = this.duration
        this.onchange?.()
      }
      node.start(0, this.offset)
    }
    this.playing = true
  }

  get duration() { return this.buffer?.duration || 0 }
  get position() {
    if (this.mode !== 'file' || !this.playing) return this.offset
    const elapsed = this.offset + this.ctx.currentTime - this.started
    return this.loop ? elapsed % this.duration : Math.min(this.duration, elapsed)
  }

  pause() {
    if (this.mode === 'mic') return
    if (this.mode === 'composer') {
      const step = this.composerFrame()?.step
      if (step !== undefined) this.compositionStep = (step + 1) % 16
    }
    this.offset = this.position
    this.disconnect()
  }

  seek(position) {
    if (this.mode !== 'file') return
    const wasPlaying = this.playing
    this.pause()
    this.offset = Math.max(0, Math.min(this.duration, position))
    if (wasPlaying && this.offset < this.duration) this.start()
    this.onchange?.()
  }

  setLoop(loop) {
    const restart = this.mode === 'file' && this.playing
    if (restart) this.pause()
    this.loop = loop
    if (restart) this.start()
  }

  setVolume(volume) {
    this.volume = volume
    if (this.output) this.output.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.04)
  }

  disconnect() {
    this.demo?.stop()
    this.demo = null
    if (this.node) {
      this.node.onended = null
      this.node.stop?.()
      this.node.disconnect()
      this.node = null
    }
    this.stream?.getTracks().forEach(track => track.stop())
    this.stream = null
    this.playing = false
  }

  clear() {
    this.disconnect()
    this.mode = ''
    this.buffer = null
    this.offset = 0
    this.name = ''
    this.compositionStep = 0
    this.envelope = new Envelope()
  }

  stop() {
    this.revision++
    this.clear()
  }

  frame(time, sensitivity, dt) {
    const analyser = this.mode === 'mic' && !this.guidedActive ? this.micAnalyser : this.analyser
    let raw = { rms: 0, peak: 0, bass: 0, mid: 0, high: 0, centroid: 0 }
    if (analyser && (this.playing || this.guidedActive)) {
      analyser.getByteFrequencyData(this.spectrum)
      analyser.getFloatTimeDomainData(this.wave)
      raw = measure(this.wave, this.spectrum, this.ctx.sampleRate)
    } else {
      this.wave?.fill(0)
      this.spectrum?.fill(0)
    }
    return this.envelope.step(raw, time, sensitivity, dt)
  }

  composerFrame() {
    if (this.mode !== 'composer' || !this.demo) return null
    const time = this.ctx.currentTime
    const events = this.demo.events
    const current = events.findLast(event => event.time <= time)
    if (!current) return null
    const pulse = [0, 0, 0, 0]
    for (const event of events) {
      const age = time - event.time
      if (age < 0 || age > 1.5) continue
      event.active.forEach((active, i) => {
        if (active) pulse[i] = Math.max(pulse[i], Math.exp(-age * [7, 11, 3.2, 8][i]))
      })
    }
    return { step: current.step, pulse }
  }

  recordingAudio() {
    if (!this.output || !['demo', 'file', 'composer'].includes(this.mode)) return null
    const destination = this.ctx.createMediaStreamDestination()
    this.output.connect(destination)
    return {
      track: destination.stream.getAudioTracks()[0],
      disconnect: () => this.output.disconnect(destination)
    }
  }

  dispose() {
    this.stop()
    this.ctx?.close()
  }
}
