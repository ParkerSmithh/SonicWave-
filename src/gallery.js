const storeName = 'images'
const limit = 32

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('sonicwave.gallery', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Gallery database is busy.'))
  })
}

async function transact(mode, operation) {
  const db = await database()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode)
      const request = operation(transaction.objectStore(storeName))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

// Shared helpers so Sound DNA can save to and read from the same local gallery.
export async function addArtwork(record) {
  const count = await transact('readwrite', store => {
    const current = store.count()
    current.onsuccess = () => { if (current.result < limit) store.add(record) }
    return current
  })
  return count < limit
}
export const listArtworks = () => transact('readonly', store => store.getAll())

export function setupGallery({ capture, settings, restore, announce, download, compare }) {
  const gallery = document.querySelector('#gallery-dialog')
  const list = document.querySelector('#gallery-list')
  const detail = document.querySelector('#gallery-detail')
  const status = document.querySelector('#gallery-status')
  const title = document.querySelector('#studio-title')
  const urls = new Set()
  const save = document.querySelector('#gallery-save')
  let revision = 0
  let selected
  let detailUrl
  let items = []

  function release() {
    for (const url of urls) URL.revokeObjectURL(url)
    urls.clear()
    detailUrl = null
  }
  function image(item) {
    const node = document.createElement('img')
    const url = URL.createObjectURL(item.blob)
    urls.add(url)
    node.src = url
    node.alt = item.title
    return node
  }
  function show(item) {
    if (detailUrl) {
      URL.revokeObjectURL(detailUrl)
      urls.delete(detailUrl)
    }
    selected = item
    const full = image(item)
    detailUrl = full.src
    document.querySelector('#gallery-original').href = detailUrl
    // Sound DNA artwork can be compared; it has no scene settings to reopen.
    document.querySelector('#gallery-compare').hidden = item.kind !== 'dna'
    document.querySelector('#gallery-restore').hidden = item.kind === 'dna'
    detail.replaceChildren(full)
    detail.hidden = false
    document.querySelector('#gallery-actions').hidden = false
    document.querySelector('#gallery-actions button').focus()
  }
  async function refresh() {
    const version = ++revision
    try {
      const rows = await transact('readonly', store => store.getAll())
      if (version !== revision) return
      release()
      detail.replaceChildren()
      detail.hidden = document.querySelector('#gallery-actions').hidden = true
      selected = null
      items = rows.reverse()
      list.replaceChildren()
      for (const item of items) {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'gallery-card'
        const label = document.createElement('strong')
        label.textContent = item.title
        const caption = document.createElement('span')
        caption.textContent = [item.sceneName, item.preset].filter(Boolean).join(' / ')
        const thumbnail = image(item)
        thumbnail.loading = 'lazy'
        button.append(thumbnail, label, caption)
        button.onclick = () => show(item)
        list.append(button)
      }
      const used = items.reduce((sum, item) => sum + item.blob.size, 0) / 1048576
      status.textContent = items.length + ' / ' + limit + ' images · ' + used.toFixed(1) + ' MiB stored'
    } catch {
      status.textContent = 'Browser storage is unavailable.'
    }
  }

  save.onclick = async () => {
    save.disabled = true
    try {
      const snapshot = settings()
      const caption = title.value.trim()
      const name = caption || snapshot.sceneName
      const blob = await capture({ title: caption })
      if (!blob) return
      const count = await transact('readwrite', store => {
        const current = store.count()
        current.onsuccess = () => {
          if (current.result < limit) store.add({ ...snapshot, title: name, blob })
        }
        return current
      })
      if (count >= limit) return announce('The gallery holds 32 images. Delete a piece to make room.')
      announce('Artwork saved to the local gallery.')
    } catch (error) {
      announce(error?.name === 'QuotaExceededError' ? 'Browser storage is full. Export and delete older artwork.' : 'Unable to save artwork locally.')
    } finally { save.disabled = false }
  }
  document.querySelector('#gallery-open').onclick = () => {
    gallery.showModal()
    refresh()
  }
  gallery.addEventListener('close', () => { revision++; release(); list.replaceChildren(); detail.replaceChildren(); items = [] })
  document.querySelector('#gallery-download').onclick = () => {
    if (selected) download(selected.blob, (selected.title.replace(/[<>:"/\\|?*]/g, '-') || 'Soundscapes') + '.png')
  }
  document.querySelector('#gallery-compare').onclick = () => {
    if (!selected) return
    gallery.close()
    compare?.(selected)
  }
  document.querySelector('#gallery-restore').onclick = () => {
    if (!selected) return
    restore(selected)
    gallery.close()
  }
  document.querySelector('#gallery-delete').onclick = async () => {
    if (!selected || !confirm('Delete this locally saved artwork?')) return
    try {
      await transact('readwrite', store => store.delete(selected.id))
      await refresh()
      document.querySelector('#gallery-close').focus()
    } catch { status.textContent = 'Could not delete this image.' }
  }
}
