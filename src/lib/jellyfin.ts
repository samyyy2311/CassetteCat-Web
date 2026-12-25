import { version } from '../../package.json'
import { getJson, randomHex, songPage, unique, type Album, type Artist, type Playlist, type Server, type Track } from './server'

export type JellyfinSession = { kind: 'jellyfin'; url: string; userId: string; token: string; deviceId: string }

type JellyfinItem = {
  Id: string
  Name: string
  AlbumArtist?: string
  AlbumArtists?: { Id: string }[]
  Artists?: string[]
  Album?: string
  AlbumId?: string
  AlbumPrimaryImageTag?: string
  ProductionYear?: number
  RunTimeTicks?: number
  ChildCount?: number
  ImageTags?: { Primary?: string }
  UserData?: { IsFavorite?: boolean }
  // Which entry of a playlist a song is.
  PlaylistItemId?: string
}

// What Jellyfin may send as it is, as `container|codec`: playing a container doesn't mean playing everything in it.
const formats: Record<string, string> = {
  mp3: 'audio/mpeg',
  aac: 'audio/aac',
  'm4a|aac': 'audio/mp4; codecs="mp4a.40.2"',
  'm4a|alac': 'audio/mp4; codecs="alac"',
  'm4a|flac': 'audio/mp4; codecs="flac"',
  flac: 'audio/flac',
  'ogg|vorbis': 'audio/ogg; codecs="vorbis"',
  'ogg|opus': 'audio/ogg; codecs="opus"',
  opus: 'audio/ogg; codecs="opus"',
  'webm|vorbis': 'audio/webm; codecs="vorbis"',
  'webm|opus': 'audio/webm; codecs="opus"',
  wav: 'audio/wav',
}
const probe = document.createElement('audio')
const containers = Object.keys(formats).filter((name) => probe.canPlayType(formats[name]))

function authorization(deviceId: string, token?: string) {
  const header = `MediaBrowser Client="CassetteCat Web", Device="Browser", DeviceId="${deviceId}", Version="${version}"`
  return token ? `${header}, Token="${token}"` : header
}

export async function jellyfinSignIn(url: string, user: string, password: string): Promise<JellyfinSession> {
  const deviceId = randomHex(16)
  const result = await getJson(`${url}/Users/AuthenticateByName`, {
    method: 'POST',
    headers: { Authorization: authorization(deviceId), 'Content-Type': 'application/json' },
    body: JSON.stringify({ Username: user, Pw: password }),
  })
  return { kind: 'jellyfin', url, userId: result.User.Id, token: result.AccessToken, deviceId }
}

export async function jellyfinQuickConnect(url: string, onCode: (code: string) => void, signal: AbortSignal): Promise<JellyfinSession> {
  if (!(await getJson(`${url}/QuickConnect/Enabled`, { signal }))) throw new Error('Quick Connect is turned off on this server.')
  const deviceId = randomHex(16)
  const headers = { Authorization: authorization(deviceId), 'Content-Type': 'application/json' }
  const { Code, Secret } = await getJson(`${url}/QuickConnect/Initiate`, { method: 'POST', headers, signal })
  onCode(Code)
  // Asks every two seconds, for up to four minutes, whether the code was approved in another Jellyfin app.
  for (let attempt = 0; attempt < 120; attempt++) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, 2000)
      signal.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)), { once: true })
    })
    const status = await getJson(`${url}/QuickConnect/Connect?${new URLSearchParams({ Secret })}`, { signal })
    if (!status.Authenticated) continue
    const result = await getJson(`${url}/Users/AuthenticateWithQuickConnect`, { method: 'POST', headers, body: JSON.stringify({ Secret }), signal })
    return { kind: 'jellyfin', url, userId: result.User.Id, token: result.AccessToken, deviceId }
  }
  throw new Error('The code expired. Start Quick Connect again for a new one.')
}

export function jellyfin(session: JellyfinSession): Server {
  const get = (path: string, params: Record<string, string> = {}) =>
    getJson(`${session.url}${path}?${new URLSearchParams(params)}`, { headers: { Authorization: authorization(session.deviceId, session.token) } })
  // Images and audio load through elements that can't send headers, so their addresses carry the token.
  const image = (id: string) => `${session.url}/Items/${id}/Images/Primary?${new URLSearchParams({ fillWidth: '500', fillHeight: '500', quality: '90', api_key: session.token })}`
  const cover = (item: JellyfinItem) => (item.ImageTags?.Primary ? image(item.Id) : undefined)
  const album = (item: JellyfinItem): Album => ({
    id: item.Id,
    name: item.Name,
    artist: item.AlbumArtist ?? '',
    artistId: item.AlbumArtists?.[0]?.Id,
    year: item.ProductionYear,
    cover: cover(item),
  })
  const track = (song: JellyfinItem): Track => ({
    id: song.Id,
    title: song.Name,
    artist: song.Artists?.join(', ') || song.AlbumArtist || '',
    album: song.Album ?? '',
    duration: (song.RunTimeTicks ?? 0) / 1e7,
    cover: song.AlbumId && song.AlbumPrimaryImageTag ? image(song.AlbumId) : undefined,
    // The server sends a song as it is when the browser plays its format, and converts it to MP3 when not.
    src: `${session.url}/Audio/${song.Id}/universal?${new URLSearchParams({
      container: containers.join(','),
      transcodingContainer: 'mp3',
      transcodingProtocol: 'http',
      audioCodec: 'mp3',
      audioBitRate: '320000',
      maxStreamingBitrate: '140000000',
      userId: session.userId,
      deviceId: session.deviceId,
      api_key: session.token,
    })}`,
    favorite: song.UserData?.IsFavorite,
  })
  const artist = (item: JellyfinItem): Artist => ({ id: item.Id, name: item.Name, cover: cover(item) })
  const send = (method: 'POST' | 'DELETE', path: string, body?: object) =>
    getJson(`${session.url}${path}`, {
      method,
      headers: { Authorization: authorization(session.deviceId, session.token), ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    })
  const items = `/Users/${session.userId}/Items`
  const songsBy = (params: Record<string, string>) =>
    get(items, { IncludeItemTypes: 'Audio', Recursive: 'true', SortBy: 'SortName', ...params }).then((result) => result.Items.map(track))
  const albumsOf = (params: Record<string, string>) =>
    get(items, { IncludeItemTypes: 'MusicAlbum', Recursive: 'true', Fields: 'ProductionYear', ...params }).then((result) => result.Items.map(album))

  return {
    albums() {
      return albumsOf({ SortBy: 'SortName' })
    },
    recent() {
      return albumsOf({ SortBy: 'DateCreated', SortOrder: 'Descending', Limit: '12' })
    },
    async random() {
      return (await get(items, { IncludeItemTypes: 'Audio', Recursive: 'true', SortBy: 'Random', Limit: '200' })).Items.map(track)
    },
    songs(offset) {
      return songsBy({ StartIndex: String(offset), Limit: String(songPage) })
    },
    favorites() {
      return songsBy({ Filters: 'IsFavorite' })
    },
    async setFavorite(id, favorite) {
      await send(favorite ? 'POST' : 'DELETE', `/Users/${session.userId}/FavoriteItems/${id}`)
    },
    async createPlaylist(name, id) {
      await send('POST', '/Playlists', { Name: name, Ids: [id], UserId: session.userId, MediaType: 'Audio' })
    },
    async addToPlaylist(playlistId, id) {
      await send('POST', `/Playlists/${playlistId}/Items?${new URLSearchParams({ ids: id, userId: session.userId })}`)
    },
    async removeFromPlaylist(playlistId, trackId) {
      const songs: JellyfinItem[] = (await get(`/Playlists/${playlistId}/Items`, { userId: session.userId })).Items
      const entryIds = songs.filter((song) => song.Id === trackId).map((song) => song.PlaylistItemId)
      await send('DELETE', `/Playlists/${playlistId}/Items?${new URLSearchParams({ entryIds: entryIds.join(',') })}`)
    },
    async deletePlaylist(id) {
      await send('DELETE', `/Items/${id}`)
    },
    async album(id) {
      const [item, songs] = await Promise.all([
        get(`${items}/${id}`),
        get(items, { ParentId: id, IncludeItemTypes: 'Audio', Recursive: 'true', SortBy: 'ParentIndexNumber,IndexNumber,SortName' }),
      ])
      return { album: album(item), tracks: songs.Items.map(track) }
    },
    async artists() {
      const result = await get('/Artists/AlbumArtists', { userId: session.userId, SortBy: 'SortName' })
      return result.Items.map(artist)
    },
    async artist(id) {
      const [item, albums] = await Promise.all([get(`${items}/${id}`), albumsOf({ AlbumArtistIds: id, SortBy: 'ProductionYear,SortName' })])
      return { artist: artist(item), albums }
    },
    async playlists() {
      const result = await get(items, { IncludeItemTypes: 'Playlist', MediaTypes: 'Audio', Recursive: 'true', SortBy: 'SortName', Fields: 'ChildCount' })
      return result.Items.map((item: JellyfinItem): Playlist => ({ id: item.Id, name: item.Name, songCount: item.ChildCount ?? 0, cover: cover(item) }))
    },
    async playlist(id) {
      const [item, songs] = await Promise.all([get(`${items}/${id}`), get(`/Playlists/${id}/Items`, { userId: session.userId })])
      const tracks = unique(songs.Items.map(track))
      return { playlist: { id: item.Id, name: item.Name, songCount: tracks.length, cover: cover(item) }, tracks }
    },
    async mix(id) {
      return (await get(`/Items/${id}/InstantMix`, { userId: session.userId, Limit: '50' })).Items.map(track)
    },
    // A song without lyrics answers 404.
    async lyrics(song) {
      const result: { Lyrics?: { Text: string; Start?: number }[] } | undefined = await get(`/Audio/${song.id}/Lyrics`).catch((failure) => {
        if (failure.status !== 404) throw failure
        return undefined
      })
      const lines = result?.Lyrics ?? []
      if (lines.length) return { synced: lines.some((line) => line.Start !== undefined), lines: lines.map((line) => ({ time: (line.Start ?? 0) / 1e7, text: line.Text })) }
    },
    async search(query) {
      const [artists, albums, songs] = await Promise.all([
        get('/Artists/AlbumArtists', { userId: session.userId, searchTerm: query, Limit: '12' }),
        albumsOf({ searchTerm: query, Limit: '24' }),
        get(items, { searchTerm: query, IncludeItemTypes: 'Audio', Recursive: 'true', Limit: '50' }),
      ])
      return { artists: artists.Items.map(artist), albums, tracks: songs.Items.map(track) }
    },
    // Jellyfin keeps showing a reported song until it hears the song stopped, so only finished plays are sent.
    async nowPlaying() {},
    async scrobble(song, startedAt) {
      await send('POST', `/Users/${session.userId}/PlayedItems/${song.id}?${new URLSearchParams({ datePlayed: new Date(startedAt).toISOString() })}`)
    },
    async signOut() {
      await fetch(`${session.url}/Sessions/Logout`, { method: 'POST', headers: { Authorization: authorization(session.deviceId, session.token) } })
    },
  }
}
