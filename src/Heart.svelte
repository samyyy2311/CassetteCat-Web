<script lang="ts">
  import { Heart } from '@lucide/svelte'
  import { isFavorite, toggleFavorite } from './lib/favorites.svelte'
  import type { Server, Track } from './lib/server'

  let { server, track, class: style }: { server: Server; track: Track; class: string } = $props()

  const on = $derived(isFavorite(track))
  let failed = $state('')

  async function toggle() {
    failed = ''
    try {
      await toggleFavorite(server, track)
    } catch (failure) {
      failed = (failure as Error).message
    }
  }
</script>

<button class={style} class:on aria-label="Favorite {track.title}" aria-pressed={on} title={failed || (on ? 'Remove from Favorites' : 'Add to Favorites')} onclick={toggle}>
  <Heart size={18} fill={on ? 'currentColor' : 'none'} />
</button>
{#if failed}<span class="sr-only" role="alert">{failed}</span>{/if}

<style>
  button.on {
    color: var(--accent-text);
  }
</style>
