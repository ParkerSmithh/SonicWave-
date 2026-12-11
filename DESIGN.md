# Soundscapes — Design System

> A constellation floating on black velvet.

Soundscapes's interface follows a dark-void style reference: a pure black stage, one typeface whose scale carries the hierarchy, a single violet action, and amber labels. The artwork is the only source of light. The tokens live in [src/styles.css](src/styles.css).

## Principles

- **The void is the design.** Every surface is `#000000`. Controls have no borders and no drop shadows.
- **Bold capitals for the brand.** The SOUNDSCAPES title, the tagline and the wordmark are uppercase and heavy. Scene names and dialog headings stay weight 400. Body copy is weight 400, navigation and labels are uppercase weight 600.
- **One violet action per view.** `#8052ff` fills only the primary button. Elsewhere it marks something active: the playing-signal dot, the active scene glyph, switches, and progress.
- **Amber marks labels.** `#ffb829` is used for small uppercase labels, focus rings, and emphasis inside captions.
- **The constellation is the hero.** Thousands of outlined triangles in palette colors form the landing sculpture and the Constellation scene.

## Color

| Token | Value | Use |
| --- | --- | --- |
| `--void` | `#000000` | Page, canvas, dialogs |
| `--white` | `#ffffff` | Headlines, body, active text |
| `--ash` | `#9a9a9a` | Inactive navigation, ghost buttons, secondary labels |
| `--mist` | `#bdbdbd` | Supporting body copy and field labels |
| `--iris` | `#8052ff` | The single filled action; active markers |
| `--saffron` | `#ffb829` | Uppercase labels, focus ring, caption emphasis |
| `--verdant` | `#15846e` | Composer accent |

Artwork colors come from the live color engine (`--live-0` to `--live-3`). In the interface they appear only where the controls describe the art: palette swatches and the audio meter.

## Type

One family, **Inter** (self-hosted variable font, SIL OFL). It stands in for PP Neue Montreal, a commercial typeface, and uses stylistic set `ss01`.

| Role | Size | Weight | Tracking |
| --- | --- | --- | --- |
| Display (`h1`), uppercase | 52–96px | 800 | −0.02em |
| Tagline, uppercase | 22–34px | 700 | −0.01em |
| Wordmark, uppercase | 17px | 700 | 0.06em |
| Scene name | 27–42px | 400 | −0.04em |
| Body | 18px | 400 | normal |
| Navigation, labels | 12–14px uppercase | 600 | 0.025em |

## Shape and space

- Radius is **24px** for buttons, panels, fields, and tooltips. Swatches and the play button are circular.
- The page edge is `clamp(18px, 3vw, 48px)`. Panel padding is 14–22px.

## Components

- **Primary action:** a violet pill with white uppercase 14px/600 text. There is one per view, such as Explore Demo or a dialog's main action.
- **Ghost action:** no container. Ash text turns white on hover with a faint wash. This covers navigation, secondary sources, and settings actions.
- **Stage panels** (audio, scenes, color): translucent black (`rgb(0 0 0 / .62)`) with a light blur, no border, 24px radius.
- **Scene tray:** a row of glyphs. The active scene shows its name and a violet glyph.

## Deliberate departures from the reference

- **Translucent stage panels.** The reference floats content on black with no containers. Soundscapes's controls sit over moving artwork, so they use a translucent black backing to stay legible. That backing is still black, with no border or shadow.
- **White play button.** The play/pause control is a white circle, a neutral fill rather than a second saturated button.
- **Heavier type.** The reference uses weight 400 headlines and weight 200 body. Soundscapes sets its title, tagline and wordmark in bold capitals and its body at 400 for more presence.
- **Own identity.** Soundscapes keeps its own name, waveform mark, and copy. Only the visual language is adopted.
