import { md5 } from 'js-md5'
import { getJson, type Album, type Server, type Track } from './server'

export type SubsonicSession = { kind: 'subsonic'; url: string; user: string; salt: string; token: string }

type SubsonicAlbum = { id: string; name: string; artist?: string; year?: number; coverArt?: string }
type SubsonicSong = { id: string; title: string; artist?: string; duration?: number; coverArt?: string }

const pageSize = 500

function endpoint(session: SubsonicSession, name: string, params: Record<string, string> = {}) {
  const query = new URLSearchParams({ u: session.user, t: session.token, s: session.salt, v: '1.16.1', c: 'CassetteCat Web', f: 'json', ...params })
  return `${session.url}/rest/${name}?${query}`
}

async function call(session: SubsonicSession, name: string, params?: Record<string, string>) {
  const body = (await getJson(endpoint(session, name, params)))['subsonic-response']
  if (body?.status === 'ok') return body
  throw new Error(body?.error?.message ?? "That address doesn't answer like a Subsonic server.")
}

export async function subsonicSignIn(url: string, user: string, password: string): Promise<SubsonicSession> {
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => byte.toString(16).padStart(2, '0')).join('')
  // Only the salted hash is kept, so the password itself is never stored or sent.
  const session: SubsonicSession = { kind: 'subsonic', url, user, salt, token: md5(password + salt) }
  await call(session, 'ping')
  return session
}

export function subsonic(session: SubsonicSession): Server {
  const cover = (id?: string) => (id ? endpoint(session, 'getCoverArt', { id, size: '500' }) : undefined)
  const album = (item: SubsonicAlbum): Album => ({ id: item.id, name: item.name, artist: item.artist ?? '', year: item.year, cover: cover(item.coverArt) })

  return {
    async albums() {
      const albums: Album[] = []
      for (let offset = 0; ; offset += pageSize) {
        const page: SubsonicAlbum[] =
          (await call(session, 'getAlbumList2', { type: 'alphabeticalByName', size: String(pageSize), offset: String(offset) })).albumList2.album ?? []
        albums.push(...page.map(album))
        if (page.length < pageSize) return albums
      }
    },
    async album(id) {
      const item = (await call(session, 'getAlbum', { id })).album
      const tracks = (item.song ?? []).map(
        (song: SubsonicSong): Track => ({
          id: song.id,
          title: song.title,
          artist: song.artist ?? '',
          album: item.name,
          duration: song.duration ?? 0,
          cover: cover(song.coverArt ?? item.coverArt),
          src: endpoint(session, 'stream', { id: song.id }),
        }),
      )
      return { album: album(item), tracks }
    },
    async signOut() {},
  }
}
