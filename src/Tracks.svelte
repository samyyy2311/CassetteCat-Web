<script lang="ts">
  import { Play, Shuffle, Trash2 } from '@lucide/svelte'
  import { SvelteSet } from 'svelte/reactivity'
  import Cover from './Cover.svelte'
  import { play, shufflePlay } from './lib/player.svelte'
  import type { Server, Track } from './lib/server'
  import MixButton from './MixButton.svelte'
  import TrackList from './TrackList.svelte'

  let { server, kind, id }: { server: Server; kind: 'album' | 'playlist'; id: string } = $props()
  const songs = (count: number) => `${count} ${count === 1 ? 'song' : 'songs'}`
  const length = (tracks: { duration: number }[]) => `${Math.round(tracks.reduce((total, track) => total + track.duration, 0) / 60)} min`

  async function load() {
    if (kind === 'playlist') {
      const { playlist, tracks } = await server.playlist(id)
      return { name: playlist.name, cover: playlist.cover, year: undefined, tracks }
    }
    const { album, tracks } = await server.album(id)
    return { ...album, tracks }
  }

  // Songs taken out of a playlist while it's open, so the page doesn't have to load again.
  const removed = new SvelteSet<string>()
  let error = $state('')

  async function change(action: () => Promise<void>) {
    error = ''
    try {
      await action()
    } catch (failure) {
      error = (failure as Error).message
    }
  }

  const remove = (track: Track) =>
    change(async () => {
      await server.removeFromPlaylist(id, track.id)
      removed.add(`${id}/${track.id}`)
    })

  function removePlaylist(name: string) {
    if (!confirm(`Delete the playlist “${name}” from your server? This can't be undone.`)) return
    change(async () => {
      await server.deletePlaylist(id)
      location.replace('#/playlists')
    })
  }
</script>

{#await load()}
  <p class="status">Loading the {kind}…</p>
{:then page}
  {@const tracks = page.tracks.filter((track) => !removed.has(`${id}/${track.id}`))}
  <header>
    <div class="art"><Cover src={page.cover} /></div>
    <div>
      <p class="eyebrow">{kind}</p>
      <h1>{page.name}</h1>
      {#if 'artist' in page}
        <p class="artist">
          {#if page.artistId}<a href="#/artist/{encodeURIComponent(page.artistId)}">{page.artist}</a>{:else}{page.artist}{/if}
        </p>
      {/if}
      <p class="meta">{[page.year, songs(tracks.length), length(tracks)].filter(Boolean).join(' • ')}</p>
      <div class="actions">
        {#if tracks.length}
          <button class="pill primary" onclick={() => play(tracks, 0)}><Play size={16} />Play</button>
          <button class="pill" onclick={() => shufflePlay(tracks)}><Shuffle size={16} />Shuffle</button>
          {#if kind === 'album'}<MixButton {server} {id} />{/if}
        {/if}
        {#if kind === 'playlist'}
          <button class="pill" onclick={() => removePlaylist(page.name)}><Trash2 size={16} />Delete</button>
        {/if}
      </div>
      {#if error}<p class="error" role="alert">{error}</p>{/if}
    </div>
  </header>

  <TrackList {server} {tracks} albumArtist={'artist' in page ? page.artist : undefined} onremove={kind === 'playlist' ? remove : undefined} />
{:catch failure}
  <p class="status">{failure.message}</p>
{/await}

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    gap: 40px;
    align-items: end;
    padding: 32px;
    border-bottom: 1px solid var(--surface-card);
  }

  .art {
    width: min(260px, 100%);
  }

  h1 {
    margin-top: 8px;
    font-size: clamp(28px, 5vw, 44px);
    line-height: 1.1;
  }

  .artist {
    margin: 12px 0 0;
    font: 600 18px var(--display-font);
  }

  .artist a:hover {
    text-decoration: underline;
  }

  .meta {
    margin: 6px 0 0;
    color: var(--text-secondary);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    margin-top: 24px;
  }

  .error {
    margin: 12px 0 0;
    color: var(--danger);
  }

  header + :global(ol) {
    padding-top: 16px;
  }

  @media (max-width: 800px) {
    header {
      gap: 20px;
      justify-content: center;
      padding: 20px;
    }

    header > div:last-child {
      width: 100%;
    }
  }
</style>
