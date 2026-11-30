import test from 'node:test'
import assert from 'node:assert/strict'
import { ColorEngine, rgbToOklch, oklchToRgb, swatch } from '../src/colors.js'
import { defaults, cleanSettings, palettes, featuredPalettes, autoSequence } from '../src/studio-settings.js'

const quiet = { bass: 0, mid: 0, high: 0, level: 0, centroid: 0, beat: 0 }
const run = (engine, signal, config, seconds, scene = 0, chapter) => {
  for (let i = 0; i < seconds * 60; i++) engine.update(signal, config, scene, chapter, 1 / 60)
  return engine.output.map(color => [...color])
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const hueGap = (a, b) => Math.abs(((b - a + 540) % 360) - 180)
const hex = color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))

test('OKLCH conversion round-trips sRGB and gamut-maps out-of-range chroma', () => {
  for (const color of [[255, 0, 0], [12, 200, 140], [250, 250, 250], [40, 20, 90]]) {
    const back = oklchToRgb(...rgbToOklch(color))
    assert.ok(distance(back, color) < 1.5, `${color} -> ${back}`)
  }
  const wild = oklchToRgb(.7, .6, 150)
  assert.ok(wild.every(c => c >= 0 && c <= 255))
})

test('a fresh visitor starts on Auto, and older presets migrate to palette mode', () => {
  assert.equal(defaults.palette, 'Auto')
  assert.equal(defaults.colorMode, 'Palette')
  assert.equal(featuredPalettes[0], 'Auto')
  assert.equal(featuredPalettes.length, 8)
  for (const name of featuredPalettes.slice(1)) assert.ok(palettes[name], name)
  assert.equal(cleanSettings({ palette: 'Ember' }).colorMode, 'Palette')
  assert.equal(cleanSettings({ colorMode: 'Custom Palette', palette: 'Aurora' }).colorMode, 'Palette')
  assert.equal(cleanSettings({ palette: 'Auto' }).palette, 'Auto')
  assert.equal(cleanSettings({ monoColor: 'red' }).monoColor, defaults.monoColor)
  assert.equal(cleanSettings({ colorMode: 'Mood Adaptive', colorSpeed: 2 }).colorSpeed, 2)
  assert.equal(swatch('Auto').length, 6)
})

test('Auto keeps changing color in complete silence', () => {
  const engine = new ColorEngine()
  const start = run(engine, quiet, defaults, 2)
  const names = new Set([engine.name])
  let largest = 0
  for (let step = 0; step < 6; step++) {
    const later = run(engine, quiet, defaults, 25)
    names.add(engine.name)
    largest = Math.max(largest, distance(later[0], start[0]))
  }
  assert.ok(largest > 90, 'key light should travel visibly, moved ' + largest)
  assert.ok(names.size >= 5, 'Auto should visit several palettes: ' + [...names])
})

test('Auto never turns muddy or dark against the stage', () => {
  const engine = new ColorEngine()
  for (let i = 0; i < 200 * 12; i++) {
    engine.update(quiet, defaults, 0, undefined, 1 / 12)
    for (let role = 0; role < 3; role++) {
      const [L, C] = rgbToOklch(engine.output[role])
      assert.ok(L > .58, `role ${role} lightness ${L} at ${engine.name}`)
      if (role < 2) assert.ok(C > .07, `role ${role} chroma ${C} at ${engine.name}`)
    }
  }
})

test('colors glide between frames without strobing, even on hard beats', () => {
  const engine = new ColorEngine()
  run(engine, quiet, defaults, 1)
  let previous = engine.output.map(color => [...color])
  let worst = 0
  for (let i = 0; i < 60 * 60; i++) {
    const beat = i % 30 < 2 ? 1 : 0
    const signal = { bass: beat, mid: .4, high: (i % 7) / 7, level: .3 + beat * .6, centroid: .5, beat }
    engine.update(signal, defaults, 0, undefined, 1 / 60)
    for (let role = 0; role < 4; role++) worst = Math.max(worst, distance(engine.output[role], previous[role]))
    previous = engine.output.map(color => [...color])
  }
  assert.ok(worst < 14, 'largest single-frame step was ' + worst)
})

test('fixed palettes stay inside their own colors for minutes', () => {
  for (const name of ['Solar Flare', 'Ocean Depths', 'Cyberpunk']) {
    const config = { ...defaults, palette: name }
    const hues = palettes[name].map(color => rgbToOklch(hex(color))[2])
    const engine = new ColorEngine()
    run(engine, quiet, config, 3)
    for (let minute = 0; minute < 4; minute++) {
      const colors = run(engine, { ...quiet, bass: .8, level: .6, beat: minute % 2 }, config, 15)
      const key = rgbToOklch(colors[0])[2]
      const nearest = Math.min(...hues.map(hue => hueGap(hue, key)))
      assert.ok(nearest < 30, `${name} key hue ${key} drifted from its palette`)
    }
  }
})

test('selecting a palette changes color immediately but smoothly', () => {
  const engine = new ColorEngine()
  const auto = run(engine, quiet, defaults, 2)
  const solar = { ...defaults, palette: 'Solar Flare' }
  const first = run(engine, quiet, solar, 1 / 60)
  assert.ok(distance(first[0], auto[0]) < 14, 'first frame should not cut')
  const settled = run(engine, quiet, solar, 3)
  const [r, g, b] = settled[0]
  assert.ok(r > b + 80 && g > b, 'Solar Flare should read as gold/orange: ' + settled[0])
})

test('Monochrome uses one hue and Spectrum rotates the full wheel', () => {
  const mono = run(new ColorEngine(), { ...quiet, bass: .9, beat: 1, level: .8 }, { ...defaults, colorMode: 'Monochrome', monoColor: '#ff0000' }, 4)
  const red = rgbToOklch([255, 0, 0])[2]
  assert.ok(mono.every(color => color[0] >= color[1] && hueGap(rgbToOklch(color)[2], red) < 8), String(mono))
  const engine = new ColorEngine()
  const config = { ...defaults, palette: 'Spectrum' }
  const seen = []
  for (let i = 0; i < 12; i++) seen.push(rgbToOklch(run(engine, quiet, config, 8)[0])[2])
  const spread = Math.max(...seen.map(a => Math.max(...seen.map(b => hueGap(a, b)))))
  assert.ok(spread > 150, 'Spectrum hue spread ' + spread)
})

test('audio warms Auto: bass leans warm, treble brightens the highlight', () => {
  const calm = run(new ColorEngine(), quiet, defaults, 4)
  const bass = run(new ColorEngine(), { ...quiet, bass: .95, level: .7 }, defaults, 4)
  const treble = run(new ColorEngine(), { ...quiet, high: .95, level: .5, centroid: .8 }, defaults, 4)
  assert.ok(bass[0][0] - bass[0][2] > calm[0][0] - calm[0][2], 'bass should push the key light warmer')
  assert.ok(rgbToOklch(treble[2])[0] >= rgbToOklch(calm[2])[0], 'treble should not dim the highlight')
})

test('reduced flashing removes beat accents', () => {
  const config = { ...defaults, reducedFlashing: true }
  const a = new ColorEngine()
  const b = new ColorEngine()
  run(a, quiet, config, 2)
  run(b, quiet, config, 2)
  const steady = run(a, quiet, config, .5)
  const beaten = run(b, { ...quiet, beat: 1 }, config, .5)
  assert.ok(beaten.every((color, role) => distance(color, steady[role]) < 2))
  assert.equal(b.pulse, 0)
})

test('legacy Audio Reactive mode still maps bass warm and mids cool', () => {
  const config = { ...defaults, colorMode: 'Audio Reactive' }
  const low = run(new ColorEngine(), { ...quiet, bass: .9, level: .7 }, config, 4)
  const mid = run(new ColorEngine(), { ...quiet, mid: .9, level: .7, centroid: .3 }, config, 4)
  assert.ok(low[0][0] > low[0][2] + 35)
  assert.ok(mid[0][2] > mid[0][0] + 35)
  assert.notDeepEqual(mid, run(new ColorEngine(), { ...quiet, mid: .9, level: .7, centroid: .3 }, config, 4, 8))
  const idle = new ColorEngine()
  const before = run(idle, quiet, config, 2)
  const after = run(idle, quiet, config, 40)
  assert.ok(distance(before[0], after[0]) > 30, 'silent Audio Reactive should drift, not freeze')
})

test('guided Energy warms and Resolution cools the same audio', () => {
  const signal = { ...quiet, bass: .4, mid: .4, high: .3, level: .5 }
  const energy = run(new ColorEngine(), signal, defaults, 4, 0, 1)
  const resolution = run(new ColorEngine(), signal, defaults, 4, 0, 4)
  assert.ok(energy[0][0] > energy[0][2])
  assert.ok(resolution[0][2] > resolution[0][0])
})

test('Auto sequence offers the curated progressions', () => {
  const names = autoSequence.map(([name]) => name)
  for (const name of ['Neon Dreams', 'Solar Flare', 'Sunset', 'Emerald Current', 'Glacier', 'Nocturne']) assert.ok(names.includes(name), name)
})
