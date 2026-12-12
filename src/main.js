import { AudioEngine } from './audio.js'
import { setupLibrary, songArt } from './library-ui.js'
import { mountArt } from './art.js'
import { makeLayer } from './studio-art.js'
import { setupGuided } from './guided-ui.js'
import { setupGallery } from './gallery.js'
import { setupPerformance } from './performance.js'
import { setupComposer } from './composer.js'
import { cleanSettings, defaults, palettes, featuredPalettes, scenes, fit, nextScene } from './studio-settings.js'
import { swatch } from './colors.js'
import { setupStudio } from './studio.js'
import { setupRecording } from './recording.js'
import { icon } from './icons.js'
import { defaultFusion, fusionTitle } from './fusion.js'
import { setupFusion } from './fusion-ui.js'
import { setupSurprise } from './surprise-ui.js'
import { setupDNA } from './dna-ui.js'

const el = id => document.getElementById(id)
const root = el('installation')
const audio = new AudioEngine()
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const state = {
  ...defaults,
  started: false, mode: 0, studio: false, exhibition: false, frozen: false, paintPaused: false,
  stagePointer: null, dragging: false, reduced: motion.matches,
  pointerX: 0, pointerY: 0, dragX: 0, dragY: 0, zoom: 1, reset: 0,
  fusion: defaultFusion()
}
let concealed = false
let exhibition = false
let enteredFullscreen = false
let priorAuto = true
let cycle
let noticeTimeout
let titleTimeout
let request = 0
let lastUpdate = 0
let idleTimeout
const paletteKey = 'sonicwave.palette'
try {
  // A returning visitor keeps their palette; a fresh visitor starts on Auto.
  const saved = localStorage.getItem(paletteKey)
  if (saved === 'Auto' || Object.hasOwn(palettes, saved ?? '')) state.palette = saved
} catch { /* Storage can be disabled. */ }

function wakeControls() {
  root.classList.remove('idle')
  clearTimeout(idleTimeout)
  if (!state.started || state.studio || concealed || state.reduced || !el('preferences').hidden || !el('library').hidden || !el('fusion').hidden) return
  idleTimeout = setTimeout(() => {
    if (!el('preferences').hidden || root.querySelector(':focus-visible') || !el('error').hidden) return
    root.classList.add('idle')
  }, 8500)
}

for (const item of document.querySelectorAll('[data-icon]')) item.innerHTML = icon(item.dataset.icon)
for (const name of ['Auto', ...Object.keys(palettes)]) el('palette').add(new Option(name, name))
const sceneIcons = ['organism', 'universe', 'flow', 'chaos', 'bloom', 'painting', 'fractal', 'tunnel', 'liquid', 'landscape', 'constellation']
const modeButtons = scenes.map(([name], i) => {
  const button = document.createElement('button')
  const symbol = document.createElement('i')
  symbol.innerHTML = icon(sceneIcons[i])
  const number = document.createElement('span')
  number.className = 'mode-number'
  number.textContent = String(i + 1).padStart(2, '0')
  const label = document.createElement('span')
  label.className = 'mode-name'
  label.textContent = name
  button.append(symbol, number, label)
  button.setAttribute('aria-label', name)
  button.dataset.tip = name + ' · ' + (i === 10 ? 'C' : (i + 1) % 10)
  button.addEventListener('click', () => setMode(i))
  el('mode-picker').append(button)
  return button
})
const meters = Array.from(document.querySelectorAll('.meters b'))

// Main-screen palette selector: a radio group of live swatches with roving focus.
const swatches = featuredPalettes.map(name => {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'swatch'
  button.dataset.palette = name
  button.dataset.tip = name === 'Auto' ? 'Auto · evolving palettes' : name
  button.setAttribute('role', 'radio')
  button.setAttribute('aria-label', name === 'Auto' ? 'Auto, evolving palettes' : name)
  const colors = swatch(name)
  const chip = document.createElement('i')
  chip.style.background = 'conic-gradient(from 200deg, ' + [...colors, colors[0]].join(', ') + ')'
  button.append(chip)
  button.addEventListener('click', () => setPalette(name))
  el('palette-strip').append(button)
  return button
})
el('palette-strip').addEventListener('keydown', event => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  if (!step && event.key !== 'Home' && event.key !== 'End') return
  event.preventDefault()
  const current = swatches.indexOf(document.activeElement)
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? swatches.length - 1
    : (Math.max(0, current) + step + swatches.length) % swatches.length
  swatches[next].focus()
  setPalette(swatches[next].dataset.palette)
})

// Main-screen Reactivity control: how strongly the artwork answers the music.
const reactivityKey = 'sonicwave.reactivity'
try {
  const saved = localStorage.getItem(reactivityKey)
  if (['Subtle', 'Dynamic', 'Extreme'].includes(saved)) state.reactivity = saved
} catch { /* Storage can be disabled. */ }
const reactivityButtons = Array.from(document.querySelectorAll('[data-reactivity]'))
function setReactivity(value) {
  state.reactivity = value
  try { localStorage.setItem(reactivityKey, value) } catch { /* Storage can be disabled. */ }
  studio.sync()
  syncReactivity()
}
let shownReactivity = ''
function syncReactivity() {
  if (shownReactivity === state.reactivity) return
  shownReactivity = state.reactivity
  for (const button of reactivityButtons) {
    const on = button.dataset.reactivity === state.reactivity
    button.setAttribute('aria-checked', String(on))
    button.tabIndex = on ? 0 : -1
  }
}
for (const button of reactivityButtons) button.addEventListener('click', () => setReactivity(button.dataset.reactivity))
el('reactivity').addEventListener('keydown', event => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  if (!step) return
  event.preventDefault()
  const index = (reactivityButtons.findIndex(b => b.dataset.reactivity === state.reactivity) + step + 3) % 3
  reactivityButtons[index].focus()
  setReactivity(reactivityButtons[index].dataset.reactivity)
})

let shownPalette = ''
function syncPalette() {
  const active = state.colorMode === 'Palette' ? state.palette : ''
  const key = active + '|' + state.colorMode
  if (key === shownPalette) return
  shownPalette = key
  const focusable = swatches.find(button => button.dataset.palette === active) ?? swatches[0]
  for (const button of swatches) {
    button.setAttribute('aria-checked', String(button.dataset.palette === active))
    button.tabIndex = button === focusable ? 0 : -1
  }
  el('palette').value = state.palette
}

function setPalette(name) {
  state.palette = name
  state.colorMode = 'Palette'
  try { localStorage.setItem(paletteKey, name) } catch { /* Storage can be disabled. */ }
  studio.sync()
  syncPalette()
  liveColors(true)
}

// The interface borrows the artwork's live colors so chrome and canvas evolve together.
let lastColors = 0
function liveColors(force = false) {
  const now = performance.now()
  if (!force && now - lastColors < 120) return
  lastColors = now
  const colors = art.colors()
  for (let i = 0; i < 4; i++) root.style.setProperty('--live-' + i, colors[i].join(' '))
  const name = art.colorName()
  const label = state.colorMode !== 'Palette' ? state.colorMode
    : state.palette === 'Auto' ? 'Auto · ' + name : state.palette
  if (el('palette-name').value !== label) el('palette-name').value = label
  const hero = state.colorMode === 'Palette' && state.palette !== 'Auto' ? state.palette : name
  if (el('hero-palette').value !== hero) el('hero-palette').value = hero
}

function announce(message, persistent = false) {
  clearTimeout(noticeTimeout)
  el('error').textContent = message
  el('error').hidden = !message
  if (message && !persistent) noticeTimeout = setTimeout(() => { el('error').hidden = true }, 6700)
}

function setMode(index) {
  const [name, concept] = scenes[index]
  // Choosing the scene that is currently the fusion's secondary swaps the pair instead of fusing a scene with itself.
  if (state.fusion?.active && index === state.fusion.secondary && index !== state.mode) state.fusion.secondary = state.mode
  if (state.mode !== index) {
    state.frozen = false
    state.stagePointer = null
  }
  state.mode = index
  studio.sync()
  el('chapter-number').textContent = concept + ' · ' + (index + 1) + ' of ' + scenes.length
  chapterTitle()
  const specimen = el('specimen')
  specimen.classList.remove('swap')
  void specimen.offsetWidth
  specimen.classList.add('swap')
  modeButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
  centerActiveScene()
  if (exhibition && !state.guided) {
    clearTimeout(titleTimeout)
    const title = el('exhibit-title')
    title.hidden = true
    title.textContent = name
    void title.offsetWidth
    title.hidden = false
    titleTimeout = setTimeout(() => { title.hidden = true }, 3300)
  }
}

function chapterTitle() {
  el('chapter-name').textContent = state.fusion?.active && !state.guided ? fusionTitle(state.mode, state.fusion.secondary) : scenes[state.mode][0]
}

// On narrow screens the scene tray scrolls; keep the active scene centred in view.
function centerActiveScene() {
  requestAnimationFrame(() => {
    const tray = el('mode-picker')
    if (tray.scrollWidth <= tray.clientWidth) return
    const active = modeButtons[state.mode]
    tray.scrollTo({ left: active.offsetLeft - (tray.clientWidth - active.offsetWidth) / 2, behavior: state.reduced ? 'auto' : 'smooth' })
  })
}

function sync() {
  const mode = audio.mode
  const playing = audio.playing
  el('status-line').dataset.active = String(playing)
  el('status').textContent = mode === 'mic' ? 'MICROPHONE LIVE' : playing ? 'SIGNAL ACTIVE' : mode ? 'SIGNAL PAUSED' : 'AWAITING SIGNAL'
  const musical = mode === 'library' || mode === 'featured' || mode === 'file'
  const song = audio.song
  // Now Playing: thumbnail, title and artist for any song; a plain label for the microphone or Composer.
  el('track-name').hidden = !musical
  el('track-name').querySelector('strong').textContent = song.title
  el('track-name').querySelector('span').textContent = song.artist
  el('track-name').title = song.title + ' · ' + song.artist
  const thumbKey = musical ? mode + (mode === 'featured' ? audio.featured : mode === 'library' ? audio.track : audio.name) : ''
  if (el('np-thumb').dataset.key !== thumbKey) {
    el('np-thumb').dataset.key = thumbKey
    el('np-thumb').innerHTML = musical ? songArt(audio) : ''
  }
  el('np-thumb').hidden = !musical
  el('track-label').hidden = musical
  el('track-label').textContent = mode === 'composer' ? 'Sound Composer' : mode === 'mic' ? 'Microphone live' : 'Select an audio source'
  const skippable = mode === 'library' || mode === 'featured'
  el('np-prev').hidden = el('np-next').hidden = !skippable
  el('file-controls').hidden = !musical
  el('volume-row').hidden = !mode || mode === 'mic'
  el('seek').max = audio.duration || 1
  el('play').disabled = !mode
  // Phones: a play/pause button on the collapsed player bar.
  el('np-mini').hidden = !musical
  el('np-mini').innerHTML = icon(playing ? 'pause' : 'play')
  el('np-mini').setAttribute('aria-label', playing ? 'Pause' : 'Play')
  const action = mode === 'mic' ? 'Stop microphone' : playing ? 'Pause' : 'Play'
  el('play').innerHTML = icon(mode === 'mic' ? 'stop' : playing ? 'pause' : 'play')
  el('play').setAttribute('aria-label', action)
  el('play').title = action
  el('stop-mic').hidden = mode !== 'mic' || !concealed
  root.dataset.signal = mode === 'mic' ? 'live' : playing ? 'active' : mode ? 'paused' : 'none'
  el('audio-summary').value = musical ? song.title : mode === 'composer' ? 'Composer' : mode === 'mic' ? 'Microphone' : ''
  el('loop').checked = audio.loop
  library?.sync()
  el('source-library').setAttribute('aria-pressed', String(mode === 'library' || mode === 'featured'))
  for (const name of ['mic', 'file']) el('source-' + name).setAttribute('aria-pressed', String(mode === name))
}

function showLive(started) {
  state.started = started
  root.classList.toggle('started', started)
  if (!started) studio.setOpen(false)
  el('intro').hidden = started
  el('live').hidden = !started
  if (started) centerActiveScene()
  wakeControls()
}

async function select(mode, value) {
  if (state.guided) return false
  const id = ++request
  announce(mode === 'mic' ? 'Waiting for microphone permission…' : mode === 'file' ? 'Reading audio…' : '', true)
  try {
    if (!await audio.select(mode, value) || id !== request) return false
    announce('')
    const entering = !state.started
    showLive(true)
    sync()
    if (entering && !exhibition) modeButtons[state.mode].focus({ preventScroll: true })
    return true
  } catch (error) {
    if (id !== request) return false
    const message = {
      NotAllowedError: 'Microphone access was denied. You can still upload audio or explore the demo.',
      NotFoundError: 'No microphone was found. Upload audio or try the demo.',
      NotReadableError: 'The microphone is busy or unavailable.'
    }[error.name]
    announce(message || error.message || 'Audio could not be started.')
    sync()
    return false
  }
}

function stopMic() {
  request++
  audio.stop()
  announce('Microphone stopped.')
  sync()
}

async function togglePlayback() {
  if (state.guided) return
  try {
    if (audio.mode === 'mic') stopMic()
    else if (audio.playing) audio.pause()
    else if (audio.mode) {
      await audio.prepare()
      if (audio.mode && audio.mode !== 'mic') audio.start()
    }
    sync()
  } catch (error) {
    announce(error.message)
  }
}

function settings(open) {
  if (open && library?.isOpen) library.open(false)
  if (open && fusionUi?.isOpen) fusionUi.open(false)
  el('preferences').hidden = !open
  el('settings').setAttribute('aria-expanded', String(open))
  if (open) el('close-settings').focus()
  else if (el('preferences').contains(document.activeElement)) el('settings').focus()
  wakeControls()
}

function hideControls(hidden) {
  concealed = hidden
  if (concealed) settings(false)
  root.classList.toggle('concealed', concealed)
  for (const section of root.querySelectorAll('.chrome')) section.inert = concealed
  el('restore').hidden = !concealed || exhibition
  el('exit-exhibit').hidden = !exhibition
  if (concealed) el(exhibition ? 'exit-exhibit' : 'restore').focus({ preventScroll: true })
  else if (state.started) {
    const button = modeButtons[state.mode]
    const focus = button.getClientRects().length ? button : el('studio-toggle')
    focus.focus({ preventScroll: true })
  }
  sync()
  wakeControls()
}

function fullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen()
  if (!root.requestFullscreen) return Promise.reject(new Error('Fullscreen is unavailable in this browser.'))
  return root.requestFullscreen()
}

async function enterExhibition(performancePlan) {
  if (exhibition) return
  exhibition = state.exhibition = true
  root.classList.add('exhibiting')
  library.open(false)
  fusionUi.open(false)
  priorAuto = state.auto
  const cuePlan = performancePlan?.scenes ? performancePlan : null
  el('performance-dialog').close()
  state.auto = true
  const fullscreenRequest = document.fullscreenElement ? Promise.resolve(false) : fullscreen().then(() => true, () => false)
  if (!audio.playing) {
    const playable = ['file', 'library', 'composer', 'featured'].includes(audio.mode)
    if (playable) await togglePlayback()
    else await select('library')
  }
  const requestedFullscreen = await fullscreenRequest
  if (!exhibition) {
    if (requestedFullscreen && document.fullscreenElement) await document.exitFullscreen().catch(() => {})
    return
  }
  enteredFullscreen = requestedFullscreen
  if (!document.fullscreenElement) announce('Fullscreen is unavailable. Exhibition is running in this window.')
  showLive(true)
  if (cuePlan) {
    let cueIndex = 0
    const advance = () => {
      if (!exhibition) return
      const cue = cuePlan.scenes[cueIndex++ % cuePlan.scenes.length]
      state.cue = { ...cue, crescendo: cuePlan.crescendo, from: performance.now() }
      setMode(cue.scene)
      cycle = setTimeout(advance, cue.seconds * 1000)
    }
    hideControls(true)
    advance()
    return
  }
  const included = studio.included()
  setMode(included.includes(state.mode) ? state.mode : included[0])
  hideControls(true)
  cycle = setInterval(() => setMode(nextScene(state.mode, included)), 22500)
}

function endExhibition() {
  if (!exhibition) return
  exhibition = state.exhibition = false
  root.classList.remove('exhibiting')
  state.auto = priorAuto
  state.cue = null
  clearInterval(cycle)
  clearTimeout(titleTimeout)
  el('exhibit-title').hidden = true
  hideControls(false)
  if (enteredFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {})
  enteredFullscreen = false
}

function resetVisuals() {
  Object.assign(state, { dragX: 0, dragY: 0, pointerX: 0, pointerY: 0, zoom: 1, reset: state.reset + 1 })
  studio.sync()
}

const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
function updateFrame(signal, frameMs) {
  if (!el('startup').hidden) el('startup').hidden = true
  const now = performance.now()
  composer.update()
  guided.render(false)
  if (!concealed) {
    liveColors()
    syncPalette()
    syncReactivity()
  }
  if (now - lastUpdate < 55 || !state.started || concealed) return
  lastUpdate = now
  if (el('audio-diagnostics').open && !el('preferences').hidden) {
    el('audio-stats').textContent = [
      'Bass ' + signal.bass.toFixed(2), 'Mid ' + signal.mid.toFixed(2), 'High ' + signal.high.toFixed(2),
      'RMS ' + signal.rms.toFixed(3), 'Centroid ' + signal.centroid.toFixed(2),
      'Beat ' + signal.beat.toFixed(2), 'Kick ' + signal.kick.toFixed(2), 'Snare ' + signal.snare.toFixed(2), 'Activity ' + signal.activity.toFixed(2), 'State ' + signal.energyState, Math.round(1000 / frameMs) + ' fps'
    ].join(' · ')
  }
  const levels = [signal.bass, signal.mid, signal.high]
  meters.forEach((meter, i) => { meter.style.transform = 'scaleY(' + Math.max(.08, levels[i]).toFixed(3) + ')' })
  library.tick()
  if (audio.mode === 'file' || audio.mode === 'library' || audio.mode === 'featured') {
    const position = audio.position
    el('seek').max = audio.duration || 1
    if (!el('seek').matches(':active')) el('seek').value = position
    el('time').value = clock(position) + ' / ' + clock(audio.duration)
  }
}

const art = mountArt(el('art'), state, audio, updateFrame)

const recording = setupRecording({ canvas: art.canvas, audio, announce, download })
const studio = setupStudio({ state, art, announce, capture, resetVisuals, showLive, stopRecording: () => recording.stop(),
  onChange: key => { if (key === 'palette' || key === 'colorMode') liveColors(true) } })

const guided = setupGuided({ state, art, audio, root, announce, selectScene: setMode, download,
  begin: () => {
    if (exhibition) return null
    request++
    audio.revision++
    const prior = { mode: state.mode, started: state.started, playing: audio.playing, mic: audio.mode === 'mic' }
    if (prior.mic) audio.stop()
    else if (audio.playing) audio.pause()
    exhibition = state.exhibition = true
    root.classList.add('exhibiting')
    recording.stop()
    showLive(true)
    hideControls(true)
    el('exit-exhibit').hidden = true
    return prior
  },
  restore: (prior, resume) => {
    exhibition = state.exhibition = false
    root.classList.remove('exhibiting')
    setMode(prior.mode)
    if (!prior.started) {
      state.started = false
      root.classList.remove('started')
      el('intro').hidden = false
      el('live').hidden = true
    }
    hideControls(false)
    if (resume && prior.playing && !prior.mic && audio.mode) audio.start()
    sync()
    el('guided-open').focus({ preventScroll: true })
    if (resume && prior.mic) announce('Microphone stopped for the guided soundtrack. Select Mic to enable it again.')
  }
})
const library = setupLibrary({
  audio, state, root, select, togglePlayback, setMode, setPalette: name => setPalette(name), chooseFile: () => chooseFile(), announce,
  onToggle: open => {
    if (open) { settings(false); fusionUi?.open(false) }
    wakeControls()
  }
})
const syncAll = () => { studio.sync(); syncPalette(); syncReactivity(); chapterTitle() }
const fusionUi = setupFusion({ state, root, art, setMode, announce, sync: syncAll,
  onToggle: open => {
    if (open) { settings(false); library.open(false) }
    wakeControls()
  }
})
setupSurprise({ state, audio, art, root, setMode, setPalette, select, fusionUi, announce,
  sync: () => { syncAll(); sync() } })
const dna = setupDNA({ audio, select, announce, download })
el('volume').addEventListener('input', () => library.sync())
const composer = setupComposer({ audio, announce, play: () => audio.mode === 'composer' ? togglePlayback() : select('composer'), pause: togglePlayback })
setupPerformance({ announce, start: enterExhibition })
setupGallery({ announce, capture: encodeArtwork, download, compare: item => dna.openCompare(item), settings: () => ({
  scene: state.mode, sceneName: scenes[state.mode][0], preset: el('studio-preset').selectedOptions[0]?.value
    ? el('studio-preset').selectedOptions[0].textContent : '', settings: cleanSettings(state)
}), restore: item => {
  if (item.kind === 'dna' || !item.settings) return
  Object.assign(state, cleanSettings(item.settings))
  if (scenes[item.scene]) setMode(item.scene)
  studio.sync()
} })
el('performance-open').onclick = () => el('performance-dialog').showModal()
for (const button of document.querySelectorAll('[data-close]')) button.onclick = () => el(button.dataset.close).close()

function download(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function encodeArtwork({ title = '', large = false, transparent = false } = {}) {
  const painting = state.started && state.mode === 5
  const source = painting ? art.painting.canvas : art.canvas()
  if (!source?.width || !source.height) return announce('Artwork is still loading.')
  const scene = scenes[state.mode][0]
  const scale = Math.min((large ? (painting ? source.width : 3600) : 1800) / Math.max(source.width, source.height), 2)
  const figureWidth = Math.round(source.width * scale)
  const figureHeight = Math.round(source.height * scale)
  const frame = title ? Math.round(Math.max(32, figureWidth * 0.045)) : 0
  const caption = title ? Math.round(frame * 1.38) : 0
  const output = makeLayer(figureWidth + frame * 2, figureHeight + frame * 2 + caption)
  const ctx = output.getContext('2d')
  try {
    if (!transparent) {
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, output.width, output.height)
    }
    const box = fit(source.width, source.height, figureWidth, figureHeight)
    ctx.drawImage(source, frame + box.x, frame + box.y, box.width, box.height)
    if (title) {
      ctx.strokeStyle = transparent ? '#8179b6' : '#7770a3'
      ctx.strokeRect(frame - 0.5, frame - 0.5, figureWidth + 1, figureHeight + 1)
      ctx.fillStyle = transparent ? '#8179b6' : '#eceaff'
      ctx.textBaseline = 'top'
      ctx.font = '500 ' + Math.round(frame * 0.48) + 'px system-ui'
      ctx.fillText(title, frame, figureHeight + frame * 1.5, figureWidth)
      ctx.fillStyle = transparent ? '#8179b6' : '#a7a2c6'
      ctx.font = Math.round(frame * 0.23) + 'px monospace'
      ctx.fillText('SOUNDSCAPES  /  ' + scene.toUpperCase(), frame, figureHeight + frame * 2.18, figureWidth)
    }
    return new Promise(resolve => {
      output.toBlob(blob => {
        output.width = 0
        if (!blob) announce('Artwork capture is unavailable.')
        resolve(blob)
      }, 'image/png')
    })
  } catch {
    output.width = 0
    announce('PNG export failed. Try the standard resolution.')
  }
}

async function capture(options = {}) {
  const name = options.title || scenes[state.mode][0]
  const blob = await encodeArtwork(options)
  if (!blob) return
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  download(blob, 'Soundscapes-' + (slug || 'artwork') + '.png')
  announce('PNG exported.')
}

function chooseFile() { el('file').click() }
// Uploads may be MP3, WAV, or M4A/AAC. Check the type and extension so dropped files get a clear message.
// The browser decodes the file locally; it is never sent anywhere.
function openFile(file) {
  if (!file) return
  const supported = /^audio\/(mpeg|mp3|wav|x-wav|wave|mp4|x-m4a|aac|m4a)$/.test(file.type) || /\.(mp3|wav|m4a|aac)$/i.test(file.name)
  if (!supported) return announce('Please choose an MP3, WAV, or M4A file. ' + (file.name ? file.name + ' is not a supported audio file.' : ''))
  select('file', file)
}
for (const [id, handler] of Object.entries({
  'intro-demo': () => select('library'), 'intro-mic': () => select('mic'), 'intro-upload': chooseFile,
  'source-library': () => library.open(true),
  'np-prev': async () => { await audio.previous(); sync() },
  'np-next': async () => { await audio.next(); sync() },
  'track-name': () => library.open(), 'source-mic': () => audio.mode === 'mic' ? stopMic() : select('mic'),
  'source-file': chooseFile, play: togglePlayback,
  home: () => {
    request++
    audio.stop()
    resetVisuals()
    setMode(10)
    settings(false)
    announce('')
    showLive(false)
    sync()
  },
  settings: () => settings(el('preferences').hidden),
  'close-settings': () => settings(false),
  fullscreen: () => fullscreen().catch(error => announce(error.message)),
  exhibit: enterExhibition, 'exit-exhibit': endExhibition, 'stop-mic': stopMic,
  hide: () => { if (!state.started) showLive(true); hideControls(true) },
  restore: () => hideControls(false), capture, reset: resetVisuals
})) el(id).addEventListener('click', handler)

el('np-mini').addEventListener('click', event => {
  event.preventDefault()
  event.stopPropagation()
  togglePlayback()
})
el('file').addEventListener('change', event => {
  openFile(event.currentTarget.files[0])
  event.currentTarget.value = ''
})
el('seek').addEventListener('input', event => audio.seek(Number(event.currentTarget.value)))
el('volume').addEventListener('input', event => audio.setVolume(Number(event.currentTarget.value)))
el('loop').addEventListener('change', event => audio.setLoop(event.currentTarget.checked))
el('reduced').checked = state.reduced
for (const name of ['palette', 'quality', 'particles', 'glow', 'auto', 'audioCamera', 'trails', 'reduced', 'intensity', 'sensitivity']) {
  el(name).addEventListener('input', ({ currentTarget: control }) => {
    if (name === 'palette') return setPalette(control.value)
    state[name] = control.type === 'checkbox' ? control.checked : control.type === 'range' ? +control.value : control.value
    studio.sync()
  })
}
motion.addEventListener('change', () => { el('reduced').checked = state.reduced = motion.matches })
document.addEventListener('fullscreenchange', () => {
  el('fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen')
  if (!document.fullscreenElement && guided.hasFullscreen()) guided.stop({ exitFullscreen: false })
  else if (!document.fullscreenElement && exhibition && enteredFullscreen) endExhibition()
})

window.addEventListener('keydown', event => {
  wakeControls()
  if (event.key === 'Shift' && state.stagePointer) state.stagePointer.repel = true
  if (document.querySelector('dialog[open]')) return
  if (event.key === 'Escape') {
    if (state.guided) guided.stop()
    else if (!el('surprise-menu').hidden) { el('surprise-menu').hidden = true; el('surprise-more').setAttribute('aria-expanded', 'false'); el('surprise-more').focus() }
    else if (library.isOpen) library.open(false)
    else if (fusionUi.isOpen) fusionUi.open(false)
    else if (exhibition) endExhibition()
    else if (!el('preferences').hidden) settings(false)
    return
  }
  if (event.repeat || event.altKey || event.metaKey || event.ctrlKey || event.target.closest('input, textarea, select, [contenteditable]')) return
  const key = event.key.toLowerCase()
  // Buttons own Space and Enter; letter and number shortcuts still work after clicking a control.
  if ((key === ' ' || key === 'enter') && event.target.closest('button, summary, a')) return
  if (state.guided && key === ' ') {
    event.preventDefault()
    el('guided-pause').click()
    return
  }
  if (/^[0-9]$/.test(key) && state.started && !exhibition) setMode(key === '0' ? 9 : +key - 1)
  else if (key === 'c' && state.started && !exhibition) setMode(10)
  else if (key === ' ' && ['file', 'library', 'composer', 'featured'].includes(audio.mode)) {
    event.preventDefault()
    togglePlayback()
  } else if (key === 'f') fullscreen().catch(error => announce(error.message))
  else if (key === 'h' && state.started && !exhibition) hideControls(!concealed)
  else if (key === 'r') resetVisuals()
})
root.addEventListener('pointermove', wakeControls, { passive: true })
root.addEventListener('pointerdown', wakeControls, { passive: true })
root.addEventListener('focusin', wakeControls)

let drag = null
const surface = el('art')
function updatePointer(event) {
  const box = surface.getBoundingClientRect()
  const x = event.clientX - box.left
  const y = event.clientY - box.top
  state.pointerX = 2 * x / box.width - 1
  state.pointerY = 2 * y / box.height - 1
  state.stagePointer = { x, y, repel: event.shiftKey || Boolean(event.buttons & 2), drag: state.dragging }
  return state.stagePointer
}
surface.addEventListener('pointerdown', event => {
  if (!state.started || exhibition || (event.button !== 0 && !(state.mode === 1 && event.button === 2))) return
  surface.setPointerCapture(event.pointerId)
  state.dragging = true
  const point = updatePointer(event)
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
  if (state.mode === 1 && state.interaction && event.button === 0) art.shock(point.x, point.y)
  if (state.mode === 10 && state.interaction && event.button === 0) art.shatter()
  if (state.mode === 5 && state.interaction && !state.frozen) {
    const origin = art.painting.point(point.x, point.y, surface.clientWidth, surface.clientHeight)
    if (origin) art.painting.origin(...origin)
  }
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
})
surface.addEventListener('pointermove', event => {
  if (!state.started || exhibition) return
  updatePointer(event)
  if (drag?.id !== event.pointerId || state.mode === 1 || state.mode === 5 || state.mode === 8) return
  state.dragX += (event.clientX - drag.x) * 0.005
  state.dragY = Math.max(-1.5, Math.min(1.5, state.dragY + (event.clientY - drag.y) * 0.005))
  drag.x = event.clientX
  drag.y = event.clientY
})
surface.addEventListener('lostpointercapture', event => {
  drag = null
  state.dragging = false
  if (event.pointerType === 'touch') state.stagePointer = null
  if (state.stagePointer) {
    state.stagePointer.drag = false
    state.stagePointer.repel = event.shiftKey
  }
})
surface.addEventListener('pointerleave', () => {
  state.pointerX = state.pointerY = 0
  state.stagePointer = null
})
surface.addEventListener('contextmenu', event => {
  if (state.mode === 1 && state.interaction) event.preventDefault()
})
window.addEventListener('keyup', event => {
  if (event.key === 'Shift' && state.stagePointer) state.stagePointer.repel = false
})
surface.addEventListener('wheel', event => {
  if (!state.started || state.mode === 5 || exhibition) return
  event.preventDefault()
  state.zoom = Math.max(0.57, Math.min(1.8, state.zoom * Math.exp(-event.deltaY * 0.001)))
  studio.sync()
}, { passive: false })

const hasFiles = event => Array.from(event.dataTransfer?.types || []).includes('Files')
let depth = 0
window.addEventListener('dragenter', event => {
  if (!hasFiles(event)) return
  event.preventDefault()
  if (state.guided) return
  depth++
  el('drop-zone').hidden = false
})
window.addEventListener('dragover', event => {
  if (hasFiles(event)) event.preventDefault()
})
window.addEventListener('dragleave', () => {
  depth = Math.max(0, depth - 1)
  if (!depth) el('drop-zone').hidden = true
})
window.addEventListener('drop', event => {
  if (!hasFiles(event)) return
  event.preventDefault()
  depth = 0
  el('drop-zone').hidden = true
  openFile(event.dataTransfer.files[0])
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { guided.pause(); art.pause() }
  else art.resume()
})
window.addEventListener('pagehide', event => {
  guided.stop({ resume: false, exitFullscreen: false })
  recording.stop(true)
  if (event.persisted) {
    audio.stop()
    sync()
    art.pause()
  } else {
    clearInterval(cycle)
    art.dispose()
    audio.dispose()
  }
})
window.addEventListener('pageshow', event => { if (event.persisted) art.resume() })

audio.onchange = sync
audio.onerror = message => announce(message)
if (import.meta.env?.DEV && new URLSearchParams(location.search).has('diagnostics')) {
  import('./diagnostics.js').then(({ mountDiagnostics }) => mountDiagnostics({ audio, art }))
}
// Development-only handle for browser QA; Vite removes this branch from production builds.
if (import.meta.env?.DEV) window.sonicwave = { audio, state, art }
if (matchMedia('(max-width: 640px)').matches) el('audio-panel').open = false
// The constellation is both the landing sculpture and the first live scene, so entering is seamless.
setMode(10)
sync()
syncPalette()
