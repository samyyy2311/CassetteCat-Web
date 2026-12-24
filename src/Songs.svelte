<script lang="ts">
  import { songPage, unique, type Server, type Track } from './lib/server'
  import TrackList from './TrackList.svelte'

  let { server, favorites }: { server: Server; favorites: boolean } = $props()

  let tracks = $state.raw<Track[]>([])
  let busy = $state(true)
  let more = $state(false)
  let error = $state('')
  let offset = 0

  async function load() {
    busy = true
    error = ''
    try {
      const found = favorites ? await server.favorites() : await server.songs(offset)
      offset += found.length
      more = !favorites && found.length === songPage
      tracks = unique([...tracks, ...found])
    } catch (failure) {
      error = (failure as Error).message
    } finally {
      busy = false
    }
  }

  load()
</script>

{#if tracks.length}
  <div class="list"><TrackList {server} {tracks} /></div>
{/if}
{#if error}
  <p class="status" role="alert">{error}</p>
{:else if busy}
  <p class="status">Loading your songs…</p>
{:else if !tracks.length}
  <p class="status">{favorites ? 'Songs you favorite show up here.' : 'Your server has no songs to list.'}</p>
{/if}
{#if more && !busy}
  <p class="status"><button class="pill" onclick={load}>Show more</button></p>
{/if}

<style>
  .list {
    padding-top: 16px;
  }
</style>
