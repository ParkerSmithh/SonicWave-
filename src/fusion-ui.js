import { scenes, palettes } from './studio-settings.js'
import { fusionStyles, audioMappings, styleNotes, fusionPresets, sceneRoles, roleNotes, cleanFusion, presetKey, readFusionPresets, fusionPreview } from './fusion.js'
import { visualComplexity } from './layers.js'

// The Scene Fusion panel. Fusion state lives in state.fusion; the primary scene is state.mode.
export function setupFusion({ state, root, art, setMode, sync, announce, onToggle }) {
  const get = id => document.getElementById(id)
  const panel = get('fusion')
  const opener = get('fusion-open')
  let custom = []
  try { custom = readFusionPresets(localStorage.getItem(presetKey)) } catch { /* Storage can be disabled. */ }

  for (const select of [get('fusion-primary'), get('fusion-secondary')]) scenes.forEach(([name], i) => select.add(new Option(name, i)))
  const segment = (container, values, key, apply) => {
    const buttons = values.map(value => {
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('role', 'radio')
      button.textContent = value
      button.addEventListener('click', () => apply(value))
      container.append(button)
      return button
    })
    return () => buttons.forEach(b => b.setAttribute('aria-checked', String(b.textContent === key())))
  }
  const syncStyle = segment(get('fusion-style'), fusionStyles, () => state.fusion.style, value => change({ style: value }))
  const syncMapping = segment(get('fusion-mapping'), audioMappings, () => state.fusion.mapping, value => change({ mapping: value }))
  const syncComplexity = segment(get('fusion-complexity'), Object.keys(visualComplexity), () => state.visualComplexity, value => { state.visualComplexity = value; sync(); render() })

  let cards = []
  const matches = preset => {
    const f = state.fusion
    return f.active && state.mode === preset.primary && f.secondary === preset.secondary && f.style === preset.style
  }
  function renderPresets() {
    const list = get('fusion-presets')
    list.replaceChildren()
    cards = []
    const colors = palettes[state.palette] ?? palettes['Neon Dreams']
    for (const preset of [...fusionPresets, ...custom]) {
      const card = document.createElement('button')
      card.type = 'button'
      card.className = 'fusion-card'
      card.innerHTML = `<span class="fusion-preview">${fusionPreview(preset, colors)}</span><span class="fusion-card-text"><strong></strong><span class="track-mood"></span><span class="track-desc"></span></span>`
      card.querySelector('strong').textContent = preset.name
      card.querySelector('.track-mood').textContent = `${scenes[preset.primary][0]} + ${scenes[preset.secondary][0]}`
      card.querySelector('.track-desc').textContent = preset.description
      card.setAttribute('aria-label', `${preset.name}: ${scenes[preset.primary][0]} with ${scenes[preset.secondary][0]}. ${preset.description}`)
      card.addEventListener('click', () => apply(preset))
      cards.push([card, preset])
      const item = document.createElement('div')
      item.className = 'fusion-item'
      item.append(card)
      if (!fusionPresets.includes(preset)) {
        const remove = document.createElement('button')
        remove.type = 'button'
        remove.className = 'fusion-remove'
        remove.setAttribute('aria-label', 'Delete ' + preset.name)
        remove.textContent = '×'
        remove.addEventListener('click', event => {
          event.stopPropagation()
          custom = custom.filter(p => p !== preset)
          store()
          renderPresets()
        })
        item.append(remove)
      }
      list.append(item)
    }
  }
  function store() {
    try { localStorage.setItem(presetKey, JSON.stringify({ version: 1, items: custom.map(({ description, ...p }) => p) })) }
    catch { announce('Fusion preset storage is unavailable in this browser.') }
  }

  // Apply a configuration. The primary becomes the current scene; a dissolve smooths the change.
  function apply(config, activate = true) {
    art.dissolve()
    if (Number.isInteger(config.primary) && config.primary !== state.mode) setMode(config.primary)
    state.fusion = { ...cleanFusion({ ...state.fusion, ...config }, state.mode), active: activate }
    render()
    sync()
  }
  function change(patch) {
    state.fusion = cleanFusion({ ...state.fusion, ...patch }, state.mode)
    render()
    sync()
  }

  function render() {
    const f = state.fusion
    get('fusion-primary').value = state.mode
    get('fusion-secondary').value = f.secondary
    for (const option of get('fusion-secondary').options) option.disabled = Number(option.value) === state.mode
    get('fusion-blend').value = f.blend
    syncStyle(); syncMapping(); syncComplexity()
    get('fusion-style-note').textContent = styleNotes[f.style]
    const p = sceneRoles[state.mode], s = sceneRoles[f.secondary]
    get('fusion-roles').textContent = `${scenes[state.mode][0]} ${roleNotes[p]}; ${scenes[f.secondary][0]} ${roleNotes[s]}. Pointer interaction stays with the primary scene.`
    get('fusion-swap-row').hidden = f.mapping !== 'Split Frequencies'
    get('fusion-swap-bands').checked = f.swap
    get('fusion-custom').hidden = f.mapping !== 'Custom Mapping'
    for (const band of ['bass', 'mid', 'high']) get('fusion-custom-' + band).value = f.custom[band]
    get('fusion-toggle').textContent = f.active ? 'Exit Fusion' : 'Activate Fusion'
    root.classList.toggle('fusing', f.active)
    for (const [card, preset] of cards) card.setAttribute('aria-pressed', String(matches(preset)))
  }

  function open(show = panel.hidden) {
    panel.hidden = !show
    root.classList.toggle('fusion-open', show)
    opener.setAttribute('aria-expanded', String(show))
    onToggle?.(show)
    if (show) { renderPresets(); render() } else if (panel.contains(document.activeElement)) opener.focus()
  }

  // Randomize favours pairings whose roles complement each other.
  function randomize() {
    const primary = Math.floor(Math.random() * scenes.length)
    const options = scenes.map((_, i) => i).filter(i => i !== primary)
    const good = options.filter(i => {
      const a = sceneRoles[primary], b = sceneRoles[i]
      return (a === 'object' && b !== 'object') || (a !== 'object' && b === 'object')
    })
    const pool = good.length && Math.random() < 0.8 ? good : options
    apply({ primary, secondary: pool[Math.floor(Math.random() * pool.length)], style: fusionStyles[Math.floor(Math.random() * fusionStyles.length)] })
  }

  const actions = {
    'fusion-open': () => open(),
    'fusion-open-studio': () => open(true),
    'fusion-close': () => open(false),
    'fusion-toggle': () => apply({}, !state.fusion.active),
    'fusion-random': randomize,
    'fusion-swap-scenes': () => apply({ primary: state.fusion.secondary, secondary: state.mode }, state.fusion.active)
  }
  for (const [id, action] of Object.entries(actions)) get(id).addEventListener('click', action)
  get('fusion-primary').addEventListener('change', event => {
    const primary = Number(event.target.value)
    apply({ primary, secondary: primary === state.fusion.secondary ? state.mode : state.fusion.secondary }, state.fusion.active)
  })
  get('fusion-secondary').addEventListener('change', event => apply({ secondary: Number(event.target.value) }, state.fusion.active))
  get('fusion-blend').addEventListener('input', event => change({ blend: Number(event.target.value) }))
  get('fusion-swap-bands').addEventListener('change', event => change({ swap: event.target.checked }))
  for (const band of ['bass', 'mid', 'high']) {
    get('fusion-custom-' + band).addEventListener('input', event => change({ custom: { ...state.fusion.custom, [band]: Number(event.target.value) } }))
  }
  get('fusion-save-form').addEventListener('submit', event => {
    event.preventDefault()
    const name = get('fusion-name').value.trim()
    if (!name) return
    custom = [...custom.filter(p => p.name !== name), { name, primary: state.mode, ...state.fusion, active: true, description: 'Your saved fusion.' }].slice(-24)
    store()
    renderPresets()
    get('fusion-name').value = ''
    announce('Fusion preset saved.')
  })
  render()
  return { open, render, apply, get isOpen() { return !panel.hidden } }
}
