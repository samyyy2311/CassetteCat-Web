export type Album = { id: string; name: string; artist: string; artistId?: string; year?: number; cover?: string }

export type Artist = { id: string; name: string; cover?: string }

export type Playlist = { id: string; name: string; songCount: number; cover?: string }

export type Track = { id: string; title: string; artist: string; album: string; duration: number; cover?: string; src: string; favorite?: boolean }

export const songPage = 200

export type Lyrics = { synced: boolean; lines: { time: number; text: string }[] }

export type Server = {
  albums(): Promise<Album[]>
  // The albums added last, newest first.
  recent(): Promise<Album[]>
  // Songs picked at random from the whole library.
  random(): Promise<Track[]>
  // Every song by name, `songPage` at a time.
  songs(offset: number): Promise<Track[]>
  favorites(): Promise<Track[]>
  setFavorite(id: string, favorite: boolean): Promise<void>
  createPlaylist(name: string, trackId: string): Promise<void>
  addToPlaylist(playlistId: string, trackId: string): Promise<void>
  // Removes the song however many times the playlist holds it, as it's listed once.
  removeFromPlaylist(playlistId: string, trackId: string): Promise<void>
  deletePlaylist(id: string): Promise<void>
  album(id: string): Promise<{ album: Album; tracks: Track[] }>
  artists(): Promise<Artist[]>
  artist(id: string): Promise<{ artist: Artist; albums: Album[] }>
  playlists(): Promise<Playlist[]>
  playlist(id: string): Promise<{ playlist: Playlist; tracks: Track[] }>
  mix(id: string): Promise<Track[]>
  lyrics(track: Track): Promise<Lyrics | undefined>
  nowPlaying(track: Track): Promise<void>
  scrobble(track: Track, startedAt: number): Promise<void>
  search(query: string): Promise<{ artists: Artist[]; albums: Album[]; tracks: Track[] }>
  signOut(): Promise<void>
}

export async function getJson(url: string, init?: RequestInit) {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch (error) {
    if (init?.signal?.aborted) throw error
    throw new Error("Couldn't reach the server. Check the address and that the server is running.")
  }
  if (response.status === 401) throw new Error('Wrong username or password.')
  if (!response.ok) throw Object.assign(new Error(`The server couldn't answer (error ${response.status}).`), { status: response.status })
  // Some changes are answered with nothing at all.
  const text = await response.text()
  return text ? JSON.parse(text) : undefined
}

// Unlike randomUUID, this also works on a page served over plain http.
export const randomHex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('')

// The queue holds each song once, so a song a playlist repeats is listed once.
export function unique(tracks: Track[]) {
  return [...new Map(tracks.map((track) => [track.id, track])).values()]
}
