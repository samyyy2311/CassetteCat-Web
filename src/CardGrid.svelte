<script lang="ts" module>
  import type { Album, Artist } from './lib/server'

  type Card = { id: string; href: string; name: string; detail: string; cover?: string }

  export const albumCard = (album: Album, detail = album.artist): Card => ({ ...album, href: `#/album/${encodeURIComponent(album.id)}`, detail })
  export const artistCard = (artist: Artist): Card => ({ ...artist, href: `#/artist/${encodeURIComponent(artist.id)}`, detail: '' })
</script>

<script lang="ts">
  import Cover from './Cover.svelte'

  let { cards, round = false }: { cards: Card[]; round?: boolean } = $props()
</script>

<ul>
  {#each cards as card (card.id)}
    <li>
      <a href={card.href} class:round>
        <Cover src={card.cover} {round} />
        <span class="name">{card.name}</span>
        <span class="detail">{card.detail}</span>
      </a>
    </li>
  {/each}
</ul>

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 24px 16px;
    margin: 0;
    padding: 24px;
    list-style: none;
  }

  a {
    display: grid;
    gap: 2px;
  }

  .round {
    text-align: center;
  }

  .name {
    margin-top: 6px;
    font-size: 13px;
  }

  .detail {
    color: var(--text-secondary);
    font-size: 11px;
  }

  .name,
  .detail {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  a:hover .name {
    color: var(--accent-text);
  }
</style>
