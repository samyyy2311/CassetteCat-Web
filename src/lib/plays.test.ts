import { expect, test } from 'vitest'
import { exportRecord, fullPlay, months, scrobbles, summary, type Play } from './plays'

const play = (title: string, counted: boolean, artist = 'Ann'): Play => ({ at: 1_700_000_000_500, title, artist, album: '', ms: 90_000, counted })

test('scrobbles at half the song or four minutes, never a song of 30 seconds or less', () => {
  expect(scrobbles(99, 200)).toBe(false)
  expect(scrobbles(100, 200)).toBe(true)
  expect(scrobbles(240, 1000)).toBe(true)
  expect(scrobbles(30, 30)).toBe(false)
})

test('counts a full play at nine tenths, or 30 seconds when the length is unknown', () => {
  expect(fullPlay(179, 200)).toBe(false)
  expect(fullPlay(180, 200)).toBe(true)
  expect(fullPlay(30, 0)).toBe(true)
})

test('sums and exports only full plays', () => {
  const plays = [play('One', true), play('One', true), play('Two', false), play('Three', true, '')]
  expect(summary(plays)).toMatchObject({ plays: 3, minutes: 6, songs: [['One · Ann', 2], ['Three', 1]] })
  const lines = exportRecord(plays).split('\n')
  expect(lines).toHaveLength(2)
  expect(JSON.parse(lines[0])).toMatchObject({ listened_at: 1_700_000_000, track_metadata: { artist_name: 'Ann', track_name: 'One' } })
})

test('groups the record by month, newest first', () => {
  const on = (month: number, counted = true) => ({ ...play('One', counted), at: new Date(2026, month, 15).getTime() })
  expect(months([on(0), on(2), on(2), on(1, false)]).map(({ month, plays }) => [new Date(month).getMonth(), plays])).toEqual([[2, 2], [0, 1]])
})
