import { version } from '../../package.json'
import type { Lyrics, Server, Track } from './server'

type LrclibResult = { syncedLyrics?: string; plainLyrics?: string; instrumental?: boolean }

export function parseLrc(text: string): Lyrics {
  const timed = text.split(/\r?\n/).flatMap((row) => {
    const words = row.replace(/\[[^\]]*\]/g, '').trim()
    return [...row.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)].map(([, minutes, seconds]) => ({ time: Number(minutes) * 60 + Number(seconds), text: words }))
  })
  if (timed.length) return { synced: true, lines: timed.sort((a, b) => a.time - b.time) }
  return { synced: false, lines: text.trim().split(/\r?\n/).map((line) => ({ time: 0, text: line.trim() })) }
}

function fromLrclib(result: LrclibResult): Lyrics | undefined {
  if (result.instrumental) return { synced: false, lines: [] }
  const text = result.syncedLyrics || result.plainLyrics
  return text ? parseLrc(text) : undefined
}

async function lrclib(track: Track): Promise<Lyrics | undefined> {
  const headers = { 'Lrclib-Client': `CassetteCat Web v${version} (https://github.com/samyyy2311/CassetteCat-Web)` }
  const failed = new Error("Couldn't load lyrics.")
  const exact = await fetch(
    `https://lrclib.net/api/get?${new URLSearchParams({
      artist_name: track.artist,
      track_name: track.title,
      ...(track.album && { album_name: track.album }),
      ...(track.duration && { duration: String(Math.round(track.duration)) }),
    })}`,
    { headers },
  ).catch(() => Promise.reject(failed))
  if (exact.ok) return fromLrclib(await exact.json())
  // No exact match is a 404, or a 503 for some album names, and a search can still find the song.
  if (exact.status !== 404 && exact.status !== 503) throw failed
  const search = await fetch(`https://lrclib.net/api/search?${new URLSearchParams({ artist_name: track.artist, track_name: track.title })}`, { headers }).catch(() =>
    Promise.reject(failed),
  )
  if (!search.ok) throw failed
  for (const result of (await search.json()) as LrclibResult[]) {
    const lyrics = fromLrclib(result)
    if (lyrics) return lyrics
  }
}

const found = new Map<string, Promise<Lyrics | undefined>>()

// Lyrics saved on the server come first, then the public LRCLIB library. A failed lookup isn't kept, so it's tried again.
export function lyricsFor(server: Server, track: Track) {
  // The stream address tells apart two servers that use the same song ids.
  let lyrics = found.get(track.src)
  if (!lyrics) {
    lyrics = server
      .lyrics(track)
      .catch(() => undefined)
      .then((own) => (own?.lines.length ? own : lrclib(track)))
    lyrics.catch(() => found.delete(track.src))
    found.set(track.src, lyrics)
  }
  return lyrics
}
