<script lang="ts">
  import CardGrid, { albumCard } from './CardGrid.svelte'
  import Cover from './Cover.svelte'
  import type { Server } from './lib/server'
  import MixButton from './MixButton.svelte'

  let { server, id }: { server: Server; id: string } = $props()
</script>

{#await server.artist(id)}
  <p class="status">Loading the artist…</p>
{:then { artist, albums }}
  <header>
    <div class="art"><Cover src={artist.cover} round /></div>
    <div>
      <p class="eyebrow">Artist</p>
      <h1>{artist.name}</h1>
      <p>{albums.length} {albums.length === 1 ? 'album' : 'albums'}</p>
      <div class="actions"><MixButton {server} {id} /></div>
    </div>
  </header>
  <CardGrid cards={albums.map((album) => albumCard(album, album.year ? String(album.year) : ''))} />
{:catch error}
  <p class="status">{error.message}</p>
{/await}

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    gap: 24px;
    align-items: center;
    padding: 24px 24px 0;
  }

  .art {
    width: 160px;
  }

  h1 {
    margin-top: 8px;
    font-size: clamp(28px, 5vw, 44px);
  }

  .actions {
    margin-top: 16px;
  }

  p:not(.eyebrow) {
    margin: 4px 0 0;
    color: var(--text-secondary);
  }
</style>
