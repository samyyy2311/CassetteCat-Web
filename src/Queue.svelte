<script lang="ts">
  import { ArrowUp, X } from '@lucide/svelte'
  import { flip } from 'svelte/animate'
  import { slide } from 'svelte/transition'
  import Cover from './Cover.svelte'
  import { ms } from './lib/motion'
  import { formatTime, jump, move, player, remove } from './lib/player.svelte'

  let dragged = $state(-1)
</script>

<ol aria-label="Queue">
  {#each player.queue as track, index (track.id)}
    <li
      class:current={index === player.index}
      animate:flip={{ duration: ms(220) }}
      transition:slide={{ duration: ms(180) }}
      draggable="true"
      ondragstart={() => (dragged = index)}
      ondragover={(event) => event.preventDefault()}
      ondragend={() => (dragged = -1)}
      ondrop={(event) => {
        event.preventDefault()
        if (dragged >= 0) move(dragged, index)
      }}
    >
      {#if index === player.index}<h2 class="eyebrow">Now Playing</h2>{/if}
      {#if index === player.index + 1}<h2 class="eyebrow">Up Next</h2>{/if}
      <div class="row">
        <button class="play" onclick={() => jump(index)}>
          <span class="art"><Cover src={track.cover} /></span>
          <span class="text">
            <span class="title">{track.title}</span>
            <span class="artist">{[track.artist, track.album].filter(Boolean).join(' • ')}</span>
          </span>
        </button>
        {#if index > player.index}
          {#if index > player.index + 1}
            <button class="round" aria-label="Move {track.title} up" title="Move Up" onclick={() => move(index, index - 1)}><ArrowUp size={16} /></button>
          {/if}
        {:else}
          <span class="time">{formatTime(track.duration)}</span>
        {/if}
        {#if index !== player.index}
          <button class="round" aria-label="Remove {track.title}" title="Remove" onclick={() => remove(index)}><X size={16} /></button>
        {/if}
      </div>
    </li>
  {/each}
</ol>

<style>
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  h2 {
    margin: 16px 8px 8px;
  }

  .row {
    display: flex;
    gap: 8px;
    align-items: center;
    padding-right: 8px;
    border-radius: 10px;
  }

  .row:hover,
  .current .row {
    background: var(--surface-card);
  }

  .play {
    display: flex;
    flex: 1;
    gap: 12px;
    align-items: center;
    min-width: 0;
    padding: 8px;
    text-align: left;
  }

  .art {
    flex: none;
    width: 42px;
  }

  .text {
    display: grid;
    min-width: 0;
  }

  .title,
  .artist {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .title {
    font: 600 14px var(--display-font);
  }

  .artist {
    color: var(--text-secondary);
    font-size: 12px;
  }

  .current .title {
    color: var(--accent-text);
  }

  .time {
    color: var(--silver-dim);
    font: 12px var(--mono-font);
  }

  .round {
    width: 32px;
    height: 32px;
  }
</style>
