<script lang="ts">
  import { lyricsFor } from './lib/lyrics'
  import { ms } from './lib/motion'
  import { player, seek } from './lib/player.svelte'
  import type { Server, Track } from './lib/server'

  // Fills a box that scrolls, which follows the sung line.
  let { server, track }: { server: Server; track: Track } = $props()

  const lyrics = $derived(lyricsFor(server, track))
  let lines = $state<HTMLOListElement>()
  let shown: Element | undefined

  function current(times: { time: number }[]) {
    return times.findLastIndex((line) => line.time <= player.time)
  }

  // Scrolls only when the sung line changes, so reading ahead isn't pulled back on every tick.
  $effect(() => {
    void player.time
    const line = lines?.children[Number(lines.dataset.current)] as HTMLElement | undefined
    const box = lines?.parentElement
    if (!line || !box || line === shown) return
    shown = line
    const behavior = ms(1) ? 'smooth' : 'auto'
    box.scrollTo({ top: line.offsetTop - box.offsetTop - (box.clientHeight - line.clientHeight) / 2, behavior })
  })
</script>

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

<style>
  ol {
    margin: 0;
    padding: 30vh 0;
    list-style: none;
  }

  button {
    padding: 6px 0;
    color: var(--silver-dim);
    font: 600 24px/1.3 var(--display-font);
    text-align: left;
    transition: color 300ms;
  }

  button:hover,
  button.now {
    color: var(--text-primary);
  }

  .plain {
    color: var(--text-secondary);
    font-size: 16px;
    line-height: 1.7;
    white-space: pre-line;
  }

  @media (max-width: 800px) {
    ol {
      padding: 40% 0;
    }
  }
</style>
