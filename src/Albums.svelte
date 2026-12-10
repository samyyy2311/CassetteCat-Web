<script lang="ts">
  import Cover from './Cover.svelte'
  import type { Server } from './lib/server'

  let { server }: { server: Server } = $props()
</script>

{#await server.albums()}
  <p class="status">Loading your albums…</p>
{:then albums}
  {#if albums.length}
    <ul>
      {#each albums as album (album.id)}
        <li>
          <a href="#/album/{encodeURIComponent(album.id)}">
            <Cover src={album.cover} />
            <span class="name">{album.name}</span>
            <span class="artist">{album.artist}</span>
          </a>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="status">Your server has no albums yet.</p>
  {/if}
{:catch error}
  <p class="status">{error.message}</p>
{/await}

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 24px 16px;
    margin: 0;
    padding: 24px;
    list-style: none;
  }

  a {
    display: grid;
    gap: 2px;
  }

  .name {
    margin-top: 6px;
    font-size: 13px;
  }

  .artist {
    color: var(--text-secondary);
    font-size: 11px;
  }

  .name,
  .artist {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  a:hover .name {
    color: var(--accent-text);
  }
</style>
