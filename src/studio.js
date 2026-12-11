import { colorModes, transitionStyles, defaults, ranges, presets, palettes, scenes, cleanSettings, readPresets } from './studio-settings.js'

const labels = {
  reactivity: 'Reactivity', visualComplexity: 'Visual complexity', effects: 'Effects intensity', audioCamera: 'Audio camera motion', colorMode: 'Color mode', colorSpeed: 'Color change speed', colorSaturation: 'Saturation',
  colorBrightness: 'Brightness', colorVariety: 'Color variety', beatColor: 'Beat color response',
  monoColor: 'Monochrome color', reducedFlashing: 'Reduced flashing',
  transitionStyle: 'Transition style', transitionDuration: 'Transition duration', transitionIntensity: 'Transition response',
  travel: 'Travel speed', freeFlight: 'Free flight', liquidFlow: 'Flow intensity', flyover: 'Cinematic flyover',
  echoes: 'Visual Echoes', echoDuration: 'Echo duration', echoIntensity: 'Echo intensity',
  intensity: 'Visual intensity', sensitivity: 'Sensitivity', bass: 'Bass influence', mid: 'Mid influence',
  high: 'High influence', density: 'Particle density', glowStrength: 'Glow strength', complexity: 'Scene complexity',
  force: 'Interaction strength', symmetry: 'Symmetry', fractalSymmetry: 'Symmetry', rotation: 'Rotation speed', zoomDepth: 'Zoom depth',
  cameraMotion: 'View motion', sculpt: 'Sculpt mode', interaction: 'Pointer interaction'
}
const storageKey = 'sonicwave.studio.presets'

function control(key, options) {
  const row = document.createElement('label')
  const label = document.createElement('span')
  label.textContent = labels[key] ?? key[0].toUpperCase() + key.slice(1)
  const input = document.createElement(options ? 'select' : 'input')
  input.id = 'studio-' + key
  if (options) options.forEach(value => input.add(new Option(value, value)))
  else if (ranges[key]) {
    const [min, max, step = 0.05] = ranges[key]
    Object.assign(input, { type: 'range', min, max, step })
  } else input.type = key === 'monoColor' ? 'color' : 'checkbox'
  row.className = 'studio-field'
  row.append(label, input)
  return [row, input]
}

export function setupStudio({ state, art, announce, capture, resetVisuals, showLive, stopRecording, onChange }) {
  const get = id => document.getElementById(id)
  const root = get('installation')
  const toggle = get('studio-toggle')
  const nav = get('mode-picker')
  const dock = nav.parentElement
  const inputs = new Map()
  const left = get('studio-scene-fields')
  const right = get('studio-look-fields')
  const color = get('studio-color-fields')
  const order = [
    [color, 'colorMode', colorModes], [color, 'palette', ['Auto', ...Object.keys(palettes)]], [color, 'monoColor'],
    ...['colorSpeed', 'colorSaturation', 'colorBrightness', 'colorVariety', 'beatColor', 'reducedFlashing'].map(key => [color, key]),
    [left, 'sculpt'], [left, 'sculpture', ['Neural', 'Crystal', 'Fluid']], [left, 'symmetry'], [left, 'fractalSymmetry'],
    [left, 'travel'], [left, 'freeFlight'], [left, 'liquidFlow'], [left, 'flyover'], [left, 'rotation'], [left, 'zoomDepth'], [left, 'interaction'], [left, 'force'],
    [document.querySelector('#transition-fields'), 'transitionStyle', transitionStyles],
    ...['transitionDuration', 'transitionIntensity'].map(key => [document.querySelector('#transition-fields'), key]),
    [right, 'reactivity', ['Subtle', 'Dynamic', 'Extreme']],
    [right, 'effects'],
    [right, 'visualComplexity', ['Minimal', 'Balanced', 'Immersive']],
    [right, 'audioCamera'],
    [right, 'quality', ['Auto', 'High', 'Low']],
    ...['sensitivity', 'intensity', 'bass', 'mid', 'high', 'complexity', 'density', 'glowStrength', 'auto', 'cameraMotion', 'echoes', 'echoDuration', 'echoIntensity'].map(key => [right, key])
  ]
  for (const [parent, key, options] of order) {
    const [row, input] = control(key, options)
    inputs.set(key, { row, input })
    parent.append(row)
    input.addEventListener('input', () => {
      state[key] = input.type === 'checkbox' ? input.checked : input.type === 'range' ? Number(input.value) : input.value
      if (key === 'glowStrength') state.glow = true
      sync()
      onChange?.(key)
    })
  }
  const [zoomRow, zoom] = control('zoom')
  zoom.type = 'range'
  Object.assign(zoom, { min: 0.57, max: 1.8, step: 0.01 })
  right.append(zoomRow)
  zoom.addEventListener('input', () => { state.zoom = Number(zoom.value) })

  let custom = []
  try { custom = readPresets(localStorage.getItem(storageKey)) } catch { /* Storage can be disabled. */ }

  const picker = get('studio-preset')
  function renderPresets(selected = '') {
    picker.replaceChildren(new Option('Choose a preset', ''))
    for (const name of Object.keys(presets)) picker.add(new Option(name, 'built:' + name))
    for (const { name } of custom) picker.add(new Option(name, 'user:' + name))
    picker.value = selected
    get('studio-delete').disabled = !picker.value.startsWith('user:')
  }
  function store(items, selected) {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, items }))
      custom = items
      renderPresets(selected)
      return true
    } catch {
      announce('Preset storage is unavailable in this browser.')
      return false
    }
  }
  function apply(values) {
    Object.assign(state, cleanSettings(values))
    sync()
  }
  picker.addEventListener('change', () => {
    const value = picker.value
    if (!value) return renderPresets()
    const separator = value.indexOf(':')
    const name = value.slice(separator + 1)
    apply(value.startsWith('built:') ? presets[name] : custom.find(item => item.name === name)?.settings)
    renderPresets(value)
  })
  get('studio-save-form').addEventListener('submit', event => {
    event.preventDefault()
    const field = get('studio-preset-name')
    const name = field.value.trim()
    if (!name) return announce('Enter a name for this preset.')
    const items = custom.filter(item => item.name !== name)
    if (items.length === 32) return announce('Delete a preset before saving another.')
    if (store([...items, { name, settings: cleanSettings(state) }], 'user:' + name)) {
      field.value = ''
      announce('Preset saved.')
    }
  })
  get('studio-delete').addEventListener('click', () => {
    if (!picker.value.startsWith('user:')) return
    const name = picker.value.slice(5)
    if (store(custom.filter(item => item.name !== name), '')) announce('Preset deleted.')
  })

  function sync() {
    const painting = state.mode === 5
    const fractal = state.mode === 6
    const particles = state.mode === 1
    const organism = state.mode === 0
    const tunnel = state.mode === 7
    const liquid = state.mode === 8
    const landscape = state.mode === 9
    const constellation = state.mode === 10
    const interactive = painting || particles || liquid || constellation
    const camera = !painting && !fractal && !liquid
    const fixed = state.colorMode === 'Monochrome' || (state.colorMode === 'Palette' && !['Auto', 'Spectrum'].includes(state.palette))
    const dynamic = !fixed
    const visibility = {
      palette: state.colorMode === 'Palette', monoColor: state.colorMode === 'Monochrome',
      colorVariety: dynamic, beatColor: dynamic && !state.reducedFlashing,
      sculpt: organism, sculpture: organism && state.sculpt,
      symmetry: painting, fractalSymmetry: fractal, rotation: fractal, zoomDepth: fractal,
      travel: tunnel, freeFlight: tunnel, liquidFlow: liquid, flyover: landscape,
      echoDuration: state.echoes, echoIntensity: state.echoes,
      interaction: interactive, force: state.interaction && interactive,
      complexity: !particles && !constellation && (!organism || state.sculpt), density: !fractal,
      auto: camera, cameraMotion: camera && state.auto
    }
    for (const [key, { row, input }] of inputs) {
      row.hidden = visibility[key] === false
      if (input.type === 'checkbox') input.checked = state[key]
      else input.value = state[key]
      const legacy = get(key)
      if (legacy && legacy.type !== 'checkbox') legacy.value = state[key]
      else if (legacy) legacy.checked = state[key]
    }
    get('glow').checked = state.glow
    for (const key of ['particles', 'trails']) get(key).checked = state[key]
    zoomRow.hidden = painting || liquid
    zoom.value = state.zoom
    get('studio-pause').hidden = !painting
    get('studio-paint').hidden = !painting
    get('studio-reset-view').hidden = painting
    get('studio-freeze').textContent = state.frozen ? 'Unfreeze artwork' : organism && state.sculpt ? 'Freeze geometry' : 'Freeze artwork'
    get('studio-freeze').setAttribute('aria-pressed', String(state.frozen))
    get('studio-pause').textContent = state.paintPaused ? 'Resume painting' : 'Pause painting'
    get('studio-pause').setAttribute('aria-pressed', String(state.paintPaused))
    get('studio-transparent').disabled = !painting
    const hint = get('studio-hint')
    hint.textContent = painting ? (state.interaction ? 'Click to seed a new origin. Drag to guide the ink.' : 'Play audio to add ink.')
      : particles ? (state.interaction ? 'Hover to attract, Shift to repel, click for a shockwave.' : 'Pointer interaction is off.')
      : tunnel ? 'Enable free flight to steer the tunnel. Scroll to zoom.'
      : liquid ? 'Move or drag across the stage to stir the currents.'
      : constellation ? (state.interaction ? 'Click to shatter the constellation. Drag to orbit, scroll to zoom.' : 'Beats break the form apart. Drag to orbit.')
      : camera ? 'Drag to orbit. Scroll to zoom.' : 'Scroll to zoom.'
    hint.hidden = !hint.textContent
    root.dataset.scene = state.mode
    root.dataset.interactive = String(state.interaction)
  }

  let configuredDrawers = false
  const mobile = matchMedia('(max-width: 780px)')
  const panels = Array.from(root.querySelectorAll('.studio-sidebar > details'))
  const configureDrawers = () => {
    for (const panel of panels) {
      panel.name = mobile.matches ? 'studio-drawer' : ''
      panel.open = !mobile.matches
    }
    if (mobile.matches && state.studio) get('audio-panel').open = false
    configuredDrawers = true
  }
  mobile.addEventListener('change', configureDrawers)
  function setOpen(open) {
    state.studio = open
    if (!open) {
      if (!get('studio-transport').hidden) stopRecording()
      state.frozen = false
      state.paintPaused = false
    }
    if (open) {
      if (!configuredDrawers) configureDrawers()
      if (mobile.matches) get('audio-panel').open = false
      showLive(true)
      get('studio-scenes').append(nav)
    } else dock.insertBefore(nav, get('signal-panel'))
    root.classList.toggle('studio-open', open)
    toggle.querySelector('.label').textContent = open ? 'Exit Studio' : 'Studio'
    toggle.dataset.tip = open ? 'Return to the full-screen experience' : 'Creative tools, presets and capture'
    toggle.setAttribute('aria-pressed', String(open))
    for (const id of ['studio-left', 'studio-right', 'studio-transport']) get(id).hidden = !open
    sync()
  }

  for (const [id, action] of Object.entries({
    'studio-toggle': () => setOpen(!state.studio),
    'studio-defaults': () => { apply(defaults); resetVisuals(); renderPresets() },
    'studio-freeze': () => { state.frozen = !state.frozen; sync() },
    'studio-pause': () => { state.paintPaused = !state.paintPaused; sync() },
    'studio-undo': () => {
      if (!art.painting.undo()) return announce('There are no recent strokes to undo.')
      state.paintPaused = true
      sync()
    },
    'studio-clear': () => { art.painting.clear(); state.paintPaused = true; sync() },
    'studio-reset-view': () => {
      if (state.mode === 0 && state.sculpt) state.frozen = false
      resetVisuals()
    },
    'studio-export': () => capture({
      title: get('studio-title').value.trim(),
      large: get('studio-resolution').value === 'large',
      transparent: state.mode === 5 && get('studio-transparent').checked
    })
  })) get(id).addEventListener('click', action)

  scenes.forEach(([name], index) => {
    const row = document.createElement('label')
    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.value = index
    checkbox.checked = true
    checkbox.addEventListener('change', () => {
      if (!included().length) {
        checkbox.checked = true
        announce('Keep at least one scene in the exhibition.')
      }
    })
    row.append(checkbox, name)
    get('exhibit-scenes').append(row)
  })
  function included() {
    return Array.from(get('exhibit-scenes').querySelectorAll('input:checked'), input => Number(input.value))
  }
  renderPresets()
  sync()
  return { setOpen, sync, included }
}
