<script lang="ts">
  import { ListEnd, ListMinus, ListPlus, ListStart } from '@lucide/svelte'
  import AddToPlaylist from './AddToPlaylist.svelte'
  import Heart from './Heart.svelte'
  import { addToQueue, formatTime, play, playNext, player } from './lib/player.svelte'
  import type { Server, Track } from './lib/server'

  let { server, tracks, albumArtist, onremove }: { server: Server; tracks: Track[]; albumArtist?: string; onremove?: (track: Track) => void } =
    $props()

  let adding = $state.raw<Track>()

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
      <Heart {server} {track} class="action" />
      <button class="action" aria-label="Add {track.title} to a playlist" title="Add to Playlist" onclick={() => (adding = track)}><ListPlus size={18} /></button>
      {#if onremove}
        <button class="action" aria-label="Remove {track.title} from the playlist" title="Remove from Playlist" onclick={() => onremove(track)}>
          <ListMinus size={18} />
        </button>
      {/if}
      <button class="action next" aria-label="Play {track.title} Next" title="Play Next" onclick={() => playNext(track)}><ListStart size={18} /></button>
      <button class="action" aria-label="Add {track.title} to Queue" title="Add to Queue" onclick={() => addToQueue(track)}><ListEnd size={18} /></button>
    </li>
  {/each}
</ol>

{#if adding}<AddToPlaylist {server} track={adding} onclose={() => (adding = undefined)} />{/if}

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
    grid-template-columns: 32px minmax(0, 1fr) auto;
    min-width: 0;
    gap: 12px;
    align-items: center;
    padding: 10px 8px;
    text-align: left;
  }

  li :global(.action) {
    display: grid;
    flex: none;
    place-items: center;
    width: 36px;
    height: 36px;
    color: var(--silver-dim);
  }

  li :global(.action:hover) {
    color: var(--text-primary);
  }

  li :global(.action.on) {
    color: var(--accent-text);
  }

  /* A favorite's heart stays in view. */
  @media (hover: hover) {
    li:not(:hover, :focus-within) :global(.action:not(.on)) {
      visibility: hidden;
    }
  }

  /* A narrow phone keeps room for the song's name. */
  @media (max-width: 420px) {
    li .next {
      display: none;
    }

    li :global(.action) {
      width: 32px;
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
