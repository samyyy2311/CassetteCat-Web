<script lang="ts">
  import { AudioLines } from '@lucide/svelte'
  import { continueWith, play } from './lib/player.svelte'
  import type { Server, Track } from './lib/server'

  let { server, id, seed }: { server: Server; id: string; seed?: Track } = $props()

  let busy = $state(false)
  let error = $state('')

  async function start() {
    busy = true
    error = ''
    try {
      const found = await server.mix(id)
      const tracks = seed ? [seed, ...found.filter((track) => track.id !== seed.id)] : found
      if (tracks.length === (seed ? 1 : 0)) error = 'Your server found no similar songs.'
      else if (seed) continueWith(tracks)
      else play(tracks, 0)
    } catch (failure) {
      error = (failure as Error).message
    } finally {
      busy = false
    }
  }
</script>

<button class="pill" disabled={busy} onclick={start}><AudioLines size={16} />{busy ? 'Starting…' : 'Instant Mix'}</button>
{#if error}<p class="error" role="alert">{error}</p>{/if}

<style>
  .error {
    margin: 8px 0 0;
    color: var(--danger);
  }
</style>
