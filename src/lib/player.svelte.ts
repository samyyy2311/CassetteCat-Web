import { untrack } from 'svelte'
import { scrobbles, type reporter } from './plays'
import type { Track } from './server'
import { load as read, store } from './storage'

const audio = new Audio()

export const player = $state({
  queue: [] as Track[],
  index: -1,
  paused: true,
  time: 0,
  duration: 0,
  error: '',
  shuffle: false,
  repeat: 'off' as 'off' | 'all' | 'one',
  volume: Math.min(Math.max(Number(read('volume', 1)) || 0, 0), 1),
})

// The order before shuffling, which the songs still to come return to when shuffle is turned off.
let original: Track[] = []

// Where you left off: the queue and position come back on the next visit, paused.
const saved = read<any>('place', null)
if (Array.isArray(saved?.queue) && saved.queue[saved.index]?.src) {
  const time = Number(saved.time) || 0
  const repeat = saved.repeat === 'all' || saved.repeat === 'one' ? saved.repeat : 'off'
  Object.assign(player, { queue: saved.queue, index: saved.index, time, shuffle: !!saved.shuffle, repeat })
  original = Array.isArray(saved.original) ? saved.original : saved.queue
  // The fragment starts only this load at the saved position, so it can't carry over to another song.
  audio.src = `${player.queue[player.index].src}#t=${time}`
}

function save() {
  if (!player.queue.length) return
  const { queue, index, shuffle, repeat } = player
  const time = untrack(() => player.time)
  store('place', { queue, index, time, shuffle, repeat, original })
}

$effect.root(() => {
  $effect(save)
})
// The position changes too often to save on every tick, so it's saved when playback pauses or the page is hidden.
document.addEventListener('visibilitychange', () => document.hidden && save())

audio.volume = player.volume
audio.onplay = () => (player.paused = false)
audio.onpause = () => {
  player.paused = true
  save()
}
audio.ontimeupdate = () => {
  player.time = audio.currentTime
  hear()
  if (audio.duration) navigator.mediaSession?.setPositionState({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration) })
}
// A song converted while it streams has no known length, so the library's is shown instead.
audio.ondurationchange = () => (player.duration = Number.isFinite(audio.duration) ? audio.duration : 0)
audio.onended = () => {
  // The last song of a queue loads nothing after it, so its listen is closed here.
  finishListening()
  if (player.repeat === 'one') load(player.index)
  else next()
}
// A jump isn't listening, however short.
audio.onseeking = () => listening && (listening.position = audio.currentTime)
audio.onerror = () => (player.error = "This song couldn't be played.")

let reports: ReturnType<typeof reporter> | undefined
// The song being listened to. Time skipped over doesn't count as heard.
let listening: { track: Track; startedAt: number; heard: number; position: number; scrobbled: boolean } | undefined

export function reportTo(next: typeof reports) {
  reports = next
}

function startListening() {
  const track = player.queue[player.index]
  if (listening || !track) return
  listening = { track, startedAt: Date.now(), heard: 0, position: audio.currentTime, scrobbled: false }
  reports?.started(track)
}

function hear() {
  if (!listening) return
  const step = audio.currentTime - listening.position
  listening.position = audio.currentTime
  if (step <= 0 || step > 2) return
  listening.heard += step
  if (listening.scrobbled || !scrobbles(listening.heard, listening.track.duration)) return
  listening.scrobbled = true
  reports?.scrobbled(listening.track, listening.startedAt)
}

function finishListening() {
  if (listening) reports?.ended(listening.track, listening.startedAt, listening.heard)
  listening = undefined
}

audio.onplaying = startListening
window.addEventListener('pagehide', finishListening)

function load(index: number) {
  finishListening()
  // Saved along with the new song, which must not take over the last one's position.
  player.time = 0
  player.index = index
  player.error = ''
  audio.src = player.queue[index].src
  // A failed load also fires the error event, which shows it.
  audio.play().catch(() => {})
}

function shuffled(tracks: Track[]) {
  const result = [...tracks]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function insertAfter(list: Track[], current: Track, track: Track) {
  const rest = list.filter((candidate) => candidate.id !== track.id)
  const at = rest.findIndex((candidate) => candidate.id === current.id)
  return [...rest.slice(0, at + 1), track, ...rest.slice(at + 1)]
}

function setQueue(queue: Track[]) {
  const id = player.queue[player.index]?.id
  player.queue = queue
  player.index = queue.findIndex((track) => track.id === id)
}

// The lock screen, media keys and connected headphones control playback through the Media Session.
$effect.root(() => {
  $effect(() => {
    const track = player.queue[player.index]
    if (!navigator.mediaSession) return
    navigator.mediaSession.metadata = track
      ? new MediaMetadata({ title: track.title, artist: track.artist, album: track.album, artwork: track.cover ? [{ src: track.cover, sizes: '500x500' }] : [] })
      : null
  })
})
if (navigator.mediaSession) {
  navigator.mediaSession.setActionHandler('play', () => audio.play())
  navigator.mediaSession.setActionHandler('pause', () => audio.pause())
  navigator.mediaSession.setActionHandler('previoustrack', previous)
  navigator.mediaSession.setActionHandler('nexttrack', next)
  navigator.mediaSession.setActionHandler('seekto', (details) => seek(details.seekTime ?? 0))
}

export function play(queue: Track[], index: number) {
  original = queue
  if (player.shuffle) {
    player.queue = [queue[index], ...shuffled(queue.filter((_, i) => i !== index))]
    load(0)
  } else {
    player.queue = queue
    load(index)
  }
}

// A mix that starts with the song already loaded carries on from it, without starting it over.
export function continueWith(tracks: Track[]) {
  if (tracks[0].id !== player.queue[player.index]?.id) return play(tracks, 0)
  original = tracks
  setQueue(tracks)
  audio.play().catch(() => {})
}

export function shufflePlay(queue: Track[]) {
  player.shuffle = true
  play(queue, Math.floor(Math.random() * queue.length))
}

export function jump(index: number) {
  load(index)
}

export function next() {
  if (player.index + 1 < player.queue.length) load(player.index + 1)
  else if (player.repeat === 'all' && player.queue.length) load(0)
}

export function previous() {
  if (audio.currentTime > 3 || player.index === 0) audio.currentTime = 0
  else load(player.index - 1)
}

export function toggle() {
  if (audio.paused) audio.play().catch(() => {})
  else audio.pause()
}

export function seek(time: number) {
  audio.currentTime = time
}

export function setVolume(volume: number) {
  player.volume = audio.volume = volume
  store('volume', volume)
}

export function cycleRepeat() {
  player.repeat = player.repeat === 'off' ? 'all' : player.repeat === 'all' ? 'one' : 'off'
}

export function toggleShuffle() {
  player.shuffle = !player.shuffle
  const heard = player.queue.slice(0, player.index + 1)
  const upcoming = player.queue.slice(player.index + 1)
  if (player.shuffle) {
    original = player.queue
    player.queue = [...heard, ...shuffled(upcoming)]
    return
  }
  // Songs already heard stay where they are, so Previous still goes back to what was played. The rest follow the
  // original order from the current song on, wrapping round so none are dropped.
  const position = new Map(original.map((track, index) => [track.id, index]))
  const start = position.get(player.queue[player.index]?.id) ?? -1
  const rank = (track: Track) => {
    const index = position.get(track.id)
    return index === undefined ? original.length : (index - start - 1 + original.length) % original.length
  }
  player.queue = [...heard, ...upcoming.sort((a, b) => rank(a) - rank(b))]
}

export function playNext(track: Track) {
  const current = player.queue[player.index]
  if (!current) return play([track], 0)
  if (track.id === current.id) return
  setQueue(insertAfter(player.queue, current, track))
  original = insertAfter(original, current, track)
}

export function addToQueue(track: Track) {
  if (!player.queue.length) return play([track], 0)
  if (track.id === player.queue[player.index]?.id) return
  setQueue([...player.queue.filter((candidate) => candidate.id !== track.id), track])
  original = [...original.filter((candidate) => candidate.id !== track.id), track]
}

export function remove(index: number) {
  const id = player.queue[index].id
  setQueue(player.queue.filter((_, i) => i !== index))
  original = original.filter((track) => track.id !== id)
}

export function move(from: number, to: number) {
  const queue = [...player.queue]
  queue.splice(to, 0, ...queue.splice(from, 1))
  setQueue(queue)
}

export function stop() {
  finishListening()
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
  original = []
  store('place', null)
  Object.assign(player, { queue: [], index: -1, time: 0, duration: 0, error: '' })
}

export function formatTime(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
