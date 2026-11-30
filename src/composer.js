export const instruments = ['Bass', 'Percussion', 'Pad', 'Melody']
export const patterns = {
  'Afterglow': [[0, 6, 8, 14], [0, 4, 8, 12], [0, 8], [2, 7, 10, 15]],
  'Undertow': [[0, 3, 7, 11, 14], [0, 4, 6, 8, 12, 15], [0, 12], [1, 5, 9, 13]],
  'Night Drift': [[0, 8], [4, 12], [0, 6, 12], [3, 11, 15]]
}
export const patternGrid = pattern => pattern.map(steps => Array.from({ length: 16 }, (_, step) => steps.includes(step)))

export function cleanComposition(value) {
  return {
    bpm: Number.isFinite(value?.bpm) ? Math.max(55, Math.min(180, Math.round(value.bpm))) : 106,
    steps: instruments.map((_, row) => Array.from({ length: 16 }, (_, step) => value?.steps?.[row]?.[step] === true)),
    muted: instruments.map((_, row) => value?.muted?.[row] === true),
    solo: instruments.map((_, row) => value?.solo?.[row] === true),
    mapped: value?.mapped === true
  }
}

export function setupComposer({ audio, announce, play, pause }) {
  const get = id => document.getElementById(id)
  const dialog = get('composer-dialog')
  const grid = get('composer-grid')
  const picker = get('composer-preset')
  const key = 'sonicwave.compositions'
  const buttons = []
  const mutes = []
  const solos = []
  let saved = Object.create(null)
  try {
    const items = JSON.parse(localStorage.getItem(key))
    if (items && typeof items === 'object') {
      for (const [name, value] of Object.entries(items).slice(0, 24)) saved[name] = cleanComposition(value)
    }
  } catch { /* Browser storage is optional. */ }

  const state = audio.composition
  function refresh() {
    get('composer-bpm').value = state.bpm
    get('composer-map').checked = state.mapped
    buttons.forEach((row, i) => row.forEach((button, j) => button.setAttribute('aria-pressed', String(state.steps[i][j]))))
    mutes.forEach((button, i) => button.setAttribute('aria-pressed', String(state.muted[i])))
    solos.forEach((button, i) => button.setAttribute('aria-pressed', String(state.solo[i])))
  }
  function presets(selected = '') {
    picker.replaceChildren(new Option('Choose a pattern', ''))
    for (const name of Object.keys(patterns)) picker.add(new Option(name, 'builtin:' + name))
    for (const name of Object.keys(saved)) picker.add(new Option(name, 'mine:' + name))
    picker.value = selected
  }
  function persist(next, selected) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      saved = next
      presets(selected)
    } catch { announce('Could not save the composition.') }
  }
  const header = document.createElement('div')
  header.className = 'composer-row composer-numbers'
  header.append(document.createElement('span'), document.createElement('span'), document.createElement('span'))
  for (let i = 0; i < 16; i++) {
    const number = document.createElement('span')
    number.textContent = i + 1
    header.append(number)
  }
  grid.append(header)
  instruments.forEach((name, i) => {
    const row = document.createElement('div')
    row.className = 'composer-row'
    const label = document.createElement('span')
    label.textContent = name
    row.append(label)
    for (const [symbol, target, controls] of [['M', 'muted', mutes], ['S', 'solo', solos]]) {
      const button = document.createElement('button')
      button.textContent = symbol
      button.setAttribute('aria-label', (target === 'solo' ? 'Solo ' : 'Mute ') + name)
      button.onclick = () => { state[target][i] = !state[target][i]; refresh() }
      controls.push(button)
      row.append(button)
    }
    buttons[i] = Array.from({ length: 16 }, (_, j) => {
      const button = document.createElement('button')
      button.className = 'composer-step'
      button.setAttribute('aria-label', name + ' step ' + (j + 1))
      button.onclick = () => { state.steps[i][j] = !state.steps[i][j]; refresh() }
      row.append(button)
      return button
    })
    grid.append(row)
  })
  picker.onchange = () => {
    if (!picker.value) return
    const [prefix, ...parts] = picker.value.split(':')
    const name = parts.join(':')
    const next = prefix === 'builtin' ? { bpm: 106, steps: patternGrid(patterns[name]) } : saved[name]
    Object.assign(state, cleanComposition(next))
    refresh()
  }
  get('composer-save').onclick = () => {
    const name = get('composer-name').value.trim()
    if (!name) return announce('Name the composition before saving.')
    if (!Object.hasOwn(saved, name) && Object.keys(saved).length >= 24) return announce('Delete a saved composition to make room.')
    persist({ ...saved, [name]: cleanComposition(state) }, 'mine:' + name)
  }
  get('composer-delete').onclick = () => {
    if (!picker.value.startsWith('mine:')) return
    const next = Object.assign(Object.create(null), saved)
    delete next[picker.value.slice(5)]
    persist(next, '')
  }
  get('composer-reset').onclick = () => { Object.assign(state, cleanComposition({ bpm: state.bpm })); presets(); refresh() }
  get('composer-bpm').onchange = event => { state.bpm = cleanComposition({ bpm: Number(event.target.value) }).bpm; refresh() }
  get('composer-map').onchange = event => { state.mapped = event.target.checked }
  get('composer-transport').onclick = () => audio.mode === 'composer' && audio.playing ? pause() : play()
  get('composer-open').onclick = () => { dialog.showModal(); update(); refresh() }
  let step = -1
  function update() {
    if (!dialog.open) return
    get('composer-transport').textContent = audio.mode === 'composer' && audio.playing ? 'Pause' : 'Play'
    const next = audio.mode === 'composer' && audio.playing ? audio.composerFrame()?.step ?? -1 : -1
    if (step === next) return
    for (const row of buttons) {
      row[step]?.classList.remove('playhead')
      row[next]?.classList.add('playhead')
    }
    step = next
  }
  presets()
  refresh()
  return { update }
}
