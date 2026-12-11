// Developer-only audio diagnostics overlay. Loaded only by the Vite dev server with ?diagnostics in the URL.
export function mountDiagnostics({ audio, art }) {
  const panel = document.createElement('aside')
  panel.setAttribute('aria-label', 'Audio diagnostics')
  Object.assign(panel.style, {
    position: 'fixed', zIndex: 50, top: '96px', left: '16px', width: '300px', padding: '14px 16px', borderRadius: '16px',
    background: 'rgb(0 0 0 / .86)', color: '#fff', font: '12px/1.45 ui-monospace, Consolas, monospace', pointerEvents: 'none'
  })
  document.body.append(panel)
  const rows = ['bass', 'mid', 'high', 'level', 'bassSlow', 'midSlow', 'highSlow', 'levelSlow', 'kick', 'snare', 'hat', 'glow', 'atmosphere', 'energy', 'intensity', 'activity', 'presence', 'centroid']
  const counts = { kick: 0, snare: 0, hat: 0, transition: 0, major: 0 }
  const bar = value => '█'.repeat(Math.round(Math.max(0, Math.min(1, value)) * 20)).padEnd(20, '·')
  function render() {
    const s = art.signal()
    if (s.kickHit) counts.major++
    if (s.kickOnset) counts.kick++
    if (s.snareOnset) counts.snare++
    if (s.hatOnset) counts.hat++
    if (s.transition) counts.transition++
    const raw = audio.raw
    const lines = [
      `source  ${audio.mode || 'none'}  effects ×${(s.drive ?? 1).toFixed(2)}  state ${s.energyState ?? '—'}`,
      raw ? `dB  bass ${raw.bassDb.toFixed(1)}  mid ${raw.midDb.toFixed(1)}  high ${raw.highDb.toFixed(1)}` : 'dB  —',
      raw ? `rms ${raw.rms.toFixed(3)}  peak ${raw.peak.toFixed(2)}  centroid ${Math.round(raw.centroid)} Hz` : '',
      raw ? `flux  ${raw.bassFlux.toFixed(1)} / ${raw.midFlux.toFixed(1)} / ${raw.highFlux.toFixed(1)}` : '',
      ...rows.map(key => `${key.padEnd(10)} ${bar(s[key] ?? 0)} ${(s[key] ?? 0).toFixed(2)}`),
      `hits  kick ${counts.kick}  snare ${counts.snare}  hat ${counts.hat}  major kicks ${counts.major}  transitions ${counts.transition}`
    ]
    panel.textContent = lines.join('\n')
    panel.style.whiteSpace = 'pre'
    requestAnimationFrame(render)
  }
  render()
}
