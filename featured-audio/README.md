# Featured Songs audio

The Featured Songs tab plays five commercially released recordings:

| Title | Artist | File name |
| --- | --- | --- |
| Blame It On You | Jason Aldean | `Blame It On You - Jason Aldean.mp3` |
| Last Night | Morgan Wallen | `Last Night - Morgan Wallen.mp3` |
| That's My Kinda Night | Luke Bryan | `That's My Kinda Night - Luke Bryan.mp3` |
| Round Here | Florida Georgia Line | `Round Here - Florida Georgia Line.mp3` |
| Up Down | Morgan Wallen | `Up Down - Morgan Wallen.mp3` |

These recordings are **not** included in the repository, the public website, or the Canvas ZIP, because redistribution rights have not been confirmed.

## Use them locally

Choose one of these methods:

1. **Put the files in this folder** using the exact file names above, then run `npm run dev`. The development server plays them from here.
2. **Attach them in the browser.** Open Choose Music → Featured Songs → **Attach song files** and select the five MP3s. They are matched by file name and stay in that browser tab only. Nothing is uploaded.

## Include them in a build

Only if you have the rights to distribute the recordings, build with:

```sh
FEATURED_AUDIO=include npm run build
```

(PowerShell: `$env:FEATURED_AUDIO='include'; npm run build`.) The files in this folder are then copied to `dist/featured-audio/`. Without that setting, the build never contains them.
