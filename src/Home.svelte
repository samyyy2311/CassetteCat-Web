<script lang="ts">
  import { Shuffle } from '@lucide/svelte'
  import CardGrid, { albumCard } from './CardGrid.svelte'
  import { play } from './lib/player.svelte'
  import type { Server } from './lib/server'

  let { server }: { server: Server } = $props()

  const hour = new Date().getHours()
  const time = hour < 5 || hour >= 21 ? 'Night' : hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'

  let busy = $state(false)
  let error = $state('')

  async function shuffle() {
    busy = true
    error = ''
    try {
      const tracks = await server.random()
      if (tracks.length) play(tracks, 0)
      else error = 'Your server has no songs yet.'
    } catch (failure) {
      error = (failure as Error).message
    } finally {
      busy = false
    }
  }
</script>

<div class="hero">
  <p class="eyebrow">{time} Listening</p>
  <h2>What would you like to hear?</h2>
</div>

<div class="shuffle">
  <div>
    <p class="eyebrow">Shuffle</p>
    <h3>Your library, in a new order</h3>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </div>
  <button class="round" aria-label="Shuffle your library" title="Shuffle" disabled={busy} onclick={shuffle}><Shuffle size={24} /></button>
</div>

<h2 class="section">Recently added</h2>
{#await server.recent()}
  <p class="status">Loading your albums…</p>
{:then albums}
  {#if albums.length}
    <CardGrid cards={albums.map((album) => albumCard(album))} />
  {:else}
    <p class="status">Your server has no albums yet.</p>
  {/if}
{:catch failure}
  <p class="status">{failure.message}</p>
{/await}

<style>
  .hero,
  .section {
    padding: 24px 24px 0;
  }

  .hero h2 {
    margin-top: 8px;
    font-size: 32px;
  }

  .shuffle {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    margin: 24px 24px 0;
    padding: 24px;
    border: 1px solid var(--surface-elevated);
    border-radius: 16px;
    background: var(--surface-card);
  }

  h3 {
    margin-top: 6px;
    font-size: 20px;
  }

  .round {
    width: 64px;
    height: 64px;
    border-color: var(--accent);
    color: var(--accent-text);
  }

  .section {
    font-size: 20px;
  }

  .error {
    margin: 4px 0 0;
    color: var(--danger);
  }

  @media (max-width: 800px) {
    .hero,
    .section {
      padding: 20px 20px 0;
    }

    .hero h2 {
      font-size: 24px;
    }

    .shuffle {
      margin: 20px 20px 0;
      padding: 18px;
    }
  }
</style>
