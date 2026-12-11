# SONICWAVE 3.6

**Where Sound Takes Shape.**

Parker Smith · Digital & Hybrid Media

SonicWave is an interactive, audio-first installation with eleven scenes. It gives invisible sound visible form through geometry, motion, color, and lasting digital artwork. In Experience Mode, watch a signal become wire sculpture, particles, ribbons, geometric structures, a bloom, luminous ink, a fractal, a deep tunnel, liquid currents, terrain, or a constellation of triangles that breaks apart on the beat. Open SonicWave Studio to shape the artwork with scene controls, palettes, and direct interaction.

## Run locally

Use Node.js 22.12 or newer. From the unzipped project folder, run:

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Use headphones, then choose **Explore Demo** (which starts the Sound Library), **Use Microphone**, or **Upload Audio**. Microphone access requires localhost or HTTPS and starts when you choose it. Stop it through the square button in the Audio panel or the visible microphone control when the interface is hidden. The microphone is analyzed locally with no speaker playback. Uploads must be MP3 files and decode locally in memory. Other formats are turned away with a message.

Opening either HTML file directly from Explorer uses `file://`, where browsers restrict JavaScript modules. Serve the complete `dist/` directory over HTTP for the packaged build, or use the Vite commands above.

## Sound Library

SonicWave includes ten original soundscapes, so no upload is needed. Choose **Sound Library** at the top of the screen, or the **Library** source in the Audio panel. Every track is synthesized live in the browser with the Web Audio API: oscillators, filtered noise, synthesized drums, envelopes, delay and reverb. The visuals analyze that sound in real time, the same way they analyze an uploaded file.

| # | Track | Character | Pairs with |
| --- | --- | --- | --- |
| 1 | Cosmic Drift | Deep drones, slow pads and starlit noise | Particle Universe |
| 2 | Neon Pulse | 124 BPM four-on-the-floor drums, rolling bass and bright stabs | The Organism |
| 3 | Ocean Dreams | Waves of filtered noise beneath a gentle pentatonic melody | Liquid Sound |
| 4 | Fractal Mind | Interlocking arpeggios of seven, five and three notes that modulate | Fractal Dimension |
| 5 | Digital Chaos | 140 BPM glitch percussion, pitch-dropping blips and dropouts | Geometric Chaos |
| 6 | Ethereal Bloom | Music-box melodies over warm triangle harmonies | Sound Bloom |
| 7 | Solar Storm | Risers and accelerating toms that break into large impacts | Sound Landscape |
| 8 | Echo Chamber | Single notes multiplied by long delays and wide reverb | Frequency Flow |
| 9 | Infinite Motion | A 118 BPM motorik sequence that climbs through three keys | Infinite Sound Tunnel |
| 10 | Spectrum | Dawn, Pulse, Storm, Glass and Horizon in one five-movement suite | Sound Painting |

Each track runs about three to four minutes with its own arrangement and sections. The library panel has play/pause, previous and next, a seekable progress bar, shuffle, repeat and volume. Changing tracks crossfades over about a second and a half. When a track ends, the next one starts, or the same one repeats if Repeat is on. Previous restarts the current track if it has played for more than four seconds.

Any track works with any scene. Under the current track, **Pairs with** suggests a scene and a palette. Nothing changes unless you click them, so your palette choice and scene are never overridden. Sound Painting keeps its ink when you change tracks.

## How the artwork listens

SonicWave analyzes the music it plays, whether it comes from an uploaded MP3, the Sound Library, the Composer or the microphone. It reacts in many ways, but only when the music calls for it.

- **Bass** (30–250 Hz) drives the large forms and the broad light. Structures swell, terrain rises and the tunnel opens.
- **Mids** (250 Hz–3 kHz) shape movement and blend the main colors. Voices, guitars and synthesizers twist and fold the forms, and slowly turn the direction of the atmospheric light.
- **Treble** (3–16 kHz) adds fine detail, bright highlights and distant sparkle.
- **Hits** are graded by strength. Only strong hits in music with real energy count as *major*, and only those trigger the big effects:
  - a major kick sends out a particle ring, a soft color wave behind the artwork, a light wave through the form and a tiny eased camera push;
  - a major snare sends out a short burst;
  - a strong cymbal sends out sparks.

  Each kind of major hit has its own minimum spacing.
- **Colors follow the music.** Bass hits warm the palette: Auto leans toward magenta and red, and a fixed palette leans on its own warmest color without leaving the palette. Mids blend the main gradient, treble brightens the highlights, and the music's energy sets saturation. Quiet passages stay soft. Big changes in a song move the Auto palette on, and with no music the colors keep drifting slowly.
- **Energy states.** The music is read as Quiet, Calm, Building, Energetic or Peak. Each state has a minimum dwell time so the artwork does not flicker between them. The state sets how fast Auto colors travel, how far the camera drifts, and how many drifting particles appear during a build.
- **Several speeds at once.** Sparks react instantly, shapes and glow react over a fraction of a second, and the background, haze, palette and camera move over seconds. One bass hit becomes a ripple first, then brighter glow, then a slow shift in the light.
- **Trails** depend on the music: slow music leaves long flowing trails and busy music short, sharp ones. Each scene uses its own combination of these effects.

A noise floor with a soft knee keeps faint sounds, such as room tone, quiet speech or a hum, from setting anything off. Quiet music is not boosted to look as energetic as loud music.

**Reactivity**, under the palette swatches, sets the overall character: Subtle, Dynamic (the default) or Extreme. Studio adds two separate sliders:

- **Sensitivity** decides how easily sound triggers a reaction by moving the noise floor and hit thresholds.
- **Effects intensity** decides how dramatic an accepted reaction looks.

**Audio camera motion** can be switched off in Settings or Studio, and it is off whenever Reduced motion is on. **Settings → Audio diagnostics** shows the live readings and the current energy state.

## Make artwork

- **Sound Painting** builds up ribbons, hairlines, and sparks while audio plays. Click the artwork to place an origin or drag to guide the ink. Studio adds radial symmetry, pause, freeze, clear, and undo for four recent drawing segments. Clear and undo pause painting so you can inspect the result. Ink stays when you change scenes or resize the window. Export it before reloading the page.
- **Fractal Dimension** folds concentric paths into a kaleidoscope. Adjust the symmetry count, complexity, rotation, and zoom depth while it plays.
- **The Organism** has optional Sculpt Mode with Neural, Crystal, and Fluid forms. Drag to orbit or scroll to zoom. Freeze the geometry to inspect the shape from another angle. Reset restores the viewpoint and procedural motion.
- **Particle Universe** responds to the cursor. Hover to attract, hold Shift or the right mouse button to repel, and click to send a shockwave. Drag to increase the pull. Use Scene Tools to toggle interaction or adjust its strength.
- **Infinite Sound Tunnel** threads the artwork through concentric rings. Change travel speed and complexity, or enable free flight and drag to steer.
- **Liquid Sound** layers luminous pigment over moving currents. Move or drag to disturb the flow and use Flow intensity to change its speed.
- **Sound Landscape** turns low frequencies into mountain banks, mids into smaller ridges, and highs into surface texture. Drag to look around or enable Cinematic flyover to travel down the valley.
- **Constellation** is the landing sculpture and the first live scene: 4,200 outlined triangles that form an organic, brain-like shape. The form is divided into 16 shards. Strong onsets crack it apart, each shard drifting outward and tumbling as one piece, and it reassembles in a few seconds. Bass makes it swell, mids ripple its surface, and treble makes some triangles flicker. Click to shatter it yourself, drag to orbit, or press C to return to it.
- **Visual Echoes** leave fading beat polygons and treble sparks. Turn them on in Light & motion and adjust duration and intensity.
- **Presets** apply coordinated changes across color, motion, and detail. Choose Ethereal, Neon Pulse, Cosmic, Minimal, or Overdrive. Save named settings in the current browser, load them from the same menu, delete them, or restore defaults. Presets store settings only.

## Color

The artwork changes color on its own, with or without sound. The **Color** panel in the bottom-right corner of the stage holds eight palettes. Hover a swatch to see its name, click it to switch, or use the arrow keys once a swatch has focus. Changing the palette never restarts the music or the scene.

- **Auto** (the default) travels through curated palettes: Neon Dreams, Sunset, Emerald Current, Glacier, Solar Flare, Ocean Depths, Nocturne, and Aurora. Each one holds for about 15 seconds and then blends into the next over about 9 seconds. The panel shows the current palette. The highlight color changes slightly behind the key light, so the image shifts gradually instead of all at once.
- **Neon Dreams, Solar Flare, Ocean Depths, Aurora, Cyberpunk, and Monochrome** stay fixed. They change gently within their own colors and never switch to another palette.
- **Spectrum** turns slowly around the whole color wheel, with a 90-second cycle and complementary accents.

Sound shapes the palette without being required for change. Bass pushes Auto and Spectrum toward warmer hues, treble brightens highlights, louder passages raise contrast and saturation, and beats add a brief accent to the secondary color. Fixed palettes respond only in brightness and saturation. The meter beside the palette name shows low, mid, and high response. Your palette choice is remembered in this browser, and a first-time visitor starts on Auto.

Colors are blended in the perceptual OKLCH color space, so transitions stay bright rather than passing through gray. Each color role has a minimum lightness and saturation so the artwork stays visible against the dark stage. The engine calculates four colors per frame and every scene mixes those cached colors. The interface also uses these colors for accents, so the controls change with the artwork.

Studio's **Light & motion → Color** panel keeps the advanced controls. **Color mode** can be Palette (the main-screen choice), Audio Reactive, Smooth Spectrum, Mood Adaptive, or Monochrome. All of them now drift slowly in silence. Speed, saturation, brightness, variety, and beat response all apply. **Reduced flashing** removes beat accents and slows the Auto cycle. Older presets keep their named palette.

Sound Painting records each stroke in its current colors. A shift in the music changes the ink added afterward. Guided Exhibition uses its own chapter palettes: Glacier for Awakening, Solar Flare for Energy, Emerald Current for Transformation, Nocturne for Creation, and Ocean Depths for Resolution.

## Creative tools

- **Sound Composer.** Write a 16-step pattern for bass, percussion, pad, and melody. Adjust tempo, mute or solo instruments, and save or load patterns in this browser. The composer uses the same audio and analysis path as the Sound Library and files. Enable instrument mapping to send timed note events to scale, pulses, motion, and detail.
- **Artwork Gallery.** Enter a title in Capture and choose Save to gallery. Open Artwork Gallery to view the original locally, export a PNG, delete a piece, or reopen its scene settings. The gallery stores images using IndexedDB and displays storage use. Export work before clearing browser data.
- **Cinematic Performance.** Arrange an ordered list of scenes, choose each duration and viewpoint, and optionally enable visual crescendos. Save the sequence and start it in fullscreen. The existing Exhibition scene selection has its own settings.

## Guided Exhibition

Choose **Guided Exhibition** in the header and play the four-minute or 90-second cut. The five chapters move through Awakening, Energy, Transformation, Creation, and Resolution. An original Web Audio score sets the tempo and provides musical cues at visual transitions. Use Play/Pause, Restart, or Exit in the bottom strip. Export the performance's Sound Painting before exiting if you want to keep it. The guided performance uses a separate painting canvas and restores the previous scene and playback state when it exits. A live microphone is stopped before the score begins and can be re-enabled from Audio afterward.

Set the scene transition under **Studio → Light & Motion → Scene transitions**. Automatic chooses a style based on the scene pair. Dissolve, Wave, Morph, and Portal can be selected manually. Adjust duration from 0.5 to 3 seconds and tune its audio response. Reduced motion bypasses these transition effects.

Open **Settings → Audio diagnostics** to view band response, RMS, brightness centroid, beat envelope, and approximate draw rate. This readout is useful for setting up a microphone or projector.

See the [installation, hardware checklist, and presentation notes](docs/presentation.md).

## Capture and present

Open Studio’s **Capture** panel to export a PNG without controls. Add a title for a framed print. Sound Painting exports at 1800 × 1200 or at its native 2400 × 1600 resolution before optional framing. Its ink can export on transparency. Other scenes export the current canvas with its aspect ratio intact. For more source detail in those scenes, use High rendering quality on a high-density display.

**Record performance** captures up to 90 seconds in a browser-supported video format. The recording includes Sound Library, Composer, or file audio if that source is selected at the start. Microphone mode produces silent video. Use **Stop recording** to download it. The artwork and audio stay in the browser until you download the file.

Choose **Exhibition** to enter fullscreen and cycle through all eleven scenes roughly every 23 seconds. Choose a subset under **Settings → Exhibition scenes**. Before presenting, choose a library track (turn on Repeat to stay on it) or loop a local file. Exhibition starts the Sound Library if no playable source is loaded. Press Escape or use **Exit exhibition** to return.

Settings also offer rendering quality, motion trails, particles, glow, view drift, and reduced motion. Use Low quality for a lighter render. Studio uses collapsible side panels on wide screens and one expandable drawer at a time on narrow screens.

| Key | Action |
| --- | --- |
| 1–9, 0 | Choose scene. 0 selects Sound Landscape. |
| C | Constellation |
| Space | Play or pause a library track, composition, or local file |
| F | Toggle fullscreen |
| H | Hide or show controls |
| R | Reset visual motion and viewpoint |
| Escape | Leave an exhibition or close Settings |

Shortcuts are suspended while you type in a field. When a button has focus, Space and Enter activate that button and the other shortcuts still work. During playback, the controls fade after a few seconds without input. Move the pointer or press a key to bring them back.

## Build and test

```sh
npm test
npm run build
npm run preview
```

The interface follows the dark-void design system in [DESIGN.md](DESIGN.md). The Inter typeface is bundled from `src/fonts/` under the SIL Open Font License (see `src/fonts/OFL.txt`), so the build works offline.

Publish the contents of `dist/` on a static HTTP(S) host. Keep the assets directory beside its HTML file. The production build uses one native Canvas 2D render loop and a shared Web Audio graph. Device access is limited to audio and starts when you select Microphone.

See [the artist statement](docs/artist-statement.md), [the project process](docs/project-process.md), and [the critique notes](docs/critique-notes.md).

## Screenshots

![Landing page](docs/screenshots/landing-desktop.png)

![Live Constellation scene with the palette selector](docs/screenshots/live-desktop.png)

![The constellation breaking apart](docs/screenshots/constellation-shatter.png)

Phone layouts are in [docs/screenshots](docs/screenshots).
