const chapters = [
  ['Awakening', [[0, 30, 12, 'Still']]],
  ['Energy', [[1, 22, 8, 'Orbit'], [7, 24, 8, 'Drift']]],
  ['Transformation', [[2, 20, 7, 'Drift'], [8, 22, 8, 'Drift'], [4, 22, 8, 'Orbit']]],
  ['Creation', [[5, 36, 15, 'Still'], [6, 22, 7, 'Orbit']]],
  ['Resolution', [[9, 24, 9, 'Drift'], [0, 18, 8, 'Still']]]
]
const keys = [36, 36, 33, 38, 36]
const tempos = [72, 116, 100, 90, 66]
const hz = note => 440 * 2 ** ((note - 69) / 12)

export function guidedPlan(short = false) {
  let duration = 0
  const cues = chapters.flatMap(([name, items], chapter) => items.map(([scene, full, brief, camera]) => {
    const seconds = short ? brief : full
    const cue = { chapter, name, scene, start: duration, seconds, camera }
    duration += seconds
    return cue
  }))
  const events = []
  chapters.forEach((_, chapter) => {
    const openings = cues.filter(cue => cue.chapter === chapter)
    const start = openings[0].start
    const last = openings.at(-1)
    const end = last.start + last.seconds
    const beat = 60 / tempos[chapter]
    const root = keys[chapter]
    for (let i = 0; start + i * beat / 2 < end - .25; i++) {
      const time = start + i * beat / 2
      const fade = chapter === 4 ? Math.max(0, (end - 2.2 - time) / (end - start)) : 1
      const intro = chapter === 0 ? Math.min(1, .25 + (time - start) / (end - start)) : 1
      const add = (note, length, gain, type, attack, glide = note) => {
        const clipped = Math.min(length, end - time - (chapter === 4 ? 1.6 : .08))
        if (clipped > attack + .04 && gain * fade > .002) {
          events.push({ time, note, length: clipped, gain: gain * fade * intro, type, attack, glide })
        }
      }
      if (i % 16 === 0) for (const interval of [0, 7, 12, chapter === 2 ? 21 : 19]) {
        add(root + interval, beat * 9, interval ? .045 : .09, 'sine', .7)
      }
      if (i % (chapter === 1 ? 2 : 8) === 0) {
        add(chapter === 1 ? 48 : 42, .28, chapter === 1 ? .24 : .08, 'sine', .009, 27)
      }
      if (chapter === 1 && i % 4 === 3) add(97, .065, .038, 'triangle', .004, 84)
      if (chapter >= 1 && chapter <= 3 && (chapter === 1 || i % 2 === 0 || i % 8 === 7)) {
        const melody = [19, 24, 26, 31, 28, 26, 24, 21][(i + chapter * 2) % 8]
        add(root + melody, beat * (chapter === 1 ? 1.15 : 2.6), chapter === 2 ? .12 : .078, 'triangle', .046)
      }
    }
  })
  for (const cue of cues.slice(1, -1)) {
    const root = keys[cue.chapter]
    const bright = cue.chapter === 1
    events.push({ time: cue.start, note: root + (bright ? 12 : 31), glide: root + (bright ? 1 : 28),
      length: bright ? .45 : 1.9, gain: bright ? .13 : .056, type: 'sine', attack: bright ? .018 : .42 })
  }
  events.sort((a, b) => a.time - b.time)
  return { duration, cues, events }
}

export function cueAt(plan, time) {
  return plan.cues.findLast(cue => cue.start <= time) ?? plan.cues[0]
}

export class GuidedScore {
  offset = 0
  running = false
  voices = new Set()

  constructor(audio, plan) {
    this.audio = audio
    this.ctx = audio.ctx
    this.plan = plan
  }

  get time() {
    return Math.min(this.plan.duration, this.offset + (this.running ? Math.max(0, this.ctx.currentTime - this.anchor) : 0))
  }

  play() {
    if (this.running || this.offset >= this.plan.duration) return
    this.bus = this.ctx.createGain()
    this.bus.gain.value = .66
    this.bus.connect(this.audio.analyser)
    this.anchor = this.ctx.currentTime + .035
    this.index = this.plan.events.findIndex(event => event.time >= this.offset)
    this.running = true
    this.audio.guidedActive = true
    this.schedule()
    this.timer = setInterval(() => this.schedule(), 35)
  }

  schedule() {
    const { ctx } = this
    while (this.index >= 0 && this.index < this.plan.events.length) {
      const event = this.plan.events[this.index]
      const start = this.anchor + event.time - this.offset
      if (start > ctx.currentTime + .17) break
      this.index++
      if (start < ctx.currentTime - .08) continue
      const time = Math.max(start, ctx.currentTime)
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = event.type
      oscillator.frequency.setValueAtTime(hz(event.note), time)
      oscillator.frequency.exponentialRampToValueAtTime(hz(event.glide), time + event.length * .8)
      gain.gain.setValueAtTime(.0001, time)
      gain.gain.exponentialRampToValueAtTime(event.gain, time + event.attack)
      gain.gain.exponentialRampToValueAtTime(.0001, time + event.length)
      oscillator.connect(gain).connect(this.bus)
      this.voices.add(oscillator)
      oscillator.onended = () => {
        this.voices.delete(oscillator)
        oscillator.disconnect()
        gain.disconnect()
      }
      oscillator.start(time)
      oscillator.stop(time + event.length + .01)
    }
  }

  pause() {
    if (!this.running) return
    this.offset = this.time
    this.running = false
    clearInterval(this.timer)
    this.audio.guidedActive = false
    this.bus.disconnect()
    for (const voice of this.voices) voice.stop()
    this.voices.clear()
  }

  restart() {
    this.pause()
    this.offset = 0
    this.play()
  }
}
