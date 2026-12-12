import { version } from '../../package.json'
import { getJson, type Album, type Server, type Track } from './server'

export type JellyfinSession = { kind: 'jellyfin'; url: string; userId: string; token: string; deviceId: string }

type JellyfinItem = {
  Id: string
  Name: string
  AlbumArtist?: string
  Artists?: string[]
  ProductionYear?: number
  RunTimeTicks?: number
  ImageTags?: { Primary?: string }
}

const formats: Record<string, string> = {
  mp3: 'audio/mpeg',
  aac: 'audio/aac',
  m4a: 'audio/mp4',
  flac: 'audio/flac',
  ogg: 'audio/ogg',
  opus: 'audio/ogg; codecs=opus',
  webm: 'audio/webm',
  wav: 'audio/wav',
}
const probe = document.createElement('audio')
const containers = Object.keys(formats).filter((name) => probe.canPlayType(formats[name]))

function authorization(deviceId: string, token?: string) {
  const header = `MediaBrowser Client="CassetteCat Web", Device="Browser", DeviceId="${deviceId}", Version="${version}"`
  return token ? `${header}, Token="${token}"` : header
}

export async function jellyfinSignIn(url: string, user: string, password: string): Promise<JellyfinSession> {
  const deviceId = crypto.randomUUID()
  const result = await getJson(`${url}/Users/AuthenticateByName`, {
    method: 'POST',
    headers: { Authorization: authorization(deviceId), 'Content-Type': 'application/json' },
    body: JSON.stringify({ Username: user, Pw: password }),
  })
  return { kind: 'jellyfin', url, userId: result.User.Id, token: result.AccessToken, deviceId }
}

export function jellyfin(session: JellyfinSession): Server {
  const get = (path: string, params: Record<string, string> = {}) =>
    getJson(`${session.url}${path}?${new URLSearchParams(params)}`, { headers: { Authorization: authorization(session.deviceId, session.token) } })
  // Images and audio load through elements that can't send headers, so their addresses carry the token.
  const cover = (id: string) => `${session.url}/Items/${id}/Images/Primary?${new URLSearchParams({ fillWidth: '500', fillHeight: '500', quality: '90', api_key: session.token })}`
  const album = (item: JellyfinItem): Album => ({
    id: item.Id,
    name: item.Name,
    artist: item.AlbumArtist ?? '',
    year: item.ProductionYear,
    cover: item.ImageTags?.Primary ? cover(item.Id) : undefined,
  })
  const items = `/Users/${session.userId}/Items`

  return {
    async albums() {
      const result = await get(items, { IncludeItemTypes: 'MusicAlbum', Recursive: 'true', SortBy: 'SortName', Fields: 'ProductionYear' })
      return result.Items.map(album)
    },
    async album(id) {
      const [item, songs] = await Promise.all([
        get(`${items}/${id}`),
        get(items, { ParentId: id, IncludeItemTypes: 'Audio', Recursive: 'true', SortBy: 'ParentIndexNumber,IndexNumber,SortName' }),
      ])
      const shown = album(item)
      const tracks = songs.Items.map(
        (song: JellyfinItem): Track => ({
          id: song.Id,
          title: song.Name,
          artist: song.Artists?.join(', ') || song.AlbumArtist || '',
          album: shown.name,
          duration: (song.RunTimeTicks ?? 0) / 1e7,
          cover: shown.cover,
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
        }),
      )
      return { album: shown, tracks }
    },
    async signOut() {
      await fetch(`${session.url}/Sessions/Logout`, { method: 'POST', headers: { Authorization: authorization(session.deviceId, session.token) } })
    },
  }
}
