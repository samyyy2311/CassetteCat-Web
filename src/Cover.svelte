<script lang="ts">
  import { Disc3, UserRound } from '@lucide/svelte'

  let { src, round = false }: { src?: string; round?: boolean } = $props()

  let loaded = $state<string>()
</script>

<div class="cover" class:round>
  {#if src}
    <img {src} alt="" loading="lazy" class:loaded={loaded === src} onload={() => (loaded = src)} />
  {:else if round}
    <UserRound color="var(--silver-dim)" size="40%" strokeWidth={1.5} />
  {:else}
    <Disc3 color="var(--silver-dim)" size="40%" strokeWidth={1.5} />
  {/if}
</div>

<style>
  .cover {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    overflow: hidden;
    border-radius: 12px;
    background: var(--surface-card);
  }

  .round {
    border-radius: 50%;
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0;
    transition: opacity 250ms;
  }

  .loaded {
    opacity: 1;
  }
</style>
