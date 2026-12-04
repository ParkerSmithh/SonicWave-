import { tracks, thumbnail } from './library.js'
import { palettes, scenes } from './studio-settings.js'
import { icon } from './icons.js'

const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')

// The Sound Library panel: a now-playing card with transport, and the ten track rows.
export function setupLibrary({ audio, state, root, select, togglePlayback, setMode, setPalette, onToggle }) {
  const get = id => document.getElementById(id)
  const panel = get('library')
  const list = get('library-list')
  const opener = get('library-open')
  const art = tracks.map(track => thumbnail(track, palettes[track.palette]))
  let shownTrack = -1

  const rows = tracks.map((track, index) => {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'track-row'
    button.innerHTML = `<span class="track-number">${String(index + 1).padStart(2, '0')}</span>
      <span class="track-thumb">${art[index]}</span>
      <span class="track-text"><strong></strong><span class="track-mood"></span><span class="track-desc"></span></span>
      <span class="track-state" aria-hidden="true"><i></i><i></i><i></i><span class="track-play">${icon('play')}</span></span>`
    button.querySelector('strong').textContent = track.name
    button.querySelector('.track-mood').textContent = track.mood
    button.querySelector('.track-desc').textContent = track.description
    button.setAttribute('aria-label', `${track.name}, ${track.mood}. ${track.description}`)
    button.addEventListener('click', () => play(index))
    item.append(button)
    list.append(item)
    return button
  })

  async function play(index) {
    if (audio.mode === 'library') {
      if (index === audio.track && audio.playing) return
      await audio.playTrack(index)
      if (!audio.playing) {
        await audio.prepare()
        audio.start()
      }
      sync()
      audio.onchange?.()
    } else await select('library', index)
  }

  function open(show = panel.hidden) {
    panel.hidden = !show
    root.classList.toggle('library-open', show)
    opener.setAttribute('aria-expanded', String(show))
    onToggle?.(show)
    if (show) {
      sync()
      rows[audio.track].focus({ preventScroll: true })
      rows[audio.track].scrollIntoView({ block: 'nearest' })
    } else if (panel.contains(document.activeElement)) opener.focus()
  }

  function sync() {
    const track = audio.libraryTrack
    const active = audio.mode === 'library'
    rows.forEach((row, i) => {
      const current = i === audio.track
      row.setAttribute('aria-current', current ? 'true' : 'false')
      row.dataset.playing = String(current && active && audio.playing)
    })
    if (shownTrack !== audio.track) {
      shownTrack = audio.track
      get('now-art').innerHTML = art[audio.track]
      get('now-name').textContent = track.name
      get('now-mood').textContent = track.mood
      get('now-desc').textContent = track.description
      get('library-seek').max = track.duration
    }
    const pairScene = get('pair-scene')
    pairScene.textContent = scenes[track.scene][0]
    pairScene.hidden = state.mode === track.scene && state.started
    const pairPalette = get('pair-palette')
    pairPalette.querySelector('span').textContent = track.palette
    pairPalette.querySelector('i').style.background = 'conic-gradient(' + [...palettes[track.palette], palettes[track.palette][0]].join(', ') + ')'
    pairPalette.hidden = state.colorMode === 'Palette' && state.palette === track.palette
    get('pair').hidden = pairScene.hidden && pairPalette.hidden
    const playing = active && audio.playing
    get('library-play').innerHTML = icon(playing ? 'pause' : 'play')
    get('library-play').setAttribute('aria-label', playing ? 'Pause' : 'Play ' + track.name)
    get('library-shuffle').setAttribute('aria-pressed', String(audio.shuffle))
    get('library-loop').setAttribute('aria-pressed', String(audio.loop))
    get('library-volume').value = audio.volume
    panel.dataset.playing = String(playing)
    tick()
  }

  function tick() {
    if (panel.hidden) return
    const position = audio.mode === 'library' ? audio.position : 0
    const seek = get('library-seek')
    if (!seek.matches(':active')) seek.value = position
    seek.style.setProperty('--progress', (position / audio.libraryTrack.duration * 100).toFixed(2) + '%')
    get('library-time').value = clock(position) + ' / ' + clock(audio.libraryTrack.duration)
  }

  const actions = {
    'library-open': () => open(),
    'library-close': () => open(false),
    'library-play': () => audio.mode === 'library' ? togglePlayback() : select('library', audio.track),
    'library-next': async () => { audio.mode === 'library' ? await audio.next() : await select('library', audio.nextIndex()); sync() },
    'library-prev': async () => {
      if (audio.mode === 'library') await audio.previous()
      else await select('library', (audio.track + tracks.length - 1) % tracks.length)
      sync()
    },
    'library-shuffle': () => { audio.shuffle = !audio.shuffle; sync() },
    'library-loop': () => { audio.setLoop(!audio.loop); get('loop').checked = audio.loop; sync() },
    'pair-scene': () => { setMode(audio.libraryTrack.scene); sync() },
    'pair-palette': () => { setPalette(audio.libraryTrack.palette); sync() }
  }
  for (const [id, action] of Object.entries(actions)) get(id).addEventListener('click', action)
  get('library-seek').addEventListener('input', event => {
    if (audio.mode === 'library') audio.seek(Number(event.currentTarget.value))
  })
  get('library-volume').addEventListener('input', event => {
    audio.setVolume(Number(event.currentTarget.value))
    get('volume').value = audio.volume
  })
  list.addEventListener('keydown', event => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const index = rows.indexOf(document.activeElement)
    rows[(Math.max(0, index) + step + rows.length) % rows.length].focus()
  })

  return { open, sync, tick, get isOpen() { return !panel.hidden } }
}
