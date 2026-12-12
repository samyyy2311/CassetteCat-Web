<script lang="ts">
  import CardGrid from './CardGrid.svelte'
  import Cover from './Cover.svelte'
  import type { Server } from './lib/server'

  let { server, id }: { server: Server; id: string } = $props()
</script>

{#await server.artist(id)}
  <p class="status">Loading the artist…</p>
{:then { artist, albums }}
  <header>
    <div class="art"><Cover src={artist.cover} round /></div>
    <div>
      <h1>{artist.name}</h1>
      <p>{albums.length} {albums.length === 1 ? 'album' : 'albums'}</p>
    </div>
  </header>
  <CardGrid
    cards={albums.map((album) => ({ ...album, href: `#/album/${encodeURIComponent(album.id)}`, detail: album.year ? String(album.year) : '' }))}
  />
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
    font-size: 28px;
  }

  p {
    margin: 4px 0 0;
    color: var(--text-secondary);
  }
</style>
