<script lang="ts">
  import { ListMusic, Pause, Play, Quote, SkipForward } from '@lucide/svelte'
  import Cover from './Cover.svelte'
  import Heart from './Heart.svelte'
  import { next, player, toggle } from './lib/player.svelte'
  import type { Server } from './lib/server'
  import Seek from './Seek.svelte'
  import Transport from './Transport.svelte'
  import Volume from './Volume.svelte'

  let { server, side, inert, onopen }: { server: Server; side?: 'lyrics' | 'queue'; inert: boolean; onopen: (view?: 'lyrics' | 'queue') => void } = $props()

  const track = $derived(player.queue[player.index])
  const progress = $derived((player.time / (player.duration || track?.duration || 1)) * 100)
</script>

{#if track}
  <footer {inert} style:--progress="{progress}%">
    <div class="now">
    <button class="track" aria-label="Now Playing" onclick={() => onopen()}>
      <span class="art"><Cover src={track.cover} /></span>
      <span class="text">
        <span class="title">{track.title}</span>
        <span class="artist">{player.error || track.artist}</span>
      </span>
    </button>
    {#key track.src}<Heart {server} {track} class="round heart" />{/key}
    </div>

    <div class="center">
      <Transport />
      <Seek />
    </div>

    <div class="extras">
      <div class="group">
        <button aria-label="Lyrics" aria-pressed={side === 'lyrics'} title="Lyrics" onclick={() => onopen('lyrics')}><Quote size={18} /></button>
        <button aria-label="Queue" aria-pressed={side === 'queue'} title="Queue" onclick={() => onopen('queue')}><ListMusic size={18} /></button>
      </div>
      <Volume />
    </div>

    <div class="mini">
      <button class="round play" aria-label={player.paused ? 'Play' : 'Pause'} onclick={toggle}>
        {#if player.paused}<Play size={20} />{:else}<Pause size={20} />{/if}
      </button>
      <button class="round" aria-label="Next" onclick={next}><SkipForward size={20} /></button>
    </div>
  </footer>
{/if}

<style>
  footer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr);
    gap: 24px;
    align-items: center;
    padding: 12px 24px;
    border-top: 1px solid var(--surface-card);
    background: var(--surface-dock);
  }

  .now {
    display: flex;
    gap: 12px;
    align-items: center;
    min-width: 0;
  }

  .track {
    display: flex;
    gap: 14px;
    align-items: center;
    min-width: 0;
    border-radius: 8px;
    text-align: left;
  }

  .track:hover .title {
    color: var(--accent-text);
  }

  .art {
    flex: none;
    width: 56px;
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
    font: 600 15px var(--display-font);
  }

  .artist {
    color: var(--text-secondary);
    font-size: 12px;
  }

  .center {
    display: grid;
    gap: 6px;
  }

  .extras {
    display: flex;
    gap: 20px;
    align-items: center;
    justify-content: end;
  }

  .group {
    display: flex;
    padding: 4px 8px;
    border: 1px solid var(--surface-elevated);
    border-radius: 999px;
    background: var(--surface-card);
  }

  .group button {
    display: grid;
    place-items: center;
    width: 36px;
    height: 32px;
    border-radius: 999px;
    color: var(--text-secondary);
  }

  .group button:hover {
    color: var(--text-primary);
  }

  .group button[aria-pressed='true'] {
    color: var(--accent-text);
  }

  .mini {
    display: none;
  }

  /* A phone gets the Android app's mini player, with a line for the position. The rest is in Now Playing. */
  @media (max-width: 800px) {
    footer {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 12px;
      padding: 10px 14px 12px;
      border-radius: 24px 24px 0 0;
      background: linear-gradient(var(--accent), var(--accent)) left bottom / var(--progress) 2px no-repeat, var(--surface-dock);
    }

    .center,
    .extras,
    .now :global(.heart) {
      display: none;
    }

    .mini {
      display: flex;
      gap: 10px;
    }

    .mini .round {
      width: 46px;
      height: 46px;
    }

    .mini .play {
      color: var(--accent-text);
    }

    .art {
      width: 46px;
    }
  }
</style>
