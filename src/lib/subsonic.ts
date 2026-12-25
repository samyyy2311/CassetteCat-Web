import { md5 } from 'js-md5'
import { getJson, randomHex, songPage, unique, type Album, type Lyrics, type Artist, type Playlist, type Server, type Track } from './server'

export type SubsonicSession = { kind: 'subsonic'; url: string; user: string; salt: string; token: string }

type SubsonicAlbum = { id: string; name: string; artist?: string; artistId?: string; year?: number; coverArt?: string }
type SubsonicSong = { id: string; title: string; artist?: string; album?: string; duration?: number; coverArt?: string; starred?: string }
type SubsonicArtist = { id: string; name: string; coverArt?: string }
type SubsonicPlaylist = { id: string; name: string; songCount?: number; coverArt?: string }

const pageSize = 500

function endpoint(session: SubsonicSession, name: string, params: Record<string, string> = {}) {
  const query = new URLSearchParams({ u: session.user, t: session.token, s: session.salt, v: '1.16.1', c: 'CassetteCat Web', f: 'json', ...params })
  return `${session.url}/rest/${name}?${query}`
}

async function call(session: SubsonicSession, name: string, params?: Record<string, string>) {
  const body = (await getJson(endpoint(session, name, params)))['subsonic-response']
  if (body?.status === 'ok') return body
  throw Object.assign(new Error(body?.error?.message ?? "That address doesn't answer like a Subsonic server."), { code: body?.error?.code })
}

export async function subsonicSignIn(url: string, user: string, password: string): Promise<SubsonicSession> {
  const salt = randomHex(6)
  // Only the salted hash is kept, so the password itself is never stored or sent.
  const session: SubsonicSession = { kind: 'subsonic', url, user, salt, token: md5(password + salt) }
  await call(session, 'ping')
  return session
}

export function subsonic(session: SubsonicSession): Server {
  const cover = (id?: string) => (id ? endpoint(session, 'getCoverArt', { id, size: '500' }) : undefined)
  const album = (item: SubsonicAlbum): Album => ({
    id: item.id,
    name: item.name,
    artist: item.artist ?? '',
    artistId: item.artistId,
    year: item.year,
    cover: cover(item.coverArt),
  })
  const track = (song: SubsonicSong): Track => ({
    id: song.id,
    title: song.title,
    artist: song.artist ?? '',
    album: song.album ?? '',
    duration: song.duration ?? 0,
    cover: cover(song.coverArt),
    src: endpoint(session, 'stream', { id: song.id }),
    favorite: !!song.starred,
  })
  const artist = (item: SubsonicArtist): Artist => ({ id: item.id, name: item.name, cover: cover(item.coverArt) })
  const playlist = (item: SubsonicPlaylist): Playlist => ({ id: item.id, name: item.name, songCount: item.songCount ?? 0, cover: cover(item.coverArt) })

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
    async recent() {
      return ((await call(session, 'getAlbumList2', { type: 'newest', size: '12' })).albumList2.album ?? []).map(album)
    },
    async random() {
      return ((await call(session, 'getRandomSongs', { size: '200' })).randomSongs?.song ?? []).map(track)
    },
    async songs(offset) {
      const params = { query: '', artistCount: '0', albumCount: '0', songCount: String(songPage), songOffset: String(offset) }
      return ((await call(session, 'search3', params)).searchResult3?.song ?? []).map(track)
    },
    async favorites() {
      return ((await call(session, 'getStarred2')).starred2?.song ?? []).map(track)
    },
    async setFavorite(id, favorite) {
      await call(session, favorite ? 'star' : 'unstar', { id })
    },
    async createPlaylist(name, songId) {
      await call(session, 'createPlaylist', { name, songId })
    },
    async addToPlaylist(playlistId, songIdToAdd) {
      await call(session, 'updatePlaylist', { playlistId, songIdToAdd })
    },
    async removeFromPlaylist(playlistId, trackId) {
      const entries: SubsonicSong[] = (await call(session, 'getPlaylist', { id: playlistId })).playlist.entry ?? []
      // Removed from the end, so the places still to go don't shift.
      for (let index = entries.length - 1; index >= 0; index--)
        if (entries[index].id === trackId) await call(session, 'updatePlaylist', { playlistId, songIndexToRemove: String(index) })
    },
    async deletePlaylist(id) {
      await call(session, 'deletePlaylist', { id })
    },
    async album(id) {
      const item = (await call(session, 'getAlbum', { id })).album
      return { album: album(item), tracks: (item.song ?? []).map(track) }
    },
    async artists() {
      const indexes: { artist?: SubsonicArtist[] }[] = (await call(session, 'getArtists')).artists.index ?? []
      return indexes.flatMap((index) => (index.artist ?? []).map(artist))
    },
    async artist(id) {
      const item = (await call(session, 'getArtist', { id })).artist
      return { artist: artist(item), albums: (item.album ?? []).map(album) }
    },
    async playlists() {
      return ((await call(session, 'getPlaylists')).playlists.playlist ?? []).map(playlist)
    },
    async playlist(id) {
      const item = (await call(session, 'getPlaylist', { id })).playlist
      return { playlist: playlist(item), tracks: unique((item.entry ?? []).map(track)) }
    },
    async mix(id) {
      return ((await call(session, 'getSimilarSongs', { id, count: '50' })).similarSongs?.song ?? []).map(track)
    },
    // A server without the OpenSubsonic lyrics call says so, which counts as no lyrics. Other failures are passed on.
    async lyrics(song) {
      const reply = await call(session, 'getLyricsBySongId', { id: song.id }).catch((failure) => {
        if (![404, 410, 501].includes(failure.status) && ![0, 30, 70].includes(failure.code)) throw failure
      })
      const found: { synced?: boolean; offset?: number; line?: { start?: number; value: string }[] }[] = reply?.lyricsList?.structuredLyrics ?? []
      const best = found.find((lyrics) => lyrics.synced) ?? found[0]
      if (!best?.line?.length) return
      // A positive offset means the words come sooner.
      const lines = best.line.map((line) => ({ time: ((line.start ?? 0) - (best.offset ?? 0)) / 1000, text: line.value }))
      return { synced: !!best.synced, lines } satisfies Lyrics
    },
    async search(query) {
      const result = (await call(session, 'search3', { query, artistCount: '12', albumCount: '24', songCount: '50' })).searchResult3
      return { artists: (result.artist ?? []).map(artist), albums: (result.album ?? []).map(album), tracks: (result.song ?? []).map(track) }
    },
    async nowPlaying(song) {
      await call(session, 'scrobble', { id: song.id, submission: 'false' })
    },
    async scrobble(song, startedAt) {
      await call(session, 'scrobble', { id: song.id, time: String(startedAt), submission: 'true' })
    },
    async signOut() {},
  }
}
