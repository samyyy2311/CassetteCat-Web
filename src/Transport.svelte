<script lang="ts">
  import { Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from '@lucide/svelte'
  import { cycleRepeat, next, player, previous, toggle, toggleShuffle } from './lib/player.svelte'

  let { large = false }: { large?: boolean } = $props()

  const repeatLabel = $derived({ off: 'Repeat Off', all: 'Repeat All', one: 'Repeat One' }[player.repeat])
</script>

<div class="transport" class:large>
  <button class="round" class:on={player.shuffle} aria-label="Shuffle" aria-pressed={player.shuffle} title="Shuffle" onclick={toggleShuffle}>
    <Shuffle size={18} />
  </button>
  <button class="round skip" aria-label="Previous" title="Previous" onclick={previous}><SkipBack size={20} /></button>
  <button class="round toggle" aria-label={player.paused ? 'Play' : 'Pause'} onclick={toggle}>
    {#if player.paused}<Play size={large ? 28 : 22} />{:else}<Pause size={large ? 28 : 22} />{/if}
  </button>
  <button class="round skip" aria-label="Next" title="Next" onclick={next}><SkipForward size={20} /></button>
  <button class="round" class:on={player.repeat !== 'off'} aria-label={repeatLabel} title={repeatLabel} onclick={cycleRepeat}>
    {#if player.repeat === 'one'}<Repeat1 size={18} />{:else}<Repeat size={18} />{/if}
  </button>
</div>

<style>
  .transport {
    display: flex;
    gap: 14px;
    align-items: center;
    justify-content: center;
  }

  .skip {
    width: 44px;
    height: 44px;
    color: var(--text-primary);
  }

  .toggle,
  .toggle:hover:not(:disabled) {
    width: 52px;
    height: 52px;
    border-color: var(--accent);
    color: var(--accent-text);
  }

  .large {
    gap: clamp(8px, 3vw, 24px);
  }

  .large .round {
    width: 48px;
    height: 48px;
  }

  .large .skip {
    width: 64px;
    height: 64px;
  }

  .large .toggle {
    width: 80px;
    height: 80px;
  }

  @media (max-width: 420px) {
    .large {
      gap: 8px;
    }

    .large .skip {
      width: 56px;
      height: 56px;
    }

    .large .toggle {
      width: 72px;
      height: 72px;
    }
  }

  @media (max-width: 340px) {
    .large .round {
      width: 44px;
      height: 44px;
    }

    .large .skip {
      width: 48px;
      height: 48px;
    }

    .large .toggle {
      width: 64px;
      height: 64px;
    }
  }
</style>
