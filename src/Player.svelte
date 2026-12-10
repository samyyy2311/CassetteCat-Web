<script lang="ts">
  import { Pause, Play, SkipBack, SkipForward } from '@lucide/svelte'
  import Cover from './Cover.svelte'
  import { formatTime, player, previous, seek, skip, toggle } from './lib/player.svelte'

  const track = $derived(player.queue[player.index])
</script>

{#if track}
  <footer>
    <div class="track">
      <div class="art"><Cover src={track.cover} /></div>
      <div class="text">
        <span class="title">{track.title}</span>
        <span class="artist">{player.error || track.artist}</span>
      </div>
    </div>

    <div class="controls">
      <button aria-label="Previous" onclick={previous}><SkipBack size={20} fill="currentColor" /></button>
      <button class="toggle" aria-label={player.paused ? 'Play' : 'Pause'} onclick={toggle}>
        {#if player.paused}<Play size={20} fill="currentColor" />{:else}<Pause size={20} fill="currentColor" />{/if}
      </button>
      <button aria-label="Next" onclick={() => skip(1)}><SkipForward size={20} fill="currentColor" /></button>
    </div>

    <div class="seek">
      <span>{formatTime(player.time)}</span>
      <input
        type="range"
        aria-label="Position"
        min="0"
        max={player.duration || track.duration}
        step="any"
        value={player.time}
        style:--progress="{(player.time / (player.duration || track.duration || 1)) * 100}%"
        oninput={(event) => seek(event.currentTarget.valueAsNumber)}
      />
      <span>{formatTime(player.duration || track.duration)}</span>
    </div>
  </footer>
{/if}

<style>
  footer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: 8px 24px;
    align-items: center;
    padding: 12px 24px;
    background: var(--surface-dock);
  }

  .track {
    display: flex;
    gap: 12px;
    align-items: center;
    min-width: 0;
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

  .controls {
    display: flex;
    gap: 8px;
  }

  .controls button {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: var(--text-secondary);
  }

  .controls button:hover {
    color: var(--text-primary);
  }

  .controls .toggle {
    border: 1px solid var(--surface-card-hover);
    color: var(--text-primary);
  }

  .seek {
    display: flex;
    gap: 10px;
    align-items: center;
    color: var(--silver-dim);
    font-family: var(--mono-font);
    font-size: 11px;
  }

  input {
    flex: 1;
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

  @media (max-width: 700px) {
    footer {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .seek {
      grid-column: 1 / -1;
      order: -1;
    }
  }
</style>
