import { analyze, summarize, renderDNA, describe, DNA_STYLES, DETAIL, hash } from './dna.js'
import { tracks, LibraryPlayer } from './library.js'
import { palettes, featuredPalettes } from './studio-settings.js'
import { addArtwork, listArtworks } from './gallery.js'
import { featuredSongs } from './featured.js'

const ANALYSIS_RATE = 22050

// Sound DNA: choose a source, analyse the whole track locally, and draw a deterministic fingerprint.
export function setupDNA({ audio, select, announce, download }) {
  const get = id => document.getElementById(id)
  const dialog = get('dna-dialog')
  const compareDialog = get('dna-compare')
  const canvas = get('dna-canvas')
  const options = { style: DNA_STYLES[0], detail: 'Medium' }
  let file = null
  let recorded = null
  let result = null
  let controller = null
  let recorder = null

  // Sources: the featured songs, the ten original tracks, the current upload, another audio file,
  // or a microphone recording made on request.
  featuredSongs.forEach((song, i) => get('dna-source').add(new Option('Featured · ' + song.title + ' — ' + song.artist, 'featured:' + i)))
  tracks.forEach((track, i) => get('dna-source').add(new Option('Original · ' + track.name, 'track:' + i)))
  const uploadOption = new Option('Current upload', 'upload')
  get('dna-source').add(uploadOption)
  get('dna-source').add(new Option('Choose an audio file', 'file'))
  get('dna-source').add(new Option('Microphone recording', 'mic'))
  get('dna-palette').add(new Option('From the sound', 'sound'))
  for (const name of [...featuredPalettes.filter(p => p !== 'Auto'), 'Ultraviolet', 'Ember', 'Opal']) get('dna-palette').add(new Option(name, name))

  const segment = (container, values, key, onChange) => {
    const buttons = values.map(value => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('role', 'radio')
      b.textContent = value
      b.addEventListener('click', () => { onChange(value); refresh() })
      container.append(b)
      return b
    })
    const refresh = () => buttons.forEach(b => b.setAttribute('aria-checked', String(b.textContent === key())))
    refresh()
    return refresh
  }
  segment(get('dna-style'), DNA_STYLES, () => options.style, v => { options.style = v; redraw() })
  segment(get('dna-detail'), Object.keys(DETAIL), () => options.detail, v => { options.detail = v; redraw() })

  // Featured songs this copy cannot play, and the upload option when nothing is uploaded, are disabled.
  function refreshSources() {
    featuredSongs.forEach((_, i) => {
      const option = get('dna-source').querySelector('option[value="featured:' + i + '"]')
      option.disabled = audio.featuredSources[i].available === false
    })
    uploadOption.disabled = !audio.upload
    uploadOption.textContent = audio.upload ? 'Current upload · ' + audio.upload.name : 'Current upload (none)'
    if (get('dna-source').selectedOptions[0]?.disabled) get('dna-source').value = 'track:0'
    sourceChanged()
  }

  function sourceChanged() {
    const value = get('dna-source').value
    get('dna-file-row').hidden = value !== 'file'
    get('dna-mic-row').hidden = value !== 'mic'
  }
  get('dna-source').addEventListener('change', sourceChanged)
  get('dna-palette').addEventListener('change', redraw)
  get('dna-seed').addEventListener('change', redraw)

  // A palette "from the sound" is chosen by the measured brightness and bass share, so it is deterministic.
  function colors(dna) {
    const choice = get('dna-palette').value
    if (choice !== 'sound') return palettes[choice]
    const pool = ['Ocean Depths', 'Aurora', 'Neon Dreams', 'Cyberpunk', 'Solar Flare', 'Opal']
    const index = hash(String(Math.round(dna.summary.centroid / 400)) + ':' + Math.round(dna.summary.bassShare * 5)) % pool.length
    return palettes[pool[index]]
  }
  const settings = () => ({ colors: colors(result.dna), detail: options.detail, seed: Number(get('dna-seed').value) || 0 })

  function progress(stage, value) {
    get('dna-progress').hidden = false
    get('dna-stage').textContent = stage
    const bar = get('dna-bar')
    if (value === null) bar.removeAttribute('value')
    else bar.value = value
  }

  // Render a library track offline with its real synthesis, in chunks so progress is real.
  async function renderTrack(index, signal) {
    const track = tracks[index]
    const length = Math.ceil(track.duration * ANALYSIS_RATE)
    const ctx = new OfflineAudioContext(1, length, ANALYSIS_RATE)
    const player = new LibraryPlayer(ctx, ctx.destination, track, { realtime: false, fade: 0.05 })
    const chunk = 6
    player.renderTo(chunk)
    for (let t = chunk / 2; t < track.duration; t += chunk) {
      ctx.suspend(t).then(() => {
        // After a cancel, stop scheduling notes and let the offline context finish quickly in silence.
        if (!signal.aborted) {
          progress(`Rendering ${track.name} offline`, t / track.duration * 0.6)
          player.renderTo(t + chunk * 1.5)
        }
        ctx.resume()
      })
    }
    const cancelled = new Promise((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Analysis cancelled.', 'AbortError')), { once: true }))
    const rendering = ctx.startRendering()
    rendering.finally(() => player.dispose()).catch(() => {})
    const buffer = await Promise.race([rendering, cancelled])
    return { channels: [buffer.getChannelData(0)], sampleRate: ANALYSIS_RATE, title: track.name }
  }
  async function decode(arrayBuffer, title) {
    const ctx = new OfflineAudioContext(1, 1, 44100)
    const buffer = await ctx.decodeAudioData(arrayBuffer)
    return { channels: Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c)), sampleRate: buffer.sampleRate, title }
  }

  async function generate() {
    const value = get('dna-source').value
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller
    get('dna-generate').disabled = true
    get('dna-cancel').hidden = false
    try {
      let source
      let offset = 0
      if (value.startsWith('track:')) {
        source = await renderTrack(Number(value.slice(6)), signal)
        offset = 0.6
      } else if (value.startsWith('featured:')) {
        const index = Number(value.slice(9))
        const song = featuredSongs[index]
        progress('Loading ' + song.title, null)
        let data
        try {
          const response = await fetch(audio.featuredSources[index].url, { signal })
          const type = response.headers.get('content-type') ?? ''
          if (!response.ok || type.includes('html')) throw new Error('missing')
          data = await response.arrayBuffer()
        } catch (error) {
          if (error.name === 'AbortError') throw error
          throw new Error(song.title + ' is not available here. Attach the song files from Choose Music → Featured Songs.')
        }
        progress('Decoding ' + song.title, null)
        source = await decode(data, song.title)
      } else if (value === 'upload') {
        if (!audio.upload) throw new Error('Upload a song from Choose Music first.')
        const { buffer, name } = audio.upload
        source = { channels: Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c)), sampleRate: buffer.sampleRate, title: name.replace(/\.[^.]+$/, '') }
      } else if (value === 'file') {
        if (!file) throw new Error('Choose an audio file first.')
        progress('Decoding ' + file.name, null)
        source = await decode(await file.arrayBuffer(), file.name.replace(/\.[^.]+$/, ''))
      } else {
        if (!recorded) throw new Error('Record from the microphone first.')
        progress('Decoding the recording', null)
        source = await decode(await recorded.arrayBuffer(), 'Microphone recording')
      }
      const frames = await analyze(source.channels, source.sampleRate, {
        signal,
        frameSize: source.sampleRate > 30000 ? 2048 : 1024,
        onProgress: p => progress('Analysing ' + source.title, offset + p * (1 - offset))
      })
      const dna = summarize(frames, Math.round(160 + 80 * (DETAIL[options.detail] ?? 1)))
      result = { dna, title: source.title, source: value }
      progress('Done', 1)
      redraw()
      get('dna-save').disabled = false
      get('dna-export').disabled = false
    } catch (error) {
      if (error.name === 'AbortError') progress('Cancelled', 0)
      else { get('dna-progress').hidden = true; announce(error.message || 'Sound DNA could not analyse this audio.') }
    } finally {
      get('dna-generate').disabled = false
      get('dna-cancel').hidden = true
    }
  }

  function facts(list, dna, title) {
    list.replaceChildren()
    const rows = title ? [['Track', title], ...describe(dna.summary)] : describe(dna.summary)
    for (const [term, value] of rows) {
      const dt = document.createElement('dt'); dt.textContent = term
      const dd = document.createElement('dd'); dd.textContent = value
      list.append(dt, dd)
    }
  }
  function redraw() {
    if (!result) return
    renderDNA(canvas.getContext('2d'), canvas.width, result.dna, options.style, settings())
    get('dna-caption').textContent = `${result.title} · ${options.style}`
    facts(get('dna-facts'), result.dna)
  }
  async function hiRes(size) {
    const big = document.createElement('canvas')
    big.width = big.height = size
    renderDNA(big.getContext('2d'), size, result.dna, options.style, settings())
    const blob = await new Promise(resolve => big.toBlob(resolve, 'image/png'))
    big.width = big.height = 0
    return blob
  }

  // Microphone sessions are recorded only while the visitor asks, for up to 60 seconds.
  async function record() {
    if (recorder) { recorder.stop(); return }
    if (audio.mode !== 'mic') {
      const ok = await select('mic')
      if (!ok || !audio.stream) return
    }
    const chunks = []
    recorder = new MediaRecorder(audio.stream)
    recorder.ondataavailable = event => chunks.push(event.data)
    const started = Date.now()
    const tick = setInterval(() => {
      const seconds = Math.round((Date.now() - started) / 1000)
      get('dna-record-status').textContent = `Recording… ${seconds} s (stops at 60 s)`
      if (seconds >= 60) recorder?.stop()
    }, 250)
    recorder.onstop = () => {
      clearInterval(tick)
      recorded = new Blob(chunks, { type: recorder.mimeType })
      recorder = null
      get('dna-record').textContent = 'Record again'
      get('dna-record-status').textContent = `Recorded ${Math.round((Date.now() - started) / 1000)} s. It stays in this page and is not saved.`
    }
    recorder.start()
    get('dna-record').textContent = 'Stop recording'
  }

  // Comparison: two saved fingerprints (or the current result) side by side.
  let compareItems = []
  async function openCompare(preselect) {
    let saved = []
    try { saved = (await listArtworks()).filter(item => item.kind === 'dna' && item.dna) } catch { /* Storage unavailable. */ }
    compareItems = [...(result ? [{ title: result.title + ' (current)', source: result.title, dna: result.dna }] : []), ...saved.reverse()]
    for (const id of ['dna-compare-a', 'dna-compare-b']) {
      const select = get(id)
      select.replaceChildren(...compareItems.map((item, i) => new Option(item.title, i)))
    }
    const a = Math.max(0, preselect ? compareItems.findIndex(item => item.id === preselect.id) : 0)
    // Default the right side to a different track when one exists.
    const name = item => item.trackName ?? item.source
    let b = compareItems.findIndex((item, i) => i !== a && name(item) !== name(compareItems[a]))
    if (b < 0) b = compareItems.findIndex((_, i) => i !== a)
    get('dna-compare-a').value = a
    get('dna-compare-b').value = Math.max(0, b)
    get('dna-compare-note').hidden = compareItems.length >= 2
    compareDialog.showModal()
    drawCompare()
  }
  function drawCompare() {
    for (const side of ['a', 'b']) {
      const item = compareItems[Number(get('dna-compare-' + side).value)]
      const target = get('dna-compare-canvas-' + side)
      if (!item) { target.getContext('2d').clearRect(0, 0, target.width, target.height); continue }
      renderDNA(target.getContext('2d'), target.width, item.dna, compareStyle, { colors: colors(item.dna), detail: 'Medium' })
      facts(get('dna-compare-facts-' + side), item.dna, item.trackName ?? item.title)
    }
  }
  let compareStyle = DNA_STYLES[0]
  segment(get('dna-compare-style'), DNA_STYLES, () => compareStyle, v => { compareStyle = v; drawCompare() })
  get('dna-compare-a').addEventListener('change', drawCompare)
  get('dna-compare-b').addEventListener('change', drawCompare)
  get('dna-compare-export').addEventListener('click', async () => {
    const items = ['a', 'b'].map(side => compareItems[Number(get('dna-compare-' + side).value)]).filter(Boolean)
    if (items.length < 2) return announce('Choose two artworks to compare.')
    const out = document.createElement('canvas')
    out.width = 3200; out.height = 1860
    const g = out.getContext('2d')
    g.fillStyle = '#000'; g.fillRect(0, 0, out.width, out.height)
    for (const [i, item] of items.entries()) {
      const tile = document.createElement('canvas')
      tile.width = tile.height = 1500
      renderDNA(tile.getContext('2d'), 1500, item.dna, compareStyle, { colors: colors(item.dna), detail: 'High' })
      g.drawImage(tile, 66 + i * 1568, 60)
      tile.width = tile.height = 0
      g.fillStyle = '#fff'
      g.font = '600 46px Inter, system-ui, sans-serif'
      g.fillText(item.trackName ?? item.title, 66 + i * 1568, 1640)
      g.fillStyle = '#bdbdbd'
      g.font = '400 30px Inter, system-ui, sans-serif'
      g.fillText(describe(item.dna.summary).slice(0, 4).map(([k, v]) => `${k}: ${v}`).join('   '), 66 + i * 1568, 1700, 1500)
    }
    g.fillStyle = '#9a9a9a'
    g.font = '600 26px Inter, system-ui, sans-serif'
    g.fillText('SOUNDSCAPES · SOUND DNA · ' + compareStyle.toUpperCase(), 66, 1800)
    out.toBlob(blob => { if (blob) download(blob, 'Soundscapes-DNA-Comparison.png'); out.width = out.height = 0 }, 'image/png')
  })

  const actions = {
    'dna-open': () => { refreshSources(); dialog.showModal() },
    'library-dna': () => {
      refreshSources()
      get('dna-source').value = audio.mode === 'featured' ? 'featured:' + audio.featured : audio.mode === 'file' ? 'upload' : 'track:' + audio.track
      sourceChanged()
      dialog.showModal()
    },
    'dna-generate': generate,
    'dna-cancel': () => controller?.abort(),
    'dna-file-pick': () => get('dna-file').click(),
    'dna-record': record,
    'dna-compare-open': () => openCompare(),
    'dna-export': async () => { if (result) download(await hiRes(3000), `Soundscapes-DNA-${result.title.replace(/[^\w-]+/g, '-')}.png`) },
    'dna-save': async () => {
      if (!result) return
      get('dna-save').disabled = true
      try {
        // Only the derived artwork and its measurements are kept; the audio itself is never stored.
        const blob = await hiRes(1600)
        const saved = await addArtwork({
          kind: 'dna', title: `${result.title} — ${options.style}`, trackName: result.title,
          sceneName: 'Sound DNA', preset: options.style, blob, dna: result.dna, settings: null, scene: null
        })
        announce(saved ? 'Sound DNA saved to the gallery.' : 'The gallery holds 32 images. Delete a piece to make room.')
      } catch { announce('Unable to save to the gallery in this browser.') }
      finally { get('dna-save').disabled = false }
    }
  }
  for (const [id, action] of Object.entries(actions)) get(id).addEventListener('click', action)
  get('dna-file').addEventListener('change', event => {
    const chosen = event.target.files[0]
    event.target.value = ''
    if (!chosen) return
    if (!/\.(mp3|wav|m4a|aac)$/i.test(chosen.name) && !/^audio\//.test(chosen.type)) return announce('Please choose an MP3, WAV, or M4A file.')
    file = chosen
    get('dna-file-name').textContent = chosen.name
  })
  dialog.addEventListener('close', () => controller?.abort())
  sourceChanged()
  return { openCompare }
}
