<script lang="ts">
  import { ChevronDown, ListMusic, ListPlus, Quote } from '@lucide/svelte'
  import { fly } from 'svelte/transition'
  import AddToPlaylist from './AddToPlaylist.svelte'
  import Cover from './Cover.svelte'
  import Heart from './Heart.svelte'
  import { lyricsFor } from './lib/lyrics'
  import { ms } from './lib/motion'
  import { player, seek } from './lib/player.svelte'
  import type { Server } from './lib/server'
  import MixButton from './MixButton.svelte'
  import Queue from './Queue.svelte'
  import Seek from './Seek.svelte'
  import Transport from './Transport.svelte'
  import Volume from './Volume.svelte'

  let { server, view = $bindable(), onclose }: { server: Server; view: 'song' | 'lyrics' | 'queue'; onclose: () => void } = $props()

  const track = $derived(player.queue[player.index])
  const lyrics = $derived(track && view === 'lyrics' ? lyricsFor(server, track) : undefined)
  let lines = $state<HTMLOListElement>()
  let adding = $state(false)

  function current(times: { time: number }[]) {
    return times.findLastIndex((line) => line.time <= player.time)
  }

  let shown: Element | undefined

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

  const show = (next: 'lyrics' | 'queue') => (view = view === next ? 'song' : next)
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && !document.querySelector('dialog[open]') && onclose()} />

<section class="now-playing" class:with-panel={view !== 'song'} aria-label="Now Playing" transition:fly={{ y: 48, duration: ms(280) }}>
  <header>
    <button class="round" aria-label="Close Now Playing" title="Close" onclick={onclose} {@attach (button) => button.focus()}><ChevronDown size={22} /></button>
    <span></span>
    <button class="round" class:on={view === 'lyrics'} aria-label="Lyrics" aria-pressed={view === 'lyrics'} title="Lyrics" onclick={() => show('lyrics')}>
      <Quote size={18} />
    </button>
    <button class="round" class:on={view === 'queue'} aria-label="Queue" aria-pressed={view === 'queue'} title="Queue" onclick={() => show('queue')}>
      <ListMusic size={18} />
    </button>
  </header>

  {#if track}
    <div class="song">
      <div class="art"><Cover src={track.cover} /></div>
      <div class="details">
        <h1>{track.title}</h1>
        <p>{[track.artist, track.album].filter(Boolean).join(' • ')}</p>
        {#if player.error}<p class="error" role="alert">{player.error}</p>{/if}
      </div>
      <div class="controls">
        <Seek />
        <Transport large />
        <div class="below">
          <Volume />
          {#key track.src}
            <Heart {server} {track} class="round" />
          {/key}
          <button class="round" aria-label="Add to a playlist" title="Add to Playlist" onclick={() => (adding = true)}><ListPlus size={18} /></button>
          {#key track.id}
            <MixButton {server} id={track.id} seed={track} />
          {/key}
        </div>
      </div>
    </div>

    {#if adding}<AddToPlaylist {server} {track} onclose={() => (adding = false)} />{/if}

    {#if view === 'queue'}
      <div class="panel"><Queue /></div>
    {:else if view === 'lyrics'}
      <div class="panel">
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
  {/if}
</section>

<style>
  .now-playing {
    position: fixed;
    inset: 0;
    z-index: 1;
    display: grid;
    grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
    gap: 16px 64px;
    padding: 24px;
    background: var(--surface-deep);
  }

  .with-panel {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }

  header {
    display: flex;
    grid-column: 1 / -1;
    gap: 12px;
  }

  header span {
    flex: 1;
  }

  .song {
    display: flex;
    flex-direction: column;
    gap: 20px;
    justify-content: center;
    justify-self: center;
    width: min(440px, 100%);
    min-height: 0;
    overflow-y: auto;
  }

  .art {
    width: min(100%, 44vh);
    align-self: center;
  }

  h1 {
    font-size: 26px;
  }

  p {
    margin: 4px 0 0;
    color: var(--text-secondary);
    font-size: 15px;
  }

  .error {
    color: var(--danger);
  }

  .controls {
    display: grid;
    gap: 16px;
  }

  .below {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: center;
  }

  .panel {
    min-height: 0;
    overflow-y: auto;
  }

  .panel .status {
    padding: 48px 0;
  }

  ol {
    margin: 0;
    padding: 30vh 0;
    list-style: none;
  }

  ol button {
    padding: 6px 0;
    color: var(--silver-dim);
    font: 600 24px/1.3 var(--display-font);
    text-align: left;
    transition: color 300ms;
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

  /* On a phone lyrics and the queue take the cover's place, and the controls stay at the bottom. */
  @media (max-width: 800px) {
    .now-playing {
      padding: 16px 20px;
    }

    .with-panel {
      grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
    }

    .with-panel .panel {
      grid-row: 2;
    }

    .with-panel .song {
      grid-row: 3;
      overflow: visible;
    }

    .with-panel .art,
    .with-panel .below {
      display: none;
    }

    ol {
      padding: 40% 0;
    }
  }
</style>
