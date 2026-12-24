<script lang="ts">
  import { ChevronDown } from '@lucide/svelte'
  import { fly } from 'svelte/transition'
  import Cover from './Cover.svelte'
  import { lyricsFor } from './lib/lyrics'
  import { ms } from './lib/motion'
  import { player, seek } from './lib/player.svelte'
  import type { Server } from './lib/server'
  import MixButton from './MixButton.svelte'

  let { server, onclose }: { server: Server; onclose: () => void } = $props()

  const track = $derived(player.queue[player.index])
  const lyrics = $derived(track && lyricsFor(server, track))
  let lines = $state<HTMLOListElement>()

  function current(times: { time: number }[]) {
    return times.findLastIndex((line) => line.time <= player.time)
  }

  let shown = -1

  // Scrolls only when the sung line changes, so reading ahead isn't pulled back on every tick.
  $effect(() => {
    void player.time
    const index = Number(lines?.dataset.current ?? -1)
    if (index === shown) return
    shown = index
    const line = lines?.children[index] as HTMLElement | undefined
    const box = lines?.parentElement
    if (!line || !box) return
    // scrollIntoView would also scroll the whole view on a phone, taking the close button off the screen.
    const behavior = ms(1) ? 'smooth' : 'auto'
    box.scrollTo({ top: line.offsetTop - box.offsetTop - (box.clientHeight - line.clientHeight) / 2, behavior })
  })
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && onclose()} />

<section class="now-playing" aria-label="Now Playing" transition:fly={{ y: 32, duration: ms(260) }}>
  <button class="close" aria-label="Close Now Playing" title="Close" onclick={onclose}><ChevronDown size={24} /></button>
  {#if track}
    <div class="song">
      <div class="art"><Cover src={track.cover} /></div>
      <h1>{track.title}</h1>
      <p>{track.artist}</p>
      <p class="album">{track.album}</p>
      <div class="actions">
        {#key track.id}
          <MixButton {server} id={track.id} seed={track} />
        {/key}
      </div>
    </div>
    <div class="lyrics">
      {#await lyrics}
        <p class="status">Looking for lyrics…</p>
      {:then found}
        {#if !found}
          <p class="status">No lyrics found for this song.</p>
        {:else if !found.lines.length}
          <p class="status">This song is instrumental.</p>
        {:else if found.synced}
          {@const at = current(found.lines)}
          <ol bind:this={lines} data-current={at}>
            {#each found.lines as line, index (index)}
              <li>
                <button class:now={index === at} onclick={() => seek(line.time)}>{line.text || '♪'}</button>
              </li>
            {/each}
          </ol>
        {:else}
          <div class="plain">{found.lines.map((line) => line.text).join('\n')}</div>
        {/if}
      {:catch error}
        <p class="status">{error.message}</p>
      {/await}
    </div>
  {/if}
</section>

<style>
  .now-playing {
    /* Shares the page's grid cell, and without its own layer the page's text would paint over it. */
    position: relative;
    display: grid;
    grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr);
    gap: 24px 48px;
    padding: 24px;
    overflow: hidden;
    background: #0b0a09;
  }

  .close {
    grid-column: 1 / -1;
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

  .song {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 0;
    text-align: center;
  }

  .art {
    width: min(420px, 100%, 50vh);
    margin-bottom: 20px;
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

  .actions {
    margin-top: 16px;
  }

  .lyrics {
    min-height: 0;
    overflow-y: auto;
  }

  .lyrics .status {
    padding: 0;
  }

  ol {
    margin: 0;
    padding: 30vh 0;
    list-style: none;
  }

  ol button {
    width: auto;
    height: auto;
    padding: 6px 0;
    color: var(--silver-dim);
    font: 600 22px/1.3 var(--display-font);
    text-align: left;
  }

  ol button:hover,
  ol button.now {
    color: var(--text-primary);
  }

  .plain {
    color: var(--text-secondary);
    font-size: 16px;
    line-height: 1.7;
    white-space: pre-line;
  }

  @media (max-width: 720px) {
    .now-playing {
      grid-template: auto auto minmax(14rem, 1fr) / minmax(0, 1fr);
      gap: 16px;
      overflow-y: auto;
    }

    .song {
      min-height: auto;
    }

    .art {
      width: min(180px, 25vh);
      margin-bottom: 12px;
    }

    h1 {
      font-size: 22px;
    }

    ol {
      padding: 40px 0;
    }
  }
</style>
