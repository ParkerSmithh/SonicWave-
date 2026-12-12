import { tracks, thumbnail } from './library.js'
import { featuredSongs, matchSong } from './featured.js'
import { palettes, scenes } from './studio-settings.js'
import { icon } from './icons.js'

const clock = seconds => !Number.isFinite(seconds) ? '0:00' : Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
const music = mode => mode === 'library' || mode === 'featured' || mode === 'file'

// Original abstract thumbnails; no album artwork is fetched.
export const featuredArt = featuredSongs.map((song, i) => thumbnail({ art: song.art, thumbId: 'feat' + i }, palettes[song.palette]))
export const uploadArt = thumbnail({ art: 'bars', thumbId: 'upload' }, palettes.Spectrum)
export const libraryArt = tracks.map(track => thumbnail(track, palettes[track.palette]))
export function songArt(audio) {
  if (audio.mode === 'featured') return featuredArt[audio.featured]
  if (audio.mode === 'file') return uploadArt
  return libraryArt[audio.track]
}

// The Choose Music panel: one Now Playing card and transport shared by three sources:
// Featured Songs (local recordings), Originals (the ten synthesized tracks) and Upload Your Own.
export function setupLibrary({ audio, state, root, select, togglePlayback, setMode, setPalette, chooseFile, announce, onToggle }) {
  const get = id => document.getElementById(id)
  const panel = get('library')
  const opener = get('library-open')
  let tab = 'featured'
  let shown = ''
  let probed = false

  const row = (html, label, onClick) => {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'track-row'
    button.innerHTML = html
    button.setAttribute('aria-label', label)
    button.addEventListener('click', onClick)
    item.append(button)
    return [item, button]
  }
  const stateMarkup = `<span class="track-state" aria-hidden="true"><i></i><i></i><i></i><span class="track-play">${icon('play')}</span></span>`

  // Originals
  const rows = tracks.map((track, index) => {
    const [item, button] = row(`<span class="track-number">${String(index + 1).padStart(2, '0')}</span>
      <span class="track-thumb">${libraryArt[index]}</span>
      <span class="track-text"><strong></strong><span class="track-mood"></span><span class="track-desc"></span></span>
      <span class="track-time">${clock(track.duration)}</span>${stateMarkup}`, `${track.name}, ${track.mood}. ${track.description}`, () => play(index))
    button.classList.add('song-row')
    button.querySelector('strong').textContent = track.name
    button.querySelector('.track-mood').textContent = track.mood
    button.querySelector('.track-desc').textContent = track.description
    get('library-list').append(item)
    return button
  })

  // Featured Songs, plus the sixth option: Upload Your Own
  const songRows = featuredSongs.map((song, index) => {
    const [item, button] = row(`<span class="track-number">${String(index + 1).padStart(2, '0')}</span>
      <span class="track-thumb">${featuredArt[index]}</span>
      <span class="track-text"><strong></strong><span class="track-artist"></span></span>
      <span class="track-time"></span>${stateMarkup}`, '', () => playSong(index))
    button.classList.add('song-row')
    button.querySelector('strong').textContent = song.title
    button.querySelector('.track-artist').textContent = song.artist
    get('featured-list').append(item)
    return button
  })
  const [uploadItem] = row(`<span class="track-number">06</span><span class="track-thumb upload-thumb">${icon('upload')}</span>
    <span class="track-text"><strong>Upload Your Own</strong><span class="track-artist">MP3, WAV, or M4A from this device</span></span><span class="track-time"></span><span class="track-state"></span>`,
  'Upload Your Own: choose an MP3, WAV, or M4A file', () => chooseFile())
  uploadItem.querySelector('button').classList.add('song-row', 'upload-row')
  get('featured-list').append(uploadItem)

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

  async function playSong(index) {
    const source = audio.featuredSources[index]
    if (source.available === false) return announce(`${featuredSongs[index].title} is not attached. Use Attach song files below.`)
    if (audio.mode === 'featured') {
      if (index === audio.featured && audio.playing) return
      await audio.playSong(index)
      if (!audio.playing) {
        await audio.prepare()
        audio.start()
      }
      sync()
      audio.onchange?.()
    } else await select('featured', index)
  }

  // Check which recordings this copy can play, reading only each file's metadata (no decoding).
  function probe(indices = featuredSongs.map((_, i) => i)) {
    for (const index of indices) {
      const source = audio.featuredSources[index]
      const probeEl = new Audio()
      probeEl.preload = 'metadata'
      const done = available => {
        source.available = available
        if (available) source.duration = probeEl.duration
        probeEl.onloadedmetadata = probeEl.onerror = null
        probeEl.removeAttribute('src')
        probeEl.load()
        renderFeatured()
      }
      probeEl.onloadedmetadata = () => done(true)
      probeEl.onerror = () => done(false)
      probeEl.src = source.url
    }
  }

  function renderFeatured() {
    let missing = 0
    songRows.forEach((button, i) => {
      const source = audio.featuredSources[i]
      const song = featuredSongs[i]
      const unavailable = source.available === false
      if (unavailable) missing++
      button.dataset.unavailable = String(unavailable)
      button.querySelector('.track-time').textContent = unavailable ? 'Not attached' : source.duration ? clock(source.duration) : '–:––'
      button.setAttribute('aria-label', `${song.title}, ${song.artist}${source.duration ? ', ' + clock(source.duration) : ''}${unavailable ? '. Not attached' : ''}`)
    })
    get('featured-note').hidden = !missing
    get('featured-note-text').textContent = missing === featuredSongs.length
      ? 'The featured recordings are not included in this copy. If you have the MP3 files, attach them to play them here. They stay in this browser tab and are never uploaded.'
      : `${missing} of ${featuredSongs.length} recordings are not attached. Attach the missing MP3 files to play them.`
  }

  function renderUpload() {
    const list = get('upload-list')
    list.replaceChildren()
    if (!audio.upload) return
    const { name, buffer } = audio.upload
    const [item, button] = row(`<span class="track-number">01</span><span class="track-thumb">${uploadArt}</span>
      <span class="track-text"><strong></strong><span class="track-artist">Your upload · stays on this device</span></span>
      <span class="track-time">${clock(buffer.duration)}</span>${stateMarkup}`, `${name}, your upload`, async () => {
      if (audio.mode === 'file' && audio.playing) return
      if (audio.mode === 'file') togglePlayback()
      else { await audio.playUpload(); audio.onchange?.() }
    })
    button.classList.add('song-row')
    button.querySelector('strong').textContent = name
    const playing = audio.mode === 'file'
    button.setAttribute('aria-current', String(playing))
    button.dataset.playing = String(playing && audio.playing)
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.className = 'quiet icon-button upload-remove'
    remove.innerHTML = icon('close')
    remove.setAttribute('aria-label', 'Remove ' + name)
    remove.dataset.tip = 'Remove'
    remove.addEventListener('click', () => {
      audio.removeUpload()
      renderUpload()
      audio.onchange?.()
    })
    item.classList.add('upload-item')
    item.append(remove)
    list.append(item)
  }

  function setTab(name, focus = false) {
    tab = name
    for (const button of panel.querySelectorAll('[role="tab"]')) {
      const on = button.dataset.tab === name
      button.setAttribute('aria-selected', String(on))
      button.tabIndex = on ? 0 : -1
      if (on && focus) button.focus()
    }
    get('music-featured').hidden = name !== 'featured'
    get('music-originals').hidden = name !== 'originals'
    get('music-upload').hidden = name !== 'upload'
    if (name === 'upload') renderUpload()
  }

  function open(show = panel.hidden, which) {
    panel.hidden = !show
    root.classList.toggle('library-open', show)
    opener.setAttribute('aria-expanded', String(show))
    onToggle?.(show)
    if (show) {
      if (!probed) { probed = true; probe(audio.featuredSources.map((s, i) => s.url ? i : -1).filter(i => i >= 0)) }
      // Featured Songs first; after that the panel reopens on the last tab the visitor used.
      setTab(which ?? tab)
      sync()
      const current = tab === 'originals' ? rows[audio.track] : tab === 'featured' ? songRows[audio.featured] : get('upload-pick')
      current?.focus({ preventScroll: true })
      current?.scrollIntoView({ block: 'nearest' })
    } else if (panel.contains(document.activeElement)) opener.focus()
  }

  function sync() {
    const mode = audio.mode
    const playing = music(mode) && audio.playing
    rows.forEach((row, i) => {
      const current = mode === 'library' && i === audio.track
      row.setAttribute('aria-current', String(current))
      row.dataset.playing = String(current && audio.playing)
    })
    songRows.forEach((row, i) => {
      const current = mode === 'featured' && i === audio.featured
      row.setAttribute('aria-current', String(current))
      row.dataset.playing = String(current && audio.playing)
    })
    const kind = mode === 'featured' || mode === 'file' ? mode : 'library'
    const key = kind + (kind === 'featured' ? audio.featured : kind === 'library' ? audio.track : audio.name)
    if (shown !== key) {
      shown = key
      const song = kind === 'library' ? null : audio.song
      const track = audio.libraryTrack
      get('now-art').innerHTML = kind === 'featured' ? featuredArt[audio.featured] : kind === 'file' ? uploadArt : libraryArt[audio.track]
      get('now-name').textContent = song ? song.title : track.name
      get('now-mood').textContent = song ? song.artist : track.mood
      get('now-desc').textContent = kind === 'featured' ? 'Featured song' : kind === 'file' ? 'Plays on this device only' : track.description
      if (tab === 'upload') renderUpload()
    }
    // Pairings are suggestions for the original tracks only.
    const track = audio.libraryTrack
    const showPair = kind === 'library'
    const pairScene = get('pair-scene')
    pairScene.textContent = scenes[track.scene][0]
    pairScene.hidden = !showPair || (state.mode === track.scene && state.started)
    const pairPalette = get('pair-palette')
    pairPalette.querySelector('span').textContent = track.palette
    pairPalette.querySelector('i').style.background = 'conic-gradient(' + [...palettes[track.palette], palettes[track.palette][0]].join(', ') + ')'
    pairPalette.hidden = !showPair || (state.colorMode === 'Palette' && state.palette === track.palette)
    get('pair').hidden = pairScene.hidden && pairPalette.hidden
    get('library-play').innerHTML = icon(playing ? 'pause' : 'play')
    get('library-play').setAttribute('aria-label', playing ? 'Pause' : 'Play')
    get('library-shuffle').setAttribute('aria-pressed', String(audio.shuffle))
    get('library-loop').setAttribute('aria-pressed', String(audio.loop))
    get('library-volume').value = audio.volume
    const skip = kind !== 'file'
    get('library-prev').disabled = get('library-next').disabled = !skip
    panel.dataset.playing = String(playing)
    if (tab === 'upload' && get('upload-list').firstChild) {
      const button = get('upload-list').querySelector('.track-row')
      button.setAttribute('aria-current', String(mode === 'file'))
      button.dataset.playing = String(mode === 'file' && audio.playing)
    }
    tick()
  }

  function tick() {
    if (panel.hidden) return
    const active = music(audio.mode)
    const duration = active ? audio.duration : audio.libraryTrack.duration
    const position = active ? audio.position : 0
    const seek = get('library-seek')
    seek.max = duration || 1
    if (!seek.matches(':active')) seek.value = position
    seek.style.setProperty('--progress', (duration ? position / duration * 100 : 0).toFixed(2) + '%')
    get('library-time').value = clock(position) + ' / ' + clock(duration)
  }

  // With no music loaded, the transport starts whatever the open tab offers.
  function startFromTab() {
    if (tab === 'featured') return playSong(audio.featuredSources[audio.featured].available === false ? Math.max(0, audio.featuredSources.findIndex(s => s.available !== false)) : audio.featured)
    if (tab === 'upload') return audio.upload ? audio.playUpload().then(() => audio.onchange?.()) : chooseFile()
    return select('library', audio.track)
  }

  const actions = {
    'library-open': () => open(),
    'library-close': () => open(false),
    'library-play': () => music(audio.mode) ? togglePlayback() : startFromTab(),
    'library-next': async () => { if (audio.mode === 'library' || audio.mode === 'featured') await audio.next(); else await startFromTab(); sync() },
    'library-prev': async () => { if (audio.mode === 'library' || audio.mode === 'featured') await audio.previous(); else await startFromTab(); sync() },
    'library-shuffle': () => { audio.shuffle = !audio.shuffle; sync() },
    'library-loop': () => { audio.setLoop(!audio.loop); get('loop').checked = audio.loop; sync() },
    'pair-scene': () => { setMode(audio.libraryTrack.scene); sync() },
    'pair-palette': () => { setPalette(audio.libraryTrack.palette); sync() },
    'featured-attach': () => get('featured-files').click(),
    'upload-pick': () => chooseFile()
  }
  for (const [id, action] of Object.entries(actions)) get(id).addEventListener('click', action)
  for (const button of panel.querySelectorAll('[role="tab"]')) button.addEventListener('click', () => setTab(button.dataset.tab))
  panel.querySelector('.music-tabs').addEventListener('keydown', event => {
    const order = ['featured', 'originals', 'upload']
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    setTab(order[(order.indexOf(tab) + step + 3) % 3], true)
  })
  get('featured-files').addEventListener('change', event => {
    const files = Array.from(event.currentTarget.files)
    event.currentTarget.value = ''
    const unmatched = []
    const attached = []
    for (const file of files) {
      const index = matchSong(file.name)
      if (index < 0) { unmatched.push(file.name); continue }
      audio.attachFeatured(index, file)
      attached.push(index)
    }
    probe(attached)
    if (unmatched.length) announce(`${unmatched.join(', ')} did not match a featured song's file name.`)
    else if (attached.length) announce(`${attached.length} featured ${attached.length === 1 ? 'song' : 'songs'} attached for this session.`)
  })
  get('library-seek').addEventListener('input', event => {
    if (music(audio.mode)) audio.seek(Number(event.currentTarget.value))
  })
  get('library-volume').addEventListener('input', event => {
    audio.setVolume(Number(event.currentTarget.value))
    get('volume').value = audio.volume
  })
  for (const list of [get('library-list'), get('featured-list')]) {
    list.addEventListener('keydown', event => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
      if (!step) return
      event.preventDefault()
      const buttons = Array.from(list.querySelectorAll('.track-row'))
      const index = buttons.indexOf(document.activeElement)
      buttons[(Math.max(0, index) + step + buttons.length) % buttons.length].focus()
    })
  }
  renderFeatured()

  return { open, sync, tick, probe, renderUpload, get isOpen() { return !panel.hidden } }
}
