const glyphs = {
  organism: '<path d="M12 3c4 0 8 4 8 8s-3 10-8 10S4 17 4 13 8 3 12 3Z"/><path d="M4 13c5 5 11 2 16-2M12 3c-3 5-3 13 0 18"/>',
  universe: '<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-35 12 12)"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="4" r="1"/>',
  flow: '<path d="M2 8c5-8 10 8 20 0M2 12c5-8 10 8 20 0M2 16c5-8 10 8 20 0"/>',
  chaos: '<path d="m12 2 8 5v10l-8 5-8-5V7l8-5Zm0 10 8-5m-8 5L4 7m8 5v10M4 17l16-10"/>',
  bloom: '<path d="M12 12C0 9 8 0 12 12c4-12 12-3 0 0 12 3 4 12 0 0-4 12-12 3 0 0Z"/>',
  painting: '<path d="M4 18c4 1 4-3 6-3 3-1 2 5 6 4 2 0 3-1 4-2M8 12c2-1 2-4 5-4 3-1 4-5 7-5-1 4-2 8-5 10-3 2-5-1-7-1Z"/><path d="M6 14c1 2 0 3-2 3s-2-2 0-3Z"/>',
  fractal: '<path d="M12 2 14 8 20 5 17 11 22 12 16 15 19 21 12 17 5 21 8 15 2 12 7 11 4 5 10 8Z"/><path d="m12 8 4 4-4 4-4-4Z"/>',
  mark: '<path d="M2 12h3l2-5 3 10 3-15 3 20 3-10h3"/>',
  play: '<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="2.5"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M5 15v5h14v-5"/>',
  arrow: '<path d="M4 12h15m-6-5 6 5-6 5"/>',
  headphones: '<path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="4" y="12" width="4" height="7" rx="1"/><rect x="16" y="12" width="4" height="7" rx="1"/>',
  fullscreen: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  exhibit: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3-.6 2.4-2 .9-2.2-.9-2 3.5L5 10.5v3l-1.8 1.6 2 3.5 2.2-.9 2 .9.6 2.4h4l.6-2.4 2-.9 2.2.9 2-3.5-1.8-1.6v-3l1.8-1.6-2-3.5-2.2.9-2-.9L14 3z"/>',
  wave: '<path d="M2 12h3l2-5 4 10 3-13 3 8h5"/>',
  sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="#111"/><circle cx="15" cy="17" r="2" fill="#111"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  capture: '<path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="3"/>',
  reset: '<path d="M3 4v6h6M4 10a8 8 0 1 1 1 7"/>',
  eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.6"/>',
  stop: '<rect x="7" y="7" width="10" height="10" rx="1" fill="currentColor"/>'
}

export const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' + glyphs[name] + '</svg>'
