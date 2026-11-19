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
