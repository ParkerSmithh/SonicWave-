// Featured Songs: five commercial recordings supplied by the artist for local use.
// The audio files are not part of the repository or the public build (see featured-audio/README.md).
// Nothing here is song-specific beyond the label: the artwork reacts only to the analysed audio.
export const featuredSongs = [
  { title: 'Blame It On You', artist: 'Jason Aldean', file: 'Blame It On You - Jason Aldean.mp3', art: 'arcs', palette: 'Solar Flare' },
  { title: 'Last Night', artist: 'Morgan Wallen', file: 'Last Night - Morgan Wallen.mp3', art: 'rings', palette: 'Ocean Depths' },
  { title: "That's My Kinda Night", artist: 'Luke Bryan', file: "That's My Kinda Night - Luke Bryan.mp3", art: 'sun', palette: 'Ember' },
  { title: 'Round Here', artist: 'Florida Georgia Line', file: 'Round Here - Florida Georgia Line.mp3', art: 'waves', palette: 'Aurora' },
  { title: 'Up Down', artist: 'Morgan Wallen', file: 'Up Down - Morgan Wallen.mp3', art: 'chevrons', palette: 'Neon Dreams' }
]

export const featuredFolder = 'featured-audio/'
// Set by vite.config.js: true on the dev server, and in builds made with FEATURED_AUDIO=include.
export const featuredServed = typeof __FEATURED_SERVED__ !== 'undefined' && __FEATURED_SERVED__
export const servedUrl = song => (import.meta.env?.BASE_URL ?? './') + featuredFolder + encodeURIComponent(song.file)

// Match an attached file to a song by name, ignoring case, spacing and curly apostrophes.
const simplify = name => name.toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/\.(mp3|m4a|aac|wav)$/, '').replace(/\s+/g, ' ').trim()
export function matchSong(fileName) {
  const key = simplify(fileName)
  return featuredSongs.findIndex(song => simplify(song.file) === key)
}
