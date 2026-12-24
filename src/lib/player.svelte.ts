import type { Track } from './server'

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
  volume: Number(localStorage.getItem('volume') ?? 1),
})

// The order before shuffling, which the songs still to come return to when shuffle is turned off.
let original: Track[] = []

audio.volume = player.volume
audio.onplay = audio.onpause = () => (player.paused = audio.paused)
audio.ontimeupdate = () => (player.time = audio.currentTime)
// A song converted while it streams has no known length, so the library's is shown instead.
audio.ondurationchange = () => (player.duration = Number.isFinite(audio.duration) ? audio.duration : 0)
audio.onended = () => (player.repeat === 'one' ? load(player.index) : next())
audio.onerror = () => (player.error = "This song couldn't be played.")

function load(index: number) {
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
  localStorage.setItem('volume', String(volume))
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
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
  original = []
  Object.assign(player, { queue: [], index: -1, time: 0, duration: 0, error: '' })
}

export function formatTime(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
