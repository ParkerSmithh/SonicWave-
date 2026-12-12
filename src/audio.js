import { patterns, patternGrid, cleanComposition } from './composer.js'
import { measure, Envelope, silentFrame } from './features.js'
import { LibraryPlayer, tracks, defaultTrack } from './library.js'
import { featuredSongs, servedUrl, featuredServed } from './featured.js'

const semitone = (note) => 440 * 2 ** ((note - 69) / 12)
// Step sequencer for the Sound Composer.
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
    while (this.next < this.ctx.currentTime + 0.18) this.scheduleComposition(this.next, this.step++ % 16)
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
  track = defaultTrack
  shuffle = false
  history = []
  revision = 0
  offset = 0
  envelope = new Envelope()
  featured = 0
  // Where each featured song can be loaded from: the local featured-audio/ folder, or a file the visitor attached.
  featuredSources = featuredSongs.map(song => ({ url: featuredServed ? servedUrl(song) : '', attached: false, available: featuredServed ? null : false, duration: 0 }))
  upload = null
  featuredToken = 0

  async prepare() {
    if (!this.ctx || this.ctx.state === 'closed') {
      this.decks = null
      const Context = window.AudioContext || window.webkitAudioContext
      if (!Context) throw new Error('Web Audio is unavailable in this browser.')
      this.ctx = new Context()
      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 2048
      this.analyser.smoothingTimeConstant = 0.2
      this.analyser.minDecibels = -88
      this.analyser.maxDecibels = -12
      this.output = this.ctx.createGain()
      this.output.gain.value = this.volume
      this.output.connect(this.ctx.destination)
      this.analyser.connect(this.output)
      this.micAnalyser = this.ctx.createAnalyser()
      this.micAnalyser.fftSize = this.analyser.fftSize
      this.micAnalyser.smoothingTimeConstant = 0.2
      this.micAnalyser.minDecibels = -88
      this.micAnalyser.maxDecibels = -12
      this.spectrum = new Float32Array(this.analyser.frequencyBinCount)
      this.previousSpectrum = new Float32Array(this.analyser.frequencyBinCount).fill(-110)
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
        throw new Error('This audio file could not be decoded in this browser. Try an MP3, WAV, or M4A file.')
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
      // The upload stays available for this session, even while another source plays.
      this.upload = { buffer: media, name: file.name }
      this.start()
    } else if (mode === 'featured') {
      if (Number.isInteger(file) && featuredSongs[file]) this.featured = file
      this.start()
    } else {
      if (mode === 'library' && Number.isInteger(file) && tracks[file]) this.track = file
      this.start()
    }
    return true
  }

  start() {
    if (this.playing) return
    if (this.mode === 'featured') {
      if (this.offset >= this.duration - 0.05 && this.duration) this.offset = 0
      this.playing = true
      this.playFeatured(this.featured, this.offset, 0.25)
      return
    }
    if (this.mode === 'library') this.player = this.makePlayer(this.offset, 0.25)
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

  // ---- Featured Songs ------------------------------------------------------
  // Two reusable media elements stream the recordings into the shared analyser, so a song is never
  // decoded into memory whole. The second element exists only for short crossfades between songs.
  deck() {
    if (!this.decks) {
      this.decks = [0, 1].map(() => {
        const el = new Audio()
        el.preload = 'auto'
        const gain = this.ctx.createGain()
        gain.gain.value = 0
        this.ctx.createMediaElementSource(el).connect(gain).connect(this.analyser)
        return { el, gain, index: -1 }
      })
    }
    return this.decks
  }

  ramp(deck, value, seconds) {
    const now = this.ctx.currentTime
    const gain = deck.gain.gain
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(gain.value, now)
    gain.linearRampToValueAtTime(value, now + Math.max(0.02, seconds))
  }

  releaseDeck(deck) {
    clearTimeout(deck.timer)
    deck.el.onended = deck.el.onerror = null
    deck.el.pause()
    deck.el.removeAttribute('src')
    deck.el.load()
    deck.index = -1
  }

  async playFeatured(index, offset = 0, fade = 0.25) {
    const token = ++this.featuredToken
    const decks = this.deck()
    const old = this.current
    let deck = old && old.index === index ? old : decks.find(d => d !== old)
    const el = deck.el
    try {
      if (deck.index !== index) {
        clearTimeout(deck.timer)
        deck.index = index
        el.src = this.featuredSources[index].url
        el.load()
        await new Promise((resolve, reject) => {
          el.onloadedmetadata = resolve
          el.onerror = () => reject(new Error(featuredSongs[index].title + ' is not available here. Attach the song files from Choose Music → Featured Songs.'))
        })
        this.featuredSources[index].duration = el.duration
        this.featuredSources[index].available = true
      }
      if (token !== this.featuredToken || this.mode !== 'featured' || !this.playing) return
      if (Math.abs(el.currentTime - offset) > 0.2) el.currentTime = offset
      el.loop = this.loop
      el.onended = () => { if (this.current === deck && !el.loop) this.trackEnded() }
      await el.play()
      if (token !== this.featuredToken) return
      clearTimeout(deck.timer)
      this.ramp(deck, 1, fade)
      if (old && old !== deck) {
        this.ramp(old, 0, fade)
        old.timer = setTimeout(() => { if (this.current !== old) this.releaseDeck(old) }, fade * 1000 + 120)
      }
      this.current = deck
    } catch (error) {
      if (token !== this.featuredToken) return
      if (error.name === 'AbortError') return
      this.releaseDeck(deck)
      this.featuredSources[index].available = false
      this.playing = false
      this.onerror?.(error.message || 'This song could not be played.')
      this.onchange?.()
    }
  }

  // Let the visitor supply the recordings as local files for this session.
  attachFeatured(index, file) {
    const source = this.featuredSources[index]
    if (source.attached) URL.revokeObjectURL(source.url)
    source.url = URL.createObjectURL(file)
    source.attached = true
    source.available = true
    if (this.decks) for (const deck of this.decks) if (deck.index === index && deck !== this.current) this.releaseDeck(deck)
  }

  removeUpload() {
    if (this.mode === 'file') this.stop()
    this.upload = null
  }

  async playUpload() {
    if (!this.upload) return false
    await this.restoreBuffer(this.upload.buffer, this.upload.name, 0, true)
    return true
  }

  get song() {
    if (this.mode === 'featured') return { ...featuredSongs[this.featured], kind: 'featured' }
    if (this.mode === 'file') return { title: this.name.replace(/\.[^.]+$/, ''), artist: 'Your upload', kind: 'file' }
    return { title: tracks[this.track].name, artist: tracks[this.track].mood, kind: 'library' }
  }

  // ---- Sound Library -------------------------------------------------------
  get libraryTrack() { return tracks[this.track] }

  makePlayer(offset, fade) {
    const player = new LibraryPlayer(this.ctx, this.analyser, tracks[this.track], { offset, fade })
    player.onend = () => { if (this.player === player) this.trackEnded() }
    return player
  }

  // Switch tracks. While a library track plays, the old one fades out as the new one fades in.
  async playTrack(index, crossfade = 1.4, remember = true) {
    if (!tracks[index]) return false
    if (this.mode !== 'library') return this.select('library', index)
    if (remember && index !== this.track) this.history = [...this.history.slice(-31), this.track]
    this.track = index
    this.offset = 0
    if (this.playing) {
      this.player?.fadeOut(crossfade)
      this.player = this.makePlayer(0, crossfade)
    }
    this.onchange?.()
    return true
  }

  // Switch featured songs, crossfading when one is already playing.
  async playSong(index, crossfade = 1.2, remember = true) {
    if (!featuredSongs[index]) return false
    if (this.mode !== 'featured') return this.select('featured', index)
    if (remember && index !== this.featured) this.featuredHistory = [...(this.featuredHistory ?? []).slice(-31), this.featured]
    this.featured = index
    this.offset = 0
    if (this.playing) this.playFeatured(index, 0, crossfade)
    this.onchange?.()
    return true
  }

  // Next and previous follow the list the current source belongs to; shuffle and history are shared.
  get list() {
    return this.mode === 'featured'
      ? { length: featuredSongs.length, current: this.featured, usable: i => this.featuredSources[i].available !== false }
      : { length: tracks.length, current: this.track, usable: () => true }
  }

  nextIndex() {
    const { length, current, usable } = this.list
    const options = Array.from({ length }, (_, i) => i).filter(i => i !== current && usable(i))
    if (!options.length) return current
    if (this.shuffle) return options[Math.floor(Math.random() * options.length)]
    for (let step = 1; step < length; step++) if (usable((current + step) % length)) return (current + step) % length
    return current
  }

  next() { return this.mode === 'featured' ? this.playSong(this.nextIndex()) : this.playTrack(this.nextIndex()) }

  previous() {
    if (this.position > 4) {
      this.seek(0)
      return Promise.resolve(true)
    }
    if (this.mode === 'featured') {
      const history = this.featuredHistory ?? []
      let back = this.shuffle && history.length ? history.pop() : null
      if (back === null) for (let step = 1; step < featuredSongs.length; step++) {
        const i = (this.featured - step + featuredSongs.length) % featuredSongs.length
        if (this.featuredSources[i].available !== false) { back = i; break }
      }
      return this.playSong(back ?? this.featured, 1.2, false)
    }
    const back = this.shuffle && this.history.length ? this.history.pop() : (this.track + tracks.length - 1) % tracks.length
    return this.playTrack(back, 1.4, false)
  }

  trackEnded() {
    if (this.mode === 'featured') {
      const next = this.nextIndex()
      if (next === this.featured) { this.playing = false; this.offset = this.duration; this.onchange?.() }
      else this.playSong(next)
      return
    }
    if (this.loop) {
      this.player?.fadeOut(0.8)
      this.offset = 0
      this.player = this.makePlayer(0, 0.8)
      this.onchange?.()
    } else this.next()
  }

  get duration() {
    if (this.mode === 'featured') return (this.current?.index === this.featured && this.current.el.duration) || this.featuredSources[this.featured].duration || 0
    return this.mode === 'library' ? tracks[this.track].duration : this.buffer?.duration || 0
  }
  get position() {
    if (this.mode === 'featured') return this.playing && this.current?.index === this.featured ? this.current.el.currentTime : this.offset
    if (this.mode === 'library') return this.playing && this.player ? this.player.position : this.offset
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
    if (this.mode !== 'file' && this.mode !== 'library' && this.mode !== 'featured') return
    const wasPlaying = this.playing
    this.pause()
    this.offset = Math.max(0, Math.min(this.duration, position))
    if (wasPlaying && this.offset < this.duration) this.start()
    this.onchange?.()
  }

  setLoop(loop) {
    if (this.mode === 'featured' || this.mode === 'library') {
      this.loop = loop
      if (this.current) this.current.el.loop = loop
      return
    }
    if (this.mode === 'library') {
      this.loop = loop
      return
    }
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
    // Featured songs pause in place (quick resume); clear() releases them fully.
    if (this.current) {
      this.featuredToken++
      const deck = this.current
      this.ramp(deck, 0, 0.08)
      clearTimeout(deck.timer)
      deck.timer = setTimeout(() => { if (!this.playing || this.current !== deck) deck.el.pause() }, 100)
    }
    this.demo?.stop()
    this.demo = null
    this.player?.fadeOut(0.15)
    this.player = null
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
    if (this.decks) for (const deck of this.decks) this.releaseDeck(deck)
    this.current = null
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

  // Bring back a previously decoded upload (used by Undo Surprise) without asking for the file again.
  async restoreBuffer(buffer, name, offset = 0, playing = true) {
    this.revision++
    await this.prepare()
    this.clear()
    this.mode = 'file'
    this.buffer = buffer
    this.name = name
    this.upload = { buffer, name }
    this.offset = Math.min(offset, buffer.duration)
    if (playing) this.start()
    this.onchange?.()
  }

  frame(time, sensitivity, dt) {
    const analyser = this.mode === 'mic' && !this.guidedActive ? this.micAnalyser : this.analyser
    let raw = silentFrame
    if (analyser && (this.playing || this.guidedActive)) {
      analyser.getFloatFrequencyData(this.spectrum)
      analyser.getFloatTimeDomainData(this.wave)
      raw = measure(this.wave, this.spectrum, this.ctx.sampleRate, this.previousSpectrum)
    } else {
      this.wave?.fill(0)
      this.previousSpectrum?.fill(-110)
    }
    this.raw = raw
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
    if (!this.output || !['library', 'file', 'composer', 'featured'].includes(this.mode)) return null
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
