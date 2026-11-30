import { GuidedScore, guidedPlan, cueAt } from './guided.js'
import { scenes } from './studio-settings.js'

const look = [
  { palette: 'Ocean Depths', intensity: .75, glow: .58, motion: .36 },
  { palette: 'Neon Dreams', intensity: 1.28, glow: .88, motion: 1.15 },
  { palette: 'Aurora', intensity: 1.06, glow: .76, motion: .83 },
  { palette: 'Opal', intensity: 1, glow: .72, motion: .52 },
  { palette: 'Ocean Depths', intensity: .66, glow: .52, motion: .38 }
]

export function setupGuided({ state, audio, art, root, announce, begin, restore, selectScene, download }) {
  const get = id => document.getElementById(id)
  const dialog = get('guided-dialog')
  const panel = get('guided-controls')
  const endCard = get('guided-endcard')
  const toggle = get('guided-pause')
  const save = get('guided-export')
  const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
  let session
  let revision = 0
  let cue
  let hudAt = -Infinity

  function render(force = true) {
    if (!session) return
    const { score, plan } = session
    const time = score.time
    const next = cueAt(plan, time)
    const finished = time >= plan.duration
    if (finished && score.running) score.pause()
    if (cue !== next) {
      cue = next
      Object.assign(state.guided, look[cue.chapter])
      state.guided.camera = cue.camera
      state.guided.chapter = cue.chapter
      selectScene(cue.scene)
      get('guided-chapter').textContent = 'Chapter ' + (cue.chapter + 1) + ' · ' + cue.name
      get('guided-scene').textContent = scenes[cue.scene][0]
    }
    const local = time - cue.start
    state.guided.progress = Math.min(1, local / cue.seconds)
    state.guided.paused = !score.running
    const finale = cue === plan.cues.at(-1)
    state.guided.scale = cue === plan.cues[0] ? .29 + state.guided.progress * .64
      : finale ? 1 - state.guided.progress * .79 : 1
    const closing = finale ? Math.max(0, (state.guided.progress - .58) / .42) : 0
    endCard.style.opacity = closing.toFixed(3)
    endCard.hidden = closing <= 0
    const now = performance.now()
    if (force || now - hudAt >= 95) {
      hudAt = now
      get('guided-time').textContent = clock(time) + ' / ' + clock(plan.duration)
      get('guided-progress').value = time
      const label = finished ? 'Play again' : score.running ? 'Pause' : 'Play'
      if (toggle.textContent !== label) toggle.textContent = label
      save.hidden = !art.guidedCanvas()
    }
  }

  async function launch(short) {
    if (session || state.exhibition) return
    const id = ++revision
    const open = Boolean(get('guided-fullscreen').checked && !document.fullscreenElement && root.requestFullscreen)
    const full = open ? root.requestFullscreen().then(() => true, () => false) : Promise.resolve(false)
    dialog.close()
    try {
      await audio.prepare()
      if (revision !== id) return
      const prior = begin()
      if (!prior) return
      const plan = guidedPlan(short)
      const score = new GuidedScore(audio, plan)
      session = { score, plan, prior, enteredFullscreen: false }
      state.guided = {}
      cue = null
      art.clearGuided()
      panel.hidden = false
      root.classList.add('guiding')
      get('guided-progress').max = plan.duration
      score.play()
      render()
      toggle.focus()
      const entered = await full
      if (session?.score === score) session.enteredFullscreen = entered
      else if (entered && document.fullscreenElement === root) await document.exitFullscreen().catch(() => {})
    } catch (error) {
      if (session) stop()
      else if (await full && document.fullscreenElement === root) await document.exitFullscreen().catch(() => {})
      if (revision === id) announce(error.message || 'The guided soundtrack could not start.')
    }
  }

  function stop({ resume = true, exitFullscreen = true } = {}) {
    revision++
    if (!session) return
    const { score, prior, enteredFullscreen } = session
    session = null
    score.pause()
    state.guided = null
    root.classList.remove('guiding')
    art.clearGuided()
    endCard.hidden = true
    panel.hidden = true
    restore(prior, resume)
    if (exitFullscreen && enteredFullscreen && document.fullscreenElement === root) document.exitFullscreen().catch(() => {})
  }

  function restart() {
    if (!session) return
    art.clearGuided()
    cue = null
    session.score.restart()
    render()
  }

  get('guided-open').onclick = () => dialog.showModal()
  get('guided-short').onclick = () => launch(true)
  get('guided-full').onclick = () => launch(false)
  toggle.onclick = () => {
    if (!session) return
    const { score, plan } = session
    if (score.time >= plan.duration) restart()
    else if (score.running) score.pause()
    else score.play()
    render()
  }
  get('guided-restart').onclick = restart
  get('guided-exit').onclick = () => stop()
  save.onclick = () => {
    art.guidedCanvas()?.toBlob(blob => {
      if (blob) download(blob, 'SonicWave-Guided-Painting.png')
    }, 'image/png')
  }
  return { render, stop, hasFullscreen: () => !!session?.enteredFullscreen, pause: () => {
    session?.score.pause()
    render()
  } }
}
