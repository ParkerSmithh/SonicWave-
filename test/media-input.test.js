import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'

test('the microphone is the only device permission path', () => {
  const source = new URL('../src/', import.meta.url)
  const paths = fs.readdirSync(source, { recursive: true }).filter(name => name.endsWith('.js'))
  const requests = paths.flatMap(name => {
    const text = fs.readFileSync(new URL(name, source), 'utf8')
    return Array.from(text.matchAll(/\bgetUserMedia\s*\(/g), () => name)
  })
  assert.deepEqual(requests, ['audio.js'])
  const audioSource = fs.readFileSync(new URL('audio.js', source), 'utf8')
  assert.match(audioSource, /getUserMedia\s*\(\s*\{\s*audio\s*:\s*true\s*\}\s*\)/)
})
