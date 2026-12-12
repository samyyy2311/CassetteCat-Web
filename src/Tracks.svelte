<script lang="ts">
  import { ListEnd, ListStart, Play } from '@lucide/svelte'
  import Cover from './Cover.svelte'
  import { addToQueue, formatTime, play, playNext, player } from './lib/player.svelte'
  import type { Server } from './lib/server'

  let { server, kind, id }: { server: Server; kind: 'album' | 'playlist'; id: string } = $props()

  const playingId = $derived(player.queue[player.index]?.id)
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
        <button class="play" onclick={() => play(page.tracks, 0)}><Play size={16} fill="currentColor" />Play</button>
      {/if}
    </div>
  </header>

  <ol>
    {#each page.tracks as track, index (track.id)}
      <li class:current={track.id === playingId}>
        <button class="song" onclick={() => play(page.tracks, index)}>
          <span class="number">{index + 1}</span>
          <span class="title">
            {track.title}
            {#if !('artist' in page) || track.artist !== page.artist}<span class="artist">{track.artist}</span>{/if}
          </span>
          <span class="time">{formatTime(track.duration)}</span>
        </button>
        <button class="action" aria-label="Play {track.title} Next" title="Play Next" onclick={() => playNext(track)}><ListStart size={18} /></button>
        <button class="action" aria-label="Add {track.title} to Queue" title="Add to Queue" onclick={() => addToQueue(track)}><ListEnd size={18} /></button>
      </li>
    {/each}
  </ol>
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

  .play {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    margin-top: 16px;
    padding: 9px 18px;
    border-radius: 8px;
    background: var(--accent);
    font-weight: 600;
  }

  .play:hover {
    background: var(--accent-hover);
  }

  ol {
    margin: 0;
    padding: 0 16px 24px;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    border-radius: 8px;
  }

  li:hover {
    background: var(--surface-card-hover);
  }

  .song {
    display: grid;
    flex: 1;
    grid-template-columns: 32px 1fr auto;
    gap: 12px;
    align-items: center;
    padding: 10px 8px;
    text-align: left;
  }

  .action {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    color: var(--silver-dim);
  }

  .action:hover {
    color: var(--text-primary);
  }

  @media (hover: hover) {
    li:not(:hover, :focus-within) .action {
      visibility: hidden;
    }
  }

  .number,
  .time {
    color: var(--silver-dim);
    font-family: var(--mono-font);
    font-size: 12px;
  }

  .number {
    text-align: right;
  }

  .artist {
    display: block;
    color: var(--text-secondary);
    font-size: 12px;
  }

  .current .title,
  .current .number {
    color: var(--accent-text);
  }
</style>
