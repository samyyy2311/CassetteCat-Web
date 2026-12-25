import { SvelteMap } from 'svelte/reactivity'
import { player } from './player.svelte'
import type { Server, Track } from './server'

// What was changed here since a list was loaded. The stream address tells apart songs of different servers.
const changed = new SvelteMap<string, boolean>()

export const isFavorite = (track: Track) => changed.get(track.src) ?? !!track.favorite

function mark(track: Track, favorite: boolean) {
  changed.set(track.src, favorite)
  // The queue is saved for the next visit, so it has to carry the change too.
  for (const queued of player.queue) if (queued.src === track.src) queued.favorite = favorite
}

export async function toggleFavorite(server: Server, track: Track) {
  const favorite = !isFavorite(track)
  mark(track, favorite)
  try {
    await server.setFavorite(track.id, favorite)
  } catch (failure) {
    mark(track, !favorite)
    throw failure
  }
}
