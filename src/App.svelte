<script lang="ts">
  import { ChevronLeft, Clock, House, LogOut, Music, Search as SearchIcon } from '@lucide/svelte'
  import Artist from './Artist.svelte'
  import Home from './Home.svelte'
  import { next, player, previous, reportTo, seek, stop, toggle } from './lib/player.svelte'
  import { disconnectListenBrainz, reporter, sendUnsent } from './lib/plays'
  import { connect, type Session } from './lib/session'
  import { load, store } from './lib/storage'
  import Library from './Library.svelte'
  import NowPlaying from './NowPlaying.svelte'
  import Player from './Player.svelte'
  import Record from './Record.svelte'
  import Search from './Search.svelte'
  import SidePanel from './SidePanel.svelte'
  import Songs from './Songs.svelte'
  import SignIn from './SignIn.svelte'
  import Tracks from './Tracks.svelte'

  let session = $state<Session | null>(load('session', null))
  let hash = $state(location.hash)
  let unkept = $state(false)
  // Lyrics or the queue beside the page, on a window wide enough for both.
  let side = $state<'lyrics' | 'queue'>()
  let nowPlaying = $state<'song' | 'lyrics' | 'queue' | null>(null)

  const server = $derived(session && connect(session))
  $effect(() => {
    reportTo(server ? reporter(server) : undefined)
    if (server) sendUnsent()
  })

  // A hand-typed address can hold a stray %, which is then taken as it is.
  function decode(text: string) {
    try {
      return decodeURIComponent(text)
    } catch {
      return text
    }
  }

  const route = $derived.by(() => {
    const [, view = '', id = ''] = hash.match(/^#\/(\w*)\/?(.*)$/) ?? []
    return { view, id: decode(id) }
  })
  let searchText = $state(decode(location.hash.match(/^#\/search\/(.*)$/)?.[1] ?? ''))
  let searchTimer: ReturnType<typeof setTimeout>

  // The address follows the search box after a pause in typing, replacing itself so Back leaves the search in one step.
  function search() {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      history.replaceState(null, '', `#/search/${encodeURIComponent(searchText)}`)
      hash = location.hash
    }, 250)
  }

  const section = $derived(({ artists: 'artists', artist: 'artists', songs: 'songs', playlists: 'playlists', playlist: 'playlists', favorites: 'favorites' } as const)[route.view] ?? 'albums')
  const detail = $derived(['album', 'artist', 'playlist'].includes(route.view))
  const page = $derived(route.view === 'search' || route.view === 'record' ? route.view : route.view === '' ? 'home' : 'library')
  const titles = { home: 'Home', library: 'Library', search: 'Search', record: 'Listening Record' }

  // A desktop has room for the lyrics beside the song; a phone starts on the cover.
  function openNowPlaying(view?: 'lyrics' | 'queue') {
    if (view && matchMedia('(min-width: 1100px)').matches) {
      side = side === view ? undefined : view
      return
    }
    nowPlaying = view ?? (matchMedia('(max-width: 800px)').matches ? 'song' : 'lyrics')
  }

  $effect(() => {
    const track = player.queue[player.index]
    document.title = track ? [track.title, track.artist].filter(Boolean).join(' · ') : 'CassetteCat'
  })

  // Space plays and pauses, the arrows seek, and Shift with an arrow changes song.
  function keys(event: KeyboardEvent) {
    const busy = (event.target as Element).closest('input, textarea, button, a, dialog')
    if (busy || event.ctrlKey || event.metaKey || event.altKey || !server || !player.queue.length) return
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (event.key === ' ') toggle()
    else if (!step) return
    else if (event.shiftKey) (step < 0 ? previous : next)()
    else seek(player.time + step * 10)
    event.preventDefault()
  }

  function signIn(signedIn: Session) {
    unkept = !store('session', signedIn)
    session = signedIn
  }

  function signOut() {
    // Signing out here stands even when the server can't be told.
    server?.signOut().catch(() => {})
    stop()
    disconnectListenBrainz()
    nowPlaying = null
    side = undefined
    store('session', null)
    session = null
    history.replaceState(null, '', location.pathname)
    hash = ''
  }
</script>

<svelte:window
  onkeydown={keys}
  onhashchange={() => {
    hash = location.hash
    clearTimeout(searchTimer)
    searchText = route.view === 'search' ? route.id : ''
    nowPlaying = null
  }}
/>

{#snippet link(href: string, label: string, Icon: typeof Music, current: boolean)}
  <a {href} aria-current={current ? 'page' : undefined}>
    <Icon size={22} />
    <span>{label}</span>
  </a>
{/snippet}

{#if server}
  <div class="app">
    <nav aria-label="Main" inert={!!nowPlaying}>
      <img src="/favicon.ico" alt="CassetteCat" width="40" height="40" />
      {@render link('#/', 'Home', House, page === 'home')}
      {@render link('#/albums', 'Library', Music, page === 'library')}
      {@render link('#/search/', 'Search', SearchIcon, page === 'search')}
      {@render link('#/record', 'Record', Clock, page === 'record')}
      <button aria-label="Sign Out" title="Sign Out" onclick={signOut}>
        <LogOut size={22} />
        <span>Sign Out</span>
      </button>
    </nav>

    <header inert={!!nowPlaying}>
      {#if detail}
        <button class="round" aria-label="Back" title="Back" onclick={() => (history.length > 1 ? history.back() : (location.hash = '#/'))}>
          <ChevronLeft size={22} />
        </button>
      {:else}
        <h1>{titles[page]}</h1>
        {#if page === 'library'}
          <div class="tabs">
            <a href="#/albums" aria-current={section === 'albums' ? 'page' : undefined}>Albums</a>
            <a href="#/artists" aria-current={section === 'artists' ? 'page' : undefined}>Artists</a>
            <a href="#/songs" aria-current={section === 'songs' ? 'page' : undefined}>Songs</a>
            <a href="#/playlists" aria-current={section === 'playlists' ? 'page' : undefined}>Playlists</a>
            <a href="#/favorites" aria-current={section === 'favorites' ? 'page' : undefined}>Favorites</a>
          </div>
        {:else if page === 'search'}
          <label class="search">
            <SearchIcon size={16} />
            <input
              type="search"
              placeholder="Songs, albums and artists"
              aria-label="Search"
              bind:value={searchText}
              oninput={search}
              {@attach (input) => input.focus()}
            />
          </label>
        {/if}
      {/if}
    </header>

    <main class:deep={detail} inert={!!nowPlaying}>
      {#if unkept}
        <p class="status" role="alert">This browser wouldn't save your sign-in, so it lasts until you close this page.</p>
      {/if}
      {#if route.view === 'album' || route.view === 'playlist'}
        <Tracks {server} kind={route.view} id={route.id} />
      {:else if route.view === 'search'}
        <Search {server} query={route.id} />
      {:else if page === 'home'}
        <Home {server} />
      {:else if route.view === 'record'}
        <Record />
      {:else if route.view === 'artist'}
        <Artist {server} id={route.id} />
      {:else if section === 'songs' || section === 'favorites'}
        {#key section}
          <Songs {server} favorites={section === 'favorites'} />
        {/key}
      {:else}
        <Library {server} {section} />
      {/if}
    </main>

    {#if side && !nowPlaying}<SidePanel {server} view={side} onclose={() => (side = undefined)} />{/if}
    <Player {server} {side} inert={!!nowPlaying} onopen={openNowPlaying} />
    {#if nowPlaying}<NowPlaying {server} bind:view={nowPlaying} onclose={() => (nowPlaying = null)} />{/if}
  </div>
{:else}
  <SignIn onsignin={signIn} />
{/if}

<style>
  .app {
    display: grid;
    grid-template:
      'nav header side' auto
      'nav main side' minmax(0, 1fr)
      'player player player' auto
      / 80px minmax(0, 1fr) auto;
    height: 100dvh;
  }

  nav {
    display: flex;
    grid-area: nav;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    padding: 16px 0;
    border-right: 1px solid var(--surface-card);
    background: var(--surface-sidebar);
  }

  nav img {
    margin-bottom: 16px;
  }

  nav a,
  nav button {
    position: relative;
    display: grid;
    gap: 4px;
    justify-items: center;
    align-content: center;
    width: 64px;
    height: 56px;
    border-radius: 12px;
    color: var(--silver-dim);
    font-size: 10px;
  }

  nav button {
    margin-top: auto;
  }

  nav a:hover,
  nav button:hover {
    color: var(--text-primary);
  }

  nav a[aria-current] {
    background: var(--surface-card-hover);
    color: var(--accent-text);
  }

  nav a[aria-current]::before {
    position: absolute;
    top: 12px;
    bottom: 12px;
    left: 0;
    width: 3px;
    border-radius: 2px;
    background: var(--accent);
    content: '';
  }

  header {
    display: flex;
    grid-area: header;
    flex-wrap: wrap;
    gap: 12px 40px;
    align-items: center;
    min-height: 72px;
    padding: 0 32px;
    border-bottom: 1px solid var(--surface-card);
  }

  header h1 {
    font-size: 24px;
  }

  .tabs {
    display: flex;
    align-self: stretch;
    gap: 28px;
  }

  .tabs a {
    display: flex;
    align-items: center;
    border-bottom: 3px solid transparent;
    color: var(--text-secondary);
    font: 15px var(--display-font);
  }

  .tabs a:hover,
  .tabs a[aria-current] {
    color: var(--text-primary);
  }

  .tabs a[aria-current] {
    border-bottom-color: var(--accent);
  }

  .search {
    display: flex;
    flex: 1;
    gap: 8px;
    align-items: center;
    max-width: 420px;
    min-height: 40px;
    padding: 0 16px;
    border: 1px solid var(--surface-elevated);
    border-radius: 999px;
    background: var(--surface-input);
    color: var(--silver-dim);
  }

  .search:focus-within {
    border-color: var(--accent);
  }

  .search input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: none;
    outline: none;
  }

  main {
    grid-area: main;
    overflow-y: auto;
  }

  .deep {
    background: var(--surface-deep);
  }

  .app > :global(aside) {
    grid-area: side;
  }

  .app > :global(footer) {
    grid-area: player;
  }

  /* A phone gets the Android app's tabs along the bottom. */
  @media (max-width: 800px) {
    .app {
      grid-template:
        'header' auto
        'main' minmax(0, 1fr)
        'player' auto
        'nav' auto
        / minmax(0, 1fr);
    }

    nav {
      flex-direction: row;
      justify-content: space-around;
      padding: 4px 0 8px;
      border: 0;
      background: var(--surface-dock);
    }

    nav img {
      display: none;
    }

    nav button {
      margin: 0;
    }

    nav a[aria-current] {
      background: none;
    }

    nav a[aria-current]::before {
      display: none;
    }

    header {
      gap: 0 24px;
      padding: 12px 20px 0;
    }

    .tabs {
      gap: 16px;
    }

    header h1,
    .search {
      width: 100%;
      margin-bottom: 8px;
    }

    header > .round {
      margin-bottom: 12px;
    }

    .search {
      flex: none;
      box-sizing: border-box;
    }

    .tabs a {
      padding: 8px 0;
    }
  }
</style>
