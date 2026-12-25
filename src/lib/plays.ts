import { version } from '../../package.json'
import type { Server, Track } from './server'
import { load, store } from './storage'

// One play in the Listening Record: when it started, and how much of the song was heard.
export type Play = { at: number; title: string; artist: string; album: string; ms: number; counted: boolean }

type Listen = {
  listened_at?: number
  track_metadata: { artist_name: string; track_name: string; release_name?: string; additional_info: Record<string, string | number> }
}

// The same rules as CassetteCat Desktop: a scrobble is half the song or four minutes, a full play in the record is nine tenths.
export const scrobbles = (heard: number, duration: number) => duration > 30 && heard >= Math.min(duration / 2, 240)
export const fullPlay = (heard: number, duration: number) => heard >= (duration > 0 ? duration * 0.9 : 30)

const list = <T>(key: string): T[] => {
  const value = load<unknown>(key, [])
  return Array.isArray(value) ? value : []
}

export const record = () => list<Play>('record')

export const listenBrainz = () => load<{ token: string; user: string } | null>('listenbrainz', null)

const api = (path: string, token: string, init?: RequestInit) =>
  fetch(`https://api.listenbrainz.org/1/${path}`, { ...init, headers: { Authorization: `Token ${token}`, 'Content-Type': 'application/json' } })

export async function connectListenBrainz(token: string) {
  const response = await api('validate-token', token).catch(() => undefined)
  const result: { valid?: boolean; user_name?: string } | undefined = await response?.json().catch(() => undefined)
  if (!result) throw new Error("Couldn't reach ListenBrainz.")
  if (!result.valid) throw new Error("ListenBrainz didn't accept that token.")
  if (store('listenbrainz', { token, user: result.user_name })) return
  store('listenbrainz', null)
  throw new Error("This browser wouldn't save the token.")
}

export function disconnectListenBrainz() {
  store('listenbrainz', null)
  store('unsent', null)
}

function listen(track: Track, at?: number): Listen {
  return {
    ...(at && { listened_at: Math.floor(at / 1000) }),
    track_metadata: {
      artist_name: track.artist,
      track_name: track.title,
      ...(track.album && { release_name: track.album }),
      additional_info: { submission_client: 'CassetteCat Web', submission_client_version: version, duration_ms: Math.round(track.duration * 1000) },
    },
  }
}

const submit = (token: string, type: string, payload: Listen[]) =>
  api('submit-listens', token, { method: 'POST', body: JSON.stringify({ listen_type: type, payload }) })

async function drain() {
  const account = listenBrainz()
  if (!account) return
  for (let batch = list<Listen>('unsent').slice(0, 100); batch.length; batch = list<Listen>('unsent').slice(0, 100)) {
    const response = await submit(account.token, 'import', batch)
    // A 400 is a play it will never take, which would otherwise hold back every one after it.
    if (!response.ok && response.status !== 400) return
    // Disconnected or changed account meanwhile: what waits now isn't this sender's to remove.
    if (listenBrainz()?.token !== account.token) return
    const sent = new Set(batch.map((item) => JSON.stringify(item)))
    if (!store('unsent', list<Listen>('unsent').filter((item) => !sent.has(JSON.stringify(item))))) return
  }
}

let sending = false

// Plays wait here until ListenBrainz has taken them, so none are lost while it can't be reached.
export async function sendUnsent() {
  if (sending) return
  sending = true
  try {
    // One tab sends at a time. A page served over plain http has no locks and sends on its own.
    if (navigator.locks) await navigator.locks.request('unsent', drain)
    else await drain()
  } catch {
    // Still unreachable: they're tried again with the next play.
  } finally {
    sending = false
  }
}

// ListenBrainz needs an artist.
const forListenBrainz = (track: Track) => (track.artist ? listenBrainz() : null)

export function reporter(server: Server) {
  // A server or ListenBrainz that can't be told never gets in the way of playing.
  const ignore = () => {}
  return {
    started(track: Track) {
      server.nowPlaying(track).catch(ignore)
      const account = forListenBrainz(track)
      if (account) submit(account.token, 'playing_now', [listen(track)]).catch(ignore)
    },
    scrobbled(track: Track, at: number) {
      server.scrobble(track, at).catch(ignore)
      if (!forListenBrainz(track)) return
      store('unsent', [...list<Listen>('unsent'), listen(track, at)])
      sendUnsent()
    },
    ended(track: Track, at: number, heard: number) {
      if (heard < 1) return
      const { title, artist, album, duration } = track
      // ponytail: localStorage holds some tens of thousands of plays; move to IndexedDB if a record outgrows it.
      store('record', [...record(), { at, title, artist, album, ms: Math.round(heard * 1000), counted: fullPlay(heard, duration) }])
      window.dispatchEvent(new Event('record'))
    },
  }
}

// ListenBrainz's one-per-line format, which CassetteCat Desktop imports.
export function exportRecord(plays: Play[]) {
  return plays
    .filter((play) => play.counted && play.artist)
    .map((play) =>
      JSON.stringify({
        listened_at: Math.floor(play.at / 1000),
        track_metadata: {
          artist_name: play.artist,
          track_name: play.title,
          ...(play.album && { release_name: play.album }),
          additional_info: { duration_played_ms: play.ms, submission_client: 'CassetteCat Web' },
        },
      }),
    )
    .join('\n')
}

// The record by month, newest first, leaving out months without a full play.
export function months(plays: Play[]) {
  const byMonth = new Map<number, Play[]>()
  for (const play of plays) {
    const date = new Date(play.at)
    const month = new Date(date.getFullYear(), date.getMonth()).getTime()
    byMonth.set(month, [...(byMonth.get(month) ?? []), play])
  }
  return [...byMonth]
    .sort(([a], [b]) => b - a)
    .map(([month, played]) => ({ month, ...summary(played) }))
    .filter((month) => month.plays)
}

export function summary(plays: Play[]) {
  const top = (key: (play: Play) => string) => {
    const counts = new Map<string, number>()
    for (const play of plays) if (play.counted) counts.set(key(play), (counts.get(key(play)) ?? 0) + 1)
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }
  return {
    plays: plays.filter((play) => play.counted).length,
    minutes: Math.round(plays.reduce((total, play) => total + play.ms, 0) / 60000),
    artists: top((play) => play.artist),
    songs: top((play) => (play.artist ? `${play.title} · ${play.artist}` : play.title)),
  }
}
