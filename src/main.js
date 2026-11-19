import { AudioEngine, soundscapes } from './audio.js'
import { mountArt, palettes, scenes } from './art.js'
import { icon } from './icons.js'

const el = id => document.getElementById(id)
const root = el('installation')
const audio = new AudioEngine()
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const state = {
  started: false, mode: 0, palette: 'Ultraviolet', quality: 'Auto', intensity: 1, sensitivity: 1,
  particles: true, glow: true, auto: true, trails: false, reduced: motion.matches,
  pointerX: 0, pointerY: 0, dragX: 0, dragY: 0, zoom: 1, reset: 0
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

function wakeControls() {
  root.classList.remove('idle')
  clearTimeout(idleTimeout)
  if (!state.started || concealed || state.reduced || !el('preferences').hidden) return
  idleTimeout = setTimeout(() => {
    if (!el('preferences').hidden || root.querySelector(':focus-visible') || !el('error').hidden) return
    root.classList.add('idle')
  }, 8500)
}

for (const item of document.querySelectorAll('[data-icon]')) item.innerHTML = icon(item.dataset.icon)
for (const name of soundscapes) el('soundscape').add(new Option(name, name))
for (const name of Object.keys(palettes)) el('palette').add(new Option(name, name))
const modeButtons = scenes.map(([name], i) => {
  const button = document.createElement('button')
  const number = document.createElement('span')
  number.textContent = String(i + 1).padStart(2, '0')
  const symbol = document.createElement('i')
  symbol.innerHTML = icon(['organism', 'universe', 'flow', 'chaos', 'bloom'][i])
  button.append(symbol, number, name)
  button.title = name + ' (' + (i + 1) + ')'
  button.addEventListener('click', () => setMode(i))
  el('mode-picker').append(button)
  return button
})
const meters = Array.from(document.querySelectorAll('.meters b'))

function announce(message, persistent = false) {
  clearTimeout(noticeTimeout)
  el('error').textContent = message
  el('error').hidden = !message
  if (message && !persistent) noticeTimeout = setTimeout(() => { el('error').hidden = true }, 6700)
}

function setMode(index) {
  const [name, concept] = scenes[index]
  state.mode = index
  el('chapter-number').textContent = '0' + (index + 1) + ' / ' + concept.toUpperCase()
  el('chapter-name').textContent = name
  modeButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
  if (exhibition) {
    clearTimeout(titleTimeout)
    const title = el('exhibit-title')
    title.hidden = true
    title.textContent = name
    void title.offsetWidth
    title.hidden = false
    titleTimeout = setTimeout(() => { title.hidden = true }, 3300)
  }
}

function sync() {
  const mode = audio.mode
  const playing = audio.playing
  el('status-line').dataset.active = String(playing)
  el('status').textContent = mode === 'mic' ? 'MICROPHONE LIVE' : playing ? 'SIGNAL ACTIVE' : mode ? 'SIGNAL PAUSED' : 'AWAITING SIGNAL'
  el('soundscape').hidden = mode !== 'demo'
  el('soundscape').value = audio.demoName
  el('track-label').hidden = mode === 'demo'
  el('track-label').textContent = mode === 'file' ? audio.name : mode === 'mic' ? 'Microphone live' : 'Select an audio source'
  el('track-label').title = audio.name
  el('file-controls').hidden = mode !== 'file'
  el('volume-row').hidden = !mode || mode === 'mic'
  el('seek').max = audio.duration || 1
  el('play').disabled = !mode
  const action = mode === 'mic' ? 'Stop microphone' : playing ? 'Pause' : 'Play'
  el('play').innerHTML = icon(mode === 'mic' ? 'stop' : playing ? 'pause' : 'play')
  el('play').setAttribute('aria-label', action)
  el('play').title = action
  el('stop-mic').hidden = mode !== 'mic' || !concealed
  for (const name of ['demo', 'mic', 'file']) el('source-' + name).setAttribute('aria-pressed', String(mode === name))
}

function showStudio(started) {
  state.started = started
  root.classList.toggle('started', started)
  el('intro').hidden = started
  el('live').hidden = !started
  wakeControls()
}

async function select(mode, value) {
  const id = ++request
  announce(mode === 'mic' ? 'Waiting for microphone permission…' : mode === 'file' ? 'Reading audio…' : '', true)
  try {
    if (!await audio.select(mode, value) || id !== request) return false
    announce('')
    const entering = !state.started
    showStudio(true)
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
  else if (state.started) modeButtons[state.mode].focus({ preventScroll: true })
  sync()
  wakeControls()
}

function fullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen()
  if (!root.requestFullscreen) return Promise.reject(new Error('Fullscreen is unavailable in this browser.'))
  return root.requestFullscreen()
}

async function enterExhibition() {
  if (exhibition) return
  exhibition = true
  priorAuto = state.auto
  state.auto = true
  const fullscreenRequest = document.fullscreenElement ? Promise.resolve(false) : fullscreen().then(() => true, () => false)
  if (!audio.playing) {
    const playable = audio.mode === 'file' || audio.mode === 'demo'
    if (playable) await togglePlayback()
    else await select('demo', 'Atmosphere')
  }
  const requestedFullscreen = await fullscreenRequest
  if (!exhibition) {
    if (requestedFullscreen && document.fullscreenElement) await document.exitFullscreen().catch(() => {})
    return
  }
  enteredFullscreen = requestedFullscreen
  if (!document.fullscreenElement) announce('Fullscreen is unavailable. Exhibition is running in this window.')
  showStudio(true)
  setMode(state.mode)
  hideControls(true)
  cycle = setInterval(() => setMode((state.mode + 1) % scenes.length), 22500)
}

function endExhibition() {
  if (!exhibition) return
  exhibition = false
  state.auto = priorAuto
  clearInterval(cycle)
  clearTimeout(titleTimeout)
  el('exhibit-title').hidden = true
  hideControls(false)
  if (enteredFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {})
  enteredFullscreen = false
}

function resetVisuals() {
  Object.assign(state, { dragX: 0, dragY: 0, pointerX: 0, pointerY: 0, zoom: 1, reset: state.reset + 1 })
}

const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
function updateFrame(signal) {
  if (!el('startup').hidden) el('startup').hidden = true
  const now = performance.now()
  if (now - lastUpdate < 55 || !state.started || concealed) return
  lastUpdate = now
  const levels = [signal.bass, signal.mid, signal.high]
  meters.forEach((meter, i) => { meter.style.transform = 'scaleX(' + levels[i].toFixed(3) + ')' })
  if (audio.mode === 'file') {
    const position = audio.position
    if (!el('seek').matches(':active')) el('seek').value = position
    el('time').value = clock(position) + ' / ' + clock(audio.duration)
  }
}

const art = mountArt(el('art'), state, audio, updateFrame)

function capture() {
  const canvas = art.canvas()
  if (!canvas) return
  canvas.toBlob(blob => {
    if (!blob) return announce('Artwork capture is unavailable.')
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'SonicWave-' + scenes[state.mode][0].toLowerCase().replaceAll(' ', '-') + '.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  })
}

function chooseFile() { el('file').click() }
for (const [id, handler] of Object.entries({
  'intro-demo': () => select('demo'), 'intro-mic': () => select('mic'), 'intro-upload': chooseFile,
  'source-demo': () => select('demo'), 'source-mic': () => audio.mode === 'mic' ? stopMic() : select('mic'),
  'source-file': chooseFile, play: togglePlayback,
  home: () => {
    request++
    audio.stop()
    resetVisuals()
    setMode(0)
    settings(false)
    announce('')
    showStudio(false)
    sync()
  },
  settings: () => settings(el('preferences').hidden),
  'close-settings': () => settings(false),
  fullscreen: () => fullscreen().catch(error => announce(error.message)),
  exhibit: enterExhibition, 'exit-exhibit': endExhibition, 'stop-mic': stopMic,
  hide: () => { if (!state.started) showStudio(true); hideControls(true) },
  restore: () => hideControls(false), capture, reset: resetVisuals
})) el(id).addEventListener('click', handler)

el('file').addEventListener('change', event => {
  const file = event.currentTarget.files[0]
  if (file) select('file', file)
  event.currentTarget.value = ''
})
el('seek').addEventListener('input', event => audio.seek(Number(event.currentTarget.value)))
el('volume').addEventListener('input', event => audio.setVolume(Number(event.currentTarget.value)))
el('loop').addEventListener('change', event => audio.setLoop(event.currentTarget.checked))
el('soundscape').addEventListener('change', event => select('demo', event.currentTarget.value))
el('reduced').checked = state.reduced
for (const name of ['palette', 'quality', 'particles', 'glow', 'auto', 'trails', 'reduced', 'intensity', 'sensitivity']) {
  el(name).addEventListener('input', ({ currentTarget: control }) => {
    state[name] = control.type === 'checkbox' ? control.checked : control.type === 'range' ? +control.value : control.value
  })
}
motion.addEventListener('change', () => { el('reduced').checked = state.reduced = motion.matches })
document.addEventListener('fullscreenchange', () => {
  el('fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen')
  if (!document.fullscreenElement && exhibition && enteredFullscreen) endExhibition()
})

window.addEventListener('keydown', event => {
  wakeControls()
  if (event.key === 'Escape') {
    if (exhibition) endExhibition()
    else if (!el('preferences').hidden) settings(false)
    return
  }
  if (event.repeat || event.altKey || event.metaKey || event.ctrlKey || event.target.closest('input, textarea, select, button, summary, a, [contenteditable]')) return
  const key = event.key.toLowerCase()
  if (/^[1-5]$/.test(key) && state.started) setMode(+key - 1)
  else if (key === ' ' && ['file', 'demo'].includes(audio.mode)) {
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
surface.addEventListener('pointerdown', event => {
  if (!state.started || event.button !== 0) return
  surface.setPointerCapture(event.pointerId)
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
})
surface.addEventListener('pointermove', event => {
  state.pointerX = 2 * event.clientX / root.clientWidth - 1
  state.pointerY = 2 * event.clientY / root.clientHeight - 1
  if (drag?.id !== event.pointerId) return
  state.dragX += (event.clientX - drag.x) * 0.005
  state.dragY = Math.max(-1.5, Math.min(1.5, state.dragY + (event.clientY - drag.y) * 0.005))
  drag.x = event.clientX
  drag.y = event.clientY
})
surface.addEventListener('lostpointercapture', () => { drag = null })
surface.addEventListener('pointerleave', () => { state.pointerX = state.pointerY = 0 })
surface.addEventListener('wheel', event => {
  if (!state.started) return
  event.preventDefault()
  state.zoom = Math.max(0.57, Math.min(1.8, state.zoom * Math.exp(-event.deltaY * 0.001)))
}, { passive: false })

const hasFiles = event => Array.from(event.dataTransfer?.types || []).includes('Files')
let depth = 0
window.addEventListener('dragenter', event => {
  if (!hasFiles(event)) return
  event.preventDefault()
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
  const file = event.dataTransfer.files[0]
  if (file) select('file', file)
})
document.addEventListener('visibilitychange', () => document.hidden ? art.pause() : art.resume())
window.addEventListener('pagehide', event => {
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
setMode(0)
sync()
