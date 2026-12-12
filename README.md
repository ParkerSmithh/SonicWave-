# SOUNDSCAPES 3.9

**Where Sound Takes Shape.**

Parker Smith · Digital & Hybrid Media

Soundscapes is an interactive, audio-first installation with eleven scenes. It gives invisible sound visible form through geometry, motion, color, and lasting digital artwork. In Experience Mode, watch a signal become wire sculpture, particles, ribbons, geometric structures, a bloom, luminous ink, a fractal, a deep tunnel, liquid currents, terrain, or a constellation of triangles that breaks apart on the beat. Open Soundscapes Studio to shape the artwork with scene controls, palettes, and direct interaction.

## Run locally

Use Node.js 22.12 or newer. From the unzipped project folder, run:

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Use headphones, then choose **Explore Demo** (which starts the Sound Library), **Use Microphone**, or **Upload Audio**. Microphone access requires localhost or HTTPS and starts when you choose it. Stop it through the square button in the Audio panel or the visible microphone control when the interface is hidden. The microphone is analyzed locally with no speaker playback. Uploads can be MP3, WAV, or M4A/AAC files (whatever the browser can decode) and are decoded locally in memory. Unsupported formats are turned away with a message.

Opening either HTML file directly from Explorer uses `file://`, where browsers restrict JavaScript modules. Serve the complete `dist/` directory over HTTP for the packaged build, or use the Vite commands above.

## Choose Music

Choose **Choose Music** at the top of the screen, or **Music** in the Audio panel. The panel has one Now Playing card (title, artist, progress, shuffle, previous, play/pause, next, repeat, and volume) and three tabs. All three share the same controls and the same audio analysis.

- **Featured Songs.** Five recordings: Blame It On You (Jason Aldean), Last Night (Morgan Wallen), That's My Kinda Night (Luke Bryan), Round Here (Florida Georgia Line), and Up Down (Morgan Wallen). Each row shows the title, artist, duration, an original abstract thumbnail, and a playing indicator. The sixth row, **Upload Your Own**, opens the file picker.
- **Originals.** The ten synthesized Soundscapes tracks described below.
- **Upload Your Own.** Choose an MP3, WAV, or M4A file. It is decoded in the browser and never leaves the device. The file stays in this tab for the session, so you can switch to other music and come back to it. Remove it with ×, or replace it by choosing another file.

Select a song with one click. Switching songs fades the old one out as the new one fades in, and only one source plays at a time. Changing the scene or palette never restarts the music. The **Now Playing** bar in the bottom-left corner shows the thumbnail, title and artist, play/pause, previous and next, progress, and volume. On phones it collapses to a compact bar with its own play button.

### Featured Songs files and licensing

The featured recordings are commercial releases. **They are not in the repository, the public website, or the Canvas ZIP**, because the rights to redistribute them have not been confirmed. On a copy without the files, the Featured tab marks each song "Not attached" and explains how to add them. To play them locally, use either method:

1. **Folder.** Put the MP3s in `featured-audio/` with these exact names, then run `npm run dev`: `Blame It On You - Jason Aldean.mp3`, `Last Night - Morgan Wallen.mp3`, `That's My Kinda Night - Luke Bryan.mp3`, `Round Here - Florida Georgia Line.mp3`, `Up Down - Morgan Wallen.mp3`. The folder is ignored by git. To replace a song, overwrite its file and keep the name.
2. **Attach in the browser.** Choose Music → Featured Songs → **Attach song files**, and select the MP3s. They are matched by file name and stay in that browser tab only.

A production build never contains the recordings unless you build with `FEATURED_AUDIO=include npm run build` (PowerShell: `$env:FEATURED_AUDIO='include'; npm run build`). Do that only if you hold the rights to distribute them. See [featured-audio/README.md](featured-audio/README.md).

The recordings are streamed through an audio element into the shared analyser rather than decoded whole, so a song is only loaded when it is selected and five full songs are never held in memory.

## Originals

Soundscapes includes ten original soundscapes, so no upload is needed. Open **Choose Music → Originals**. Every track is synthesized live in the browser with the Web Audio API: oscillators, filtered noise, synthesized drums, envelopes, delay and reverb. The visuals analyze that sound in real time, the same way they analyze an uploaded file.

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

Soundscapes analyzes the music it plays, whether it comes from a featured song, an upload, the Originals, the Composer or the microphone. Every source goes through the same analysis, with the same sensitivity, and nothing is keyed to a song's title. Bass drives large pulses, energy waves, lighting and particle motion; mids bend geometry, move ribbons and turn structures; treble adds sparks, fine particles and surface detail; overall intensity enriches color and complexity; quiet passages calm everything down. It reacts in many ways, but only when the music calls for it.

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

## Living scenes

Every scene now has several connected layers around its main form: supporting structures, particles, atmosphere and event effects. When a strong beat lands, several things unfold at different speeds. The form pulses first, a light wave then travels through it, and the background brightens more slowly. As the music builds, more detail appears. When it falls quiet, the scene empties out. A climax, detected when the music jumps into its Peak state, sets off one larger coordinated event. It has a long cooldown, so it stays special.

| Scene | Added layers |
| --- | --- |
| The Organism | A glowing inner lattice with energy flowing along its edges; tendrils to orbiting fragments that carry signals outward after a hit; three bead orbits; a slowly circling light source |
| Particle Universe | A parallax star field; three satellite clusters, one each for bass, mids and treble; streams flowing into the core; energy bridges; gravitational rings |
| Frequency Flow | Deep background ribbons; thin treble strands; particles riding the ribbons; sparks where ribbons cross; a light wave sweeping across on strong kicks |
| Geometric Chaos | A node network that rearranges on strong snares and climaxes; distant wireframe solids; orbit rings with travelling beads; a geometric shockwave |
| Sound Bloom | Satellite flowers on glowing vines, one per band, with growth pulses; rising spores; counter-rotating symmetry stars |
| Sound Painting | Echo lines following the brushes, branches when the mids are rich, splashes on strong snares and radial marks on strong kicks, all in the symmetry you choose. Finished strokes are never changed |
| Fractal Dimension | A recursive polygon tunnel; branches on every arm that deepen as the music builds; symmetric particle streams; orbiting fractal satellites; a symmetry pulse |
| Infinite Sound Tunnel | Counter-rotating inner rings; energy struts with light pulses moving toward you; particle streams; a light gate after strong kicks; dust at the vanishing point |
| Liquid Sound | Drifting vortices that stir the flow; a pressure wave after strong kicks; glowing particles carried by the current; slow background currents |
| Sound Landscape | Distant mountain ranges; a glowing river with a light pulse; fireflies; floating rings in the sky. Bass moves the near terrain, mids the middle distance and treble the far ridges |
| Constellation | Synaptic links between the brain's shards that stretch as it breaks apart; neural signals that fire and chain along them; a glowing nucleus; orbiting satellites |

Layer colors come from the current palette. Main forms use the primary gradient, supporting geometry uses a complementary blend, particles use brighter accents and the background uses deep tones. A climax briefly brightens the accent.

**Visual complexity** in Studio sets how much detail the layers draw: Minimal, Balanced (the default) or Immersive. It changes only the amount of detail, not how the audio is analyzed, so Reactivity, Sensitivity and Effects intensity behave as before. It is lowered automatically when Auto quality detects a slower device and when Reduced motion is on.

![All eleven scenes with their new layers](docs/screenshots/scenes-layered.png)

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
- **Artwork Gallery.** Enter a title in Capture and choose Save to gallery. Open Artwork Gallery to view the original locally, export a PNG, delete a piece, or reopen its scene settings. Sound DNA artworks appear in the same gallery with a **Compare** button instead of scene settings. The gallery stores images using IndexedDB and displays storage use. Export work before clearing browser data.
- **Cinematic Performance.** Arrange an ordered list of scenes, choose each duration and viewpoint, and optionally enable visual crescendos. Save the sequence and start it in fullscreen. The existing Exhibition scene selection has its own settings.

## Scene Fusion

Choose **Fusion** in the header (or **Studio → Creative tools → Scene Fusion**) to combine two scenes in one artwork. Both scenes are drawn by the same render loop and analyze the same audio. The second scene is drawn into one offscreen buffer and composited with the first, so there is still one canvas and one AudioContext.

- **Presets.** Six curated pairings, each with a preview and a short description: Cosmic Core (The Organism inside Particle Universe), Infinite Geometry (Geometric Chaos travelling through the Infinite Sound Tunnel), Living Frequencies (Frequency Flow weaving through Sound Bloom), Digital Horizon (Fractal Dimension in the sky above Sound Landscape), Liquid Energy (Particle Universe turning inside Liquid Sound), and Celestial Garden (Sound Bloom above Sound Landscape).
- **Primary and Secondary.** The primary scene keeps pointer interaction and its own scene tools. The secondary is placed according to what kind of scene it is. A sculptural "object" sits inside a "world" (tunnel, liquid, landscape), floats in the landscape's sky, or travels through the tunnel. Two objects surround each other at different scales. Choosing the secondary scene in the scene bar swaps the pair. **Swap** does the same from the panel.
- **Blend** sets how strongly the secondary shows. **Style** chooses how the two meet: Overlay (the secondary sits over the primary), Additive Glow (light from both adds up, with a soft bloom), Depth Blend (the secondary sits behind the primary, in depth), Interwoven (the secondary shows through rings that breathe with the bass), or Cinematic (the secondary becomes a soft, defocused backdrop).
- **Audio mapping.** Shared Audio gives both scenes the full signal. Split Frequencies gives one scene the bass and mids and the other the treble, with a switch to swap them. Custom Mapping sets the secondary's bass, mid, and treble response. Loudness, energy state, and major beat events stay shared, so the scenes still move together.
- **Visual complexity** (Minimal, Balanced, Immersive) is the same setting as in Studio. The secondary scene draws at slightly reduced detail.
- **Activate / Exit, Randomize, Save preset.** Randomize favors pairings whose roles complement each other. Saved fusions are kept in this browser under their own key and never overwrite Studio presets. Delete them with ×.

Fusion pauses during the Guided Exhibition and on the landing screen. Sound Painting keeps its ink when it is fused, used as the secondary, or left and revisited.

## Sound DNA

Open **Studio → Creative tools → Sound DNA**, or choose **Sound DNA of this track** in Choose Music. Sound DNA analyzes a whole track and draws a still image from it. The same audio, style, palette, detail, and seed always produce the same artwork.

- **Sources.** Any of the ten original tracks is rendered offline in the browser with its real synthesis (no playback needed). A featured song (when its file is available), the current upload, or another chosen audio file is decoded in memory. A microphone recording is made only when you press **Record from microphone**, stops at 60 seconds, and stays in the page.
- **Analysis.** Every frame of the track is measured for loudness, bass, mid and treble energy, spectral brightness, spectral change, and a 24-band spectrum. The result is summarized into duration, average loudness, dynamic range, band balance, brightness, onset rate, an estimated tempo, and rhythmic regularity. The progress bar shows real rendering and analysis progress. **Cancel** stops the work immediately.
- **Styles.** Radial Signature wraps the track around a circle with time as the angle. Frequency Constellation places the strongest onsets as stars on a spiral through time, nudged by their brightness, and links events that sound alike. A steadier rhythm winds the spiral further. Sonic Landscape draws stacked ridges from the spectrum over time.
- **Palette** can follow the sound (chosen from its brightness and bass) or use any Soundscapes palette. **Detail** and **Seed** vary the drawing without changing the measurements.
- **Save, Export, Compare.** Save to Gallery stores the image and its measurements. Export PNG writes a 3000 × 3000 image. **Compare songs** shows two fingerprints side by side with their measurements and exports a 3200 × 1860 comparison image. The measurements describe the audio. They are not judgments about genre or mood.

Sound DNA never stores the audio. Only the finished image and the numbers measured from the sound are saved, and only when you choose Save.

## Surprise Me

**Surprise Me** in the header picks a new combination in one click and names it in a short card, for example "OPALINE LATTICE / Geometric Chaos + The Organism · Ethereal Bloom · Opal". Choose **Another** for the next one or **Undo** to return to exactly what you had.

- **Quick Surprise** (the main button) changes the scene, palette, and look (glow, trails, camera motion, effects, and visual complexity). It keeps your audio.
- **Full Surprise** (from the arrow menu) also picks one of the original tracks and sometimes a fusion. It asks first if a featured song, an upload, the microphone, or a Composer pattern is playing.
- **Experimental** always builds a fusion with bolder, still-controlled effects.

Choices are weighted rather than purely random. Scenes, palettes, and tracks used recently become less likely, calmer music (the live energy for Quick, the track's character for Full) favors calmer scenes, palettes, and looks, and fusions prefer pairings that fit together. Before Full or Experimental replaces an uploaded file, the microphone, or a Composer pattern, the card asks first. **Keep my audio** cancels. Surprise Me never runs during the Guided Exhibition or an Exhibition, never switches tracks while a recording runs, never clears Sound Painting, never overwrites presets, and never changes Sensitivity or Reactivity.

**Save to Favorites** keeps up to 20 combinations in this browser: the scene or fusion, palette, look, and library track. Uploaded audio and microphone input are never part of a favorite.

## Guided Exhibition

Choose **Guided Exhibition** in the header and play the four-minute or 90-second cut. The five chapters move through Awakening, Energy, Transformation, Creation, and Resolution. An original Web Audio score sets the tempo and provides musical cues at visual transitions. Use Play/Pause, Restart, or Exit in the bottom strip. Export the performance's Sound Painting before exiting if you want to keep it. The guided performance uses a separate painting canvas and restores the previous scene and playback state when it exits. A live microphone is stopped before the score begins and can be re-enabled from Audio afterward.

Set the scene transition under **Studio → Light & Motion → Scene transitions**. Automatic chooses a style based on the scene pair. Dissolve, Wave, Morph, and Portal can be selected manually. Adjust duration from 0.5 to 3 seconds and tune its audio response. Reduced motion bypasses these transition effects.

Open **Settings → Audio diagnostics** to view band response, RMS, brightness centroid, beat envelope, and approximate draw rate. This readout is useful for setting up a microphone or projector.

See the [installation, hardware checklist, and presentation notes](docs/presentation.md).

## Capture and present

Open Studio’s **Capture** panel to export a PNG without controls. Add a title for a framed print. Sound Painting exports at 1800 × 1200 or at its native 2400 × 1600 resolution before optional framing. Its ink can export on transparency. Other scenes export the current canvas with its aspect ratio intact. For more source detail in those scenes, use High rendering quality on a high-density display.

**Record performance** captures up to 90 seconds in a browser-supported video format. The recording includes the featured song, original track, upload, or Composer audio if that source is selected at the start. Microphone mode produces silent video. Use **Stop recording** to download it. The artwork and audio stay in the browser until you download the file.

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
| Escape | Leave an exhibition, or close Settings, Scene Fusion, Choose Music, or the Surprise menu |

Shortcuts are suspended while you type in a field. When a button has focus, Space and Enter activate that button and the other shortcuts still work. During playback, the controls fade after a few seconds without input. Move the pointer or press a key to bring them back.

## Build and test

```sh
npm test
npm run build
npm run preview
```

The interface follows the dark-void design system in [DESIGN.md](DESIGN.md). The Inter typeface is bundled from `src/fonts/` under the SIL Open Font License (see `src/fonts/OFL.txt`), so the build works offline.

Publish the contents of `dist/` on a static HTTP(S) host. Keep the assets directory beside its HTML file. The production build uses one native Canvas 2D render loop and a shared Web Audio graph. Device access is limited to audio and starts when you select Microphone or press Record in Sound DNA. All analysis, including Sound DNA, runs locally in the browser. No audio is uploaded anywhere.

See [the artist statement](docs/artist-statement.md), [the project process](docs/project-process.md), and [the critique notes](docs/critique-notes.md).

## Screenshots

![Landing page](docs/screenshots/landing-desktop.png)

![Live Constellation scene with the palette selector](docs/screenshots/live-desktop.png)

![The constellation breaking apart](docs/screenshots/constellation-shatter.png)

![Scene Fusion: the Cosmic Core preset](docs/screenshots/scene-fusion.png)

![Sound DNA: the Radial Signature of Ocean Dreams](docs/screenshots/sound-dna.png)

![Surprise Me naming an experimental fusion](docs/screenshots/surprise-me.png)

Phone layouts are in [docs/screenshots](docs/screenshots).
