<script lang="ts">
  import { X } from '@lucide/svelte'
  import { fly } from 'svelte/transition'
  import { ms } from './lib/motion'
  import { player } from './lib/player.svelte'
  import type { Server } from './lib/server'
  import Lyrics from './Lyrics.svelte'
  import Queue from './Queue.svelte'

  let { server, view, onclose }: { server: Server; view: 'lyrics' | 'queue'; onclose: () => void } = $props()

  const track = $derived(player.queue[player.index])
  const title = $derived(view === 'lyrics' ? 'Lyrics' : 'Queue')
</script>

{#if track}
  <aside aria-label={title} transition:fly={{ x: 40, duration: ms(220) }}>
    <header>
      <h2>{title}</h2>
      <button class="round" aria-label="Close {title}" title="Close" onclick={onclose}><X size={18} /></button>
    </header>
    <div class="body">
      {#if view === 'queue'}
        <Queue />
      {:else}
        {#key track.src}<Lyrics {server} {track} />{/key}
      {/if}
    </div>
  </aside>
{/if}

<style>
  aside {
    display: flex;
    flex-direction: column;
    width: 360px;
    min-height: 0;
    border-left: 1px solid var(--surface-card);
    background: var(--surface-deep);
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 16px 8px 20px;
  }

  h2 {
    font-size: 18px;
  }

  .body {
    min-height: 0;
    padding: 0 12px 16px;
    overflow-y: auto;
  }

  /* A narrower window has no room beside the page, and opens these over it instead. */
  @media (max-width: 1099px) {
    aside {
      display: none;
    }
  }
</style>
