<script lang="ts">
  import { ListEnd, ListStart } from '@lucide/svelte'
  import { addToQueue, formatTime, play, playNext, player } from './lib/player.svelte'
  import type { Track } from './lib/server'

  let { tracks, albumArtist }: { tracks: Track[]; albumArtist?: string } = $props()

  const playingId = $derived(player.queue[player.index]?.id)
</script>

<ol>
  {#each tracks as track, index (track.id)}
    <li class:current={track.id === playingId}>
      <button class="song" onclick={() => play(tracks, index)}>
        <span class="number">{index + 1}</span>
        <span class="title">
          {track.title}
          {#if track.artist !== albumArtist}<span class="artist">{track.artist}</span>{/if}
        </span>
        <span class="time">{formatTime(track.duration)}</span>
      </button>
      <button class="action" aria-label="Play {track.title} Next" title="Play Next" onclick={() => playNext(track)}><ListStart size={18} /></button>
      <button class="action" aria-label="Add {track.title} to Queue" title="Add to Queue" onclick={() => addToQueue(track)}><ListEnd size={18} /></button>
    </li>
  {/each}
</ol>

<style>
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

  .title {
    font: 600 15px var(--display-font);
  }

  .artist {
    display: block;
    color: var(--text-secondary);
    font: 12px var(--body-font);
  }

  .current .title,
  .current .number {
    color: var(--accent-text);
  }
</style>
