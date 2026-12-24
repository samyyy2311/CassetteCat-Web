import { expect, test } from 'vitest'
import { parseLrc } from './lyrics'

test('reads timed lines in order, including lines sung more than once', () => {
  const lyrics = parseLrc('[ar:Someone]\n[00:12.50]First\n[00:05.00][01:00]Chorus\n[00:20.00]')
  expect(lyrics.synced).toBe(true)
  expect(lyrics.lines).toEqual([
    { time: 5, text: 'Chorus' },
    { time: 12.5, text: 'First' },
    { time: 20, text: '' },
    { time: 60, text: 'Chorus' },
  ])
})

test('keeps brackets that are part of the words', () => {
  expect(parseLrc('[00:01]I said [stay]').lines).toEqual([{ time: 1, text: 'I said [stay]' }])
})

test('keeps plain lyrics as they are, blank lines included', () => {
  expect(parseLrc('One\r\n\r\nTwo\n')).toEqual({
    synced: false,
    lines: [
      { time: 0, text: 'One' },
      { time: 0, text: '' },
      { time: 0, text: 'Two' },
    ],
  })
})
