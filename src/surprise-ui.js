import { chooseSurprise, lookKeys, favoritesKey, readFavorites } from './surprise.js'
import { scenes } from './studio-settings.js'
import { cleanFusion } from './fusion.js'

// Surprise Me: one click for a new combination, with Undo and Favorites.
// It never runs during Guided Exhibition or Exhibition, never replaces uploaded or microphone audio
// without asking, never stops a recording, and never touches Sensitivity or Reactivity.
export function setupSurprise({ state, audio, art, root, setMode, setPalette, select, sync, fusionUi, announce }) {
  const get = id => document.getElementById(id)
  const menu = get('surprise-menu')
  const more = get('surprise-more')
  const toast = get('surprise-toast')
  const recent = { scene: [], palette: [], track: [], look: [], secondary: [] }
  let undo = null
  let current = null
  let lastMode = 'quick'
  let hideTimer
  let favorites = []
  try { favorites = readFavorites(localStorage.getItem(favoritesKey)) } catch { /* Storage can be disabled. */ }

  const recording = () => document.querySelector('.studio-export')?.dataset.recording === 'true'
  const remember = (key, value) => { if (value === null || value === undefined) return; recent[key] = [value, ...recent[key].filter(v => v !== value)].slice(0, 5) }

  function snapshot() {
    return {
      mode: state.mode,
      fusion: structuredClone(state.fusion),
      palette: state.palette, colorMode: state.colorMode,
      look: Object.fromEntries(lookKeys.map(key => [key, state[key]])),
      audio: {
        mode: audio.mode, track: audio.track, featured: audio.featured, position: audio.position, playing: audio.playing,
        file: audio.mode === 'file' ? { buffer: audio.buffer, name: audio.name } : null
      }
    }
  }

  async function restore(snap) {
    art.dissolve()
    setMode(snap.mode)
    state.fusion = snap.fusion
    Object.assign(state, snap.look)
    if (snap.colorMode === 'Palette') setPalette(snap.palette)
    else { state.palette = snap.palette; state.colorMode = snap.colorMode }
    const before = snap.audio
    if (before.mode === 'library' && (audio.mode !== 'library' || audio.track !== before.track)) {
      await select('library', before.track)
      audio.seek(before.position)
      if (!before.playing) audio.pause()
    } else if (before.mode === 'featured' && (audio.mode !== 'featured' || audio.featured !== before.featured)) {
      await select('featured', before.featured)
      audio.seek(before.position)
      if (!before.playing) audio.pause()
    } else if (before.mode === 'file' && audio.mode !== 'file' && before.file?.buffer) {
      await audio.restoreBuffer(before.file.buffer, before.file.name, before.position, before.playing)
    } else if (before.mode === 'mic' && audio.mode !== 'mic') {
      await select('mic')
    }
    fusionUi.render()
    sync()
  }

  async function apply(pick) {
    undo = snapshot()
    art.dissolve()
    if (pick.track !== null && pick.track !== undefined) {
      if (audio.mode === 'library') {
        await audio.playTrack(pick.track)
        if (!audio.playing) { await audio.prepare(); audio.start() }
      } else await select('library', pick.track)
    }
    setMode(pick.scene)
    state.fusion = pick.fusion ? { ...cleanFusion({ ...state.fusion, ...pick.fusion }, pick.scene), active: true } : { ...state.fusion, active: false }
    Object.assign(state, pick.look, { glow: true })
    setPalette(pick.palette)
    for (const [key, value] of [['scene', pick.scene], ['palette', pick.palette], ['track', pick.track], ['look', pick.lookName], ['secondary', pick.fusion?.secondary]]) remember(key, value)
    current = pick
    fusionUi.render()
    sync()
    get('surprise-undo').disabled = false
    get('surprise-save').disabled = false
    show(pick)
  }

  function show(pick) {
    get('surprise-title').textContent = pick.title.toUpperCase()
    get('surprise-subtitle').textContent = pick.subtitle
    get('surprise-actions').hidden = false
    get('surprise-confirm').hidden = true
    toast.hidden = false
    toast.classList.remove('in')
    void toast.offsetWidth
    toast.classList.add('in')
    clearTimeout(hideTimer)
    hideTimer = setTimeout(() => { toast.hidden = true }, 9000)
  }

  async function surprise(mode = 'quick') {
    menu.hidden = true
    more.setAttribute('aria-expanded', 'false')
    if (state.guided) return announce('Surprise Me is paused during the Guided Exhibition.')
    if (state.exhibition) return announce('Leave the exhibition to use Surprise Me.')
    const changesTrack = mode !== 'quick'
    if (changesTrack && recording()) return announce('A recording is running. Quick Surprise still works; Full Surprise waits until the recording stops.')
    lastMode = mode
    const pick = chooseSurprise(mode, {
      energy: art.signal()?.energy ?? 0.4,
      track: audio.mode === 'library' ? audio.track : undefined,
      lowPower: state.quality === 'Low'
    }, recent)
    // Never silently replace audio the visitor chose: ask first.
    const manual = { file: 'your uploaded audio', mic: 'the microphone', composer: 'your Composer pattern', featured: 'the featured song you chose' }[audio.mode]
    if (changesTrack && manual) {
      get('surprise-title').textContent = 'SWITCH TO AN ORIGINAL TRACK?'
      get('surprise-subtitle').textContent = `This surprise plays ${scenes[pick.scene][0]} with one of the original tracks and would replace ${manual}. Undo can bring it back.`
      get('surprise-actions').hidden = true
      get('surprise-confirm').hidden = false
      toast.hidden = false
      clearTimeout(hideTimer)
      get('surprise-continue').onclick = () => apply(pick)
      get('surprise-cancel').onclick = () => { toast.hidden = true }
      get('surprise-continue').focus()
      return
    }
    await apply(pick)
  }

  function renderFavorites() {
    const box = get('surprise-favorites')
    box.replaceChildren()
    if (!favorites.length) return
    const heading = document.createElement('p')
    heading.className = 'fusion-label'
    heading.textContent = 'Favorites'
    box.append(heading)
    for (const fav of favorites) {
      const row = document.createElement('div')
      row.className = 'favorite-row'
      const open = document.createElement('button')
      open.type = 'button'
      open.setAttribute('role', 'menuitem')
      open.innerHTML = '<strong></strong><span></span>'
      open.querySelector('strong').textContent = fav.title
      open.querySelector('span').textContent = fav.subtitle
      open.addEventListener('click', () => {
        menu.hidden = true
        if (fav.track !== null && fav.track !== undefined && ['file', 'mic', 'composer', 'featured'].includes(audio.mode)) {
          // Favorites with a track follow the same rule: ask before replacing chosen audio.
          return surpriseFrom(fav)
        }
        apply(fav)
      })
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.className = 'quiet icon-button'
      remove.setAttribute('aria-label', 'Remove ' + fav.title)
      remove.textContent = '×'
      remove.addEventListener('click', () => { favorites = favorites.filter(f => f !== fav); store(); renderFavorites() })
      row.append(open, remove)
      box.append(row)
    }
  }
  function surpriseFrom(fav) {
    get('surprise-title').textContent = 'SWITCH TO AN ORIGINAL TRACK?'
    get('surprise-subtitle').textContent = 'This favorite plays a library track and would replace the audio you chose. Undo can bring it back.'
    get('surprise-actions').hidden = true
    get('surprise-confirm').hidden = false
    toast.hidden = false
    get('surprise-continue').onclick = () => apply(fav)
    get('surprise-cancel').onclick = () => { toast.hidden = true }
  }
  function store() {
    try { localStorage.setItem(favoritesKey, JSON.stringify({ version: 1, items: favorites })) }
    catch { announce('Favorites storage is unavailable in this browser.') }
  }
  function save() {
    if (!current) return
    // Favorites keep the scene, fusion, palette, look and library track; never uploaded audio.
    const { title, subtitle, scene, fusion, palette, look, lookName, track } = current
    favorites = [{ title, subtitle, scene, fusion, palette, look, lookName, track }, ...favorites.filter(f => f.title !== title)].slice(0, 20)
    store()
    renderFavorites()
    announce('Saved to Favorites.')
  }

  get('surprise').addEventListener('click', () => surprise('quick'))
  more.addEventListener('click', () => {
    const open = menu.hidden
    menu.hidden = !open
    more.setAttribute('aria-expanded', String(open))
    if (open) { renderFavorites(); menu.querySelector('button').focus() }
  })
  for (const item of menu.querySelectorAll('[data-surprise]')) item.addEventListener('click', () => surprise(item.dataset.surprise))
  const doUndo = async () => {
    menu.hidden = true
    toast.hidden = true
    if (!undo) return
    const snap = undo
    undo = null
    get('surprise-undo').disabled = true
    await restore(snap)
    announce('Surprise undone.')
  }
  get('surprise-undo').addEventListener('click', doUndo)
  get('surprise-toast-undo').addEventListener('click', doUndo)
  get('surprise-again').addEventListener('click', () => surprise(lastMode))
  get('surprise-save').addEventListener('click', () => { menu.hidden = true; save() })
  get('surprise-toast-save').addEventListener('click', save)
  document.addEventListener('click', event => {
    if (!menu.hidden && !get('surprise-group').contains(event.target)) { menu.hidden = true; more.setAttribute('aria-expanded', 'false') }
  })
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') { menu.hidden = true; more.focus() }
  })
  return { surprise, get canUndo() { return Boolean(undo) } }
}
