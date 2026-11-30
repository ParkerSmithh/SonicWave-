import { scenes } from './studio-settings.js'

const key = 'sonicwave.performances'

export function cleanPerformance(value) {
  if (!Array.isArray(value?.scenes)) return null
  const sequence = value.scenes.slice(0, 24).filter(item =>
    Number.isInteger(item?.scene) && item.scene >= 0 && item.scene < scenes.length)
  if (!sequence.length) return null
  return {
    title: typeof value.title === 'string' ? value.title.trim().slice(0, 48) : '',
    crescendo: value.crescendo === true,
    scenes: sequence.map(({ scene, seconds, camera }) => ({
      scene, seconds: Math.min(180, Math.max(5, Math.round(Number(seconds) || 22))),
      camera: ['Drift', 'Orbit', 'Still'].includes(camera) ? camera : 'Drift'
    }))
  }
}

export function setupPerformance({ announce, start }) {
  const form = document.querySelector('#performance-form')
  const list = document.querySelector('#performance-rows')
  const picker = document.querySelector('#performance-saved')
  const scenePicker = document.querySelector('#performance-scene')
  const title = document.querySelector('#performance-name')
  const crescendo = document.querySelector('#performance-crescendo')
  let saved = []
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(data)) saved = data.slice(0, 20).map(cleanPerformance).filter(item => item?.title)
  } catch { /* A previous version or blocked storage can be ignored. */ }
  let sequence = [7, 8, 9, 5].map(scene => ({ scene, seconds: 22, camera: 'Drift' }))
  scenes.forEach(([name], i) => scenePicker.add(new Option(name, i)))

  function refresh(selected) {
    picker.replaceChildren(new Option('Saved performances', ''), ...saved.map(item => new Option(item.title, item.title)))
    picker.value = selected ?? ''
  }

  function render(focusIndex, action) {
    list.replaceChildren()
    sequence.forEach((clip, index) => {
      const row = document.createElement('li')
      const scene = document.createElement('span')
      scene.textContent = scenes[clip.scene][0]
      const duration = document.createElement('input')
      Object.assign(duration, { type: 'number', min: 5, max: 180, step: 1, value: clip.seconds, required: true })
      duration.setAttribute('aria-label', scene.textContent + ' duration in seconds')
      duration.oninput = () => { clip.seconds = duration.value }
      const camera = document.createElement('select')
      camera.setAttribute('aria-label', scene.textContent + ' view path')
      for (const name of ['Drift', 'Orbit', 'Still']) camera.add(new Option(name))
      camera.value = clip.camera
      camera.onchange = () => { clip.camera = camera.value }
      row.append(scene, duration, camera)
      for (const [symbol, name, delta] of [['↑', 'Move up', -1], ['↓', 'Move down', 1], ['×', 'Remove', 0]]) {
        const button = document.createElement('button')
        Object.assign(button, { type: 'button', className: 'quiet', textContent: symbol })
        button.setAttribute('aria-label', name + ' ' + scene.textContent)
        button.disabled = delta ? !sequence[index + delta] : sequence.length === 1
        button.onclick = () => {
          const [item] = sequence.splice(index, 1)
          if (delta) sequence.splice(index + delta, 0, item)
          render(Math.min(sequence.length - 1, index + delta), name)
        }
        row.append(button)
      }
      list.append(row)
    })
    if (focusIndex != null) {
      const buttons = [...list.children[focusIndex].querySelectorAll('button')]
      ;(buttons.find(button => !button.disabled && button.getAttribute('aria-label').startsWith(action)) ||
        buttons.find(button => !button.disabled) || scenePicker).focus()
    }
  }
  function current() {
    return cleanPerformance({ title: title.value, scenes: sequence, crescendo: crescendo.checked })
  }
  function persist(items, selected) {
    try {
      localStorage.setItem(key, JSON.stringify(items))
      saved = items
      refresh(selected)
    } catch { announce('Could not save performance settings.') }
  }
  document.querySelector('#performance-add').onclick = () => {
    if (sequence.length >= 24) return announce('A sequence can contain up to 24 cues.')
    sequence.push({ scene: Number(scenePicker.value), seconds: 22, camera: 'Drift' })
    render()
  }
  document.querySelector('#performance-save').onclick = () => {
    if (!form.reportValidity()) return
    const item = current()
    if (!item?.title) return announce('Name the performance before saving.')
    const others = saved.filter(existing => existing.title !== item.title)
    if (others.length >= 20) return announce('Delete a saved performance to make room.')
    persist([...others, item], item.title)
  }
  document.querySelector('#performance-delete').onclick = () => {
    if (picker.value) persist(saved.filter(item => item.title !== picker.value))
  }
  picker.onchange = () => {
    const item = saved.find(existing => existing.title === picker.value)
    if (!item) return
    title.value = item.title
    crescendo.checked = item.crescendo
    sequence = item.scenes.map(cue => ({ ...cue }))
    render()
  }
  form.onsubmit = event => {
    event.preventDefault()
    const item = current()
    if (item) start(item)
  }
  render()
  refresh()
}
