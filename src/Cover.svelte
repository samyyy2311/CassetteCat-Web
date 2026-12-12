<script lang="ts">
  import { Disc3, UserRound } from '@lucide/svelte'

  let { src, round = false }: { src?: string; round?: boolean } = $props()
</script>

<div class="cover" class:round>
  {#if src}
    <img {src} alt="" loading="lazy" />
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
    border-radius: 8px;
    background: var(--surface-card);
  }

  .round {
    border-radius: 50%;
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
