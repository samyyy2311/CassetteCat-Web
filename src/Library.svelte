<script lang="ts">
  import CardGrid from './CardGrid.svelte'
  import type { Server } from './lib/server'

  let { server, section }: { server: Server; section: 'albums' | 'artists' | 'playlists' } = $props()

  const songs = (count: number) => `${count} ${count === 1 ? 'song' : 'songs'}`

  async function load() {
    if (section === 'artists')
      return (await server.artists()).map((artist) => ({ id: artist.id, href: `#/artist/${encodeURIComponent(artist.id)}`, name: artist.name, detail: '', cover: artist.cover }))
    if (section === 'playlists')
      return (await server.playlists()).map((playlist) => ({ ...playlist, href: `#/playlist/${encodeURIComponent(playlist.id)}`, detail: songs(playlist.songCount) }))
    return (await server.albums()).map((album) => ({ ...album, href: `#/album/${encodeURIComponent(album.id)}`, detail: album.artist }))
  }
</script>

{#await load()}
  <p class="status">Loading your {section}…</p>
{:then cards}
  {#if cards.length}
    <CardGrid {cards} round={section === 'artists'} />
  {:else}
    <p class="status">Your server has no {section} yet.</p>
  {/if}
{:catch error}
  <p class="status">{error.message}</p>
{/await}
