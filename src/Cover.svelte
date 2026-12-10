<script lang="ts">
  import { Disc3 } from '@lucide/svelte'

  let { src }: { src?: string } = $props()
</script>

<div class="cover">
  {#if src}
    <img {src} alt="" loading="lazy" />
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

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
