import type { Track } from './server'

const audio = new Audio()

export const player = $state({ queue: [] as Track[], index: -1, paused: true, time: 0, duration: 0, error: '' })

audio.onplay = audio.onpause = () => (player.paused = audio.paused)
audio.ontimeupdate = () => (player.time = audio.currentTime)
// A song converted while it streams has no known length, so the library's is shown instead.
audio.ondurationchange = () => (player.duration = Number.isFinite(audio.duration) ? audio.duration : 0)
audio.onended = () => skip(1)
audio.onerror = () => (player.error = "This song couldn't be played.")

function load(index: number) {
  player.index = index
  player.error = ''
  audio.src = player.queue[index].src
  // A failed load also fires the error event, which shows it.
  audio.play().catch(() => {})
}

export function play(queue: Track[], index: number) {
  player.queue = queue
  load(index)
}

export function skip(by: number) {
  const index = player.index + by
  if (index >= 0 && index < player.queue.length) load(index)
}

export function previous() {
  if (audio.currentTime > 3) audio.currentTime = 0
  else skip(-1)
}

export function toggle() {
  if (audio.paused) audio.play().catch(() => {})
  else audio.pause()
}

export function seek(time: number) {
  audio.currentTime = time
}

export function stop() {
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
  Object.assign(player, { queue: [], index: -1, time: 0, duration: 0, error: '' })
}

export function formatTime(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
