<script lang="ts">
  import { ChevronDown } from '@lucide/svelte'
  import Cover from './Cover.svelte'
  import { player } from './lib/player.svelte'

  let { onclose }: { onclose: () => void } = $props()

  const track = $derived(player.queue[player.index])
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && onclose()} />

<section class="now-playing" aria-label="Now Playing">
  <button class="close" aria-label="Close Now Playing" title="Close" onclick={onclose}><ChevronDown size={24} /></button>
  {#if track}
    <div class="art"><Cover src={track.cover} /></div>
    <h1>{track.title}</h1>
    <p>{track.artist}</p>
    <p class="album">{track.album}</p>
  {/if}
</section>

<style>
  .now-playing {
    /* Shares the page's grid cell, and without its own layer the page's text would paint over it. */
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 24px;
    overflow-y: auto;
    background: #0b0a09;
    text-align: center;
  }

  .close {
    align-self: start;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: var(--text-secondary);
  }

  .close:hover {
    color: var(--text-primary);
  }

  .art {
    width: min(420px, 100%, 50vh);
    margin: 8px 0 20px;
  }

  h1 {
    font-size: 28px;
  }

  p {
    margin: 0;
    color: var(--text-secondary);
    font-size: 16px;
  }

  .album {
    color: var(--silver-dim);
    font-size: 14px;
  }
</style>
