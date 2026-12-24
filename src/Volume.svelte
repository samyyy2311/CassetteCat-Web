<script lang="ts">
  import { Volume2, VolumeX } from '@lucide/svelte'
  import { player, setVolume } from './lib/player.svelte'
</script>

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

<style>
  .volume {
    display: flex;
    gap: 10px;
    align-items: center;
    color: var(--silver-dim);
  }

  input {
    width: 100px;
  }

  /* Phones set the volume with their own buttons. */
  @media (max-width: 800px) {
    .volume {
      display: none;
    }
  }
</style>
