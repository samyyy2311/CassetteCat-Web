<script lang="ts">
  import { ArrowLeft, ListEnd, ListStart, Play } from '@lucide/svelte'
  import Cover from './Cover.svelte'
  import { addToQueue, formatTime, play, playNext, player } from './lib/player.svelte'
  import type { Server } from './lib/server'

  let { server, id }: { server: Server; id: string } = $props()

  const playingId = $derived(player.queue[player.index]?.id)
</script>

<a class="back" href="#/"><ArrowLeft size={16} />Albums</a>

{#await server.album(id)}
  <p class="status">Loading the album…</p>
{:then { album, tracks }}
  <header>
    <div class="art"><Cover src={album.cover} /></div>
    <div>
      <h1>{album.name}</h1>
      <p class="meta">{album.artist}</p>
      <p class="meta">{[album.year, `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`].filter(Boolean).join(' · ')}</p>
      {#if tracks.length}
        <button class="play" onclick={() => play(tracks, 0)}><Play size={16} fill="currentColor" />Play</button>
      {/if}
    </div>
  </header>

  <ol>
    {#each tracks as track, index (track.id)}
      <li class:current={track.id === playingId}>
        <button class="song" onclick={() => play(tracks, index)}>
          <span class="number">{index + 1}</span>
          <span class="title">
            {track.title}
            {#if track.artist !== album.artist}<span class="artist">{track.artist}</span>{/if}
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
  .back {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    margin: 16px 24px 0;
    color: var(--text-secondary);
  }

  .back:hover {
    color: var(--text-primary);
  }

  header {
    display: flex;
    flex-wrap: wrap;
    gap: 24px;
    align-items: end;
    padding: 16px 24px 24px;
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
