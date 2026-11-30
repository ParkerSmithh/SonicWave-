# SONICWAVE 3.1

**Where Sound Takes Shape.**

Parker Smith · Digital & Hybrid Media

SonicWave is an interactive, audio-first installation with ten scenes. It gives invisible sound visible form through geometry, motion, color, and lasting digital artwork. In Experience Mode, watch a signal become wire sculpture, particles, ribbons, geometric structures, a bloom, luminous ink, a fractal, a deep tunnel, liquid currents, or terrain. Open SonicWave Studio to shape the artwork with scene controls, palettes, and direct interaction.

## Run locally

Use Node.js 22.12 or newer. From the unzipped project folder, run:

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Use headphones, then choose **Explore Demo**, **Use Microphone**, or **Upload Audio**. Microphone access requires localhost or HTTPS and starts when you choose it. Stop it through the square button in the Audio panel or the visible microphone control when the interface is hidden. The microphone is analyzed locally with no speaker playback. Uploads decode locally in memory. MP3 and WAV are widely decodable. M4A support depends on the browser and codec.

Opening either HTML file directly from Explorer uses `file://`, where browsers restrict JavaScript modules. Serve the complete `dist/` directory over HTTP for the packaged build, or use the Vite commands above.

## Make artwork

- **Sound Painting** builds up ribbons, hairlines, and sparks while audio plays. Click the artwork to place an origin or drag to guide the ink. Studio adds radial symmetry, pause, freeze, clear, and undo for four recent drawing segments. Clear and undo pause painting so you can inspect the result. Ink stays when you change scenes or resize the window. Export it before reloading the page.
- **Fractal Dimension** folds concentric paths into a kaleidoscope. Adjust the symmetry count, complexity, rotation, and zoom depth while it plays.
- **The Organism** has optional Sculpt Mode with Neural, Crystal, and Fluid forms. Drag to orbit or scroll to zoom. Freeze the geometry to inspect the shape from another angle. Reset restores the viewpoint and procedural motion.
- **Particle Universe** responds to the cursor. Hover to attract, hold Shift or the right mouse button to repel, and click to send a shockwave. Drag to increase the pull. Use Scene Tools to toggle interaction or adjust its strength.
- **Infinite Sound Tunnel** threads the artwork through concentric rings. Change travel speed and complexity, or enable free flight and drag to steer.
- **Liquid Sound** layers luminous pigment over moving currents. Move or drag to disturb the flow and use Flow intensity to change its speed.
- **Sound Landscape** turns low frequencies into mountain banks, mids into smaller ridges, and highs into surface texture. Drag to look around or enable Cinematic flyover to travel down the valley.
- **Visual Echoes** leave fading beat polygons and treble sparks. Turn them on in Light & motion and adjust duration and intensity.
- **Presets** apply coordinated changes across color, motion, and detail. Choose Ethereal, Neon Pulse, Cosmic, Minimal, or Overdrive. Save named settings in the current browser, load them from the same menu, delete them, or restore defaults. Presets store settings only.

## Color in Studio

Under **Light & motion → Color**, **Audio Reactive** is the default. Bass warms the key light, mids move the secondary color through blues, violets, and greens, and treble adds cyan, gold, or white highlights. Spectral centroid influences the hue balance. Quiet passages desaturate and cool the artwork. Beats briefly tint the materials and send color along the tunnel rings, with limits on brightness and the rate of change.

**Smooth Spectrum** sweeps around the color wheel slowly. **Mood Adaptive** spreads complementary tones as the music grows more energetic. **Custom Palette** holds an existing palette, and **Monochrome** shades one color you choose. Settings also offers a quick shortcut to select a fixed palette.

Adjust change speed, saturation, brightness, variety, and beat color response. **Reduced flashing** turns off beat-driven color accents and slows changes. Save these choices in a Studio preset or use **Defaults** to return to Audio Reactive. Older presets with a named palette retain that palette.

Sound Painting records each stroke in its current colors. A shift in the music changes the ink added afterward. Guided Exhibition uses a separate chapter progression from cool blue through warm Energy and turquoise Transformation, then multicolored Creation and a cool Resolution.

## Creative tools

- **Sound Composer.** Write a 16-step pattern for bass, percussion, pad, and melody. Adjust tempo, mute or solo instruments, and save or load patterns in this browser. The composer uses the same audio and analysis path as demos and files. Enable instrument mapping to send timed note events to scale, pulses, motion, and detail.
- **Artwork Gallery.** Enter a title in Capture and choose Save to gallery. Open Artwork Gallery to view the original locally, export a PNG, delete a piece, or reopen its scene settings. The gallery stores images using IndexedDB and displays storage use. Export work before clearing browser data.
- **Cinematic Performance.** Arrange an ordered list of scenes, choose each duration and viewpoint, and optionally enable visual crescendos. Save the sequence and start it in fullscreen. The existing Exhibition scene selection has its own settings.

## Guided Exhibition

Choose **Guided Exhibition** in the header and play the four-minute or 90-second cut. The five chapters move through Awakening, Energy, Transformation, Creation, and Resolution. An original Web Audio score sets the tempo and provides musical cues at visual transitions. Use Play/Pause, Restart, or Exit in the bottom strip. Export the performance's Sound Painting before exiting if you want to keep it. The guided performance uses a separate painting canvas and restores the previous scene and playback state when it exits. A live microphone is stopped before the score begins and can be re-enabled from Audio afterward.

Set the scene transition under **Studio → Light & Motion → Scene transitions**. Automatic chooses a style based on the scene pair. Dissolve, Wave, Morph, and Portal can be selected manually. Adjust duration from 0.5 to 3 seconds and tune its audio response. Reduced motion bypasses these transition effects.

Open **Settings → Audio diagnostics** to view band response, RMS, brightness centroid, beat envelope, and approximate draw rate. This readout is useful for setting up a microphone or projector.

See the [installation, hardware checklist, and presentation notes](docs/presentation.md).

## Capture and present

Open Studio’s **Capture** panel to export a PNG without controls. Add a title for a framed print. Sound Painting exports at 1800 × 1200 or at its native 2400 × 1600 resolution before optional framing. Its ink can export on transparency. Other scenes export the current canvas with its aspect ratio intact. For more source detail in those scenes, use High rendering quality on a high-density display.

**Record performance** captures up to 90 seconds in a browser-supported video format. The recording includes demo, Composer, or file audio if that source is selected at the start. Microphone mode produces silent video. Use **Stop recording** to download it. The artwork and audio stay in the browser until you download the file.

Choose **Exhibition** to enter fullscreen and cycle through all ten scenes roughly every 23 seconds. Choose a subset under **Settings → Exhibition scenes**. Before presenting, choose a demo or loop a local track. Exhibition starts Atmosphere if no playable source is loaded. Press Escape or use **Exit exhibition** to return.

Settings also offer rendering quality, motion trails, particles, glow, view drift, and reduced motion. Use Low quality for a lighter render. Studio uses collapsible side panels on wide screens and one expandable drawer at a time on narrow screens.

| Key | Action |
| --- | --- |
| 1–9, 0 | Choose scene. 0 selects Sound Landscape. |
| Space | Play or pause a demo, composition, or local file |
| F | Toggle fullscreen |
| H | Hide or show controls |
| R | Reset visual motion and viewpoint |
| Escape | Leave an exhibition or close Settings |

Shortcuts other than Escape are suspended when a control has focus. Click the artwork to return focus to the stage.

## Build and test

```sh
npm test
npm run build
npm run preview
```

Publish the contents of `dist/` on a static HTTP(S) host. Keep the assets directory beside its HTML file. The production build uses one native Canvas 2D render loop and a shared Web Audio graph. Device access is limited to audio and starts when you select Microphone.

See [the artist statement](docs/artist-statement.md), [the project process](docs/project-process.md), and [the critique notes](docs/critique-notes.md).
