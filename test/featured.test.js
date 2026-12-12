import test from 'node:test'
import assert from 'node:assert/strict'
import { featuredSongs, matchSong, servedUrl } from '../src/featured.js'

test('the five featured songs keep their exact titles, artists and file names', () => {
  assert.deepEqual(featuredSongs.map(song => [song.title, song.artist, song.file]), [
    ['Blame It On You', 'Jason Aldean', 'Blame It On You - Jason Aldean.mp3'],
    ['Last Night', 'Morgan Wallen', 'Last Night - Morgan Wallen.mp3'],
    ["That's My Kinda Night", 'Luke Bryan', "That's My Kinda Night - Luke Bryan.mp3"],
    ['Round Here', 'Florida Georgia Line', 'Round Here - Florida Georgia Line.mp3'],
    ['Up Down', 'Morgan Wallen', 'Up Down - Morgan Wallen.mp3']
  ])
})

test('attached files are matched by name, ignoring case, spacing and curly apostrophes', () => {
  assert.equal(matchSong('Last Night - Morgan Wallen.mp3'), 1)
  assert.equal(matchSong('that’s my kinda night - luke bryan.MP3'), 2)
  assert.equal(matchSong('Round  Here - Florida Georgia Line.mp3'), 3)
  assert.equal(matchSong('Some Other Song.mp3'), -1)
})

test('served file names are URL-encoded and live under featured-audio/', () => {
  const url = servedUrl(featuredSongs[2])
  assert.match(url, /featured-audio\/That's%20My%20Kinda%20Night%20-%20Luke%20Bryan\.mp3$/)
})
