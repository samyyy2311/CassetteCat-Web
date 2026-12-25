<script lang="ts">
  import { ChevronDown, ListMusic, ListPlus, Quote } from '@lucide/svelte'
  import { fly } from 'svelte/transition'
  import AddToPlaylist from './AddToPlaylist.svelte'
  import Cover from './Cover.svelte'
  import Heart from './Heart.svelte'
  import { ms } from './lib/motion'
  import { player } from './lib/player.svelte'
  import type { Server } from './lib/server'
  import Lyrics from './Lyrics.svelte'
  import MixButton from './MixButton.svelte'
  import Queue from './Queue.svelte'
  import Seek from './Seek.svelte'
  import Transport from './Transport.svelte'
  import Volume from './Volume.svelte'

  let { server, view = $bindable(), onclose }: { server: Server; view: 'song' | 'lyrics' | 'queue'; onclose: () => void } = $props()

  const track = $derived(player.queue[player.index])
  let adding = $state(false)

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
        {#key track.src}<Lyrics {server} {track} />{/key}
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

  .panel :global(.status) {
    padding: 48px 0;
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
  }
</style>
