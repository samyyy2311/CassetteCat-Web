<script lang="ts">
  import { X } from '@lucide/svelte'
  import { flip } from 'svelte/animate'
  import { fly, slide } from 'svelte/transition'
  import Cover from './Cover.svelte'
  import { ms } from './lib/motion'
  import { jump, move, player, remove } from './lib/player.svelte'

  let dragged = $state(-1)
</script>

<aside aria-label="Queue" transition:fly={{ x: 32, duration: ms(220) }}>
  <h2>Queue</h2>
  <ol>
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
        <button class="play" onclick={() => jump(index)}>
          <span class="art"><Cover src={track.cover} /></span>
          <span class="text">
            <span class="title">{track.title}</span>
            <span class="artist">{track.artist}</span>
          </span>
        </button>
        {#if index !== player.index}
          <button class="remove" aria-label="Remove {track.title}" title="Remove" onclick={() => remove(index)}><X size={16} /></button>
        {/if}
      </li>
    {/each}
  </ol>
</aside>

<style>
  aside {
    overflow-y: auto;
    padding: 16px 12px;
    border-left: 1px solid var(--surface-card);
  }

  h2 {
    margin: 0 8px 12px;
    font-size: 18px;
  }

  ol {
    margin: 0;
    padding: 0;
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

  .play {
    display: flex;
    flex: 1;
    gap: 10px;
    align-items: center;
    min-width: 0;
    padding: 6px 8px;
    text-align: left;
  }

  .art {
    flex: none;
    width: 36px;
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

  .artist {
    color: var(--text-secondary);
    font-size: 12px;
  }

  .current .title {
    color: var(--accent-text);
  }

  .remove {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    margin-right: 4px;
    color: var(--silver-dim);
  }

  .remove:hover {
    color: var(--text-primary);
  }
</style>
