<script lang="ts">
  import { LogOut, Search as SearchIcon } from '@lucide/svelte'
  import Artist from './Artist.svelte'
  import { reportTo, stop } from './lib/player.svelte'
  import { disconnectListenBrainz, reporter, sendUnsent } from './lib/plays'
  import { connect, type Session } from './lib/session'
  import Library from './Library.svelte'
  import NowPlaying from './NowPlaying.svelte'
  import Player from './Player.svelte'
  import Queue from './Queue.svelte'
  import Record from './Record.svelte'
  import Search from './Search.svelte'
  import SignIn from './SignIn.svelte'
  import Tracks from './Tracks.svelte'

  let session = $state<Session | null>(JSON.parse(localStorage.getItem('session') ?? 'null'))
  let hash = $state(location.hash)
  let queueOpen = $state(false)
  let nowPlayingOpen = $state(false)

  const server = $derived(session && connect(session))
  $effect(() => {
    reportTo(server ? reporter(server) : undefined)
    if (server) sendUnsent()
  })

  const route = $derived.by(() => {
    const [, view = '', id = ''] = hash.match(/^#\/(\w*)\/?(.*)$/) ?? []
    return { view, id: decodeURIComponent(id) }
  })
  let searchText = $state(decodeURIComponent(location.hash.match(/^#\/search\/(.*)$/)?.[1] ?? ''))
  let searchTimer: ReturnType<typeof setTimeout>

  // The address follows the search box after a pause in typing, replacing itself so Back leaves the search in one step.
  function search() {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      const target = `#/search/${encodeURIComponent(searchText)}`
      if (route.view === 'search') history.replaceState(null, '', target)
      else history.pushState(null, '', target)
      hash = location.hash
      showPage()
    }, 250)
  }

  const section = $derived(({ artists: 'artists', artist: 'artists', playlists: 'playlists', playlist: 'playlists' } as const)[route.view] ?? 'albums')
  const tab = $derived(route.view === 'search' || route.view === 'record' ? undefined : section)

  function signIn(signedIn: Session) {
    localStorage.setItem('session', JSON.stringify(signedIn))
    session = signedIn
  }

  // Going somewhere closes what covers the page: Now Playing, and on a phone the queue.
  function showPage() {
    nowPlayingOpen = false
    if (matchMedia('(max-width: 800px)').matches) queueOpen = false
  }

  function signOut() {
    // Signing out here stands even when the server can't be told.
    server?.signOut().catch(() => {})
    stop()
    disconnectListenBrainz()
    queueOpen = false
    nowPlayingOpen = false
    localStorage.removeItem('session')
    session = null
    history.replaceState(null, '', location.pathname)
    hash = ''
  }
</script>

<svelte:window
  onhashchange={() => {
    hash = location.hash
    clearTimeout(searchTimer)
    searchText = route.view === 'search' ? route.id : ''
    showPage()
  }}
/>

{#if server}
  <div class="app" class:queue-open={queueOpen}>
    <nav>
      <a class="brand" href="#/" onclick={showPage}>CassetteCat</a>
      <div class="tabs">
        <a href="#/" aria-current={tab === 'albums' ? 'page' : undefined} onclick={showPage}>Albums</a>
        <a href="#/artists" aria-current={tab === 'artists' ? 'page' : undefined} onclick={showPage}>Artists</a>
        <a href="#/playlists" aria-current={tab === 'playlists' ? 'page' : undefined} onclick={showPage}>Playlists</a>
        <a href="#/record" aria-current={route.view === 'record' ? 'page' : undefined} onclick={showPage}>Record</a>
      </div>
      <label class="search">
        <SearchIcon size={16} />
        <input type="search" placeholder="Search" aria-label="Search" bind:value={searchText} oninput={search} />
      </label>
      <button aria-label="Sign Out" title="Sign Out" onclick={signOut}><LogOut size={16} /><span>Sign Out</span></button>
    </nav>
    <main inert={nowPlayingOpen}>
      {#if route.view === 'album' || route.view === 'playlist'}
        <Tracks {server} kind={route.view} id={route.id} />
      {:else if route.view === 'search'}
        <Search {server} query={route.id} />
      {:else if route.view === 'record'}
        <Record />
      {:else if route.view === 'artist'}
        <Artist {server} id={route.id} />
      {:else}
        <Library {server} {section} />
      {/if}
    </main>
    {#if nowPlayingOpen}<NowPlaying {server} onclose={() => (nowPlayingOpen = false)} />{/if}
    {#if queueOpen}<Queue />{/if}
    <Player bind:queueOpen bind:nowPlayingOpen />
  </div>
{:else}
  <SignIn onsignin={signIn} />
{/if}

<style>
  .app {
    display: grid;
    grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr) auto;
    height: 100dvh;
  }

  nav,
  .app > :global(footer) {
    grid-column: 1 / -1;
  }

  .app > :global(aside) {
    width: 340px;
  }

  /* Now Playing covers the page in the same cell, so the page keeps its place and isn't loaded again on closing. */
  main,
  .app > :global(.now-playing) {
    grid-area: 2 / 1;
  }

  nav {
    display: flex;
    gap: 24px;
    align-items: center;
    padding: 12px 24px;
    border-bottom: 1px solid var(--surface-card);
  }

  .tabs {
    display: flex;
    flex: 1;
    gap: 20px;
  }

  .tabs a {
    color: var(--text-secondary);
  }

  .tabs a:hover,
  .tabs a[aria-current] {
    color: var(--text-primary);
  }

  .tabs a[aria-current] {
    text-decoration: underline 2px var(--accent);
    text-underline-offset: 8px;
  }

  .search {
    display: flex;
    gap: 8px;
    align-items: center;
    width: 240px;
    padding: 0 12px;
    border: 1px solid var(--surface-card-hover);
    border-radius: 8px;
    background: var(--surface-input);
    color: var(--silver-dim);
  }

  .search:focus-within {
    border-color: var(--accent);
  }

  .search input {
    flex: 1;
    min-width: 0;
    padding: 8px 0;
    border: 0;
    background: none;
    outline: none;
  }

  .brand {
    font-family: var(--display-font);
    font-size: 18px;
    font-weight: 600;
  }

  nav button {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    color: var(--text-secondary);
  }

  nav button:hover {
    color: var(--text-primary);
  }

  main {
    overflow-y: auto;
  }

  @media (max-width: 800px) {
    nav {
      gap: 16px;
      flex-wrap: wrap;
      padding: 12px 16px;
    }

    .brand,
    nav button span {
      display: none;
    }

    .search {
      order: 1;
      box-sizing: border-box;
      width: 100%;
    }

    .queue-open main,
    .queue-open > :global(.now-playing) {
      display: none;
    }

    .app > :global(aside) {
      grid-column: 1 / -1;
      width: auto;
      border-left: 0;
    }
  }
</style>
