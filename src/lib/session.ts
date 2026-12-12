import { jellyfin, jellyfinSignIn, type JellyfinSession } from './jellyfin'
import type { Server } from './server'
import { subsonic, subsonicSignIn, type SubsonicSession } from './subsonic'

export type Session = SubsonicSession | JellyfinSession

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
