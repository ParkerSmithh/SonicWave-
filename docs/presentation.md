# Installation and presentation

## Set up the room

1. Extract the Canvas ZIP. In the project folder, run `npm ci`, then `npm run dev`. Open the localhost link in Edge or Chrome. To use the bundled production files, serve the complete `dist` directory over HTTP(S) or start Vite preview with `npm run preview`.
2. Connect the projector and speakers. Test the room from the audience position with a Sound Library track at low volume. Adjust the projector black level and the app's volume. Use Low quality if detail is struggling to settle and Reduced motion if the tunnel or transitions feel too fast.
3. Close unnecessary tabs, prevent display sleep for the presentation, and leave the app in the foreground. Open **Guided Exhibition** and choose **4 minutes**. The **90-second** edit uses the same chapters for a shorter slot. Leave Fullscreen checked for the projector.
4. The bottom strip holds pause, restart, painting download, and exit controls. Export the guided painting before exiting if you want to keep it. Press Escape to return to the previous scene. Press Play if the browser paused the performance while its tab was hidden.

## Physical hardware checklist

Run in the presentation room with the exact microphone, projector, and audio output you'll use. Allow access only when the browser prompts. Use localhost or HTTPS. Record the browser version, device, permission result, observed behavior, and any failure.

### Microphone and playback

- Enable **Mic**. Speak at normal volume, speak quietly, then play a short music excerpt near the microphone. Look for live changes in **Settings → Audio diagnostics** and the scene, then stop speaking and check that energy decays.
- Stop the mic in the Audio panel. Check that the browser's device indicator clears. Start the Sound Library and upload an audio track to confirm source switching. Try denying the microphone permission and verify that the library remains usable.
- Upload representative MP3, WAV, and M4A files. Try a long track. Seek near its end, pause and resume, turn looping on, and adjust volume using a safe listening level. Confirm that an unsupported file is turned away with a message.

## Featured songs in a presentation

- The five featured recordings are not on the public site or in the ZIP. On the presentation laptop, either put the MP3s in `featured-audio/` and run `npm run dev`, or open Choose Music → Featured Songs → Attach song files before the audience arrives. Check that each row shows a duration instead of "Not attached".
- Present them from your own machine rather than a public link unless you have confirmed the right to distribute the recordings.
- Turn on Repeat in Choose Music to stay on one song, or leave it off to move through the list.

## Fusion, Sound DNA and Surprise Me in a presentation

- **Prepare Sound DNA in advance.** A library track takes about 8 seconds to render and analyze on a fast laptop, and longer uploads take longer. Generate the pieces you want to show, save them to the Gallery, and open them from there during the talk. If you prepare a comparison, export it as a PNG as a backup.
- **Use one fusion preset at a time.** Open Fusion, pick a preset and close the panel so the artwork has the whole screen. Fusion pauses during the Guided Exhibition, so present it before or after the guided piece.
- **Surprise Me is safe to hand to the audience.** Quick Surprise never changes the audio. Full and Experimental ask before replacing an upload or the microphone. Undo always returns to the previous state. Avoid Full Surprise while recording, since it will not change tracks during a recording.
- **On older laptops** fusion adds drawing work. If the motion stutters, choose Minimal complexity in the Fusion panel or Low quality in Settings.
- **Microphone in Sound DNA** records only after the Record button is pressed, for up to 60 seconds. The recording is not saved. Make sure the room is quiet before you start.

## Repeat the stability run

With the production preview running at port 4185, install Playwright in a separate test folder or use an existing installation. Run `node scripts/stability.mjs` from this project. Set `SOUNDSCAPES_PLAYWRIGHT` to the absolute Playwright module directory if installed separately. The script runs Edge for 20 minutes by default. `SOUNDSCAPES_URL` selects another local preview URL and `SOUNDSCAPES_MINUTES` can shorten a troubleshooting run. It cycles scenes, opens Studio and Exhibition, and records Canvas draw rate, settled JavaScript heap, DOM nodes, listeners, and AudioContext count.

## Speaking notes

- Before pressing Play: “Soundscapes asks what happens when sound takes up space. Follow the same low frequencies as they move from a pulse to a room-sized form.”
- Awakening and Energy: “The first shape opens slowly. When the rhythm becomes regular, the image gains distance, direction, and speed.”
- Transformation and Creation: “Listen for the change from hard edges to liquid motion. The painting holds the marks after each sound passes.”
- Resolution: Leave space for silence and the final title. Then display the exported painting and ask which sounds a viewer can still recognize in it.
- Sound DNA: “Each of these images is a whole song at once. Nothing here is random. Play the same track again and you get the same picture.”
- Fusion: “These two scenes are listening to different parts of the same music. The bass drives one and the treble drives the other.”
