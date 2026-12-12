import { jellyfin, jellyfinSignIn, type JellyfinSession } from './jellyfin'
import { subsonic, subsonicSignIn, type SubsonicSession } from './subsonic'

export type Session = SubsonicSession | JellyfinSession

export type Album = { id: string; name: string; artist: string; year?: number; cover?: string }

export type Track = { id: string; title: string; artist: string; album: string; duration: number; cover?: string; src: string }

export type Server = {
  albums(): Promise<Album[]>
  album(id: string): Promise<{ album: Album; tracks: Track[] }>
  signOut(): Promise<void>
}

// Servers at home usually have no certificate, so an address typed without a scheme gets http only on these.
const localAddress = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\]|[^/:]+\.local\b)/i

export function connect(session: Session): Server {
  return session.kind === 'subsonic' ? subsonic(session) : jellyfin(session)
}

export async function signIn(kind: Session['kind'], address: string, user: string, password: string): Promise<Session> {
  const input = address.trim()
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `${localAddress.test(input) ? 'http' : 'https'}://${input}`)
  } catch {
    throw new Error("That doesn't look like a server address.")
  }
  if (location.protocol === 'https:' && url.protocol === 'http:')
    throw new Error("This page uses https, so your browser won't connect to an http server. Use your server's https address.")
  const base = url.href.replace(/\/+$/, '')
  return kind === 'subsonic' ? subsonicSignIn(base, user, password) : jellyfinSignIn(base, user, password)
}

export async function getJson(url: string, init?: RequestInit) {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch {
    throw new Error("Couldn't reach the server. Check the address and that the server is running.")
  }
  if (response.status === 401) throw new Error('Wrong username or password.')
  if (!response.ok) throw new Error(`The server couldn't answer (error ${response.status}).`)
  return response.json()
}
