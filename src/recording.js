const mimeTypes = [
  'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'
]
const limit = 90

export function setupRecording({ canvas, audio, announce, download }) {
  const button = document.getElementById('studio-record')
  const note = document.getElementById('studio-record-note')
  const panel = button.closest('details')
  const supported = typeof MediaRecorder !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype
  button.disabled = !supported
  if (!supported) note.textContent = 'Video capture is unavailable in this browser.'
  let session

  function release(recording) {
    if (recording.released) return
    recording.released = true
    clearInterval(recording.timer)
    recording.stream.getTracks().forEach(track => track.stop())
    recording.audio?.disconnect()
    if (session !== recording) return
    session = null
    panel.removeAttribute('data-recording')
    button.textContent = 'Record performance'
    button.disabled = !supported
  }

  function stop(discard = false) {
    if (!session) return
    session.discard = discard
    clearInterval(session.timer)
    if (session.recorder.state !== 'inactive') session.recorder.stop()
    if (discard) release(session)
    else button.disabled = true
  }

  button.addEventListener('click', () => {
    if (session) return stop()
    if (!supported || !canvas()) return announce('Video capture is unavailable.')
    const recording = { chunks: [], stream: null, audio: null, discard: false }
    try {
      recording.stream = canvas().captureStream(30)
      if (!recording.stream.getVideoTracks().length) throw new Error('No canvas track')
      recording.audio = audio.recordingAudio()
      if (recording.audio) recording.stream.addTrack(recording.audio.track)
      const mimeType = mimeTypes.find(type => MediaRecorder.isTypeSupported(type))
      const media = new MediaRecorder(recording.stream, { mimeType, videoBitsPerSecond: 6_000_000 })
      recording.recorder = media
      media.ondataavailable = ({ data }) => {
        if (data.size && !recording.discard) recording.chunks.push(data)
      }
      media.onerror = () => {
        recording.discard = true
        release(recording)
        announce('Performance recording failed.')
      }
      media.onstop = () => {
        const type = media.mimeType || recording.chunks[0]?.type || 'video/webm'
        const blob = new Blob(recording.chunks, { type })
        recording.chunks.length = 0
        release(recording)
        if (recording.discard) return
        if (!blob.size) return announce('Recording produced no video. Try again.')
        download(blob, 'Soundscapes-Performance.' + (type.includes('mp4') ? 'mp4' : 'webm'))
        announce('Performance exported.')
      }
      media.start(1000)
      session = recording
      panel.dataset.recording = 'true'
      const started = performance.now()
      const update = () => {
        const seconds = Math.floor((performance.now() - started) / 1000)
        button.textContent = 'Stop recording · ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
        if (seconds >= limit) stop()
      }
      update()
      recording.timer = setInterval(update, 250)
      announce(recording.audio ? 'Recording artwork and playback.' : 'Recording artwork in silence.')
    } catch {
      if (recording.stream) release(recording)
      announce('This browser could not start performance recording.')
    }
  })

  return { stop }
}
