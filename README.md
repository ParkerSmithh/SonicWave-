# SONICWAVE

**Where Sound Takes Shape.**

Parker Smith · Digital & Hybrid Media

SonicWave is an interactive audiovisual installation. Choose a source and watch five forms turn the same signal into life, energy, movement, structure, and growth.

## Run locally

Use Node.js 22.12 or newer. From the unzipped project folder, run:

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Use headphones, then choose **Explore Demo**, **Use Microphone**, or **Upload Audio**. Microphone access requires localhost or HTTPS and starts only after you choose it. Stop it through the square button in the Audio panel or the visible microphone control when the interface is hidden. The microphone is analyzed locally and has no connection to speaker output. Uploaded files are decoded locally in memory. MP3 and WAV are widely decodable. M4A support depends on the browser and codec.

Opening either HTML file directly from Explorer uses `file://`, where browsers restrict JavaScript modules. Use the Vite commands above for the source, or serve the complete `dist/` folder over HTTP for the finished build. If GitHub Pages hosts the project, publish the contents of `dist/` as the site artifact. The repository's root HTML is Vite source.

## Present

Choose **Exhibition** to enter fullscreen and cycle through the five scenes roughly every 23 seconds. Exhibition starts the Atmosphere demo if no playable source is set. Choose a demo or loop a local track before presenting if you want a different soundtrack. Press Escape or use **Exit exhibition**.

Use **Settings** for eight palettes, rendering quality, visual intensity, trails, particles, glow, camera drift, and reduced motion. The Audio and Signal panels collapse individually. Drag the artwork to orbit, scroll to zoom, and use **Reset visuals** to restore the camera. **Capture Artwork** downloads the artwork canvas as a PNG at its current backing resolution. High quality enables up to a 2× pixel density on compatible displays.

| Key | Action |
| --- | --- |
| 1–5 | Choose scene |
| Space | Play or pause a demo or local file |
| F | Toggle fullscreen |
| H | Hide or show controls |
| R | Reset visual motion and camera |
| Escape | Leave exhibition or close Settings |

Shortcuts other than Escape are suspended when a control has focus. Click the artwork to return focus to the stage after using a control.

## Build and test

```sh
npm test
npm run build
npm run preview
```

Publish the contents of `dist/` on a static HTTP(S) host. Keep the assets directory beside its HTML file. The production bundle needs no external CDN, fonts, audio files, or paid services. Video recording is outside this build.

See [the artist statement](docs/artist-statement.md), [the project process](docs/project-process.md), and [the critique notes](docs/critique-notes.md).
