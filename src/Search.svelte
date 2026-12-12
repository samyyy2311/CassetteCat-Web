<script lang="ts">
  import CardGrid, { albumCard, artistCard } from './CardGrid.svelte'
  import type { Server } from './lib/server'
  import TrackList from './TrackList.svelte'

  let { server, query }: { server: Server; query: string } = $props()

  let result = $state<Awaited<ReturnType<Server['search']>>>()
  let error = $state('')

  // The last results stay on screen until the next ones arrive, and an answer to an older query is ignored.
  $effect(() => {
    let current = true
    error = ''
    if (query.trim())
      server.search(query.trim()).then(
        (found) => current && (result = found),
        (failure) => current && (error = failure.message),
      )
    return () => (current = false)
  })
</script>

{#if !query.trim()}
  <p class="status">Search for songs, albums and artists.</p>
{:else if error}
  <p class="status">{error}</p>
{:else if !result}
  <p class="status">Searching…</p>
{:else if !result.tracks.length && !result.albums.length && !result.artists.length}
  <p class="status">Nothing matches “{query.trim()}”.</p>
{:else}
  {#if result.tracks.length}
    <h2>Songs</h2>
    <TrackList tracks={result.tracks} />
  {/if}
  {#if result.albums.length}
    <h2>Albums</h2>
    <CardGrid cards={result.albums.map((album) => albumCard(album))} />
  {/if}
  {#if result.artists.length}
    <h2>Artists</h2>
    <CardGrid cards={result.artists.map(artistCard)} round />
  {/if}
{/if}

<style>
  h2 {
    padding: 24px 24px 0;
    font-size: 20px;
  }

  h2 + :global(ol) {
    padding-top: 12px;
  }
</style>
