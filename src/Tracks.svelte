<script lang="ts">
  import { Play } from '@lucide/svelte'
  import Cover from './Cover.svelte'
  import { play } from './lib/player.svelte'
  import type { Server } from './lib/server'
  import MixButton from './MixButton.svelte'
  import TrackList from './TrackList.svelte'

  let { server, kind, id }: { server: Server; kind: 'album' | 'playlist'; id: string } = $props()
  const songs = (count: number) => `${count} ${count === 1 ? 'song' : 'songs'}`

  async function load() {
    if (kind === 'playlist') {
      const { playlist, tracks } = await server.playlist(id)
      return { name: playlist.name, cover: playlist.cover, details: songs(tracks.length), tracks }
    }
    const { album, tracks } = await server.album(id)
    const details = [album.year, songs(tracks.length)].filter(Boolean).join(' · ')
    return { ...album, details, tracks }
  }
</script>

{#await load()}
  <p class="status">Loading the {kind}…</p>
{:then page}
  <header>
    <div class="art"><Cover src={page.cover} /></div>
    <div>
      <h1>{page.name}</h1>
      {#if 'artist' in page}
        <p class="meta">
          {#if page.artistId}<a href="#/artist/{encodeURIComponent(page.artistId)}">{page.artist}</a>{:else}{page.artist}{/if}
        </p>
      {/if}
      <p class="meta">{page.details}</p>
      {#if page.tracks.length}
        <div class="actions">
          <button class="play" onclick={() => play(page.tracks, 0)}><Play size={16} fill="currentColor" />Play</button>
          {#if kind === 'album'}<MixButton {server} {id} />{/if}
        </div>
      {/if}
    </div>
  </header>

  <TrackList tracks={page.tracks} albumArtist={'artist' in page ? page.artist : undefined} />
{:catch error}
  <p class="status">{error.message}</p>
{/await}

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    gap: 24px;
    align-items: end;
    padding: 24px;
  }

  .art {
    width: 200px;
  }

  h1 {
    font-size: 28px;
  }

  .meta {
    margin: 4px 0 0;
    color: var(--text-secondary);
  }

  .meta a:hover {
    color: var(--text-primary);
    text-decoration: underline;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin-top: 16px;
  }

  .play {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    padding: 9px 18px;
    border-radius: 8px;
    background: var(--accent);
    font-weight: 600;
  }

  .play:hover {
    background: var(--accent-hover);
  }
</style>
