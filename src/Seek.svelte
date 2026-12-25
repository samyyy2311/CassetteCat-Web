<script lang="ts">
  import { formatTime, player, seek } from './lib/player.svelte'

  const duration = $derived(player.duration || player.queue[player.index]?.duration || 0)
</script>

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
  <span>-{formatTime(Math.max(duration - player.time, 0))}</span>
</div>

<style>
  .seek {
    display: flex;
    gap: 12px;
    align-items: center;
    color: var(--silver-dim);
    font: 12px var(--mono-font);
  }

  input {
    flex: 1;
    min-width: 0;
  }
</style>
