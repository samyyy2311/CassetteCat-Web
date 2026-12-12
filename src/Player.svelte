<script lang="ts">
  import { ListMusic, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from '@lucide/svelte'
  import Cover from './Cover.svelte'
  import { cycleRepeat, formatTime, next, player, previous, seek, setVolume, toggle, toggleShuffle } from './lib/player.svelte'

  let { queueOpen = $bindable(), nowPlayingOpen = $bindable() }: { queueOpen: boolean; nowPlayingOpen: boolean } = $props()

  const track = $derived(player.queue[player.index])
  const duration = $derived(player.duration || track?.duration || 0)
  const repeatLabel = $derived({ off: 'Repeat Off', all: 'Repeat All', one: 'Repeat One' }[player.repeat])
</script>

{#if track}
  <footer>
    <button class="track" aria-label="Now Playing" aria-pressed={nowPlayingOpen} onclick={() => (nowPlayingOpen = !nowPlayingOpen)}>
      <span class="art"><Cover src={track.cover} /></span>
      <span class="text">
        <span class="title">{track.title}</span>
        <span class="artist">{player.error || track.artist}</span>
      </span>
    </button>

    <div class="center">
      <div class="controls">
        <button class:on={player.shuffle} aria-label="Shuffle" aria-pressed={player.shuffle} title="Shuffle" onclick={toggleShuffle}>
          <Shuffle size={18} />
        </button>
        <button aria-label="Previous" title="Previous" onclick={previous}><SkipBack size={20} fill="currentColor" /></button>
        <button class="toggle" aria-label={player.paused ? 'Play' : 'Pause'} onclick={toggle}>
          {#if player.paused}<Play size={20} fill="currentColor" />{:else}<Pause size={20} fill="currentColor" />{/if}
        </button>
        <button aria-label="Next" title="Next" onclick={next}><SkipForward size={20} fill="currentColor" /></button>
        <button class:on={player.repeat !== 'off'} aria-label={repeatLabel} title={repeatLabel} onclick={cycleRepeat}>
          {#if player.repeat === 'one'}<Repeat1 size={18} />{:else}<Repeat size={18} />{/if}
        </button>
      </div>

      <div class="seek">
        <span>{formatTime(player.time)}</span>
        <input
          type="range"
          aria-label="Position"
          min="0"
          max={duration}
          step="any"
          value={player.time}
          style:--progress="{(player.time / (duration || 1)) * 100}%"
          oninput={(event) => seek(event.currentTarget.valueAsNumber)}
        />
        <span>{formatTime(duration)}</span>
      </div>
    </div>

    <div class="extras">
      <div class="volume">
        {#if player.volume}<Volume2 size={18} />{:else}<VolumeX size={18} />{/if}
        <input
          type="range"
          aria-label="Volume"
          min="0"
          max="1"
          step="0.01"
          value={player.volume}
          style:--progress="{player.volume * 100}%"
          oninput={(event) => setVolume(event.currentTarget.valueAsNumber)}
        />
      </div>
      <button class:on={queueOpen} aria-label="Queue" aria-pressed={queueOpen} title="Queue" onclick={() => (queueOpen = !queueOpen)}>
        <ListMusic size={20} />
      </button>
    </div>
  </footer>
{/if}

<style>
  footer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr);
    gap: 24px;
    align-items: center;
    padding: 10px 24px;
    background: var(--surface-dock);
  }

  .track {
    display: flex;
    gap: 12px;
    align-items: center;
    width: auto;
    height: auto;
    min-width: 0;
    border-radius: 8px;
    text-align: left;
  }

  .track:hover .title {
    color: var(--accent-text);
  }

  .art {
    flex: none;
    width: 48px;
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

  .center {
    display: grid;
    gap: 4px;
  }

  .controls,
  .extras {
    display: flex;
    gap: 4px;
    align-items: center;
  }

  .controls {
    justify-content: center;
  }

  .extras {
    justify-content: end;
  }

  button {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: var(--text-secondary);
  }

  button:hover {
    color: var(--text-primary);
  }

  button.on {
    color: var(--accent-text);
  }

  .toggle {
    border: 1px solid var(--surface-card-hover);
    color: var(--text-primary);
  }

  .seek,
  .volume {
    display: flex;
    gap: 10px;
    align-items: center;
    color: var(--silver-dim);
    font-family: var(--mono-font);
    font-size: 11px;
  }

  .seek input {
    flex: 1;
  }

  .volume input {
    width: 100px;
  }

  input {
    height: 20px;
    margin: 0;
    background: none;
    appearance: none;
    cursor: pointer;
  }

  input::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 2px;
    background: linear-gradient(var(--accent), var(--accent)) 0 / var(--progress) 100% no-repeat, var(--surface-card-hover);
  }

  input::-moz-range-track {
    height: 4px;
    border-radius: 2px;
    background: linear-gradient(var(--accent), var(--accent)) 0 / var(--progress) 100% no-repeat, var(--surface-card-hover);
  }

  input::-webkit-slider-thumb {
    width: 4px;
    height: 16px;
    margin-top: -6px;
    border-radius: 2px;
    background: var(--accent);
    appearance: none;
  }

  input::-moz-range-thumb {
    width: 4px;
    height: 16px;
    border: 0;
    border-radius: 2px;
    background: var(--accent);
  }

  @media (max-width: 800px) {
    footer {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 8px 12px;
      padding: 10px 16px;
    }

    .center {
      display: contents;
    }

    .seek {
      grid-column: 1 / -1;
      order: -1;
    }

    .controls {
      grid-column: 1 / -1;
    }

    .extras {
      grid-area: 2 / 2;
    }

    /* Phones set the volume with their own buttons. */
    .volume {
      display: none;
    }
  }
</style>
