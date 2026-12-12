# Project process

## Starting point

The initial question was whether sound could behave like a living visual organism. The brief supplied installation art, wire sculpture, cosmic ecosystems, fluids, geometric patterns, and botanical growth as visual references. Those references became rules for motion and composition. The five scenes use original procedural geometry and require no stock imagery or audio.

## Tools and implementation

The workspace began with a blank HTML file. Vite handles development and static builds. p5.js owns the canvas and frame loop, and perspective projection places the geometry on a 2D canvas. The artwork uses translucent stroke layers, additive highlights, points, and density changes to suggest depth. The interface uses vanilla HTML, CSS, and JavaScript.

The audio engine routes demo oscillators and decoded files to a shared playback analyser. The microphone uses a separate analyser with no speaker connection. RMS, peak, three frequency bands, waveform, and spectral centroid come from Web Audio data. A smoothed envelope and a brief refractory period keep transients from firing repeatedly. The three demos use different timing, filters and envelopes, from the rhythmic Pulse to the long overlapping Atmosphere voices and irregular pitch changes of Chaos.

## Experiments and revisions

- Synthetic spectrum bins checked whether bass, mid, and high tones landed in their intended ranges. A two-second 110 Hz WAV exercised actual decoding and the live low-frequency meter.
- The initial browser pass captured the opening composition on desktop and mobile and checked each scene in isolation. The warm opening palette and large cream title frame the wire sculpture as an exhibit, while the live view gives the sculpture more space.
- The PNG test timed out even though the artwork was visible. Inspecting the DOM showed p5 had mounted the canvas outside the artwork container. Explicitly parenting the canvas fixed the export lookup and put the image inside the intended pointer and overlay layers.
- Framerate-based detail control changes geometry density when the browser consistently misses its frame budget. Quality can also be set manually, and reduced motion slows procedural movement and suppresses camera kicks.
- Opening the source HTML directly reproduced the white page in Edge. The absolute module URL resolved to the drive root and the browser blocked the request under `file://`. Since the module imported the stylesheet and created the canvas, neither loaded. The repair gives the shell its own stylesheet and a startup screen that explains how to launch the project over HTTP.
- The redesign moved the title to the left and the sculpture to the right on desktop, then stacked them on mobile. The cyan and violet palette links the five scenes. Graded wire highlights, longer particle streaks, filled ribbon surfaces, and orbit rings give the forms different treatments. Three-dimensional depth comes from perspective projection and layered lines on a p5 Canvas 2D surface.

## Reflection

Particle Universe spreads a beat through space, while Sound Bloom repeats it around a center. That difference matters more to the idea than making every scene respond at the same intensity. The translation is interpretive. A useful critique is to replay the same sound through multiple forms and ask which details each one makes easier to hear.

## Verification

The three automated audio-analysis tests and the production build passed. Edge testing covered all five scenes, three synthesized soundscapes, local WAV decoding and seeking, microphone denial and stop with a simulated input, PNG download, keyboard shortcuts, fullscreen, exhibition cycling, and mobile resizing. Geometric Chaos rendered at approximately 60 FPS in a short desktop run. A physical microphone, MP3 and M4A decoding, and browsers outside Edge were outside this test run.

## Studio and the lasting image

Sound Painting extends the installation from live interpretation to composing a lasting image. Its brushes follow a curved field, and their paths persist on a transparent raster layer. Broad filaments carry bass while higher frequencies add finer marks. A detected onset can turn the brushes and throw off short branches. Pointing guides the brushes, and placing a new origin shifts the center of the flow. The underlying 3:2 image stays the same size as the stage moves around it.

The first Pulse test produced a bright open spiral within several seconds. Moving the origin and dragging added a second group of strokes without removing the spiral. I kept independent brush seeds, controlled opacity, and a limited number of active filaments to let those layers remain legible. I checked compositional persistence by comparing frozen exports before and after resizing, then clearing and undoing and comparing the restored PNG.

Fractal Dimension uses folded radial contours at successively smaller scales. Layered variations in phase, edge frequency, and radius make the drawing read as a pattern with depth. Its symmetry control is separate from the paint multiplier so changing the fractal does not change how the next brushstroke is laid down. The optional sculpture mode projects deforming 3D coordinates into the existing 2D renderer. Neural exposes threads and nodes, Crystal uses specular triangular facets, and Fluid uses a denser lit surface. Particle Universe layers a damped pointer force and a traveling shockwave over the existing audio-driven orbit.

The Studio layout gives the artwork a dedicated center stage. Testing on a desktop viewport exposed an overlap between the Audio panel and the left rail when transport controls were expanded, so the rail now ends above the transport. On narrower viewports the controls collapse into a group of drawers. A browser test also exposed a prefix-parsing error that loaded default settings from built-in preset choices, which was corrected and retested.

Scene changes now blend against a temporary copy of the outgoing frame. That keeps one renderer and one audio engine running even when a heavy scene is selected. The paint layer holds four snapshots for recent undo. Independent band normalization lifts quiet sustained audio, and the spectral centroid fades when the signal ends.

## Soundscapes 2.0 verification

The seven automated checks and Vite production build passed. Edge testing of the production build covered the landing screen, the three demos, all seven scenes, the three sculpture styles, particle gestures, presets across reload, painting persistence and undo, PNG transparency and framing, and WebM with and without an audio track. Upload tests used generated percussion, quiet tone, and silent WAV files. Browser tests covered both microphone permission denial and a simulated live microphone. The exhibition checks covered fullscreen, a timed two-scene subset, all seven scenes with a shortened test interval, and return to Studio. The mobile layout was tested at 390 and 320 pixels. The main browser run reported zero console errors.

A short Fractal Dimension sample measured about 60 draws per second in Edge at a mobile-sized viewport on the development computer. After warmup, 70 repeated scene changes retained one canvas and continuous audio. The settled JavaScript heap grew by about 281 KiB during that check. Physical microphones, spoken audio, other browser engines, and longer native-memory profiling remain unverified.

## Soundscapes 3.0

The three new scenes give the visitor different ways to inhabit the same audio. Infinite Sound Tunnel projects a moving sequence of polygonal rings and uses a traveling deformation for beats. Sound Landscape uses a receding terrain grid, with lower frequencies shaping the banks and higher frequencies roughening the slopes. In Liquid Sound, the initial preview read as small separate marks. I lengthened the current strokes and added a low-resolution pigment layer with continuously blended folds to make the scene read as a moving liquid surface.

Visual Echoes hold a bounded list of transients and treble marks. The performance editor scripts scene order, duration, camera path, and optional crescendos through separate saved sequences. The gallery stores raster snapshots in IndexedDB with the scene, preset label and scene settings alongside each image. The Composer schedules four synthesized tracks against the existing Web Audio clock. Its visual mapping uses those scheduled times for scale, percussion pulses, motion, and detail.

### Soundscapes 3.0 verification

The nine automated tests and production build passed. Edge browser checks covered all ten scenes, all three original demos, generated WAV uploads, Sound Painting and PNG exports, WebM recording, the previous exhibition flow, Studio presets, Composer playback through the actual analyser, gallery persistence and deletion, and a timed cinematic cue transition in fullscreen. The main production browser checks reported no application console errors.

A one-minute stress run changed scenes 101 times and retained one artwork canvas and continuous audio. The settled JavaScript heap sampled lower than the initial post-warmup sample. Native GPU memory and longer installations were outside this measurement.

## Soundscapes 3.1 composition and engineering

The transition study used a captured outgoing frame at a bounded resolution, combined with live incoming geometry. Particle Dissolve moves fragments of that frame. Frequency Wave reveals the new scene behind a widening circular front. Geometric Morph interpolates a shared set of silhouettes. Light Portal reveals the incoming view through an opening polygon. The design keeps the audio graph running during scene changes.

The score uses chapter tempos of 72, 116, 100, 90, and 66 BPM. An oscillator-based pad begins the performance, followed by a more articulated bass and percussion section, a brighter melody, and a thin closing chord. Cue accents are scheduled at the same timestamps that drive the chapter changes. The last chapter reduces the musical envelope before the title fully appears. The performance has a separate painting layer, without undo snapshots, so the viewer's earlier work is available again on exit.

The visual pass separated dense geometry from lighting accents. The Organism received gently moving surface highlights; Particle Universe has a denser center with wider outer arcs. Frequency Flow shares ribbon gradients across strands, Geometric Chaos has tighter orbit families, and Bloom's faster details are tapered toward the petal edges. I blended the painting pigments gradually, faded deeper fractal layers, softened the distant tunnel rings, introduced a smaller turbulence layer in Liquid Sound, and slowed the Landscape flyover.

The bundle inspection found that the largest JavaScript chunk included p5 even though every scene already drew directly through Canvas 2D. Replacing the canvas and animation wrapper with one native loop reduced the main bundle from 1,119 kB to about 83 kB uncompressed. The normal and guided painting canvases and Liquid Sound buffers allocate only when first needed. Diagnostics show independent low, mid, and high response, raw RMS, normalized centroid, and beat. A treble-sensitive onset path preserves small crisp events without amplifying bass.

### Soundscapes 3.1 browser verification

Edge played both guided edits through all five chapters and the end card. The four-minute run completed in 240 wall seconds. The 90-second run included an intentional pause and took 91 wall seconds. Guided capture produced a PNG, and a separate exit test recovered the previously paused painting byte for byte. Edge also exercised the existing Cinematic Performance editor and Exhibition mode, Studio presets, Composer, Artwork Gallery, uploads, PNG export, WebM recording, and simulated microphone permission flows.

All ten scenes and four transition styles were captured and inspected. The desktop and 320-pixel layouts were checked, including touch controls and a high-density canvas. A 120-switch burst intentionally overlapped three-second transitions and recovered to one illuminated canvas with continuous audio. The production build and 12 automated tests passed after a clean installation.

Generated WAV signals at 100 Hz, 1350 Hz, and 6500 Hz dominated the intended analyser bands. Playback checks covered MP3, AAC in M4A, a 181-second WAV, seeking, pause/resume, looping, volume, and malformed-file rejection. Physical microphones, live speech, and native GPU memory remained unverified. Use the hardware checklist in the presentation notes to repeat those checks.

The short guided score also registered a nonzero analyser waveform in every chapter. Its final measured second contained 60 frames of digital silence.

A separate Edge soak ran for 1,200 seconds and made 530 manual scene switches, interspersed with regular fullscreen Exhibition and Studio use. Samples after startup reported about 60 canvas draws per second, one artwork canvas, and one AudioContext. Settled JavaScript heap ranged from about 4.5 to 8.1 MiB and listener counts fluctuated between 272 and 276. The test sampled JavaScript and DOM statistics. It did not measure native GPU memory.

### Final audio-first revision

I removed the earlier webcam and hand-tracking experiment from the final design, including MediaPipe and its bundled model. Sound drives the visuals through the existing audio-analysis engine. Pointer and keyboard controls stay available for shaping the art and navigating the exhibition. Only the explicit microphone action requests access to an input device.

The final Edge checks covered all ten scenes, the four transition styles, mobile Studio, presets, Composer, Gallery, PNG and WebM export, and both timed Guided Exhibition cuts. Instrumented runs observed no device request in these flows. Selecting Mic requested audio only. A simulated microphone produced analyser activity, its track ended on Stop, and the denial flow returned to demo playback. Generated WAV, MP3, and AAC/M4A files played successfully. A physical microphone was outside this verification.

### Dynamic color study

The new color engine maps normalized bass, mids, treble, spectral centroid, and overall level to four palette roles. Scene-specific hue offsets let one role act as a particle family in Particle Universe, a ribbon in Frequency Flow, or a layer of terrain in Sound Landscape. I varied the tint across individual solid forms and Bloom petals, and blended the terrain palette with depth. The values reach the existing drawing code, so lighting and shape details respond before the canvas is drawn.

The engine smooths frequency changes, caps beat accents and limits how far the RGB channels move per frame. Guided Exhibition anchors that movement to five chapter palettes. Sound Painting renders each stroke into a persistent bitmap at the time it is drawn, so the palette in later music can add contrast to existing marks.

Edge tests played 90 Hz, 1400 Hz, and 6200 Hz WAV tones. The captured key-light colors were red, blue, and cyan respectively. I captured all ten scenes and checked the five color modes and preset restoration. A paused transparent painting exported byte-for-byte identically after a palette change. Resuming added new color, and a decoded WebM frame retained the selected Ember palette. The 90-second Guided Exhibition showed all five chapter grades. A 120-second scene-switching run completed 66 manual switches, with one canvas and one AudioContext at each sample.

## Soundscapes 3.2 visual redesign

In critique, Soundscapes sat on cyan and violet for long periods, especially when no music was playing. Changing the palette also required opening Settings. For 3.2 I rewrote the color engine around time instead of audio. Auto now travels through eight curated palettes. Each holds for about 15 seconds and blends into the next over about 9 seconds in OKLCH, so midpoints stay saturated rather than gray. The four color roles are staggered slightly in time, so the highlight changes after the key light. Music remains an influence. Bass warms the hues, treble lifts highlights, loudness raises contrast, and beats add a short accent. When no audio is playing, the colors still change.

The palette selector now sits on the main stage as a row of eight swatches beside a small low, mid, and high meter. Auto is the default. Fixed palettes vary only within their own colors. The interface reads the same live colors as the canvas: the WAVE wordmark, primary button, active scene, and meters all follow the palette.

I replaced the layered stylesheet with one token-based design system. It uses Syne for display type, since the face was designed for a synesthesia arts center, and Instrument Sans for the interface. The stage controls are now translucent panels at the edges. A scene tray at the bottom center expands the active scene's name, and tooltips explain the icon buttons. On the landing page, the Organism has a slow orbital halo and a museum-style wall label naming the live palette. Each scene uses the shared colors differently. Particle arms exchange colors, Flow ribbons and Bloom petals move through gradients, tunnel rings follow a continuous moving gradient, Liquid adds highlights to its sheen, and Landscape has a sky and a horizon light. Two moving pools of atmospheric light sit behind every scene.

### Soundscapes 3.2 verification

Thirteen color-engine tests cover silent evolution, contrast floors, frame-to-frame smoothness under repeated beats, fixed-palette stability, palette switching, Monochrome and Spectrum, audio warmth, reduced flashing, the legacy modes, and the guided chapter palettes. In Edge, Auto moved from violet (154 102 235) to orange (245 144 92) in 26 seconds with no audio. Solar Flare held within a few RGB steps over 8 seconds. The demo kept playing when I changed palettes. All ten scenes rendered, the controls faded when idle, and the browser reported no errors. At 390 px wide the masthead, scene title, scene tray, color panel, and audio panel did not overlap, and the page did not scroll sideways.

## Soundscapes 3.3 void design system and Constellation

For 3.3 I adopted a dark-void style reference: a pure black canvas, one typeface whose scale carries the hierarchy, a single violet action and amber labels. Inter replaces Syne and Instrument Sans. It stands in for the reference's commercial typeface and is weight 400 for headlines and weight 200 for reading. Borders and drop shadows are gone. Stage controls keep only a translucent black backing because they sit over moving artwork. [DESIGN.md](../DESIGN.md) records the tokens and these deliberate departures.

The reference's signature image, a particle constellation of tiny outlined triangles, became a new eleventh scene and the landing sculpture. Its 4,200 triangles sit on an organic, brain-like surface with folds, a midline groove and a flatter base. They are divided into 16 shards. Each onset adds energy that springs the shards outward. Every shard tumbles as a rigid piece around its own axis, and its triangles scatter slightly. The energy then decays, so the form reassembles in a few seconds. Early tuning kept the form permanently exploded under a steady beat. I limited breaks to onsets, shortened the decay and kept a click's full shatter separate from the music's smaller cracks. The triangles are batched into eight color tones from the live palette, with near and far layers, so each frame needs only 16 stroke calls.

### Soundscapes 3.3 verification

Four new tests cover silence, the break and reassembly after an onset, a full click shatter, steady beats staying below a full break, and the softer response with reduced motion. All 30 tests pass. In Edge at 1080p with High quality, the Constellation's 95th-percentile frame time was 8.3 ms. A one-minute stability run completed 33 scene switches. I checked the landing page, the live scene, a click shatter and the reassembly, Settings, and the phone layout, which did not scroll sideways. The browser reported no errors.

## Soundscapes 3.4 Sound Library

Soundscapes previously relied on three short demo loops. Version 3.4 replaces them with a Sound Library of ten original compositions, each synthesized live with the Web Audio API and lasting three to four minutes. Each track is a function that schedules notes for a window of track time. Because every pattern is seeded by its step index, pausing, seeking and resuming reproduce the same music. A lookahead scheduler on AudioContext time feeds each track through its own reverb and echo sends, a limiter and a fader. That fader lets a new track fade in while the old one fades out. When the fade ends, the old track's voices are stopped and its nodes are disconnected.

I gave each piece its own instrumentation, tempo and form rather than varying one pattern. Cosmic Drift is a beatless drone with slow chords. Neon Pulse is a dance arrangement with a breakdown and drop. Fractal Mind layers arpeggios of seven, five and three notes against each other and modulates up a minor third in its middle section. Digital Chaos places its hits by seeded probability and drops out unpredictably. Solar Storm alternates calm sections with risers and accelerating toms that lead to impacts. Echo Chamber relies on a delay with high feedback. Infinite Motion climbs through three keys. Spectrum passes through five movements in four minutes.

The old Demo source became the Library source. Suggested scenes and palettes appear as optional buttons, so a track never overrides the visitor's palette or scene.

### Soundscapes 3.4 verification

Seven new unit tests use a stand-in AudioContext to check the schedule. They cover full-length coverage with no silent gap over twelve seconds, a distinct rhythmic and pitch profile for each pair of tracks, identical events after a resume, and the release of every node when a player is disposed. All 37 tests pass. In Edge, I rendered every track offline at two positions and measured the samples:

| Track | Peak | RMS | Onsets/s | Low-frequency share |
| --- | --- | --- | --- | --- |
| Cosmic Drift | 0.36 | −23 dB | 0–0.4 | 76–84% |
| Neon Pulse | 0.63 | −19 dB | 5–7 | 41% |
| Ocean Dreams | 0.28 | −23 to −26 dB | 0.7–0.8 | 47–49% |
| Fractal Mind | 0.23 | −23 dB | 2.8–3.2 | 45–54% |
| Digital Chaos | 0.82 | −22 dB | 1.8–2.9 | 34–35% |
| Ethereal Bloom | 0.36 | −24 dB | 1.7–2.0 | 10% |
| Solar Storm | 0.61 | −19 to −25 dB | 2.4–4.4 | 48–69% |
| Echo Chamber | 0.46 | −26 to −27 dB | 1.8–2.4 | 55–60% |
| Infinite Motion | 0.59 | −23 to −24 dB | 8–8.6 | 36–37% |
| Spectrum | 0.65 | −20 to −22 dB | 0.1–4.1 | 44–60% |

The Digital Chaos and Ethereal Bloom rows were remeasured after I lowered and raised their levels, respectively. No track clipped. In the live interface, all ten tracks drove the analyser. During each crossfade exactly two players existed, and one existed afterward. The page used one AudioContext throughout. Next, previous, pause and resume at the same position, shuffle, repeat, seeking and advancing to the next track all worked. The suggested scene and palette changed only when I clicked them. All eleven scenes ran with library audio. A paused Sound Painting kept its ink across a track change: 2 of 2,560 sampled pixels changed. Switching to the microphone stopped the library and left no player running. An uploaded WAV played, and returning to the library worked. On a 390 px phone the library opens as a bottom sheet and the page does not scroll sideways.

## Soundscapes 3.5 audio reactivity

Uploaded songs barely changed the artwork, and they all looked alike. Before changing anything, I generated eight test MP3s with contrasting characteristics: bass pulses, sustained mid tones, treble bursts, an electronic beat, a quiet ambient pad, a slow crescendo, a rock pattern and recorded synthesized speech. I then measured what the scenes actually received from each one.

The signal path was correct. An uploaded file feeds the shared analyser before the volume control, the microphone uses its own analyser, and nothing substitutes synthesized data. The causes were in the analysis and the mapping:

1. **Automatic gain normalization flattened everything.** Each band was divided by a baseline that caught up with the input in about 0.4 seconds, so sustained sound settled near 0.6 whether it was loud or quiet. The quiet ambient pad, about 30 dB down, read 0.45 in the bass against 0.67 for loud tracks. The crescendo's bass hardly moved (0.59 ± 0.03).
2. **The byte spectrum clipped.** Values above −12 dB were pinned at the top of the 0–255 range, so variation in loud mastered music was lost.
3. **Idle motion dominated.** The scenes moved at a fixed speed whatever the music, and silence already produced half the motion of quiet music.
4. **One detector served every range.** Treble bursts at 8 per second registered as 4.

My first reading of the measurements also suggested that beats were being missed. That turned out to be a flaw in my own measurement script, which sampled every 50 ms and missed one-frame onset flags. With per-frame counting, the old detector did catch kicks at the right rate, so I left kick timing as it was and focused on the problems listed above.

The new engine (`src/features.js`) reads the analyser's full-range dB spectrum. It measures band energy on a fixed, calibrated scale and keeps only a gentle long-term loudness compensation, which applies to bands that have sound. It detects onsets in each band with spectral flux, an adaptive threshold and cooldowns, and leaves onset frames out of the noise statistics. It produces fast and slow envelopes, rhythmic activity, loudness dynamics, presence and a transition signal. In the renderer, a Reactivity preset scales the effects. Once music is present, the animation speed follows the music's loudness and rhythmic density. Each scene maps the bands to its own geometry: bass to scale, mids to shape and motion, treble to fine detail, and kicks and snares to shockwaves, fragmentation and ripples.

### Soundscapes 3.5 verification

Measured on The Organism with each test file (mean ± standard deviation; motion is the average pixel change between frames):

| Source | Bass before → after | Mid before → after | Onsets/s before → after | Motion before → after |
| --- | --- | --- | --- | --- |
| Silence | 0 → 0 | 0 → 0 | 0 → 0 | 6.2 → 5.6 |
| Quiet ambient | 0.45 → 0.21 | 0.39 → 0.31 | 0 → 0 | 11.0 → 6.1 |
| Bass pulses | 0.67 ± 0.12 → 0.73 ± 0.17 | 0.22 → 0.05 | 2 → 4.1 | 22.3 → 23.4 |
| Mid tones | 0.02 → 0 | 0.56 → 0.83 | 0 → 0.2 | 9.2 → 8.9 |
| Treble bursts | 0.02 → 0 | 0.54 → 0.19 | 4 → 8.1 | 20.9 → 29.4 |
| Electronic | 0.67 → 0.82 | 0.49 → 0.20 | 2.7 → 6.4 | 32.2 → 36.3 |
| Crescendo | 0.59 ± 0.03 → 0.45 ± 0.10 | 0.63 ± 0.03 → 0.71 ± 0.12 | 0 → 1 | 13.5 → 22.3 |
| Rock | 0.68 → 0.76 | 0.63 → 0.68 | 2 → 3.2 | 25.0 → 41.6 |
| Speech | 0.52 ± 0.30 → 0.33 ± 0.22 | 0.52 ± 0.30 → 0.45 ± 0.31 | 1.9 → 3.8 | 20.9 → 25.5 |

Each band now responds mainly to its own part of the spectrum, quiet music stays calm, and the motion range between quiet and loud music grew from about 3× to about 7×. Across all eleven scenes, loud electronic music now produces 2 to 15 times the motion of silence. The Reactivity presets scale The Organism's motion from 24 (Subtle) to 42 (Dynamic) to 66 (Extreme).

New tests cover the feature engine and the scene mappings, 44 tests in total. The engine tests check that loud and quiet music stay apart, that kicks are detected at their real rate and decay between hits, that treble drives hats rather than kicks, that rhythm raises activity, and that transitions and sensitivity behave as expected. The scene-mapping tests render the scenes into a recording canvas. They show that bass changes the scale of every major form, that bass, mids and treble each reshape every scene, that bass and treble produce different shapes, and that hits trigger visible events. The full browser review passed on the production build, as did Guided Exhibition, Studio, upload, the microphone and a one-minute stability run. At 1080p on High quality with Extreme reactivity, the 95th-percentile frame time was 4.3 ms.

Echo Chamber exposed a mix problem: it was so quiet that it barely moved the artwork once loudness was measured honestly. I raised its level and its plucks rather than lifting quiet sound for every track.

## Soundscapes 3.6 effects and calmer listening

After 3.5, the artwork reacted mainly through shape and felt too twitchy. To find out why, I added four test signals that should not set anything off: faint taps over room tone, quiet speech, a soft hum, and a 30-second build. I then measured hits and their strength for every test file.

Faint input was not the problem: room tone, quiet speech and the hum already produced no hits. The twitchiness had four other causes:

1. **Every hit was full strength.** Any onset produced an impulse of at least 0.55, so speech syllables hit as hard as drums. The maximum impulse was 1.0 for nearly every source.
2. **Kicks were counted twice.** A kick's attack also crossed the mid threshold, so bass pulses at 2 per second registered 4.1 hits per second.
3. **There was no idea of a major moment.** Any hit could fire a shockwave, a shatter or a burst.
4. **Shape values were very fast** (attack 30 per second), and scenes followed them directly.

The engine now grades each hit by how far it clears its threshold and how loud its band is. Only strong hits in music with real energy count as major, and each band has its own minimum spacing between major hits. A kick masks the snare detector on the same frame. Band values move at a medium speed (attack 14, release 4.5 per second), and slow envelopes drive the glow and atmosphere. A soft-knee noise floor is applied before the gentle loudness compensation, so nothing below the floor can be lifted back into view. An energy state with hysteresis and dwell times follows the music. Because the reference is held for three seconds after sound appears, music starting from silence does not read as a build. Sensitivity now moves the noise floor and the hit gates, 8 dB per doubling. Effects Intensity, a new Studio slider multiplied by the Reactivity preset, scales how large an accepted reaction looks.

A new effects layer (`src/effects.js`) gives each scene its own profile. The profile combines particle rings, bursts and sparks from a pool bounded at 360 particles, mid-driven swirl, drifting motes that thicken during builds, soft bass color waves, rising haze, trails whose length follows the tempo, short afterimages after major hits, and an eased audio camera. The color engine now shapes color within the palette: a warm wave on major bass hits, mid-driven blending of the key color, treble shimmer, and energy-driven saturation. The atmospheric light pools brighten with slow energy and turn with the mids. The old beat jitter, which shook the 3D scenes on every beat, is gone.

### Soundscapes 3.6 verification

Hits per second (all hits, then major hits) and the energy state the music held most of the time, measured on the same files:

| Source | Hits/s before | Hits/s after | Major/s after | Max impulse before → after | Main energy state |
| --- | --- | --- | --- | --- | --- |
| Silence, faint taps, quiet speech | 0 | 0 | 0 | 0 → 0 | Quiet |
| Soft hum | 0 | 0 | 0 | 0 → 0 | Quiet |
| Quiet ambient | 0 | 0 | 0 | 0 → 0 | Calm |
| Speech | 3.6 | 1.9 | 0.4 | 1.0 → 0.77 | Calm |
| Bass pulses (2 per second) | 4.1 | 2.0 | 2.0 | 0.89 → 0.82 | Energetic |
| Treble bursts (8 per second) | 9 | 8 | 2 | 1.0 → 1.0 | Calm |
| Electronic | 6.5 | 5.8 | 3.0 | 1.0 → 0.97 | Peak |
| Rock | 3.8 | 2.9 | 1.6 | 1.0 → 0.91 | Energetic, Peak |
| Crescendo | 1.5 | 0.5 | 0.1 | 0.88 → 0.59 | Quiet → Calm → Building → Energetic |
| Build | 3.1 | 3.1 | 1.4 | 0.98 → 0.96 | All five states in order |

Across the eleven scenes, loud electronic music still produces 2.4 to 19 times the motion of silence, and the Reactivity presets scale Frequency Flow from 42 (Subtle) to 79 (Dynamic) to 117 (Extreme). Effects Intensity and Sensitivity are independent. At Effects Intensity 0.5, 1 and 2, electronic music held about 5.5 hits per second while motion went from 21 to 40 to 71. Raising Sensitivity to 2.6 made a soft hum five times more visible without creating any hits. 54 automated tests pass, ten of them new:

- the effects layer: a distinct profile per scene, silence producing no bursts, minor hits never bursting, the bounded pool, Effects Intensity scaling, tempo-dependent trails, and a smooth camera that can be switched off;
- the color engine: a warm wave on bass hits, fixed palettes keeping their own colors, and energy raising saturation.

The full browser review passed on the production build. Guided Exhibition, Studio, upload, microphone, PNG export, WebM recording and a one-minute stability run also worked. With Extreme reactivity at 1080p on High quality, the 95th-percentile frame time was 4.3 ms in every scene I measured.

## Soundscapes 3.7 living scenes

The 3.6 listening was right, but each scene was still one object. For 3.7 I left the audio analysis untouched. Instead, each scene gained connected secondary, particle, atmosphere and event layers. The five projected scenes get theirs from `src/layers.js`. The six that draw their own geometry (the tunnel, liquid, landscape, fractal, constellation and painting) carry their layers in their own modules, so each layer can follow the scene's real geometry. Examples include particles riding the actual ribbons, struts joining the actual tunnel rings, a river following the actual valley, signals running between the actual shards, and vortices that stir the actual liquid.

Layers read the signals that already existed: fast hits for sparks, medium values for shape, slow values for atmosphere. The amount of each layer follows Visual complexity multiplied by the music's energy, so silence keeps a calm base, builds add detail and quiet passages thin out. A climax is detected from the existing energy states, as a jump into Peak or into Energetic straight from a build, with a 12-second cooldown. It sets off one larger coordinated event. Layer colors are mixed from the current palette's roles, so fixed palettes stay coherent.

My first pass drew the layers too faintly to read against the main forms, and Immersive looked almost the same as Balanced. I added one layer gain that scales opacity with complexity and energy. I also enlarged the Organism's inner lattice and strengthened the tunnel and Constellation layers. The Liquid pressure wave first appeared as a hard white ellipse, so I softened it into a broad, faint swell.

### Soundscapes 3.7 verification

The engine is unchanged, and so is its sensitivity. Silence, faint taps and quiet speech still produced no major hits, and their layer amount stayed at the calm base of 0.3. The build test track raised the amount from 0.31 to 1.14 as it passed through all five energy states, and it set off exactly one climax. A paused Sound Painting changed in only 4 of 2,560 sampled pixels when I switched it to Immersive.

Main-thread script time per browser animation frame, measured from DevTools metrics at 1080p on High quality with looping electronic music (Soundscapes draws at about 60 frames per second, so the work per drawn frame is roughly 3–4 times these figures):

| Scene | 3.6 | 3.7 Balanced | 3.7 Immersive |
| --- | --- | --- | --- |
| The Organism | 3.12 ms | 2.59 ms | 2.58 ms |
| Particle Universe | 0.32 ms | 0.40 ms | 0.38 ms |
| Frequency Flow | 0.54 ms | 0.51 ms | 0.60 ms |
| Geometric Chaos | 0.48 ms | 0.51 ms | 0.48 ms |
| Sound Bloom | 1.83 ms | 2.94 ms | 2.75 ms |
| Sound Painting | 0.21 ms | 0.20 ms | 0.21 ms |
| Fractal Dimension | 0.44 ms | 0.46 ms | 0.49 ms |
| Infinite Sound Tunnel | 0.30 ms | 0.32 ms | 0.33 ms |
| Liquid Sound | 0.58 ms | 0.68 ms | 0.69 ms |
| Sound Landscape | 0.27 ms | 0.30 ms | 0.31 ms |
| Constellation | 1.98 ms | 1.94 ms | 1.79 ms |

The layers cost very little everywhere except Sound Bloom, which adds about 3 ms per drawn frame and stays well within 60 fps. Five new tests check four things:

- the complexity ordering;
- that every projected scene draws more detail at higher complexity;
- that major hits add event geometry;
- that the tunnel, landscape and fractal draw their own layers, and that layer colors come from the palette.

All 59 tests pass. On the production build the full browser review passed, as did Guided Exhibition, Studio, upload, the microphone, PNG export, WebM recording, 44 rapid scene switches on Immersive and a one-minute stability run, with no errors.

## Soundscapes 3.8 fusion, Sound DNA and Surprise Me

3.8 adds three ways to explore the existing work without changing how it listens. The audio engine, Sensitivity and Reactivity are untouched.

### Scene Fusion

The first question was how to draw two scenes without doubling the cost or adding a second audio graph. I kept the single render loop and the single AudioContext. The secondary scene draws into one offscreen buffer, plus a quarter-size buffer for bloom, and is then composited with the primary in one of five styles. Both buffers are released when fusion ends.

Placing one full-screen scene on top of another looked like a double exposure, so I gave every scene a role. "Objects" (The Organism, Geometric Chaos, Sound Bloom, Fractal Dimension, Constellation) are sculptures. "Fields" (Particle Universe, Frequency Flow) fill space. "Worlds" (the tunnel, liquid and landscape) are places. Sound Painting is a canvas. The role decides the placement. An object inside a world travels down the tunnel or hangs in the landscape's sky at 20% of the height, two objects surround one another at 1.3 to 1.45 times the scale, and a field wraps around an object. The six presets were chosen from pairings where those relationships read clearly.

Two scenes reacting to the same bass hit look busy rather than connected. Split Frequencies sends the bass and mids to one scene and the treble to the other. It keeps loudness, the energy state and major beat events shared, so the pair still rises and resolves together. The secondary scene draws with its palette's first two roles exchanged, so the two remain distinguishable within one palette. Only the primary receives pointer input and the painting guide, and the secondary draws at 0.8 of the detail level. Sound Painting's ink is never cleared by fusing, swapping or leaving the scene.

### Sound DNA

Sound DNA needed whole-track measurements, not the live analyser's view of the current moment. Library tracks are rendered offline at 22,050 Hz with the same synthesis code that plays them. The render is paused every few seconds to schedule the next notes, which is also where the progress bar gets real values. Each frame is then measured with a radix-2 FFT and summarized into 160 to 240 time segments, onsets, and an overall profile. Tempo comes from autocorrelation between 60 and 180 BPM, and a separate regularity value says whether a steady pulse exists at all. When it does not, the panel reports "No steady pulse" rather than a made-up BPM.

My first onset threshold was too strict: a test of bass pulses at 2 per second detected only 1.5. I lowered the threshold from 1.6 to 1.2 standard deviations above the local mean, which found 1.58 per second without picking up the quiet test tracks' noise. The drawing is seeded from a hash of the measurements, so the same audio and settings always give the same image. The browser test generated the same library track twice and compared the canvases pixel for pixel. Only the image and the numbers are saved. The audio is never stored, and the microphone records only after an explicit click, for at most 60 seconds.

### Surprise Me

Pure randomness kept producing repeats and awkward pairings. Choices are weighted instead. Anything used in the last five surprises drops to 15% weight, and the music's energy shifts the odds for scenes, palettes and looks. Quick uses the live signal; Full uses the chosen track's character. Quick Surprise never touches audio. Full and Experimental ask before replacing an upload, the microphone or a Composer pattern. Undo restores the scene, fusion, palette, look and audio, including the position in a library track or an uploaded file. Surprise Me refuses to run during the Guided Exhibition or an Exhibition, and it will not change tracks while a recording runs.

### What the browser tests found

- Cancelling Sound DNA while a library track was still rendering left the panel stuck. My pause handler returned without resuming the offline render. It now always resumes (in silence after a cancel), and the cancel rejects immediately.
- At widths up to 1240 px the Sound Library label spilled over the new Fusion button. This was an older specificity bug that the new button exposed.
- On phones the extra Surprise control pushed Settings off the header. Below 460 px the header now shows only the Soundscapes mark beside the controls.
- The Surprise card covered long fusion titles at the top center. It now sits at the top right, beside any open panel, or at the bottom on phones.
- Compare first opened with the same track on both sides. It now picks a different track for the right side when one exists.

### Soundscapes 3.8 verification

All 68 automated tests pass. Nine are new and cover fusion roles and presets, frequency splitting, placement, Surprise variety, recency and safety rules, the FFT, analysis differences between tracks, determinism across DNA styles, and cancel and progress. In the browser:

- all six fusion presets and all five styles ran;
- swapping scenes, saving a custom fusion and exiting all worked, and Studio presets were untouched;
- six Quick Surprises kept the library track playing and gave six different scenes;
- Undo, Full, Experimental and Favorites worked;
- the upload confirmation appeared, and both "Keep my audio" and Quick Surprise kept the file;
- Sound DNA ran for a library track, an upload and a microphone recording, with save, export, compare and the comparison export;
- one AudioContext existed throughout, and saved gallery records hold no audio.

The 19-check full review, the Studio and gallery suite, the four-minute Guided Exhibition, and the sensitivity and painting checks all passed with no errors. A library track takes about 8 seconds from Generate to finished artwork.

Main-thread time per browser animation frame at 1080p, High quality, looping electronic music. As in 3.7, the drawn frame costs roughly four times these figures:

| Preset | Single scene | Fusion, Balanced | Fusion, Immersive |
| --- | --- | --- | --- |
| Cosmic Core | 1.71 ms | 1.85 ms | 1.81 ms |
| Infinite Geometry | 0.55 ms | 0.74 ms | 0.73 ms |
| Living Frequencies | 1.70 ms | 2.12 ms | 2.09 ms |
| Digital Horizon | 0.54 ms | 0.76 ms | 0.71 ms |
| Liquid Energy | 0.75 ms | 0.88 ms | 0.88 ms |
| Celestial Garden | 0.51 ms | 1.56 ms | 1.54 ms |

Fusion adds 0.1 to 1.1 ms per animation frame. Celestial Garden costs most because Sound Bloom becomes the secondary. These figures cover only the main thread. GPU compositing of the offscreen buffer is not included, and the machine is a fast desktop, so older laptops and phones will have less headroom. Minimal complexity or Low quality are the first things to try there.

## Soundscapes 3.9 Choose Music

3.9 adds a music selector with three sources: five featured recordings, the ten Originals, and the visitor's own upload. The analysis and its sensitivity are unchanged; the new sources feed the same analyser.

The featured songs are commercial releases, and their redistribution rights are not confirmed. That decided the architecture. The files live in a git-ignored `featured-audio/` folder that only the development server serves. A production build copies them only when `FEATURED_AUDIO=include` is set, and the packaging script refuses to build a ZIP that contains any audio file. A copy without the files still works. The Featured tab reads only each file's metadata to find out which songs are present, marks the missing ones "Not attached", and lets the visitor attach their own copies, which are matched by file name and kept in that tab.

Decoding a three-minute song takes roughly 60 MB of memory, so the recordings are streamed instead. Two reusable media elements are connected once to the shared analyser through the single AudioContext; the second exists only for a 1.2-second crossfade between songs, after which the old element is released. Uploads are still decoded, because Undo Surprise and Sound DNA need the samples. The upload now stays available for the session even while other music plays.

The selector reuses the Sound Library panel: one Now Playing card and one transport for every tab. The bottom-left Audio panel became a Now Playing bar with a thumbnail, artist, and skip buttons; on phones it collapses to a bar with its own play button. Thumbnails are original abstract graphics; no album artwork is fetched. Surprise Me treats a featured song like an upload, asking before Full Surprise replaces it.

### Verification

With the five recordings attached locally, each song loaded, showed its real duration and played through the shared analyser. Starting 45 seconds into each song, six seconds of analysis gave clearly different profiles, all from the same unchanged analysis:

| Song | Bass | Mids | Treble | Energy |
| --- | --- | --- | --- | --- |
| Blame It On You | 0.64 | 0.71 | 0.74 | 0.66 |
| Last Night | 0.57 | 0.75 | 0.73 | 0.76 |
| That's My Kinda Night | 0.42 | 0.44 | 0.49 | 0.55 |
| Round Here | 0.50 | 0.63 | 0.74 | 0.69 |
| Up Down | 0.74 | 0.89 | 0.86 | 0.90 |

The browser tests confirmed:
- play, pause, next, previous, seek, volume, repeat and shuffle all work, and a song advances to the next one when it ends;
- only one media element plays after a switch, and one AudioContext is created in total;
- scene and palette changes do not restart the song;
- all eleven scenes move while a featured song plays;
- MP3 and WAV uploads decode and play, and the upload stays available after switching away;
- Surprise Me asks before replacing a featured song;
- Scene Fusion works with a featured song, and Sound DNA analyzes one;
- the public build contains no audio, explains the missing files, and plays them once attached.

The sensitivity checks still give no hits for silence, faint taps or quiet speech. The 19-check review, Studio, microphone and four-minute Guided suites passed, and 71 automated tests pass. M4A decoding was not tested with a real M4A file.
